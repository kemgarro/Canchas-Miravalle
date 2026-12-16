'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { demoBookingTotal, demoSnapshot, demoStatusLabels, addDemoBooking, changeDemoSchedule, readDemoState, subscribeToDemo, updateDemoBooking, type DemoBooking } from '@/lib/demo-bookings';
import { demoCourts } from '@/lib/miravalle';
import { formatCurrency } from '@/lib/formatters';
import { getVenueDateString, toUtcRangeFromLocal } from '@/lib/time';
import { hourLabel } from '@/lib/court-schedule';
import PaymentInstructions from '@/components/reservation/PaymentInstructions';
import CalendarGrid from '@/components/admin/calendar/CalendarGrid';
import ScheduleEditor from '@/components/admin/calendar/ScheduleEditor';

const control = 'rounded-md border border-border bg-background px-3 py-2 text-sm';
const action = 'inline-flex min-h-10 items-center rounded-md border border-border px-3 py-2 text-sm font-semibold hover:bg-secondary';
const primaryAction = 'inline-flex min-h-10 items-center rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/85';
const statuses = {
    pending: 'text-warning',
    confirmed: 'text-success',
    cancelled: 'text-muted-foreground',
    blocked: 'text-brand',
};

function useDemoState() {
    const snapshot = useSyncExternalStore(subscribeToDemo, demoSnapshot, () => '[]');
    return readDemoState(snapshot);
}

