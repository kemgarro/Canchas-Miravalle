'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import DatePicker from '@/components/ui/DatePicker';
import TimePicker, { type SlotStatus } from '@/components/ui/TimePicker';
import ReservationLayout from '@/components/layout/ReservationLayout';
import { formatCurrency } from '@/lib/formatters';
import { getVenueDateString, isPastHour } from '@/lib/time';
import { demoCourts, demoHourlyRate, maxBookingHours } from '@/lib/miravalle';
import { bookingPath, type BookingContact } from '@/lib/booking-contact';
import { hourLabel } from '@/lib/court-schedule';
import { addDemoBooking, demoBookingAt, demoContactSnapshot, readDemoState, subscribeToDemo } from '@/lib/demo-bookings';
import PaymentInstructions from './PaymentInstructions';
import CourtPreview from './CourtPreview';

type Court = { id: string; name: string; description?: string };
type Slot = { hour: number; status: SlotStatus };
const steps = ['Cancha', 'Fecha', 'Horario', 'Revisar'];
const draftKey = 'reservation_draft';
const primary = 'rounded-md bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-50';

function demoSlots(court: string, date: string): Slot[] {
    const { openings, bookings } = readDemoState();
    return openings.filter(slot => slot.court === court && slot.date === date).map(({ hour }) => {
        const booking = demoBookingAt(bookings, court, date, hour);
        return { hour, status: !booking ? 'AVAILABLE' : booking.status === 'pending' ? 'HOLD' : 'CONFIRMED' };
    });
}

export function DemoBookingEntry() {
    const snapshot = useSyncExternalStore(subscribeToDemo, demoContactSnapshot, () => '');
    if (snapshot) {
        return <ReservationFlow hourlyRate={demoHourlyRate} courts={demoCourts} contact={JSON.parse(snapshot)} isDemo />;
    }

    return (
        <ReservationLayout isDemo>
            <section className="space-y-4 rounded-md border border-border bg-card p-5">
                <h2 className="text-xl font-bold">Ingresá para reservar</h2>
                <p className="text-sm text-muted-foreground">La cuenta incluye el nombre y el teléfono de la persona responsable. Podés probar el recorrido con los datos de ejemplo.</p>
                <Link className={`inline-block ${primary}`} href={`/login?next=${encodeURIComponent(bookingPath)}`}>Iniciar sesión de prueba</Link>
            </section>
        </ReservationLayout>
    );
}

