import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { isValidEmail, isValidPhone } from '../utils/validationUtils.js';

const leaveBalanceSchema = new mongoose.Schema(
  {
    leaveType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LeaveType',
      required: [true, 'Leave type reference is required'],
    },
    year: {
      type: Number,
      required: [true, 'Leave balance year is required'],
      min: [2000, 'Year must be 2000 or later'],
      max: [2100, 'Year must be 2100 or earlier'],
      default: () => new Date().getUTCFullYear(),
    },
    allocated: {
      type: Number,
      required: [true, 'Allocated leave days are required'],
      min: [0, 'Allocated leave cannot be negative'],
    },
    used: {
      type: Number,
      default: 0,
      min: [0, 'Used leave cannot be negative'],
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: isValidEmail,
        message: 'Please provide a valid email address',
      },
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: isValidPhone,
        message: 'Please provide a valid phone number',
      },
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    designation: {
      type: String,
      trim: true,
      maxlength: [100, 'Designation cannot exceed 100 characters'],
      default: '',
    },
    role: {
      type: String,
      enum: {
        values: ['employee', 'manager', 'admin'],
        message: 'Role must be employee, manager, or admin',
      },
      default: 'employee',
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      validate: {
        validator: function notSelfManager(value) {
          if (!value || !this._id) return true;
          return value.toString() !== this._id.toString();
        },
        message: 'An employee cannot be assigned as their own manager',
      },
    },
    joiningDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'inactive'],
        message: 'Status must be active or inactive',
      },
      default: 'active',
    },
    tokenVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    leaveBalances: [leaveBalanceSchema],
  },
  {
    timestamps: true,
  }
);

userSchema.index({ manager: 1, status: 1 });
userSchema.index({ department: 1, status: 1 });
userSchema.index({ role: 1, status: 1 });
userSchema.index({ status: 1, createdAt: -1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.isActiveUser = function isActiveUser() {
  return this.status === 'active';
};

userSchema.methods.getLeaveBalance = function getLeaveBalance(
  leaveTypeId,
  year = new Date().getUTCFullYear()
) {
  const entry = this.leaveBalances.find((bal) => {
    const typeId = bal.leaveType?._id?.toString() || bal.leaveType?.toString();
    return typeId === leaveTypeId.toString() && bal.year === year;
  });

  if (!entry) {
    return { allocated: 0, used: 0, remaining: 0 };
  }

  return {
    allocated: entry.allocated,
    used: entry.used,
    remaining: Math.max(0, entry.allocated - entry.used),
  };
};

userSchema.statics.findActive = function findActive(filter = {}) {
  return this.find({ ...filter, status: 'active' });
};

const User = mongoose.model('User', userSchema);

export default User;
