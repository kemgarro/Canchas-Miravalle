import AccountForm from '@/components/layout/AccountForm';
import getBookingConfig from '@/lib/booking-config';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    return <AccountForm mode="login" isDemo={!getBookingConfig()} next={(await searchParams).next} />;
}
