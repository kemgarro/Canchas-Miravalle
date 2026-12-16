import { getAdminReservations } from '../actions';
import ReservationFilters from '@/components/admin/ReservationFilters';
import ReservationsListTable from '@/components/admin/ReservationsListTable';
import getBookingConfig from '@/lib/booking-config';
import DemoAdmin from '@/components/demo/DemoReservations';

export default async function AdminReservationsPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
    if (!getBookingConfig()) return <DemoAdmin view="reservations" />;

    const resolvedParams = await searchParams;
    const status = (resolvedParams.status as string) || 'ALL';
    const query = (resolvedParams.query as string) || '';
    const page = Number(resolvedParams.page as string) || 1;

    const { data, count } = await getAdminReservations(status, query, page);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="miravalle-display text-4xl">Historial de reservas</h1>
                <p className="text-muted-foreground mt-1 text-sm font-medium">
                    Consulta y audita todas las reservas realizadas.
                </p>
            </div>

            <ReservationFilters />

            <ReservationsListTable data={data || []} />

            {/* Pagination Controls could go here */}
            {count && count > 0 && (
                <div className="text-right text-xs text-muted-foreground font-mono">
                    Mostrando {data?.length} de {count} reservas
                </div>
            )}
        </div>
    );
}
