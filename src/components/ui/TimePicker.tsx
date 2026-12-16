import { hourLabel } from '@/lib/court-schedule';
import { maxBookingHours } from '@/lib/miravalle';

export type SlotStatus = 'AVAILABLE' | 'HOLD' | 'CONFIRMED' | 'UNAVAILABLE';

const states: Record<SlotStatus, { label: string; style: string }> = {
    AVAILABLE: { label: 'Disponible', style: 'border-success/35 bg-success/5 text-success hover:border-success' },
    HOLD: { label: 'En revisión', style: 'border-warning/30 bg-warning/5 text-warning' },
    CONFIRMED: { label: 'Ocupado', style: 'border-danger/30 bg-danger/5 text-danger' },
    UNAVAILABLE: { label: 'No disponible', style: 'border-border bg-background text-muted-foreground' },
};

type TimePickerProps = {
    slots: { hour: number; status: SlotStatus }[];
    selectedHour: number | null;
    duration: number;
    validDurations: number[];
    onHourChange: (hour: number) => void;
    onDurationChange: (duration: number) => void;
};

export default function TimePicker({ slots, selectedHour, duration, validDurations, onHourChange, onDurationChange }: TimePickerProps) {
    return (
        <div className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {slots.map(({ hour, status }) => {
                    const selected = selectedHour === hour;
                    const { label, style } = states[status];
                    return (
                        <button
                            key={hour}
                            disabled={status !== 'AVAILABLE'}
                            aria-label={`${hourLabel(hour)} · ${label}`}
                            aria-pressed={selected}
                            onClick={() => onHourChange(hour)}
                            className={`rounded-md border px-2 py-2.5 font-bold tabular-nums ${selected ? 'border-primary bg-primary text-primary-foreground' : style}`}
                        >
                            {hourLabel(hour)}
                            <span className="block text-xs font-normal">{label}</span>
                        </button>
                    );
                })}
            </div>
            {selectedHour !== null && (
                <fieldset>
                    <legend className="mb-2 text-sm font-bold">Duración</legend>
                    <div className="flex flex-wrap gap-2">
                        {Array.from({ length: maxBookingHours }, (_, index) => index + 1).map(length => (
                            <button
                                key={length}
                                disabled={!validDurations.includes(length)}
                                aria-pressed={duration === length}
                                onClick={() => onDurationChange(length)}
                                className={`min-h-11 rounded-md border px-4 text-sm font-bold disabled:opacity-45 ${duration === length ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-secondary'}`}
                            >
                                {length} h
                            </button>
                        ))}
                    </div>
                </fieldset>
            )}
        </div>
    );
}
