import { NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase';
import getBookingConfig from '@/lib/booking-config';
import { maxBookingHours } from '@/lib/miravalle';
import { hoursInRange } from '@/lib/court-schedule';
import { isPastHour } from '@/lib/time';

const errors: Record<string, [status: number, message: string]> = {
    NOT_AVAILABLE: [409, 'El rango ya no está habilitado o se ocupó. Revisá de nuevo los horarios.'],
    ACTIVE_HOLD_EXISTS: [409, 'Ya tenés una solicitud en revisión. Consultá Mis reservas antes de crear otra.'],
    CONTACT_REQUIRED: [422, 'Completá tu nombre y teléfono desde las opciones de tu cuenta antes de reservar.'],
    INVALID_HOURS: [400, 'Elegí un rango futuro de 1 a 5 horas dentro del mismo día.'],
    INVALID_COURT: [400, 'Elegí una cancha válida.'],
};

function fail(code: string, status: number, message: string) {
    return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
    const config = getBookingConfig();
    if (!config) return fail('DISABLED', 503, 'La recepción de solicitudes no está habilitada.');

    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) return fail('UNAUTHORIZED', 401, 'Iniciá sesión para reservar.');
    const body = await request.json().catch(() => null);
    const court = body?.resources?.[0];
    if (body?.type !== 'FIELD' || body.acceptedGuidelines !== true ||
        !Array.isArray(body.resources) || body.resources.length !== 1 ||
        typeof court?.resource_id !== 'string' || court.quantity !== 1) {
        return fail('INVALID_REQUEST', 400, 'Elegí una cancha y aceptá las pautas de uso.');
    }
    const { dateLocal, startHour, duration } = body;
    if (typeof dateLocal !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateLocal) ||
        !Number.isInteger(duration) || duration < 1 || duration > maxBookingHours ||
        hoursInRange(startHour, startHour + duration).length !== duration) {
        return fail('INVALID_HOURS', ...errors.INVALID_HOURS);
    }
    try {
        if (isPastHour(startHour, dateLocal)) return fail('INVALID_HOURS', ...errors.INVALID_HOURS);
    } catch {
        return fail('INVALID_HOURS', ...errors.INVALID_HOURS);
    }

    const { data, error } = await createAdminClient().rpc('miravalle_request_court', {
        p_user: user.id, p_court: court.resource_id, p_date: dateLocal, p_start: startHour, p_duration: duration,
        p_hourly_rate: config.hourlyRate,
        p_note: typeof body.customer_note === 'string' ? body.customer_note.trim().replace(/[<>"']/g, '').slice(0, 500) : '',
    });
    if (error) {
        const known = errors[error.message];
        if (known) return fail(error.message, ...known);
        console.error('Error al reservar:', error);
        return fail('INTERNAL_ERROR', 500, 'No se pudo enviar la solicitud.');
    }

    return NextResponse.json({ reservation: { ...data, resources: [court] } }, { status: 201 });
}
