import Link from 'next/link';
import { redirect } from 'next/navigation';
import UserNav from '@/components/layout/UserNav';
import { DemoDashboard } from '@/components/demo/DemoReservations';
import PaymentInstructions from '@/components/reservation/PaymentInstructions';
import getBookingConfig from '@/lib/booking-config';
import { createClient } from '@/lib/supabase';
import { formatCurrency, formatDate, formatTime } from '@/lib/formatters';

const statuses: Record<string, { label: string; color: string }> = {
    HOLD: { label: 'En revisión', color: 'text-warning' },
    PAYMENT_PENDING: { label: 'En revisión', color: 'text-warning' },
    CONFIRMED: { label: 'Confirmada', color: 'text-success' },
    CANCELLED: { label: 'Cancelada', color: 'text-muted-foreground' },
    EXPIRED: { label: 'Vencida', color: 'text-muted-foreground' },
};

export default async function DashboardPage() {
    if (!getBookingConfig()) return <DemoDashboard />;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect('/login');

    const [{ data: profile }, { data: bookings, error }] = await Promise.all([
        supabase.from('profiles').select('role, full_name, avatar_url').eq('id', user.id).single(),
        supabase.from('reservations')
            .select('id, start_time, end_time, status, total_amount, reservation_resources(resources(name))')
            .eq('user_id', user.id)
            .order('start_time', { ascending: false })
            .limit(20)
            .overrideTypes<{ reservation_resources: { resources: { name: string } | null }[] }[]>(),
    ]);

    return (
        <main className="mx-auto max-w-5xl space-y-6 px-5 pt-8 pb-24 sm:px-8">
            <nav aria-label="Vista de usuario" className="flex flex-wrap items-center justify-between gap-4 text-sm">
                <Link href="/" className="font-semibold text-brand hover:underline">Canchas Miravalle</Link>
                <UserNav userEmail={user.email!} userName={profile?.full_name} avatarUrl={profile?.avatar_url} isAdmin={profile?.role === 'ADMIN'} />
            </nav>
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
                <h1 className="miravalle-display text-4xl">Mis reservas</h1>
                <Link href="/reservations/new" className="rounded-md bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Solicitar cancha</Link>
            </header>
            {error ? (
                <p role="alert" className="rounded-md border border-border bg-card p-4 text-sm text-danger">No se pudieron cargar las reservas. Recargá la página para volver a consultar.</p>
            ) : bookings?.length ? (
                <ul className="divide-y divide-border rounded-md border border-border bg-card">
                    {bookings.map(booking => {
                        const status = statuses[booking.status];
                        return (
                            <li className="flex flex-wrap justify-between gap-4 p-4 sm:p-5" key={booking.id}>
                                <div>
                                    <p className={`text-sm font-semibold ${status?.color ?? 'text-muted-foreground'}`}>{status?.label ?? booking.status}</p>
                                    <h2 className="mt-1 font-bold">{booking.reservation_resources?.[0]?.resources?.name ?? 'Cancha'}</h2>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {formatDate(booking.start_time)} · {formatTime(booking.start_time)}–{formatTime(booking.end_time)}
                                    </p>
                                </div>
                                <p className="text-sm font-semibold">{formatCurrency(booking.total_amount)}</p>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">Aún no tenés reservas.</p>
            )}
            <PaymentInstructions isDemo={false} />
        </main>
    );
}
