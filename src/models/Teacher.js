// src/models/Teacher.js
const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      required: true,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    },
    start: {
      type: String,
      required: true,
      // Format: "HH:MM" e.g. "08:00"
      match: [/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'],
    },
    end: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, 'Time must be in HH:MM format'],
    },
  },
  { _id: false }
);

const teacherSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Teacher name is required'],
      trim: true,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },
    subjects: {
      type: [String],
      required: [true, 'At least one subject is required'],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'Teacher must be assigned at least one subject',
      },
    },
    availability: {
      type: [availabilitySchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

teacherSchema.index({ name: 1 });
teacherSchema.index({ subjects: 1 });

/**
 * Check if teacher is available for a given day and time window.
 * @param {string} day   - e.g. "Monday"
 * @param {string} start - e.g. "10:00"
 * @param {string} end   - e.g. "11:00"
 * @returns {boolean}
 */
teacherSchema.methods.isAvailableAt = function (day, start, end) {
  return this.availability.some(
    (slot) =>
      slot.day === day &&
      timeToMinutes(slot.start) <= timeToMinutes(start) &&
      timeToMinutes(slot.end) >= timeToMinutes(end)
  );
};

function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

module.exports = mongoose.model('Teacher', teacherSchema);
