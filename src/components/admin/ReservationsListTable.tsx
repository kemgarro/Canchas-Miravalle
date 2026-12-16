import { CalendarDays } from 'lucide-react';
import { formatCurrency, formatTime, formatDate } from '@/lib/formatters';

interface Reservation {
    id: string;
    start_time: string;
    end_time: string;
    status: string;
    total_amount: number;
    profiles?: { email: string; full_name?: string; phone?: string } | null;
    reservation_resources?: { resources: { name: string } | null }[];
    created_at: string;
}

export default function ReservationsListTable({ data }: { data: any[] }) {
    if (!data || data.length === 0) {
        return (
            <div className="text-center py-20 bg-card border border-border rounded-md">
                <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                    <CalendarDays className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-bold">Sin resultados</h3>
                <p className="text-muted-foreground mt-2">No se encontraron reservas con los filtros actuales.</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[600px] text-left text-sm text-muted-foreground">
                <thead className="bg-section text-foreground font-bold text-xs">
                    <tr>
                        <th className="px-6 py-4">Fecha / Hora</th>
                        <th className="px-6 py-4">Estado</th>
                        <th className="px-6 py-4">Recurso</th>
                        <th className="px-6 py-4">Usuario</th>
                        <th className="px-6 py-4 text-right">Monto</th>
                        <th className="px-6 py-4 text-right">Creada</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                    {data.map((res: Reservation) => {
                        const state = {
                            CONFIRMED: ['Confirmada', 'text-success'],
                            HOLD: ['En revisión', 'text-warning'],
                            PAYMENT_PENDING: ['En revisión', 'text-warning'],
                            CANCELLED: ['Cancelada', 'text-muted-foreground'],
                            EXPIRED: ['Vencida', 'text-muted-foreground'],
                        }[res.status] ?? [res.status, 'text-muted-foreground'];

                        return (
                            <tr key={res.id} className="hover:bg-section transition-colors">
                                <td className="px-6 py-4">
                                    <div className="font-bold text-foreground">
                                        {formatDate(res.start_time)}
                                    </div>
                                    <div className="text-xs">
                                        {formatTime(res.start_time)}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className={`font-semibold ${state[1]}`}>{state[0]}</span>
                                </td>
                                <td className="px-6 py-4 font-medium text-foreground">
                                    {res.reservation_resources?.[0]?.resources?.name || '---'}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-foreground font-bold">{res.profiles?.full_name || 'Sin nombre'}</div>
                                    <div className="text-xs text-muted-foreground">{res.profiles?.email || 'N/A'}</div>
                                    {res.profiles?.phone && <div className="text-xs text-muted-foreground">{res.profiles.phone}</div>}
                                    <div className="text-xs text-muted-foreground font-mono mt-0.5">{res.id.slice(0, 8)}...</div>
                                </td>
                                <td className="px-6 py-4 text-right tabular-nums text-foreground">
                                    {formatCurrency(res.total_amount)}
                                </td>
                                <td className="px-6 py-4 text-right text-[10px]">
                                    {formatDate(res.created_at)}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}
