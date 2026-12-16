import AccountForm from '@/components/layout/AccountForm';
import getBookingConfig from '@/lib/booking-config';

export default function UpdatePasswordPage() {
    return <AccountForm mode="update" isDemo={!getBookingConfig()} />;
}
