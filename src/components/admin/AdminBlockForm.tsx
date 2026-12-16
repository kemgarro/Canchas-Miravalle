'use client';

import { useState } from 'react';
import { VENUE_OFFSET } from '@/lib/constants';

export default function AdminBlockForm({ resources, onBlocked }: {
    resources: { id: string; name: string }[];
    onBlocked: () => void;
}) {
    const [start, setStart] = useState(''); // datetime-local format
    const [end, setEnd] = useState('');
    const [resourceId, setResourceId] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const handleBlock = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        try {
            const res = await fetch('/api/admin/blocks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    start: new Date(`${start}${VENUE_OFFSET}`).toISOString(),
                    end: new Date(`${end}${VENUE_OFFSET}`).toISOString(),
                    resources: [{ resource_id: resourceId, quantity: 1 }],
                    note: 'Actividad del colegio',
                })
            });

            if (res.ok) {
                setMessage('Turno bloqueado.');
                setStart('');
                setEnd('');
                onBlocked();
            } else {
                const data = await res.json();
                setMessage(data.error ?? 'No pudimos crear el bloqueo.');
            }
        } catch {
            setMessage('No pudimos crear el bloqueo. Revisá las fechas e intentá de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleBlock} className="space-y-4">
            <p className="text-sm text-muted-foreground">Ingresá las horas en hora de Costa Rica.</p>
            <div>
                <label htmlFor="block-start" className="block text-sm text-muted-foreground mb-1">Inicio</label>
                <input
                    id="block-start"
                    type="datetime-local"
                    required
                    value={start}
                    onChange={e => setStart(e.target.value)}
                    className="w-full bg-background border border-input rounded-md text-foreground p-2"
                />
            </div>
            <div>
                <label htmlFor="block-end" className="block text-sm text-muted-foreground mb-1">Fin</label>
                <input
                    id="block-end"
                    type="datetime-local"
                    required
                    value={end}
                    onChange={e => setEnd(e.target.value)}
                    className="w-full bg-background border border-input rounded-md text-foreground p-2"
                />
            </div>
            <div>
                <label htmlFor="block-court" className="block text-sm text-muted-foreground mb-1">Cancha</label>
                <select
                    id="block-court"
                    required
                    value={resourceId}
                    onChange={e => setResourceId(e.target.value)}
                    className="w-full bg-background border border-input rounded-md text-foreground p-2"
                >
                    <option value="">Elegí una cancha</option>
                    {resources.map(resource => <option key={resource.id} value={resource.id}>{resource.name}</option>)}
                </select>
            </div>
            <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-primary py-2 font-bold text-primary-foreground disabled:opacity-50"
            >
                {loading ? 'Bloqueando…' : 'Bloquear turno'}
            </button>
            {message && <p role="status" className="text-sm">{message}</p>}
        </form>
    );
}
