import { createClient } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { bookingReturnPath } from '@/lib/booking-contact'

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const requested = searchParams.get('next')
    const next = requested === '/update-password' ? requested : bookingReturnPath(requested) ?? '/'

    if (code) {
        const supabase = await createClient()
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            return NextResponse.redirect(`${origin}${next}`)
        }
    }

    // return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
