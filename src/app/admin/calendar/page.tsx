import AdminCalendar from '@/components/admin/calendar/AdminCalendar';
import DemoAdmin from '@/components/demo/DemoReservations';
import getBookingConfig from '@/lib/booking-config';

export default function AdminCalendarPage() {
    return getBookingConfig() ? <AdminCalendar /> : <DemoAdmin view="calendar" />;
}
