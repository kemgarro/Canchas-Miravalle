'use client';

import { useState } from 'react';
import { dayHours, hourLabel, hoursInRange, type ScheduleChange } from '@/lib/court-schedule';

const control = 'rounded-md border border-input bg-background px-3 py-2 text-sm';
const secondary = 'rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-secondary disabled:opacity-50';

export default function ScheduleEditor({ date, courts, onChange, onBlock }: {
    date: string;
    courts: { id: string; name: string }[];
    onChange: (change: ScheduleChange) => Promise<void>;
    onBlock?: (change: Omit<ScheduleChange, 'enabled'>) => Promise<void>;
}) {
    const [court, setCourt] = useState('');
    const [start, setStart] = useState('');
    const [end, setEnd] = useState('');
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);

    return (
        <form className="space-y-4 rounded-md border border-border bg-card p-4" onSubmit={async event => {
            event.preventDefault();
            if (saving) return;
            const submitter = (event.nativeEvent as SubmitEvent).submitter;
            const intent = submitter instanceof HTMLButtonElement ? submitter.value : 'enable';
            const change = { court, start: Number(start), end: Number(end) };
            setNotice(null);
            if (!start || !end || !hoursInRange(change.start, change.end).length) {
                setNotice({ text: 'La hora de fin debe ser posterior a la de inicio.', error: true });
                return;
            }
            setSaving(true);
            try {
                if (intent === 'block' && onBlock) await onBlock(change);
                else await onChange({ ...change, enabled: intent === 'enable' });
                setNotice({ text: intent === 'enable' ? 'Horario habilitado.' : intent === 'block' ? 'Bloqueo escolar guardado.' : 'Horario retirado.' });
            } catch (error) {
                setNotice({ text: error instanceof Error ? error.message : 'No se pudo guardar el cambio.', error: true });
            } finally {
                setSaving(false);
            }
        }}>
            <div>
                <h2 className="font-bold">Habilitar horarios por cancha</h2>
                <p className="mt-1 text-sm text-muted-foreground">Fecha seleccionada: {date}. Elegí un rango en hora de Costa Rica. Solo los horarios habilitados se pueden reservar.</p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-sm">Cancha
                    <select required className={control} value={court} onChange={event => setCourt(event.target.value)}>
                        <option value="">Elegí una cancha</option>
                        {courts.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                </label>
                <label className="grid gap-1 text-sm">Desde
                    <select required className={control} value={start} onChange={event => setStart(event.target.value)}>
                        <option value="">Hora de inicio</option>
                        {dayHours.map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
                    </select>
                </label>
                <label className="grid gap-1 text-sm">Hasta
                    <select required className={control} value={end} onChange={event => setEnd(event.target.value)}>
                        <option value="">Hora de fin</option>
                        {[...dayHours.slice(1), 24].map(hour => <option key={hour} value={hour}>{hourLabel(hour)}</option>)}
                    </select>
                </label>
            </div>
            <div className="flex flex-wrap gap-2">
                <button type="submit" value="enable" disabled={saving}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">Habilitar horario</button>
                <button type="submit" value="disable" disabled={saving} className={secondary}>Retirar horario</button>
                {onBlock && <button type="submit" value="block" disabled={saving} className={secondary}>Bloquear por actividad escolar</button>}
            </div>
            {notice && <p role={notice.error ? 'alert' : 'status'} className={`text-sm ${notice.error ? 'text-danger' : 'text-success'}`}>{notice.text}</p>}
        </form>
    );
}
