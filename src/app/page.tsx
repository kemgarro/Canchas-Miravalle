import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ExternalLink } from 'lucide-react';
import getBookingConfig from '@/lib/booking-config';
import { demoCourts, demoHourlyRate, schoolUrl, useGuidelines, venueName } from '@/lib/miravalle';
import { createClient } from '@/lib/supabase';
import PaymentInstructions from '@/components/reservation/PaymentInstructions';
import CourtPreview, { CourtPhotoCredits } from '@/components/reservation/CourtPreview';

const galleryUrl = `${schoolUrl}sobre-nosotros/nuestras-instalaciones/`;
const steps = [
    ['Consultá el calendario', 'Elegí una fecha para ver los turnos habilitados.'],
    ['Elegí tu cancha', 'Seleccioná la hora, la duración y una cancha disponible.'],
    ['Solicitá la reserva', 'Revisá los datos y esperá la confirmación de la administración.'],
];

export default async function Home() {
    const config = getBookingConfig();
    const isDemo = !config;
    const supabase = isDemo ? null : await createClient();
    const [auth, resources] = supabase ? await Promise.all([
        supabase.auth.getUser(),
        supabase.from('resources').select('id, name').eq('type', 'FIELD').order('name'),
    ]) : [null, null];
    const user = auth?.data.user;
    const courts: { id: string; name: string; description?: string }[] = isDemo ? demoCourts : resources?.data ?? [];

    return (
        <div className="min-h-screen bg-background text-foreground selection:bg-primary/30">
            <header className="border-t-4 border-t-accent border-b border-b-border bg-card">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-5 sm:px-8">
                    <Link href="/" className="text-lg font-extrabold tracking-tight uppercase">
                        Canchas <span className="text-brand">Miravalle</span>
                    </Link>
                    <nav aria-label="Navegación principal" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground sm:gap-x-7">
                        <a className="hover:text-foreground" href="#normas">Normas y pagos</a>
                        {(isDemo || user) && <Link className="hover:text-foreground" href="/dashboard">Mis reservas</Link>}
                        {!user && <Link className="hover:text-foreground" href="/login">Iniciar sesión</Link>}
                        {isDemo && <Link className="font-semibold text-brand underline-offset-4 hover:underline" href="/admin">Administración demo</Link>}
                    </nav>
                </div>
            </header>

            <main>
                <section aria-labelledby="titulo" className="mx-auto grid max-w-7xl items-center gap-8 px-6 pt-10 pb-12 sm:px-8 sm:pt-14 sm:pb-16 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:py-16">
                    <div>
                        <p className="mb-4 text-sm font-medium text-muted-foreground">Colegio Miravalle · Cartago, Costa Rica</p>
                        <h1 id="titulo" className="miravalle-display text-[clamp(2.5rem,7vw,5rem)]">
                            Reservá <br className="hidden sm:block" />tu cancha
                        </h1>
                        <p className="mt-5 max-w-[42ch] border-l-2 border-accent pl-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
                            Consultá los turnos y solicitá una reserva en línea. Las actividades del colegio tienen prioridad.
                        </p>
                        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                            <Link href="/reservations/new" className="inline-flex min-h-12 items-center gap-3 rounded-sm bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85">
                                {isDemo ? 'Probar el calendario' : 'Consultar disponibilidad'} <ArrowRight size={17} aria-hidden="true" />
                            </Link>
                            <a href="#normas" className="py-2 text-sm font-semibold text-foreground underline decoration-brand/45 underline-offset-4 hover:decoration-brand">
                                Normas y pagos
                            </a>
                        </div>
                    </div>

                    <figure className="min-w-0">
                        <div className="relative aspect-[5/4] overflow-hidden rounded-md bg-section sm:aspect-[4/3]">
                            <Image
                                src="/miravalle/cancha-vista-aerea.webp"
                                alt="Vista aérea de la cancha de fútbol y los edificios del Colegio Miravalle"
                                fill
                                preload
                                sizes="(min-width: 1280px) 610px, (min-width: 1024px) 52vw, 100vw"
                                className="object-cover object-[58%_55%]"
                            />
                        </div>
                        <figcaption className="mt-3 text-xs text-muted-foreground">Cancha del Colegio Miravalle</figcaption>
                    </figure>
                </section>

                {courts.length > 0 && (
                    <section aria-labelledby="canchas" className="mx-auto max-w-7xl scroll-mt-6 px-6 py-10 sm:px-8 lg:py-12">
                        <h2 id="canchas" className="miravalle-display text-3xl sm:text-4xl">Canchas</h2>
                        <ul className="mt-5 grid gap-x-8 gap-y-4 sm:grid-cols-3">
                            {courts.map(court => (
                                <li key={court.id} className="space-y-3 border-t border-border pt-4">
                                    <h3 className="font-bold">{court.name}</h3>
                                    <CourtPreview court={court} />
                                    {court.description && <p className="text-sm leading-relaxed text-muted-foreground">{court.description}</p>}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                <section id="como-funciona" className="scroll-mt-6 border-y border-border bg-section">
                    <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8 lg:py-12">
                        <h2 className="miravalle-display text-3xl sm:text-4xl">Cómo funciona</h2>
                        <ol className="mt-6 grid gap-5 md:grid-cols-3 md:gap-8">
                            {steps.map(([title, description], index) => (
                                <li key={title} className="flex gap-4 border-t border-border pt-4">
                                    <span aria-hidden="true" className="text-sm font-semibold text-brand tabular-nums">{`0${index + 1}`}</span>
                                    <div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p></div>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section id="normas" className="mx-auto grid max-w-7xl scroll-mt-6 gap-8 px-6 py-12 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:gap-14 lg:py-16">
                    <div className="min-w-0">
                        <h2 className="miravalle-display text-3xl sm:text-4xl">Antes de llegar al colegio</h2>
                        <p className="mt-4 max-w-[48ch] text-sm leading-relaxed text-muted-foreground">
                            Revisá las pautas de ingreso y uso antes de solicitar un turno.
                        </p>
                    </div>
                    <div className="space-y-4">
                        <ol className="divide-y divide-border border-y border-border">
                            {useGuidelines.map(({ title, text }, index) => (
                                <li key={title} className="grid grid-cols-[1.5rem_1fr] items-baseline py-4">
                                    <span aria-hidden="true" className="text-sm font-semibold text-brand">{index + 1}.</span>
                                    <div>
                                        <h3 className="font-semibold">{title}</h3>
                                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                        <PaymentInstructions isDemo={isDemo} hourlyRate={config?.hourlyRate ?? demoHourlyRate} showDemoNotice={false} />
                    </div>
                </section>
            </main>

            <footer className="border-t border-border bg-section text-muted-foreground">
                <div className="mx-auto max-w-7xl space-y-5 px-6 pt-7 pb-20 sm:px-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                        <p><strong className="font-semibold text-foreground">{venueName}</strong> · Colegio Miravalle</p>
                        <a href={schoolUrl} className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-foreground">Sitio institucional <ExternalLink size={14} aria-hidden="true" /></a>
                    </div>
                    <div className="space-y-4 border-t border-border pt-4 text-xs leading-relaxed text-note">
                        {isDemo ? (
                            <p>Demostración sin reservas reales ni cobros. Las canchas, las pautas y la tarifa de prueba quedan sujetas a confirmación del colegio.</p>
                        ) : (
                            <p>La disponibilidad depende de los turnos que habilite la administración.</p>
                        )}
                        <CourtPhotoCredits courts={courts} galleryUrl={galleryUrl} />
                    </div>
                </div>
            </footer>
        </div>
    );
}
