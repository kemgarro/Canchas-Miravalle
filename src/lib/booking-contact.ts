export type BookingContact = { full_name: string; phone: string };

export const bookingPath = '/reservations/new';
export const contactPath = '/account/contact';

export function parseBookingContact(name: unknown, phone: unknown): BookingContact | null {
    if (typeof name !== 'string' || typeof phone !== 'string') return null;
    const full_name = name.trim();
    const input = phone.trim();
    if (!full_name || full_name.length > 100 || !/^\+?[0-9 ()-]+$/.test(input)) return null;
    const digits = input.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) return null;
    return { full_name, phone: input.startsWith('+') ? `+${digits}` : digits };
}

export function bookingReturnPath(value: unknown) {
    return value === bookingPath ? bookingPath : null;
}
