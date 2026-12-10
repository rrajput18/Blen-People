import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Department name must be at least 2 characters'],
      maxlength: [80, 'Department name cannot exceed 80 characters'],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: [16, 'Department code cannot exceed 16 characters'],
      default: '',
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

departmentSchema.index({ isActive: 1 });

departmentSchema.statics.findActive = function findActive(filter = {}) {
  return this.find({ ...filter, isActive: true });
};

const Department = mongoose.model('Department', departmentSchema);

export default Department;
