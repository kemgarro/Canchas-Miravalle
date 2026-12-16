import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase';
import getBookingConfig from '@/lib/booking-config';

export async function POST(request: Request) {
    if (!getBookingConfig()) return NextResponse.json({ error: 'La agenda real no está habilitada.' }, { status: 503 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Iniciá sesión.' }, { status: 401 });
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (profile?.role !== 'ADMIN') return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });

    const body = await request.json().catch(() => null);
    const { start, end, resources, note } = body ?? {};
    if (typeof start !== 'string' || typeof end !== 'string' || !Number.isFinite(Date.parse(start)) ||
        !Number.isFinite(Date.parse(end)) || Date.parse(end) <= Date.parse(start) ||
        !Array.isArray(resources) || !resources.length ||
        resources.some(resource => typeof resource?.resource_id !== 'string' || resource.quantity !== 1)) {
        return NextResponse.json({ error: 'Elegí una cancha y un rango de fechas válido.' }, { status: 400 });
    }

    const { data, error } = await createAdminClient().rpc('miravalle_school_block', {
        p_user: user.id, p_courts: resources.map(resource => resource.resource_id), p_start: start, p_end: end,
        p_note: typeof note === 'string' ? note.slice(0, 200) : '',
    });
    if (error?.message === 'NOT_AVAILABLE') {
        return NextResponse.json({ error: 'El turno ya está ocupado o bloqueado.' }, { status: 409 });
    }
    if (error?.code === '22023') return NextResponse.json({ error: 'El rango o la cancha no son válidos.' }, { status: 400 });
    if (error) {
        console.error('Error al guardar el bloqueo:', error);
        return NextResponse.json({ error: 'No se pudo crear el bloqueo.' }, { status: 500 });
    }
    return NextResponse.json({ block: data }, { status: 201 });
}
