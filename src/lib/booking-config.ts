export default function getBookingConfig() {
    const hourlyRate = Number(process.env.MIRAVALLE_HOURLY_RATE_CRC);

    if (
        process.env.MIRAVALLE_LIVE_BOOKING !== 'true' ||
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        !process.env.SUPABASE_SERVICE_ROLE_KEY ||
        !Number.isFinite(hourlyRate) || hourlyRate <= 0
    ) {
        return null;
    }

    return { hourlyRate };
}
