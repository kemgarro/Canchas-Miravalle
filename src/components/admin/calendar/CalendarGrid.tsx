import { toUtcRangeFromLocal } from '@/lib/time';
import { dayHours, hourLabel, type CourtHour } from '@/lib/court-schedule';

export interface CalendarResource {
    id: string;
    name: string;
    type: string;
}

export interface CalendarReservation {
    id: string;
    start: string;
    end: string;
    status: string;
    resourceIds: string[];
    isSchoolBlock?: boolean;
}

interface CalendarGridProps {
    date: string;
    published: CourtHour[];
    resources: CalendarResource[];
    reservations: CalendarReservation[];
    loading: boolean;
}

export default function CalendarGrid({ date, published, resources, reservations, loading }: CalendarGridProps) {
    if (loading) return <p role="status" className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">Cargando disponibilidad…</p>;
    if (!resources.length) return <p className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">No hay canchas configuradas.</p>;

    const hours = dayHours.map(hour => {
        const { startUtc, endUtc } = toUtcRangeFromLocal(date, hour, 1);
        const overlaps = reservations.filter(booking => Date.parse(booking.start) < Date.parse(endUtc) && Date.parse(booking.end) > Date.parse(startUtc));
        return { hour, overlaps };
    }).filter(({ hour, overlaps }) => overlaps.length || published.some(slot => slot.hour === hour));
    if (!hours.length) {
        return <p className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">No hay horarios habilitados para esta fecha.</p>;
    }
    return (
        <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full bg-card text-left text-sm">
                <thead className="bg-section">
                    <tr>
                        <th scope="col" className="p-3">Hora</th>
                        {resources.map(resource => <th scope="col" className="min-w-32 p-3" key={resource.id}>{resource.name}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {hours.map(({ hour, overlaps }) => {
                        return (
                            <tr key={hour} className="border-t border-border">
                                <th scope="row" className="p-3 tabular-nums">{hourLabel(hour)}</th>
                                {resources.map(resource => {
                                    const bookings = overlaps.filter(booking => booking.resourceIds.includes(resource.id));
                                    const state = bookings.some(booking => booking.isSchoolBlock) ? ['Bloqueo escolar', 'text-brand']
                                        : bookings.some(booking => booking.status === 'CONFIRMED') ? ['Confirmada', 'text-success']
                                            : bookings.length ? ['En revisión', 'text-warning']
                                                : published.some(slot => slot.court === resource.id && slot.hour === hour)
                                                    ? ['Habilitado', 'text-success']
                                                    : ['No habilitado', 'text-muted-foreground'];
                                    return <td className={`p-3 ${state[1]}`} key={resource.id}>{state[0]}</td>;
                                })}
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
