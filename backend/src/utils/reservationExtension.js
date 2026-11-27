export const EXTENSION_MINUTES = Object.freeze([15, 30, 60, 120]);

export function validateExtensionMinutes(value) {
  if (!Number.isInteger(value) || !EXTENSION_MINUTES.includes(value)) {
    throw Object.assign(new Error(`extension_minutes must be one of ${EXTENSION_MINUTES.join(', ')}`), { statusCode: 400 });
  }
  return value;
}

export function quoteExtension(hourlyRate, minutes) {
  return Number(((Number(hourlyRate) * minutes) / 60).toFixed(2));
}

export function canExtendReservation(status, endAt, now = new Date()) {
  return ['confirmed', 'checked_in'].includes(status) && new Date(endAt).getTime() > now.getTime();
}

export function toMysqlDateTime(date) {
  return new Date(date).toISOString().slice(0, 19).replace('T', ' ');
}
