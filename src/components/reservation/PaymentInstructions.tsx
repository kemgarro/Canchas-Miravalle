import { receiptPhone } from '@/lib/miravalle';
import { formatCurrency } from '@/lib/formatters';

export default function PaymentInstructions({ isDemo, hourlyRate, showDemoNotice = true }: {
    isDemo: boolean;
    hourlyRate?: number;
    showDemoNotice?: boolean;
}) {
    return (
        <section aria-label="Instrucciones de pago" className="space-y-3 rounded-md border border-border border-l-4 border-l-accent bg-card p-4 text-sm leading-relaxed">
            <h3 className="font-bold">Pagá antes de iniciar el partido</h3>
            {hourlyRate !== undefined && <p><strong>{isDemo ? 'Tarifa de prueba' : 'Tarifa'}:</strong> {formatCurrency(hourlyRate)} por hora.</p>}
            <p><strong>SINPE Móvil:</strong> confirmá el número de destino con la administración, hacé una sola transferencia por el total y enviá el comprobante al <strong className="whitespace-nowrap">{receiptPhone}</strong> antes de jugar.</p>
            <p><strong>Efectivo:</strong> coordiná la entrega del monto completo con la administración antes de jugar.</p>
            {isDemo && showDemoNotice && <p className="text-xs text-note">Estas instrucciones son de muestra. No hagás pagos por una reserva de la demo.</p>}
        </section>
    );
}
