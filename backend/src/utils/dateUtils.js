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
