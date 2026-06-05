// src/routes/timetableRoutes.js
'use strict';

const express = require('express');
const router = express.Router();

const Room = require('../models/Room');
const Teacher = require('../models/Teacher');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const TimetableEntry = require('../models/TimetableEntry');
const timetableService = require('../services/timetableService');

// ─── Rooms ───────────────────────────────────────────────────────────────────

router.post('/rooms', async (req, res) => {
  const room = await Room.create(req.body);
  res.status(201).json({ success: true, data: room });
});

router.get('/rooms', async (req, res) => {
  const rooms = await Room.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, count: rooms.length, data: rooms });
});

router.get('/rooms/:id', async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ success: false, error: 'Room not found' });
  res.json({ success: true, data: room });
});

router.patch('/rooms/:id', async (req, res) => {
  const room = await Room.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!room) return res.status(404).json({ success: false, error: 'Room not found' });
  res.json({ success: true, data: room });
});

router.delete('/rooms/:id', async (req, res) => {
  await Room.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ success: true, message: 'Room deactivated' });
});

// ─── Teachers ────────────────────────────────────────────────────────────────

router.post('/teachers', async (req, res) => {
  const teacher = await Teacher.create(req.body);
  res.status(201).json({ success: true, data: teacher });
});

router.get('/teachers', async (req, res) => {
  const filter = { isActive: true };
  if (req.query.subject) {
    filter.subjects = new RegExp(req.query.subject, 'i');
  }
  const teachers = await Teacher.find(filter).sort({ name: 1 });
  res.json({ success: true, count: teachers.length, data: teachers });
});

router.get('/teachers/:id', async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) return res.status(404).json({ success: false, error: 'Teacher not found' });
  res.json({ success: true, data: teacher });
});

router.patch('/teachers/:id', async (req, res) => {
  const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!teacher) return res.status(404).json({ success: false, error: 'Teacher not found' });
  res.json({ success: true, data: teacher });
});

router.delete('/teachers/:id', async (req, res) => {
  await Teacher.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ success: true, message: 'Teacher deactivated' });
});

// ─── Subjects ────────────────────────────────────────────────────────────────

router.post('/subjects', async (req, res) => {
  const subject = await Subject.create(req.body);
  res.status(201).json({ success: true, data: subject });
});

router.get('/subjects', async (req, res) => {
  const subjects = await Subject.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, count: subjects.length, data: subjects });
});

router.get('/subjects/:id', async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) return res.status(404).json({ success: false, error: 'Subject not found' });
  res.json({ success: true, data: subject });
});

router.patch('/subjects/:id', async (req, res) => {
  const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!subject) return res.status(404).json({ success: false, error: 'Subject not found' });
  res.json({ success: true, data: subject });
});

// ─── Classes ─────────────────────────────────────────────────────────────────

router.post('/classes', async (req, res) => {
  const classDoc = await Class.create(req.body);
  res.status(201).json({ success: true, data: classDoc });
});

router.get('/classes', async (req, res) => {
  const filter = { isActive: true };
  if (req.query.grade) filter.grade = Number(req.query.grade);
  const classes = await Class.find(filter).sort({ grade: 1, section: 1 });
  res.json({ success: true, count: classes.length, data: classes });
});

router.get('/classes/:id', async (req, res) => {
  const classDoc = await Class.findById(req.params.id);
  if (!classDoc) return res.status(404).json({ success: false, error: 'Class not found' });
  res.json({ success: true, data: classDoc });
});

router.patch('/classes/:id', async (req, res) => {
  const classDoc = await Class.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!classDoc) return res.status(404).json({ success: false, error: 'Class not found' });
  res.json({ success: true, data: classDoc });
});

// ─── Timetable Queries ────────────────────────────────────────────────────────

router.get('/timetable/class/:id', async (req, res) => {
  const result = await timetableService.getClassTimetable({
    className: req.params.id,
    day: req.query.day,
  });
  res.json(result);
});

router.get('/timetable/teacher/:id', async (req, res) => {
  const result = await timetableService.getTeacherSchedule({
    teacherName: req.params.id,
    day: req.query.day,
  });
  res.json(result);
});

router.get('/timetable/room/:id', async (req, res) => {
  const result = await timetableService.getRoomSchedule({
    roomName: req.params.id,
    day: req.query.day,
  });
  res.json(result);
});

router.get('/timetable/day/:day', async (req, res) => {
  const result = await timetableService.getDayTimetable({ day: req.params.day });
  res.json(result);
});

// ─── Timetable Entry CRUD ─────────────────────────────────────────────────────

router.get('/timetable/entries', async (req, res) => {
  const filter = { isCancelled: false };
  if (req.query.day) filter.day = req.query.day;
  if (req.query.classId) filter.classId = req.query.classId;
  if (req.query.teacherId) filter.teacherId = req.query.teacherId;

  const entries = await TimetableEntry.find(filter)
    .populate(['classId', 'subjectId', 'teacherId', 'roomId'])
    .sort({ day: 1, startTime: 1 });

  res.json({ success: true, count: entries.length, data: entries });
});

router.delete('/timetable/entries/:id', async (req, res) => {
  const entry = await TimetableEntry.findByIdAndUpdate(
    req.params.id,
    { isCancelled: true, cancelledReason: req.body.reason || 'Manually cancelled' },
    { new: true }
  );
  if (!entry) return res.status(404).json({ success: false, error: 'Entry not found' });
  res.json({ success: true, message: 'Entry cancelled', data: entry });
});

module.exports = router;
