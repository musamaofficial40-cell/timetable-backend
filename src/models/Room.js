// src/models/Room.js
const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Room name is required'],
      unique: true,
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Room capacity is required'],
      min: [1, 'Capacity must be at least 1'],
    },
    building: {
      type: String,
      required: [true, 'Building name is required'],
      trim: true,
    },
    facilities: {
      type: [String],
      default: [],
      // e.g. ["projector", "whiteboard", "lab_equipment"]
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

roomSchema.index({ name: 1 });
roomSchema.index({ building: 1 });

module.exports = mongoose.model('Room', roomSchema);
