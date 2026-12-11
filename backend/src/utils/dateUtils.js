import env from '../config/env.js';
import AppError from './AppError.js';

export const getDateYMDInTimezone = (
  date = new Date(),
  timeZone = env.companyTimezone
) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
};

export const normalizeToUTCMidnight = (dateInput) => {
  const date = dateInput instanceof Date ? new Date(dateInput) : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new AppError('Invalid date provided', 400);
  }
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
};

export const getYearFromDate = (dateInput = new Date()) => {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return new Date().getUTCFullYear();
  }
  return date.getUTCFullYear();
};

export const calculateInclusiveLeaveDays = (startDateInput, endDateInput) => {
  const start = normalizeToUTCMidnight(startDateInput);
  const end = normalizeToUTCMidnight(endDateInput);

  if (end < start) {
    throw new AppError('End date cannot be before start date', 400);
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((end.getTime() - start.getTime()) / msPerDay) + 1;
};

export const calculateWorkingMinutes = (checkInTime, checkOutTime) => {
  const start = new Date(checkInTime);
  const end = new Date(checkOutTime);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 0;
  }
  return Math.max(0, Math.floor((end.getTime() - start.getTime()) / 60000));
};

export const formatWorkingHours = (totalMinutes = 0) => {
  const safeMinutes = Math.max(0, Math.floor(totalMinutes));
  const hours = Math.floor(safeMinutes / 60);
  const minutes = safeMinutes % 60;
  return `${hours}h ${minutes}m`;
};

export const formatTimeInTimezone = (
  dateInput,
  timeZone = env.companyTimezone
) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone,
  }).format(date);
};

export const formatDateTimeInTimezone = (
  dateInput = new Date(),
  timeZone = env.companyTimezone
) => {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';

  const datePart = getDateYMDInTimezone(date, timeZone);
  const timePart = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone,
  }).format(date);
  return `${datePart} ${timePart} (${timeZone})`;
};

export const isWeekdayYMD = (ymd) => {
  const day = new Date(`${ymd}T00:00:00Z`).getUTCDay();
  return day !== 0 && day !== 6;
};

export const enumerateDatesBetween = (startYMD, endYMD) => {
  const dates = [];
  if (endYMD < startYMD) return dates;

  const cursor = new Date(`${startYMD}T00:00:00Z`);
  const end = new Date(`${endYMD}T00:00:00Z`);
  while (cursor <= end) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
};
