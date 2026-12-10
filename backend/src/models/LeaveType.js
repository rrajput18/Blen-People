import mongoose from 'mongoose';
import { isNonNegativeInteger } from '../utils/validationUtils.js';

const leaveTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Leave type name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Leave type name must be at least 2 characters'],
      maxlength: [60, 'Leave type name cannot exceed 60 characters'],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [16, 'Leave code cannot exceed 16 characters'],
      default: '',
    },
    yearlyLimit: {
      type: Number,
      required: [true, 'Yearly limit is required'],
      min: [0, 'Yearly limit cannot be negative'],
      max: [365, 'Yearly limit cannot exceed 365 days'],
      validate: {
        validator: isNonNegativeInteger,
        message: 'Yearly limit must be a non-negative integer',
      },
    },
    isPaid: {
      type: Boolean,
      default: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

leaveTypeSchema.index({ isActive: 1 });
leaveTypeSchema.index({ isPaid: 1, isActive: 1 });

leaveTypeSchema.statics.findActive = function findActive(filter = {}) {
  return this.find({ ...filter, isActive: true });
};

const LeaveType = mongoose.model('LeaveType', leaveTypeSchema);

export default LeaveType;
