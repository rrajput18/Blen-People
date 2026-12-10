import mongoose from 'mongoose';
import { isValidDateYMD } from '../utils/validationUtils.js';
import { formatWorkingHours } from '../utils/dateUtils.js';

const attendanceSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee is required'],
    },
    date: {
      type: String,
      required: [true, 'Attendance date is required'],
      validate: {
        validator: isValidDateYMD,
        message: 'Date must be a valid calendar date in YYYY-MM-DD format',
      },
    },
    checkInTime: {
      type: Date,
      default: null,
    },
    checkOutTime: {
      type: Date,
      default: null,
      validate: {
        validator: function checkOutAfterCheckIn(value) {
          if (!value || !this.checkInTime) return true;
          return new Date(value) >= new Date(this.checkInTime);
        },
        message: 'Check-out time cannot be earlier than check-in time',
      },
    },
    workingMinutes: {
      type: Number,
      default: 0,
      min: [0, 'Working minutes cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['Present', 'Absent', 'Late', 'Half Day'],
        message: 'Invalid attendance status',
      },
      required: [true, 'Attendance status is required'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [300, 'Notes cannot exceed 300 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

attendanceSchema.virtual('workingHoursFormatted').get(function getFormattedHours() {
  return formatWorkingHours(this.workingMinutes);
});

// Enforces one attendance record per employee per working date
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, status: 1 });
attendanceSchema.index({ employee: 1, date: -1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;
