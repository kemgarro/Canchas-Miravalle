import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase';
import { dayBoundsUtc, toUtcRangeFromLocal } from '@/lib/time';
import getBookingConfig from '@/lib/booking-config';
import { hourLabel } from '@/lib/court-schedule';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    if (!getBookingConfig()) return NextResponse.json({ error: 'La agenda real no está habilitada.' }, { status: 503 });
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) return NextResponse.json({ error: 'Iniciá sesión para consultar la agenda.' }, { status: 401 });

    const params = new URL(request.url).searchParams;
    const date = params.get('date') ?? '';
    const court = params.get('court');
    let bounds;
    try {
        bounds = dayBoundsUtc(date);
    } catch {
        return NextResponse.json({ error: 'La fecha no es válida.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const openingQuery = admin.from('court_open_hours').select('resource_id, hour').eq('local_date', date).order('hour');
    const loansQuery = admin.from('reservations')
        .select('start_time, end_time, status, hold_expires_at, reservation_resources!inner(resource_id)')
        .in('status', ['HOLD', 'PAYMENT_PENDING', 'CONFIRMED'])
        .lt('start_time', bounds.endUtc).gt('end_time', bounds.startUtc);
    const courtsQuery = admin.from('resources').select('id, name, type, capacity').eq('type', 'FIELD').order('name');

    const [openings, loans, courts] = await Promise.all([
        court ? openingQuery.eq('resource_id', court) : openingQuery,
        court ? loansQuery.eq('reservation_resources.resource_id', court) : loansQuery,
        court ? courtsQuery.eq('id', court) : courtsQuery,
    ]);
    if (openings.error || loans.error || courts.error) {
        console.error('Error al cargar disponibilidad:', openings.error ?? loans.error ?? courts.error);
        return NextResponse.json({ error: 'No se pudo consultar la agenda.' }, { status: 500 });
    }

    const now = Date.now();
    const bookings = loans.data.filter(booking => booking.status !== 'HOLD' || Date.parse(booking.hold_expires_at ?? '') > now);
    const resources = courts.data.map(resource => ({
        resource_id: resource.id, name: resource.name, type: resource.type, capacity: resource.capacity,
        slots: openings.data.filter(slot => slot.resource_id === resource.id).map(({ hour }) => {
            const { startUtc, endUtc } = toUtcRangeFromLocal(date, hour, 1);
            const overlapping = bookings.filter(booking => booking.start_time && booking.end_time &&
                Date.parse(booking.start_time) < Date.parse(endUtc) && Date.parse(booking.end_time) > Date.parse(startUtc) &&
                booking.reservation_resources.some(link => link.resource_id === resource.id));
            const status = overlapping.some(booking => booking.status === 'CONFIRMED') ? 'CONFIRMED' : overlapping.length ? 'HOLD' : 'AVAILABLE';
            return { hour, time: hourLabel(hour), status };
        }),
    }));
    if (court && !resources.length) return NextResponse.json({ error: 'No se encontró la cancha.' }, { status: 404 });

    return NextResponse.json(court ? { date, slots: resources[0].slots } : { date, resources }, {
        headers: { 'Cache-Control': 'no-store' },
    });
}
