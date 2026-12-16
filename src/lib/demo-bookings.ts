import { demoCourts, demoHourlyRate, maxBookingHours } from './miravalle';
import { isPastHour } from './time';
import { hoursInRange, type CourtHour, type ScheduleChange } from './court-schedule';
import { parseBookingContact, type BookingContact } from './booking-contact';

export type DemoBooking = {
    id: string;
    court: string;
    date: string;
    hour: number;
    duration: number;
    status: 'pending' | 'confirmed' | 'cancelled' | 'blocked';
    payment?: 'SINPE Móvil' | 'Efectivo';
    contact?: BookingContact;
};

type DemoState = { bookings: DemoBooking[]; openings: (CourtHour & { date: string })[] };

export const demoStatusLabels: Record<DemoBooking['status'], string> = {
    pending: 'En revisión', confirmed: 'Confirmada', cancelled: 'Cancelada', blocked: 'Bloqueo escolar',
};

const storageKey = 'miravalle-demo-bookings';
const contactKey = 'miravalle-demo-contact';
const changeEvent = 'miravalle-demo-change';

export function demoSnapshot() {
    return localStorage.getItem(storageKey) ?? '[]';
}

export function readDemoState(snapshot = demoSnapshot()): DemoState {
    const state = JSON.parse(snapshot) as DemoState | DemoBooking[];
    return Array.isArray(state) ? { bookings: state, openings: [] } : state;
}

export function demoContactSnapshot() {
    return sessionStorage.getItem(contactKey) ?? '';
}

export function signInToDemo() {
    sessionStorage.setItem(contactKey, JSON.stringify({ full_name: 'Persona de demostración', phone: '00000000' }));
    window.dispatchEvent(new Event(changeEvent));
}

export function subscribeToDemo(listener: () => void) {
    window.addEventListener(changeEvent, listener);
    window.addEventListener('storage', listener);
    return () => {
        window.removeEventListener(changeEvent, listener);
        window.removeEventListener('storage', listener);
    };
}

export function demoBookingAt(bookings: DemoBooking[], court: string, date: string, hour: number) {
    return bookings.find(item => item.status !== 'cancelled' && item.court === court && item.date === date &&
        item.hour <= hour && item.hour + item.duration > hour);
}

async function changeDemoState(change: (state: DemoState) => void) {
    const update = () => {
        const state = readDemoState();
        change(state);
        localStorage.setItem(storageKey, JSON.stringify(state));
        window.dispatchEvent(new Event(changeEvent));
    };
    if (navigator.locks) await navigator.locks.request(storageKey, update);
    else update();
}

export function addDemoBooking(input: Omit<DemoBooking, 'id' | 'payment'>) {
    const hours = hoursInRange(input.hour, input.hour + input.duration);
    return changeDemoState(state => {
        const needsContact = input.status === 'pending';
        const contact = needsContact ? JSON.parse(demoContactSnapshot() || 'null') as BookingContact | null : null;
        if (needsContact && !parseBookingContact(contact?.full_name, contact?.phone)) {
            throw new Error('Iniciá sesión con la cuenta de demostración para solicitar una cancha.');
        }
        const open = state.openings.filter(slot => slot.date === input.date && slot.court === input.court);
        if (!demoCourts.some(court => court.id === input.court) || !hours.length ||
            (needsContact && hours.length > maxBookingHours) ||
            hours.some(hour => (needsContact && !open.some(slot => slot.hour === hour)) || isPastHour(hour, input.date) ||
                demoBookingAt(state.bookings, input.court, input.date, hour))) {
            throw new Error('Ese turno no está disponible. Elegí otro horario.');
        }
        const id = crypto.getRandomValues(new Uint32Array(4)).join('-');
        state.bookings.push({ ...input, id, contact: contact ?? undefined });
    });
}

export function updateDemoBooking(id: string, changes: Partial<Pick<DemoBooking, 'status' | 'payment'>>) {
    return changeDemoState(state => {
        state.bookings = state.bookings.flatMap(item => {
            if (item.id !== id || item.status === 'cancelled') return [item];
            if (item.status === 'blocked' && changes.status === 'cancelled') return [];
            return [{ ...item, ...changes }];
        });
    });
}

export function changeDemoSchedule(date: string, { court, start, end, enabled }: ScheduleChange) {
    return changeDemoState(state => {
        const hours = hoursInRange(start, end);
        if (!demoCourts.some(item => item.id === court) || !hours.length || isPastHour(start, date)) {
            throw new Error('Elegí una cancha y un rango futuro. La hora de fin debe ir después de la de inicio.');
        }
        const matches = (slot: DemoState['openings'][number]) => slot.court === court && slot.date === date && hours.includes(slot.hour);
        if (!enabled && hours.some(hour => {
            const booking = demoBookingAt(state.bookings, court, date, hour);
            return booking && booking.status !== 'blocked';
        })) {
            throw new Error('El rango tiene reservas activas. Resolvelas antes de retirar el horario.');
        }
        state.openings = state.openings.filter(slot => !matches(slot));
        if (enabled) state.openings.push(...hours.map(hour => ({ court, date, hour })));
    });
}

export function demoBookingTotal(booking: DemoBooking) {
    return booking.duration * demoHourlyRate;
}
