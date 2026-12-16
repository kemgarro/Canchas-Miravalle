'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createAdminClient, createClient } from '@/lib/supabase'
import getBookingConfig from '@/lib/booking-config'
import { bookingReturnPath, parseBookingContact } from '@/lib/booking-contact'

export async function login(formData: FormData) {
    if (!getBookingConfig()) return { error: 'La autenticación real no está habilitada.' }
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    redirect(bookingReturnPath(formData.get('next')) ?? '/')
}

export async function signup(formData: FormData) {
    if (!getBookingConfig()) return { error: 'La autenticación real no está habilitada.' }
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const contact = parseBookingContact(formData.get('full_name'), formData.get('phone'))
    if (!contact) return { error: 'Ingresá un nombre y un número de teléfono válido.' }
    const next = bookingReturnPath(formData.get('next')) ?? '/'
    const callback = new URL('/auth/callback', process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')
    callback.searchParams.set('next', next)

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: contact,
            emailRedirectTo: callback.toString(),
        },
    })

    if (error) {
        return { error: error.message }
    }

    if (!data.session) return { success: true }
    revalidatePath('/', 'layout')
    redirect(next)
}

export async function saveBookingContact(formData: FormData) {
    if (!getBookingConfig()) return { error: 'La edición del perfil real no está habilitada.' }
    const contact = parseBookingContact(formData.get('full_name'), formData.get('phone'))
    if (!contact) return { error: 'Ingresá un nombre y un número de teléfono válido.' }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'La sesión expiró. Iniciá sesión de nuevo.' }

    const { error } = await createAdminClient().from('profiles').upsert({ id: user.id, email: user.email, ...contact })
    if (error) return { error: 'No se pudieron guardar tus datos de contacto.' }

    revalidatePath('/', 'layout')
    redirect(bookingReturnPath(formData.get('next')) ?? '/dashboard')
}

export async function resetPassword(formData: FormData) {
    if (!getBookingConfig()) return { error: 'La autenticación real no está habilitada.' }
    const supabase = await createClient()

    const email = formData.get('email') as string

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/auth/callback?next=/update-password`,
    })

    if (error) {
        return { error: error.message }
    }

    return { success: true }
}

export async function updatePassword(formData: FormData) {
    if (!getBookingConfig()) return { error: 'La autenticación real no está habilitada.' }
    const supabase = await createClient()

    const password = formData.get('password') as string
    const confirmPassword = formData.get('confirmPassword') as string

    if (!password || !confirmPassword) {
        return { error: 'Both password and confirmation are required.' }
    }

    if (password !== confirmPassword) {
        return { error: 'Passwords do not match.' }
    }

    const { error } = await supabase.auth.updateUser({
        password: password
    })

    if (error) {
        return { error: error.message }
    }

    revalidatePath('/', 'layout')
    redirect('/')
}

export async function signout() {
    const supabase = await createClient()
    await supabase.auth.signOut()

    revalidatePath('/', 'layout')
    redirect('/login')
}
