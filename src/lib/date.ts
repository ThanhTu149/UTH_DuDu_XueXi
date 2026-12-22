const VN_TZ = 'Asia/Ho_Chi_Minh';

const dayMonthFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  timeZone: VN_TZ,
});

const weekdayFormatter = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long',
  timeZone: VN_TZ,
});

export function toDate(value: string | number | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function localDateKey(date: Date | string): string {
  const d = toDate(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function startOfDay(date: Date | string): Date {
  const d = toDate(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Thứ Hai = 0 … Chủ nhật = 6. */
export function mondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

export function startOfWeek(date: Date): Date {
  const d = startOfDay(date);
  d.setDate(d.getDate() - mondayIndex(d));
  return d;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatTimeVN(date: Date | string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: VN_TZ,
  }).format(toDate(date));
}

export function formatDayMonth(date: Date | string): string {
  return dayMonthFormatter.format(toDate(date));
}

export function formatWeekday(date: Date | string): string {
  return weekdayFormatter.format(toDate(date));
}

export function formatLongDate(date: Date | string): string {
  const d = toDate(date);
  const weekday = formatWeekday(d);
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDayMonth(d)}/${d.getFullYear()}`;
}

export function formatDue(date: Date | string, now: Date = new Date()): string {
  const d = toDate(date);
  const diff = d.getTime() - now.getTime();
  if (diff < 0) {
    const hours = Math.abs(diff) / 3_600_000;
    if (hours < 24) return `Quá hạn ${Math.max(1, Math.round(hours))} giờ`;
    return `Quá hạn ${Math.max(1, Math.round(hours / 24))} ngày`;
  }
  if (diff < 3_600_000) return `Còn ${Math.max(1, Math.round(diff / 60_000))} phút`;
  if (diff < 24 * 3_600_000) return `Còn ${Math.round(diff / 3_600_000)} giờ`;

  const days = Math.round((startOfDay(d).getTime() - startOfDay(now).getTime()) / 86_400_000);
  if (days === 0) return `Hôm nay, ${formatTimeVN(d)}`;
  if (days === 1) return `Ngày mai, ${formatTimeVN(d)}`;
  if (days <= 6) return `${formatWeekday(d).replace('Thứ', 'Thứ')}, ${formatTimeVN(d)}`;
  return `${formatDayMonth(d)}, ${formatTimeVN(d)}`;
}

export function formatRelativeSync(iso: string, now: Date = new Date()): string {
  const diff = now.getTime() - new Date(iso).getTime();
  if (!Number.isFinite(diff) || diff < 0) return 'Vừa xong';
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}

export function greetingFor(date: Date): string {
  const hour = date.getHours();
  if (hour < 5) return 'Khuya rồi';
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Tối rồi';
}

export function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 phút';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} phút`;
  if (!m) return `${h} giờ`;
  return `${h}h ${m}p`;
}

export function formatMinutesWords(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '0 phút';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m} phút`;
  if (!m) return `${h} giờ`;
  return `${h} giờ ${String(m).padStart(2, '0')}`;
}

export function clampScore(value: number, max = 10): number {
  return Math.max(0, Math.min(max, value));
}

export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}
