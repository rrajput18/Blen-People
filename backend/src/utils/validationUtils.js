import mongoose from 'mongoose';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;
export const DATE_YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const isValidObjectId = (value) => {
  return Boolean(value) && mongoose.Types.ObjectId.isValid(value);
};

export const isValidEmail = (email) => {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
};

export const isValidPhone = (phone) => {
  if (phone === undefined || phone === null || phone === '') return true;
  return typeof phone === 'string' && PHONE_REGEX.test(phone.trim());
};

export const isValidDateYMD = (dateStr) => {
  if (typeof dateStr !== 'string' || !DATE_YMD_REGEX.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() + 1 === month &&
    parsed.getUTCDate() === day
  );
};

export const isNonNegativeInteger = (val) => {
  return Number.isInteger(val) && val >= 0;
};

export const isValidStrictCalendarDate = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(trimmed)) {
    return false;
  }
  const ymd = trimmed.slice(0, 10);
  if (!isValidDateYMD(ymd)) {
    return false;
  }
  if (trimmed.length > 10) {
    return !Number.isNaN(Date.parse(trimmed));
  }
  return true;
};
