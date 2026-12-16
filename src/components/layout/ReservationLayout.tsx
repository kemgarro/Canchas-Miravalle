import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function ReservationLayout({ children, isDemo }: { children: React.ReactNode; isDemo: boolean }) {
    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="border-b border-border bg-background">
                <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <Link href="/" className="text-lg font-extrabold tracking-tight uppercase">
                        Canchas <span className="text-brand">Miravalle</span>
                    </Link>
                    <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold hover:underline">
                        <ArrowLeft size={16} aria-hidden="true" /> Volver al inicio
                    </Link>
                </div>
            </header>
            <main className="mx-auto max-w-3xl space-y-6 px-5 pt-9 pb-24 sm:pt-12">
                <div>
                    <p className="text-sm font-bold text-muted-foreground">Cartago, Costa Rica</p>
                    <h1 className="miravalle-display mt-2 text-4xl sm:text-5xl">Reservá una cancha</h1>
                </div>
                {isDemo && (
                    <p className="text-xs leading-relaxed text-note">
                        Calendario de demostración. Canchas, horarios y tarifa de prueba. No genera reservas reales ni cobra.
                    </p>
                )}
                {children}
            </main>
        </div>
    );
}
