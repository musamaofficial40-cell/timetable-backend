// src/models/Subject.js
const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Subject code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    defaultDurationMinutes: {
      type: Number,
      default: 60,
      min: [15, 'Minimum class duration is 15 minutes'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

subjectSchema.index({ code: 1 });
subjectSchema.index({ name: 1 });

module.exports = mongoose.model('Subject', subjectSchema);
