import { createClient } from '@/lib/supabase';
import { redirect } from 'next/navigation';
import ReservationFlow, { DemoBookingEntry } from '@/components/reservation/ReservationFlow';
import getBookingConfig from '@/lib/booking-config';
import { bookingPath, contactPath, parseBookingContact } from '@/lib/booking-contact';

export default async function NewReservationPage() {
    const config = getBookingConfig();
    if (!config) return <DemoBookingEntry />;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect(`/login?next=${encodeURIComponent(bookingPath)}`);
    }

    const [{ data: profile, error: profileError }, { data: courts, error: courtsError }] = await Promise.all([
        supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle(),
        supabase.from('resources').select('id, name').eq('type', 'FIELD').order('name'),
    ]);
    if (profileError || courtsError) throw new Error('No se pudo cargar la configuración de reservas.');
    const contact = parseBookingContact(profile?.full_name, profile?.phone);
    if (!contact) redirect(`${contactPath}?next=${encodeURIComponent(bookingPath)}`);

    return <ReservationFlow hourlyRate={config.hourlyRate} courts={courts ?? []} contact={contact} />;
}
