export type CourtHour = { court: string; hour: number };
export type ScheduleChange = { court: string; start: number; end: number; enabled: boolean };

export const dayHours = Array.from({ length: 24 }, (_, hour) => hour);

export function hoursInRange(start: number, end: number) {
    return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end <= 24 && end > start
        ? dayHours.slice(start, end)
        : [];
}

export function hourLabel(hour: number) {
    return `${String(hour).padStart(2, '0')}:00`;
}
