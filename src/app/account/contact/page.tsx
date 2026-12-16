import { redirect } from 'next/navigation';
import AccountForm from '@/components/layout/AccountForm';
import { bookingReturnPath } from '@/lib/booking-contact';
import getBookingConfig from '@/lib/booking-config';
import { createClient } from '@/lib/supabase';

export default async function BookingContactPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    const next = bookingReturnPath((await searchParams).next);
    if (!getBookingConfig()) redirect('/login');
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect(next ? `/login?next=${encodeURIComponent(next)}` : '/login');

    const { data } = await supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle();
    return <AccountForm mode="contact" isDemo={false} next={next}
        initialContact={{ full_name: data?.full_name ?? '', phone: data?.phone ?? '' }} />;
}
