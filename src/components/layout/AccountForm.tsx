'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { login, resetPassword, saveBookingContact, signup, updatePassword } from '@/app/auth/actions';
import { createClient } from '@/lib/supabase-client';
import { mapAuthError } from '@/lib/auth-errors';
import { bookingReturnPath, parseBookingContact, type BookingContact } from '@/lib/booking-contact';
import { signInToDemo } from '@/lib/demo-bookings';

type Mode = 'login' | 'register' | 'recover' | 'update' | 'contact';
const labels: Record<Mode, [title: string, action: string]> = {
    login: ['Iniciar sesión', 'Entrar'],
    register: ['Crear una cuenta', 'Crear cuenta'],
    recover: ['Recuperar acceso', 'Enviar enlace'],
    update: ['Nueva contraseña', 'Guardar contraseña'],
    contact: ['Datos para reservar', 'Guardar datos'],
};
const actions = { login, register: signup, recover: resetPassword, update: updatePassword, contact: saveBookingContact };
const inputClass = 'mt-1.5 block w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground';

export default function AccountForm({ mode, isDemo, next, initialContact }: {
    mode: Mode;
    isDemo: boolean;
    next?: string | null;
    initialContact?: Partial<BookingContact>;
}) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [complete, setComplete] = useState(false);
    const [error, setError] = useState('');
    const [title, label] = labels[mode];
    const usesOAuth = mode === 'login' || mode === 'register';
    const needsConfirmation = mode === 'register' || mode === 'update';
    const needsContact = mode === 'register' || mode === 'contact';
    const returnPath = bookingReturnPath(next);
    const accountSuffix = returnPath ? `?next=${encodeURIComponent(returnPath)}` : '';

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (loading) return;
        setError('');

        if (isDemo) {
            if (mode === 'login' || mode === 'register') {
                signInToDemo();
                router.push(returnPath ?? '/dashboard');
            }
            else setComplete(true);
            return;
        }

        const data = new FormData(event.currentTarget);
        if (returnPath) data.set('next', returnPath);
        if (needsContact && !parseBookingContact(data.get('full_name'), data.get('phone'))) {
            setError('Ingresá un nombre y un teléfono válido de 8 a 15 dígitos.');
            return;
        }
        if (needsConfirmation && data.get('password') !== data.get('confirmPassword')) {
            setError('Las contraseñas no coinciden.');
            return;
        }
        setLoading(true);
        try {
            const result = await actions[mode](data);
            if (result && 'error' in result && result.error) setError(mapAuthError(result.error).message);
            else setComplete(true);
        } catch (failure) {
            setError(mapAuthError(failure).message);
        } finally {
            setLoading(false);
        }
    }

    async function signInWithGoogle() {
        setError('');
        setLoading(true);
        try {
            const { error: failure } = await createClient().auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnPath ?? '/')}` },
            });
            if (failure) throw failure;
        } catch (failure) {
            setError(mapAuthError(failure).message);
            setLoading(false);
        }
    }

    return (
        <main className="mx-auto max-w-lg px-5 pt-8 pb-24 sm:pt-14">
            <Link href="/" className="text-sm font-semibold text-brand hover:underline">Volver a Canchas Miravalle</Link>
            <div className="mt-5 space-y-5 rounded-lg border border-border border-t-4 border-t-accent bg-card p-5 sm:p-8">
                <h1 className="miravalle-display text-3xl">{title}</h1>
                {mode === 'contact' && <p className="text-sm text-muted-foreground">La administración necesita el nombre y teléfono de la persona responsable para coordinar la reserva.</p>}
                {isDemo && <p className="text-xs leading-relaxed text-note">Vista de demostración. Los campos son de ejemplo; no se guardan credenciales ni se envían correos.</p>}
                {complete ? (
                    <div className="space-y-3 text-sm" role="status">
                        <p>{mode === 'recover'
                            ? (isDemo ? 'Enlace simulado. Así continuarías al elegir una nueva contraseña.' : 'Si el correo está registrado, vas a recibir un enlace para recuperar el acceso.')
                            : mode === 'register' ? 'Revisá tu correo para confirmar la cuenta antes de iniciar sesión.'
                                : 'Contraseña guardada en la simulación.'}</p>
                        <Link className="font-semibold text-brand underline" href={isDemo && mode === 'recover' ? '/update-password' : `/login${accountSuffix}`}>
                            {isDemo && mode === 'recover' ? 'Ver la pantalla de nueva contraseña' : 'Volver a iniciar sesión'}
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={submit} className="space-y-4">
                        {needsContact && <>
                            <label className="block text-sm font-semibold">Nombre completo
                                <input name="full_name" className={inputClass} autoComplete={isDemo ? 'off' : 'name'} required maxLength={100}
                                    readOnly={isDemo} defaultValue={isDemo ? 'Persona de demostración' : initialContact?.full_name} />
                            </label>
                            <label className="block text-sm font-semibold">Número de teléfono
                                <input name="phone" type="tel" className={inputClass} autoComplete={isDemo ? 'off' : 'tel'} required maxLength={25}
                                    readOnly={isDemo} defaultValue={isDemo ? '0000-0000' : initialContact?.phone} />
                            </label>
                        </>}
                        {mode !== 'update' && mode !== 'contact' && <label className="block text-sm font-semibold">Correo electrónico
                            <input name="email" type="email" className={inputClass} autoComplete={isDemo ? 'off' : 'email'} required readOnly={isDemo} defaultValue={isDemo ? 'demo@example.test' : undefined} />
                        </label>}
                        {mode !== 'recover' && mode !== 'contact' && <label className="block text-sm font-semibold">{mode === 'update' ? 'Nueva contraseña' : 'Contraseña'}
                            <input name="password" type="password" className={inputClass} autoComplete={mode === 'login' && !isDemo ? 'current-password' : 'new-password'}
                                required minLength={needsConfirmation ? 6 : undefined} readOnly={isDemo} defaultValue={isDemo ? 'miravalle-demo' : undefined} />
                        </label>}
                        {needsConfirmation && <label className="block text-sm font-semibold">Confirmar contraseña
                            <input name="confirmPassword" type="password" className={inputClass} autoComplete="new-password"
                                required minLength={6} readOnly={isDemo} defaultValue={isDemo ? 'miravalle-demo' : undefined} />
                        </label>}
                        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                        <button type="submit" disabled={loading} className="w-full rounded-md bg-primary px-4 py-3 font-bold text-primary-foreground disabled:opacity-50">
                            {loading ? 'Procesando…' : isDemo ? `Simular: ${label.toLowerCase()}` : label}
                        </button>
                        {usesOAuth && !isDemo && <button type="button" disabled={loading} onClick={signInWithGoogle}
                            className="w-full rounded-md border border-border px-4 py-3 text-sm font-semibold hover:bg-secondary disabled:opacity-50">Continuar con Google</button>}
                    </form>
                )}
                {!complete && mode !== 'contact' && (
                    <nav aria-label="Opciones de cuenta" className="flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-brand">
                        {mode !== 'login' && <Link href={`/login${accountSuffix}`} className="hover:underline">Iniciar sesión</Link>}
                        {mode !== 'register' && <Link href={`/register${accountSuffix}`} className="hover:underline">Crear cuenta</Link>}
                        {mode === 'login' && <Link href="/forgot-password" className="hover:underline">Olvidé mi contraseña</Link>}
                    </nav>
                )}
            </div>
        </main>
    );
}
