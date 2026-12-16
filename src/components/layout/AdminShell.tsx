'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signout } from '@/app/auth/actions';

const links = [
    { label: 'Resumen', href: '/admin' },
    { label: 'Calendario', href: '/admin/calendar' },
    { label: 'Reservas', href: '/admin/reservations' },
    { label: 'Pendientes', href: '/admin/pending' },
];

export default function AdminShell({ children, isDemo }: { children: React.ReactNode; isDemo: boolean }) {
    const pathname = usePathname();
    return (
        <div className="min-h-screen bg-background">
            <header className="border-t-4 border-t-accent border-b border-b-border bg-card">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
                    <Link href="/" className="text-lg font-extrabold tracking-tight uppercase">Canchas <span className="text-brand">Miravalle</span></Link>
                    <div className="flex items-center gap-4 text-sm font-semibold text-brand">
                        <Link href="/dashboard" className="hover:underline">{isDemo ? 'Ver como usuario' : 'Mis reservas'}</Link>
                        {!isDemo && <form action={signout}><button className="hover:underline">Cerrar sesión</button></form>}
                    </div>
                </div>
            </header>
            <div className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
                <aside className="border-b border-border py-4 lg:border-r lg:border-b-0 lg:py-8 lg:pr-5">
                    <nav aria-label="Administración" className="flex flex-wrap gap-2 lg:flex-col">
                        {links.map(({ label, href }) => (
                            <Link aria-current={pathname === href ? 'page' : undefined} key={href} href={href}
                                className={`rounded-md px-3 py-2 text-sm font-semibold ${pathname === href ? 'bg-secondary text-brand' : 'text-muted-foreground hover:bg-card hover:text-foreground'}`}>
                                {label}
                            </Link>
                        ))}
                    </nav>
                </aside>
                <main className="min-w-0 pt-6 lg:py-8">
                    {isDemo && <p className="mb-5 text-xs leading-relaxed text-note">
                        Las solicitudes, los bloqueos y los pagos simulados solo se guardan en este navegador.
                    </p>}
                    {children}
                </main>
            </div>
        </div>
    );
}
