import { TZ_VENUE, VENUE_OFFSET } from './constants';

const hourMs = 60 * 60 * 1000;
const venueDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ_VENUE, year: 'numeric', month: '2-digit', day: '2-digit',
});

export function toUtcRangeFromLocal(dateLocal: string, startHour: number, durationHours: number) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateLocal)) throw new Error('La fecha no es válida.');

    const hour = String(startHour).padStart(2, '0');
    const start = new Date(`${dateLocal}T${hour}:00:00${VENUE_OFFSET}`);
    if (Number.isNaN(start.getTime()) || venueDate.format(start) !== dateLocal) {
        throw new Error('La fecha no es válida.');
    }

    return {
        startUtc: start.toISOString(),
        endUtc: new Date(start.getTime() + durationHours * hourMs).toISOString(),
    };
}

// End is exclusive, so adjacent days do not overlap.
export function dayBoundsUtc(dateLocal: string) {
    return toUtcRangeFromLocal(dateLocal, 0, 24);
}

export function isPastHour(hour: number, dateLocal: string) {
    return Boolean(dateLocal) && Date.parse(toUtcRangeFromLocal(dateLocal, hour, 1).startUtc) <= Date.now();
}

export function getVenueDateString() {
    return venueDate.format(new Date());
}
