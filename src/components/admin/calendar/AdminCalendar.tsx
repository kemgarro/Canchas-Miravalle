'use client';

import { useEffect, useState } from 'react';
import CalendarGrid, { type CalendarReservation, type CalendarResource } from './CalendarGrid';
import ScheduleEditor from './ScheduleEditor';
import { getVenueDateString, toUtcRangeFromLocal } from '@/lib/time';
import { type CourtHour, type ScheduleChange } from '@/lib/court-schedule';

type CalendarData = {
    resources: CalendarResource[];
    reservations: CalendarReservation[];
    published: CourtHour[];
};

export default function AdminCalendar() {
    const [date, setDate] = useState(getVenueDateString);
    const [revision, setRevision] = useState(0);
    const [result, setResult] = useState<{ key: string; data?: CalendarData; error?: string }>();
    const key = `${date}:${revision}`;
    const current = result?.key === key ? result : undefined;
    const data = current?.data;

    useEffect(() => {
        const request = new AbortController();
        async function load() {
            try {
                const response = await fetch(`/api/admin/calendar?${new URLSearchParams({ date })}`, { signal: request.signal });
                const detail = await response.json();
                if (!response.ok) throw new Error(detail.error);
                if (!request.signal.aborted) setResult({ key, data: detail });
            } catch (error) {
                if (!request.signal.aborted) setResult({ key, error: error instanceof Error ? error.message : 'No se pudo consultar el calendario.' });
            }
        }
        void load();
        return () => request.abort();
    }, [date, key]);

    async function changeSchedule(change: ScheduleChange) {
        const response = await fetch('/api/admin/calendar', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ date, ...change }),
        });
        if (!response.ok) throw new Error((await response.json()).error);
        setRevision(value => value + 1);
    }

    async function blockSchedule({ court, start, end }: Omit<ScheduleChange, 'enabled'>) {
        const { startUtc, endUtc } = toUtcRangeFromLocal(date, start, end - start);
        const response = await fetch('/api/admin/blocks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ start: startUtc, end: endUtc, resources: [{ resource_id: court, quantity: 1 }], note: 'Actividad del colegio' }),
        });
        if (!response.ok) throw new Error((await response.json()).error);
        setRevision(value => value + 1);
    }

    const courts = data?.resources ?? (result?.key.startsWith(`${date}:`) ? result.data?.resources : undefined) ?? [];
    return (
        <div className="space-y-6">
            <header className="space-y-3 border-b border-border pb-5">
                <h1 className="miravalle-display text-4xl">Calendario</h1>
                <p className="text-sm text-muted-foreground">Elegí la fecha y publicá los horarios de cada cancha.</p>
            </header>
            <div className="flex flex-wrap items-center gap-3">
                <label className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                    Fecha <input type="date" value={date} onChange={event => { if (event.target.value) setDate(event.target.value); }}
                        className="rounded-md border border-input bg-background px-3 py-2" />
                </label>
                <button type="button" className="rounded-md border border-border px-3 py-2 text-sm font-semibold hover:bg-secondary"
                    onClick={() => setRevision(value => value + 1)}>Actualizar</button>
            </div>
            {current?.error && <p role="alert" className="rounded-md border border-danger/30 bg-card p-4 text-sm text-danger">{current.error}</p>}
            {courts.length > 0 && (
                <ScheduleEditor key={date} date={date} courts={courts} onChange={changeSchedule} onBlock={blockSchedule} />
            )}
            {!current?.error && <CalendarGrid date={date} published={data?.published ?? []} resources={data?.resources ?? []}
                reservations={data?.reservations ?? []} loading={!current} />}
        </div>
    );
}
