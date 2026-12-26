import type { DayInfo } from '../types';

const WEEKDAYS_FULL = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

const WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Local YYYY-MM-DD key so day boundaries match the user's device clock. */
export function getLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getOffsetDate(daysAgo: number, from: Date = new Date()): Date {
  const d = new Date(from);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d;
}

export function formatVietnameseToday(date: Date = new Date()): string {
  const weekday = WEEKDAYS_FULL[date.getDay()];
  return `${weekday}, ${date.getDate()} tháng ${date.getMonth() + 1}`;
}

export function getLast7Days(today: Date = new Date()): DayInfo[] {
  const days: DayInfo[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = getOffsetDate(i, today);
    const dayIdx = d.getDay();
    const isToday = i === 0;
    days.push({
      key: getLocalDateKey(d),
      shortLabel: WEEKDAYS_SHORT[dayIdx],
      fullLabel: `${WEEKDAYS_FULL[dayIdx]}, ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`,
      spokenDate: `${WEEKDAYS_FULL[dayIdx]}, ${d.getDate()} tháng ${d.getMonth() + 1}`,
      isToday,
    });
  }
  return days;
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${pad(mins)}:${pad(secs)}`;
}
