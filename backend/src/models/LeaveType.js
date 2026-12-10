import mongoose from 'mongoose';

const leaveTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Leave type name is required'],
      unique: true,
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    yearlyLimit: {
      type: Number,
      required: [true, 'Yearly limit is required'],
      min: [0, 'Yearly limit cannot be negative'],
    },
    isPaid: {
      type: Boolean,
      default: true,
    },
    description: {
      type: String,
      trim: true,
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

const LeaveType = mongoose.model('LeaveType', leaveTypeSchema);

export default LeaveType;
