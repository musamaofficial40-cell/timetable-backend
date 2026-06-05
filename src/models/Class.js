// src/models/Class.js
const mongoose = require('mongoose');

const classSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Class name is required'],
      unique: true,
      trim: true,
      // e.g. "10A", "9B", "Class 8C"
    },
    grade: {
      type: Number,
      required: [true, 'Grade level is required'],
      min: [1, 'Grade must be at least 1'],
      max: [13, 'Grade cannot exceed 13'],
    },
    section: {
      type: String,
      required: [true, 'Section is required'],
      uppercase: true,
      trim: true,
    },
    studentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

classSchema.index({ grade: 1, section: 1 }, { unique: true });
classSchema.index({ name: 1 });

module.exports = mongoose.model('Class', classSchema);
