import AccountForm from '@/components/layout/AccountForm';
import getBookingConfig from '@/lib/booking-config';

export default function ForgotPasswordPage() {
    return <AccountForm mode="recover" isDemo={!getBookingConfig()} />;
}
