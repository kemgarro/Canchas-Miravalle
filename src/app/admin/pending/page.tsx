import { getPendingReservations } from '../actions';
import PendingReservationsTable from '@/components/admin/PendingReservationsTable';
import getBookingConfig from '@/lib/booking-config';
import DemoAdmin from '@/components/demo/DemoReservations';

export default async function AdminPendingPage() {
    if (!getBookingConfig()) return <DemoAdmin view="pending" />;

    const data = await getPendingReservations();

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div>
                <h1 className="miravalle-display text-4xl">Pendientes</h1>
                <p className="mt-3 text-sm text-muted-foreground">
                    Revisá las solicitudes antes de confirmarlas o rechazarlas. Verificá el pago antes de habilitar el ingreso a la cancha.
                </p>
            </div>

            <PendingReservationsTable data={data} />
        </div>
    );
}