export default function ReservationFlow({ hourlyRate, isDemo = false, courts, contact }: {
    hourlyRate: number;
    isDemo?: boolean;
    courts: Court[];
    contact: BookingContact;
}) {
    const [step, setStep] = useState(0);
    const [courtId, setCourtId] = useState('');
    const [date, setDate] = useState('');
    const [slots, setSlots] = useState<Slot[]>([]);
    const [hour, setHour] = useState<number | null>(null);
    const [duration, setDuration] = useState(1);
    const [accepted, setAccepted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [complete, setComplete] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (isDemo) return;
        try {
            const saved = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
            if (typeof saved?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(saved.date) && saved.date >= getVenueDateString()) {
                setDate(saved.date);
            }
        } catch {
            // The draft is optional.
        }
    }, [isDemo]);

    useEffect(() => {
        if (step > 0 || complete) heading.current?.focus();
    }, [step, complete]);

    const court = courts.find(item => item.id === courtId);
    const available = new Set(slots.filter(slot => slot.status === 'AVAILABLE' && !isPastHour(slot.hour, date)).map(slot => slot.hour));
    const durations = hour === null ? [] : Array.from({ length: maxBookingHours }, (_, index) => index + 1)
        .filter(length => Array.from({ length }, (_, offset) => hour + offset).every(value => available.has(value)));
    const displaySlots = slots.map(slot => isPastHour(slot.hour, date) ? { ...slot, status: 'UNAVAILABLE' as const } : slot);

    async function continueFlow() {
        setError('');
        if (step !== 1) {
            setStep(step + 1);
            return;
        }
        setLoading(true);
        try {
            let result: Slot[];
            if (isDemo) {
                result = demoSlots(courtId, date);
            } else {
                const response = await fetch(`/api/availability?${new URLSearchParams({ date, court: courtId })}`);
                if (!response.ok) throw new Error('No pudimos consultar los turnos. Intentá de nuevo.');
                const data: { slots: Slot[] } = await response.json();
                result = data.slots;
            }
            setSlots(result.sort((a, b) => a.hour - b.hour));
            setHour(null);
            setDuration(1);
            setStep(2);
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : 'No pudimos consultar los turnos.');
        } finally {
            setLoading(false);
        }
    }

    async function submit() {
        if (hour === null || !court || !accepted || !durations.includes(duration)) return;
        setLoading(true);
        setError('');
        try {
            if (isDemo) {
                await addDemoBooking({ court: court.id, date, hour, duration, status: 'pending' });
            } else {
                const response = await fetch('/api/reservations/hold', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        type: 'FIELD', dateLocal: date, startHour: hour, duration, acceptedGuidelines: accepted,
                        resources: [{ resource_id: court.id, quantity: 1 }],
                    }),
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error?.message ?? 'No pudimos enviar la solicitud. Intentá de nuevo.');
                localStorage.removeItem(draftKey);
            }
            setComplete(true);
        } catch (failure) {
            setStep(1);
            setAccepted(false);
            setError(failure instanceof Error ? failure.message : 'No pudimos enviar la solicitud.');
        } finally {
            setLoading(false);
        }
    }

    const disabled = loading || [!court, !date, !durations.includes(duration), !accepted || !durations.includes(duration)][step];
    const sectionTitles = ['Elegí la cancha', 'Elegí la fecha', 'Elegí el horario', 'Revisá tu solicitud'];

    return (
        <ReservationLayout isDemo={isDemo}>
            {complete ? (
                <section className="space-y-4 rounded-xl border border-border bg-card p-6 sm:p-8">
                    <CheckCircle2 size={30} className="text-success" aria-hidden="true" />
                    <h2 ref={heading} tabIndex={-1} className="miravalle-display text-3xl">{isDemo ? 'Demostración completada' : 'Solicitud recibida'}</h2>
                    <p className="text-muted-foreground">{isDemo
                        ? 'La solicitud de prueba se guardó en este navegador. Revisala en Mis reservas o desde Administración.'
                        : 'Tu solicitud está en revisión. Consultá su estado en Mis reservas antes de llegar al colegio.'}</p>
                    <PaymentInstructions isDemo={isDemo} />
                    <Link className={`inline-block ${primary}`} href="/dashboard">Ver mis reservas</Link>
                </section>
            ) : (
                <>
                    <ol aria-label="Pasos de la reserva" className="grid grid-cols-4 border-b border-border text-xs font-bold sm:text-sm">
                        {steps.map((label, index) => (
                            <li key={label} aria-current={index === step ? 'step' : undefined}
                                className={`border-b-2 px-1 pb-3 text-center ${index === step ? 'border-primary' : 'border-transparent text-muted-foreground'}`}>
                                {index + 1}. {label}
                            </li>
                        ))}
                    </ol>
                    <section className="space-y-4" aria-labelledby="reservation-step">
                        <h2 ref={heading} tabIndex={-1} id="reservation-step" className="miravalle-display text-3xl">{sectionTitles[step]}</h2>
                        {step === 0 && (
                            <>
                                {courts.length === 0 && <p className="text-muted-foreground">La administración aún no ha configurado las canchas.</p>}
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {courts.map(item => (
                                        <button key={item.id} aria-pressed={item.id === courtId}
                                            onClick={() => setCourtId(item.id)}
                                            className={`flex flex-col gap-3 rounded-lg border p-3 text-left ${item.id === courtId ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:border-primary'}`}>
                                            <span className="font-bold">{item.name}</span>
                                            <CourtPreview court={item} compact />
                                            {item.description && <span className="text-sm">{item.description}</span>}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                        {step > 0 && step < 3 && <p className="text-sm font-semibold text-brand">{court?.name}</p>}
                        {step === 1 && <DatePicker selectedDate={date} onChange={value => {
                            setDate(value);
                            if (!isDemo) localStorage.setItem(draftKey, JSON.stringify({ date: value }));
                        }} />}
                        {step === 2 && (
                            <>
                                <p className="text-sm text-muted-foreground">Hora de Costa Rica. Podés reservar de 1 a 5 horas consecutivas en la misma cancha.</p>
                                {displaySlots.length > 0 && (
                                    <TimePicker slots={displaySlots} selectedHour={hour} duration={duration} validDurations={durations}
                                        onHourChange={value => { setHour(value); setDuration(1); }}
                                        onDurationChange={setDuration} />
                                )}
                                {!available.size && <p className="rounded-md border border-border bg-card p-4">
                                    No hay turnos disponibles para esta cancha en esa fecha. Podés elegir otra fecha o cancha.
                                </p>}
                            </>
                        )}
                        {step === 3 && hour !== null && court && (
                            <div className="space-y-4 rounded-xl border border-border bg-card p-5">
                                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                                    <dt className="text-muted-foreground">Cancha</dt><dd className="font-bold">{court.name}</dd>
                                    <dt className="text-muted-foreground">Fecha</dt><dd className="font-bold">{date}</dd>
                                    <dt className="text-muted-foreground">Turno</dt><dd className="font-bold">{hourLabel(hour)}–{hourLabel(hour + duration)} ({duration} h)</dd>
                                    <dt className="text-muted-foreground">Responsable</dt><dd className="font-bold">{contact.full_name}</dd>
                                    <dt className="text-muted-foreground">Teléfono</dt><dd className="font-bold">{contact.phone}</dd>
                                    <dt className="text-muted-foreground">Tarifa por hora</dt><dd className="font-bold">{formatCurrency(hourlyRate)}</dd>
                                    <dt className="text-muted-foreground">{isDemo ? 'Total de prueba' : 'Total'}</dt><dd className="font-bold">{formatCurrency(hourlyRate * duration)}</dd>
                                </dl>
                                <p className="border-t border-border pt-4 text-sm text-muted-foreground">La solicitud queda en revisión hasta que la administración la apruebe.</p>
                                <PaymentInstructions isDemo={isDemo} />
                                <Link href="/#normas" target="_blank" rel="noopener noreferrer" className="text-sm font-bold underline">Leer las pautas de uso (abre otra pestaña)</Link>
                                <label className="flex items-start gap-2 text-sm font-bold">
                                    <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} className="mt-0.5 size-4 accent-primary" />
                                    Leí y acepto las pautas de uso{isDemo ? ' de esta demostración' : ''}.
                                </label>
                            </div>
                        )}
                    </section>
                    {error && <p role="alert" className="rounded-md border border-danger/30 bg-card p-4 text-sm text-danger">{error}</p>}
                    <div className="flex flex-wrap justify-between gap-3">
                        {step === 0
                            ? <Link href="/" className="rounded-md border border-border px-4 py-3 font-bold">Cancelar</Link>
                            : <button disabled={loading} onClick={() => { setStep(step - 1); setError(''); setAccepted(false); }} className="rounded-md border border-border px-4 py-3 font-bold">Volver</button>}
                        <button disabled={disabled} onClick={step === 3 ? submit : continueFlow} className={primary}>
                            {loading ? 'Procesando…' : step === 3 ? (isDemo ? 'Simular solicitud' : 'Enviar solicitud') : 'Continuar'}
                        </button>
                    </div>
                    {step === 0 && courts.length > 0 && (
                        <Link href="/#creditos-fotos" className="inline-block text-xs text-note underline underline-offset-2 hover:text-foreground">Ver créditos de las fotos</Link>
                    )}
                </>
            )}
        </ReservationLayout>
    );
}
