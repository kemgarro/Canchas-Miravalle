import Link from 'next/link';

export default function NotFound() {
    return (
        <main className="mx-auto max-w-3xl space-y-4 px-5 pt-14 pb-24">
            <p className="text-sm font-semibold text-brand">Canchas Miravalle</p>
            <h1 className="miravalle-display text-3xl sm:text-4xl">Página no encontrada</h1>
            <p className="text-muted-foreground">El enlace no está disponible. Podés seguir desde el inicio o consultar tus reservas.</p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link href="/" className="rounded-md bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">Volver al inicio</Link>
                <Link href="/dashboard" className="text-sm font-semibold text-brand hover:underline">Mis reservas</Link>
            </div>
        </main>
    );
}
