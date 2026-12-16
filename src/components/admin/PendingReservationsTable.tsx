'use client';

import { useState } from 'react';
import { approveReservation, rejectReservation } from '@/app/admin/actions';
import { Check, X } from 'lucide-react';
import { formatCurrency, formatTime, formatShortDate } from '@/lib/formatters';

interface Reservation {
    id: string;
    start_time: string;
    end_time: string;
    status: string;
    total_amount: number;
    profiles?: { email: string; full_name?: string; phone?: string } | null;
    reservation_resources?: { resources: { name: string } | null }[];
}

export default function PendingReservationsTable({ data }: { data: any[] }) {
    const [loadingMap, setLoadingMap] = useState<Record<string, string | null>>({});

    const handleAction = async (id: string, action: 'approve' | 'reject') => {
        if (!confirm(`¿Estás seguro de ${action === 'approve' ? 'APROBAR' : 'RECHAZAR'} esta reserva?`)) return;

        setLoadingMap(prev => ({ ...prev, [id]: action }));
        try {
            if (action === 'approve') {
                await approveReservation(id);
            } else {
                await rejectReservation(id);
            }
        } catch (e) {
            alert('Error al procesar: ' + e);
        } finally {
            setLoadingMap(prev => ({ ...prev, [id]: null }));
        }
    };

    if (!data || data.length === 0) {
        return (
            <div className="text-center py-20 bg-card border border-border rounded-md">
                <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-success" />
                </div>
                <h3 className="text-xl font-bold">Todo al día</h3>
                <p className="text-muted-foreground mt-2">No hay reservas pendientes de revisión.</p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[600px] text-left text-sm text-muted-foreground">
                <thead className="bg-section text-foreground font-bold text-xs">
                    <tr>
                        <th className="px-6 py-4">Fecha / Hora</th>
                        <th className="px-6 py-4">Recurso</th>
                        <th className="px-6 py-4">Usuario</th>
                        <th className="px-6 py-4 text-right">Monto</th>
                        <th className="px-6 py-4 text-center">Acciones</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                    {data.map((res: Reservation) => (
                        <tr key={res.id} className="hover:bg-section transition-colors">
                            <td className="px-6 py-4">
                                <div className="font-bold text-foreground">
                                    {formatShortDate(res.start_time)}
                                </div>
                                <div className="text-xs">
                                    {formatTime(res.start_time)} - {formatTime(res.end_time)}
                                </div>
                            </td>
                            <td className="px-6 py-4 font-medium text-foreground">
                                {res.reservation_resources?.[0]?.resources?.name || '---'}
                            </td>
                            <td className="px-6 py-4">
                                <div className="text-foreground font-bold">{res.profiles?.full_name || 'Sin nombre'}</div>
                                <div className="text-xs text-muted-foreground">{res.profiles?.email || 'N/A'}</div>
                                {res.profiles?.phone && <div className="text-xs text-muted-foreground">{res.profiles.phone}</div>}
                            </td>
                            <td className="px-6 py-4 text-right tabular-nums text-foreground">
                                {formatCurrency(res.total_amount)}
                            </td>
                            <td className="px-6 py-4">
                                <div className="flex items-center justify-center gap-2">
                                    <button
                                        onClick={() => handleAction(res.id, 'approve')}
                                        disabled={!!loadingMap[res.id]}
                                        className="p-2 bg-success/10 hover:bg-success/20 text-success rounded-md border border-success/20 disabled:opacity-50"
                                        title="Aprobar"
                                    >
                                        <Check className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleAction(res.id, 'reject')}
                                        disabled={!!loadingMap[res.id]}
                                        className="p-2 bg-danger/10 hover:bg-danger/20 text-danger rounded-md border border-danger/20 disabled:opacity-50"
                                        title="Rechazar"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
