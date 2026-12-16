import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';
import { dayBoundsUtc } from '@/lib/time';

// GET /api/admin/reservations
export async function GET(request: Request) {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Admin Check
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    if (!profile || profile.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    let query = supabase.from('reservations').select('*, reservation_resources(*), profiles(email)');

    if (date) {
        try {
            const { startUtc, endUtc } = dayBoundsUtc(date);
            query = query.gte('start_time', startUtc).lt('start_time', endUtc);
        } catch {
            return NextResponse.json({ error: 'La fecha no es válida.' }, { status: 400 });
        }
    }

    query = query.order('start_time', { ascending: true });

    const { data: reservations, error } = await query;

    if (error) {
        return NextResponse.json({ error: 'DB Error' }, { status: 500 });
    }

    return NextResponse.json({ reservations });
}
