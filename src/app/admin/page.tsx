import Link from 'next/link';
import { getAdminStats } from './actions';
import { formatTime } from '@/lib/formatters';
import getBookingConfig from '@/lib/booking-config';
import DemoAdmin from '@/components/demo/DemoReservations';

export const dynamic = 'force-dynamic';

export default async function AdminSummaryPage() {
    if (!getBookingConfig()) return <DemoAdmin view="summary" />;
    const stats = await getAdminStats();
    if (!stats) return <p role="alert" className="text-danger">No se pudieron cargar las estadísticas.</p>;

    const counts = [
        ['Reservas de hoy', stats.todayCount],
        ['Pendientes de revisión', stats.pendingCount],
        ['Confirmadas (últimos 7 días)', stats.confirmedWeek],
    ] as const;

    return (
        <div className="space-y-6">
            <header className="border-b border-border pb-5">
                <h1 className="miravalle-display text-4xl">Resumen</h1>
                {stats.systemStatus !== 'SECURE' && <p className="mt-3 text-sm text-warning">El panel no pudo validar la conexión administrativa. Algunos datos podrían faltar.</p>}
            </header>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {counts.map(([label, count]) => (
                    <div className="rounded-md border border-border bg-card p-4" key={label}>
                        <dt className="text-sm text-muted-foreground">{label}</dt>
                        <dd className="mt-1 text-3xl font-bold tabular-nums">{count}</dd>
                    </div>
                ))}
            </dl>
            <section className="space-y-3" aria-label="Próximas reservas">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-bold">Próximas reservas de hoy</h2>
                    <Link href="/admin/reservations" className="text-sm font-semibold text-brand hover:underline">Ver historial</Link>
                </div>
                {stats.upcomingToday.length > 0 ? (
                    <ul className="divide-y divide-border rounded-md border border-border bg-card">
                        {stats.upcomingToday.map(booking => (
                            <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
                                <div>
                                    <p className="font-bold">{formatTime(booking.start_time)} · {booking.profiles?.full_name ?? 'Sin nombre'}</p>
                                    <p className="text-muted-foreground">{booking.profiles?.email}</p>
                                </div>
                                <p className={booking.status === 'CONFIRMED' ? 'text-success' : 'text-warning'}>
                                    {booking.status === 'CONFIRMED' ? 'Confirmada' : 'En revisión'}
                                </p>
                            </li>
                        ))}
                    </ul>
                ) : <p className="rounded-md border border-border bg-card p-4 text-sm text-muted-foreground">No quedan reservas para hoy.</p>}
            </section>
            <Link className="inline-block rounded-md bg-primary px-4 py-3 text-sm font-bold text-primary-foreground" href="/admin/pending">Revisar pendientes</Link>
        </div>
    );
}
