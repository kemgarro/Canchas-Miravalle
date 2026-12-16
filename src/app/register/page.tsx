import AccountForm from '@/components/layout/AccountForm';
import getBookingConfig from '@/lib/booking-config';

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    return <AccountForm mode="register" isDemo={!getBookingConfig()} next={(await searchParams).next} />;
}