function BookingList({ bookings, admin = false }: { bookings: DemoBooking[]; admin?: boolean }) {
    const [error, setError] = useState('');

    async function update(id: string, changes: Parameters<typeof updateDemoBooking>[1]) {
        setError('');
        try {
            await updateDemoBooking(id, changes);
        } catch {
            setError('No se pudo actualizar el registro de demostración.');
        }
    }

    if (!bookings.length) return <p className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">No hay reservas en esta vista.</p>;
    return (
        <>
        {error && <p className="mb-2 text-sm text-danger" role="alert">{error}</p>}
        <ul className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
            {[...bookings].sort((a, b) => a.date.localeCompare(b.date) || a.hour - b.hour).map(booking => (
                <li key={booking.id} className="flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5">
                    <div>
                        <p className={`text-sm font-semibold ${statuses[booking.status]}`}>{demoStatusLabels[booking.status]}</p>
                        <h3 className="mt-1 font-bold">{demoCourts.find(court => court.id === booking.court)?.name}</h3>
                        <p className="mt-1 text-sm text-muted-foreground tabular-nums">{booking.date} · {hourLabel(booking.hour)}–{hourLabel(booking.hour + booking.duration)}</p>
                        {admin && booking.contact && <p className="mt-1 text-sm text-muted-foreground">{booking.contact.full_name} · {booking.contact.phone}</p>}
                        {booking.status !== 'blocked' && <p className="mt-1 text-sm">{formatCurrency(demoBookingTotal(booking))} · {booking.payment ? `Pago registrado: ${booking.payment}` : 'Pago no registrado'}</p>}
                    </div>
                    {admin && booking.status !== 'cancelled' && (
                        <div className="flex flex-wrap gap-2">
                            {booking.status === 'pending' && <button className={primaryAction} onClick={() => update(booking.id, { status: 'confirmed' })}>Confirmar</button>}
                            {booking.status === 'blocked' ? (
                                <button className={action} onClick={() => update(booking.id, { status: 'cancelled' })}>Quitar bloqueo</button>
                            ) : (
                                <>
                                    <button className={action} onClick={() => update(booking.id, { status: 'cancelled' })}>
                                        {booking.status === 'pending' ? 'Rechazar' : 'Cancelar'}
                                    </button>
                                    {!booking.payment && (
                                        <select className={control} aria-label="Registrar método de pago" value="" onChange={event => {
                                            const payment = event.target.value;
                                            if (payment === 'SINPE Móvil' || payment === 'Efectivo') void update(booking.id, { payment });
                                        }}>
                                            <option value="">Registrar pago</option>
                                            <option>SINPE Móvil</option>
                                            <option>Efectivo</option>
                                        </select>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </li>
            ))}
        </ul>
        </>
    );
}

export function DemoDashboard() {
    const bookings = useDemoState().bookings.filter(booking => booking.status !== 'blocked');
    return (
        <main className="mx-auto max-w-5xl space-y-6 px-5 pt-8 pb-24 sm:px-8">
            <nav aria-label="Vista de usuario" className="flex flex-wrap gap-4 text-sm text-brand">
                <Link href="/" className="hover:underline">Inicio</Link>
                <Link href="/login" className="hover:underline">Acceso a la cuenta</Link>
                <Link href="/admin" className="hover:underline">Administración demo</Link>
            </nav>
            <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
                <div>
                    <p className="mb-2 text-xs text-note">Vista de usuario · Datos de este navegador</p>
                    <h1 className="miravalle-display text-4xl">Mis reservas</h1>
                </div>
                <Link href="/reservations/new" className={primaryAction}>Solicitar cancha</Link>
            </header>
            <BookingList bookings={bookings} />
            <PaymentInstructions isDemo />
        </main>
    );
}

export default function DemoAdmin({ view }: { view: 'summary' | 'calendar' | 'reservations' | 'pending' }) {
    const { bookings, openings } = useDemoState();
    const [status, setStatus] = useState('all');
    const [day, setDay] = useState(getVenueDateString);
    const titles = { summary: 'Resumen', calendar: 'Calendario', reservations: 'Reservas', pending: 'Pendientes' };
    const visible = bookings.filter(booking => view === 'pending' ? booking.status === 'pending' : status === 'all' || booking.status === status);

    return (
        <div className="space-y-6">
            <header className="border-b border-border pb-5">
                <p className="mb-2 text-xs text-note">Administración de demostración</p>
                <h1 className="miravalle-display text-4xl">{titles[view]}</h1>
            </header>
            {view === 'summary' && (
                <>
                    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {(['pending', 'confirmed', 'blocked'] as const).map(type => (
                            <div className="rounded-md border border-border bg-card p-4" key={type}>
                                <dt className="text-sm text-muted-foreground">{demoStatusLabels[type]}</dt>
                                <dd className="mt-1 text-3xl font-bold tabular-nums">{bookings.filter(booking => booking.status === type).length}</dd>
                            </div>
                        ))}
                    </dl>
                    <section className="space-y-3" aria-label="Solicitudes recientes">
                        <h2 className="text-lg font-bold">Solicitudes recientes</h2>
                        <BookingList bookings={bookings.filter(booking => booking.status !== 'blocked').slice(-5)} />
                    </section>
                </>
            )}
            {view === 'calendar' && (
                <>
                    <label className="flex flex-wrap items-center gap-3 text-sm font-semibold">
                        Fecha <input type="date" className={control} value={day}
                            onChange={event => { if (event.target.value) setDay(event.target.value); }} />
                    </label>
                    <ScheduleEditor key={day} date={day} courts={demoCourts}
                        onChange={change => changeDemoSchedule(day, change)}
                        onBlock={({ court, start, end }) => addDemoBooking({ court, date: day, hour: start, duration: end - start, status: 'blocked' })} />
                    <CalendarGrid date={day} loading={false} resources={demoCourts.map(item => ({ ...item, type: 'FIELD' }))}
                        published={openings.filter(item => item.date === day)}
                        reservations={bookings.filter(item => item.date === day && item.status !== 'cancelled').map(item => {
                            const { startUtc, endUtc } = toUtcRangeFromLocal(day, item.hour, item.duration);
                            return {
                                id: item.id, start: startUtc, end: endUtc, resourceIds: [item.court],
                                isSchoolBlock: item.status === 'blocked', status: item.status === 'confirmed' ? 'CONFIRMED' : 'PAYMENT_PENDING',
                            };
                        })} />
                </>
            )}
            {view === 'reservations' && (
                <label className="flex items-center gap-3 text-sm font-semibold">
                    Estado
                    <select value={status} onChange={event => setStatus(event.target.value)} className={control}>
                        <option value="all">Todos</option>
                        {Object.entries(demoStatusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </label>
            )}
            {(view === 'reservations' || view === 'pending') && <BookingList admin bookings={visible} />}
        </div>
    );
}
