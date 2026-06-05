// src/models/TimetableEntry.js
const mongoose = require('mongoose');

const VALID_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const timetableEntrySchema = new mongoose.Schema(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: [true, 'Class is required'],
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      required: [true, 'Subject is required'],
    },
    teacherId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher',
      required: [true, 'Teacher is required'],
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: [true, 'Room is required'],
    },
    day: {
      type: String,
      required: [true, 'Day is required'],
      enum: {
        values: VALID_DAYS,
        message: '{VALUE} is not a valid day',
      },
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^\d{2}:\d{2}$/, 'Start time must be in HH:MM format'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^\d{2}:\d{2}$/, 'End time must be in HH:MM format'],
    },
    notes: {
      type: String,
      trim: true,
    },
    isCancelled: {
      type: Boolean,
      default: false,
    },
    cancelledReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Compound indexes for fast conflict detection
timetableEntrySchema.index({ teacherId: 1, day: 1, startTime: 1 });
timetableEntrySchema.index({ roomId: 1, day: 1, startTime: 1 });
timetableEntrySchema.index({ classId: 1, day: 1, startTime: 1 });
timetableEntrySchema.index({ day: 1 });

// Virtual: duration in minutes
timetableEntrySchema.virtual('durationMinutes').get(function () {
  return timeToMinutes(this.endTime) - timeToMinutes(this.startTime);
});

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// Validation: startTime must be before endTime
timetableEntrySchema.pre('save', function (next) {
  if (timeToMinutes(this.startTime) >= timeToMinutes(this.endTime)) {
    return next(new Error('startTime must be before endTime'));
  }
  next();
});

module.exports = mongoose.model('TimetableEntry', timetableEntrySchema);
