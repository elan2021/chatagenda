const timeZone = "America/Sao_Paulo";
const dateFormatter = new Intl.DateTimeFormat("sv-SE", { timeZone });
const clockFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function bookingDateRange(now = new Date()) {
  const today = dateFormatter.format(now);
  const lastDay = new Date(today + "T00:00:00Z");
  lastDay.setUTCDate(lastDay.getUTCDate() + 60);
  return { today, lastDay: lastDay.toISOString().slice(0, 10) };
}

export function minuteOfDay(time) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

export function formatBookingTime(minute) {
  return String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
}

export function bookingClockMinute(now = new Date()) {
  return minuteOfDay(clockFormatter.format(now));
}

export function bookingTimes(day, duration, now = new Date()) {
  const { today, lastDay } = bookingDateRange(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < today || day > lastDay || !Number.isInteger(duration) || duration < 1) return [];
  const date = new Date(day + "T00:00:00Z");
  if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== day || date.getUTCDay() === 0) return [];

  const currentMinute = bookingClockMinute(now);
  const times = [];
  for (let start = 9 * 60; start + duration <= 18 * 60; start += 30) {
    if (day === today && start <= currentMinute) continue;
    times.push(formatBookingTime(start));
  }
  return times;
}
