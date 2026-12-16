import { NextResponse } from 'next/server';
import { createClient, createAdminClient } from '@/lib/supabase';
import { dayBoundsUtc } from '@/lib/time';
import getBookingConfig from '@/lib/booking-config';
import { hoursInRange } from '@/lib/court-schedule';

export const dynamic = 'force-dynamic';

async function checkAdmin() {
    if (!getBookingConfig()) return NextResponse.json({ error: 'La agenda real no está habilitada.' }, { status: 503 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Iniciá sesión.' }, { status: 401 });
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'ADMIN') return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    return null;
}

export async function GET(request: Request) {
    try {
        const rejection = await checkAdmin();
        if (rejection) return rejection;
        const adminSupabase = createAdminClient();
        const { searchParams } = new URL(request.url);
        const dateStr = searchParams.get('date');

        if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            return NextResponse.json({ error: 'Invalid date format (YYYY-MM-DD)' }, { status: 400 });
        }

        let bounds;
        try {
            bounds = dayBoundsUtc(dateStr);
        } catch {
            return NextResponse.json({ error: 'La fecha no es válida.' }, { status: 400 });
        }

        const { startUtc, endUtc } = bounds;

        // 5. Fetch Data (Parallel)
        // We use adminSupabase for reservations to ensure we see EVERYTHING regardless of RLS policies for simple users
        const [resourcesRes, reservationsRes, openingsRes] = await Promise.all([
            adminSupabase
                .from('resources')
                .select('id, name, type')
                .eq('type', 'FIELD')
                .order('name'),
            adminSupabase
                .from('reservations')
                .select(`
                    id, start_time, end_time, status, hold_expires_at, type, customer_note,
                    reservation_resources!inner(resource_id)
                `)
                .in('status', ['HOLD', 'PAYMENT_PENDING', 'CONFIRMED'])
                .lt('start_time', endUtc)
                .gt('end_time', startUtc),
            adminSupabase.from('court_open_hours').select('resource_id, hour').eq('local_date', dateStr),
        ]);

        if (resourcesRes.error) throw resourcesRes.error;
        if (reservationsRes.error) throw reservationsRes.error;
        if (openingsRes.error) throw openingsRes.error;

        const now = new Date();

        // 6. Map Data to Minimal Format
        const reservations = reservationsRes.data
            .filter(r => {
                if (r.status === 'HOLD') {
                    if (!r.hold_expires_at) return false;
                    if (new Date(r.hold_expires_at) <= now) return false;
                }
                return true;
            })
            .map(r => ({
                id: r.id,
                start: r.start_time,
                end: r.end_time,
                status: r.status,
                expiresAt: r.hold_expires_at,
                isSchoolBlock: r.type === 'EVENT' && r.customer_note?.startsWith('ADMIN BLOCK:') === true,
                resourceIds: r.reservation_resources.map(link => link.resource_id)
            }));

        return NextResponse.json({
            date: dateStr,
            published: openingsRes.data.map(slot => ({ court: slot.resource_id, hour: slot.hour })),
            resources: resourcesRes.data,
            reservations
        }, { headers: { 'Cache-Control': 'no-store' } });

    } catch (err) {
        console.error('Calendar API Error:', err);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}

export async function PUT(request: Request) {
    const rejection = await checkAdmin();
    if (rejection) return rejection;
    const body = await request.json().catch(() => null);
    if (typeof body?.date !== 'string' || typeof body.court !== 'string' || typeof body.enabled !== 'boolean' ||
        !hoursInRange(body.start, body.end).length) {
        return NextResponse.json({ error: 'Elegí una cancha y un rango válido.' }, { status: 400 });
    }
    try {
        dayBoundsUtc(body.date);
    } catch {
        return NextResponse.json({ error: 'La fecha no es válida.' }, { status: 400 });
    }
    const { error } = await createAdminClient().rpc('miravalle_change_open_hours', {
        p_court: body.court, p_date: body.date, p_start: body.start, p_end: body.end, p_enabled: body.enabled,
    });
    if (error?.message === 'ACTIVE_RESERVATIONS') {
        return NextResponse.json({ error: 'El rango tiene reservas activas. Resolvelas antes de retirar el horario.' }, { status: 409 });
    }
    if (error?.code === '22023') return NextResponse.json({ error: 'Elegí una cancha y un rango futuro.' }, { status: 400 });
    if (error) {
        console.error('Error al publicar el horario:', error);
        return NextResponse.json({ error: 'No se pudo actualizar el horario.' }, { status: 500 });
    }
    return new NextResponse(null, { status: 204 });
}
