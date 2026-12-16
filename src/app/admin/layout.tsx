import { createClient } from '@/lib/supabase';
import { redirect } from 'next/navigation';
import getBookingConfig from '@/lib/booking-config';
import AdminShell from '@/components/layout/AdminShell';
import Link from 'next/link';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
    if (!getBookingConfig()) return <AdminShell isDemo>{children}</AdminShell>;

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // Role verification (Page Level)
    // We use a safe check here.
    const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if (!profile || profile.role !== 'ADMIN') {
        return (
            <main className="mx-auto flex min-h-screen flex-col items-center justify-center px-5 pb-20 text-center">
                <h1 className="miravalle-display mb-3 text-3xl">Acceso denegado</h1>
                <p className="text-muted-foreground max-w-md mb-8">
                    Esta área es exclusiva para la administración del colegio.
                </p>
                <Link
                    href="/dashboard"
                    className="rounded-md bg-primary px-5 py-3 font-bold text-primary-foreground"
                >
                    Volver a mis reservas
                </Link>
            </main>
        );
    }

    return <AdminShell isDemo={false}>{children}</AdminShell>;
}
