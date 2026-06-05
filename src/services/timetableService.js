// src/services/timetableService.js
'use strict';

const TimetableEntry = require('../models/TimetableEntry');
const Teacher = require('../models/Teacher');
const Room = require('../models/Room');
const Class = require('../models/Class');
const Subject = require('../models/Subject');

// ─── Time Utilities ──────────────────────────────────────────────────────────

function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(minutes) {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

/**
 * Returns true if two time intervals overlap.
 * Intervals are [startA, endA) and [startB, endB).
 */
function timesOverlap(startA, endA, startB, endB) {
  const sA = timeToMinutes(startA);
  const eA = timeToMinutes(endA);
  const sB = timeToMinutes(startB);
  const eB = timeToMinutes(endB);
  return sA < eB && sB < eA;
}

/**
 * Normalise day string to proper casing: "monday" → "Monday"
 */
function normaliseDay(day) {
  const valid = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const found = valid.find((d) => d.toLowerCase() === day.toLowerCase());
  if (!found) throw new Error(`Invalid day: "${day}"`);
  return found;
}

/**
 * Normalise time string: "10am" | "10:00" | "10:00 AM" → "10:00"
 */
function normaliseTime(timeStr) {
  if (!timeStr) throw new Error('Time is required');
  const str = timeStr.toString().trim().toUpperCase();

  // Already HH:MM
  if (/^\d{2}:\d{2}$/.test(str)) return str;

  // e.g. "10AM", "10PM", "2PM", "10:30AM"
  const match = str.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/);
  if (!match) throw new Error(`Cannot parse time: "${timeStr}"`);

  let [, hourStr, minStr = '00', period] = match;
  let hour = parseInt(hourStr, 10);
  const min = parseInt(minStr, 10);

  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;

  return `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
}

// ─── Lookup helpers ──────────────────────────────────────────────────────────

async function resolveClass(identifier) {
  if (!identifier) return null;
  // Try by ObjectId first, then by name (case-insensitive)
  const byId = identifier.match(/^[a-f\d]{24}$/i)
    ? await Class.findById(identifier)
    : null;
  return byId || (await Class.findOne({ name: new RegExp(`^${identifier}$`, 'i') }));
}

async function resolveSubject(identifier) {
  if (!identifier) return null;
  const byId = identifier.match(/^[a-f\d]{24}$/i)
    ? await Subject.findById(identifier)
    : null;
  return byId || (await Subject.findOne({
    $or: [
      { name: new RegExp(`^${identifier}$`, 'i') },
      { code: new RegExp(`^${identifier}$`, 'i') },
    ],
  }));
}

async function resolveTeacher(identifier) {
  if (!identifier) return null;
  const byId = identifier.match(/^[a-f\d]{24}$/i)
    ? await Teacher.findById(identifier)
    : null;
  return byId || (await Teacher.findOne({ name: new RegExp(identifier, 'i') }));
}

async function resolveRoom(identifier) {
  if (!identifier) return null;
  const byId = identifier.match(/^[a-f\d]{24}$/i)
    ? await Room.findById(identifier)
    : null;
  return byId || (await Room.findOne({ name: new RegExp(`^${identifier}$`, 'i') }));
}

// ─── Conflict Detection ──────────────────────────────────────────────────────

/**
 * Detect all conflicts for a proposed slot.
 * Returns an array of conflict descriptors.
 * Pass excludeEntryId to ignore an existing entry (used for move operations).
 */
async function detectConflicts({ classId, teacherId, roomId, day, startTime, endTime, excludeEntryId = null }) {
  const conflicts = [];

  const baseQuery = {
    day,
    isCancelled: false,
    ...(excludeEntryId ? { _id: { $ne: excludeEntryId } } : {}),
  };

  // Fetch all entries that day for the three resources in parallel
  const [classEntries, teacherEntries, roomEntries] = await Promise.all([
    TimetableEntry.find({ ...baseQuery, classId }).populate('subjectId teacherId'),
    TimetableEntry.find({ ...baseQuery, teacherId }).populate('classId subjectId'),
    TimetableEntry.find({ ...baseQuery, roomId }).populate('classId subjectId'),
  ]);

  for (const entry of classEntries) {
    if (timesOverlap(startTime, endTime, entry.startTime, entry.endTime)) {
      conflicts.push({
        type: 'CLASS_CONFLICT',
        message: `Class already has ${entry.subjectId?.name || 'a subject'} from ${entry.startTime} to ${entry.endTime} on ${day}`,
        entry,
      });
    }
  }

  for (const entry of teacherEntries) {
    if (timesOverlap(startTime, endTime, entry.startTime, entry.endTime)) {
      conflicts.push({
        type: 'TEACHER_CONFLICT',
        message: `Teacher is already teaching ${entry.classId?.name || 'another class'} from ${entry.startTime} to ${entry.endTime} on ${day}`,
        entry,
      });
    }
  }

  for (const entry of roomEntries) {
    if (timesOverlap(startTime, endTime, entry.startTime, entry.endTime)) {
      conflicts.push({
        type: 'ROOM_CONFLICT',
        message: `Room is occupied by ${entry.classId?.name || 'another class'} from ${entry.startTime} to ${entry.endTime} on ${day}`,
        entry,
      });
    }
  }

  return conflicts;
}

// ─── Suggestion Engine ───────────────────────────────────────────────────────

const WORKING_HOURS = { start: '08:00', end: '18:00' };
const SLOT_DURATION = 60; // minutes
const SLOT_STEP = 30;     // granularity for suggestions

/**
 * Find alternative time slots on the same day that are free for all three resources.
 */
async function suggestAlternativeSlots({ classId, teacherId, roomId, day, durationMinutes = 60, limit = 3 }) {
  const slots = [];
  let current = timeToMinutes(WORKING_HOURS.start);
  const dayEnd = timeToMinutes(WORKING_HOURS.end);

  while (current + durationMinutes <= dayEnd && slots.length < limit) {
    const start = minutesToTime(current);
    const end = minutesToTime(current + durationMinutes);
    const conflicts = await detectConflicts({ classId, teacherId, roomId, day, startTime: start, endTime: end });
    if (conflicts.length === 0) slots.push({ day, startTime: start, endTime: end });
    current += SLOT_STEP;
  }
  return slots;
}

// ─── Public Service Methods ──────────────────────────────────────────────────

/**
 * Schedule a class session.
 */
async function scheduleClass({
  className, subjectName, teacherName, roomName,
  day, startTime, endTime, durationMinutes = 60,
}) {
  // 1. Resolve entities
  const classDoc = await resolveClass(className);
  if (!classDoc) throw new Error(`Class not found: "${className}"`);

  const subject = await resolveSubject(subjectName);
  if (!subject) throw new Error(`Subject not found: "${subjectName}"`);

  // Normalise time
  const normDay = normaliseDay(day);
  const normStart = normaliseTime(startTime);
  const normEnd = endTime
    ? normaliseTime(endTime)
    : minutesToTime(timeToMinutes(normStart) + durationMinutes);

  // 2. Validate / auto-select teacher
  let teacher = teacherName ? await resolveTeacher(teacherName) : null;
  if (teacher) {
    // Teacher–subject matching
    const teaches = teacher.subjects.some(
      (s) => s.toLowerCase() === subject.name.toLowerCase() || s.toLowerCase() === subject.code.toLowerCase()
    );
    if (!teaches) {
      return {
        success: false,
        error: `Teacher "${teacher.name}" does not teach "${subject.name}"`,
        suggestion: `Try finding an available teacher for ${subject.name} with findAvailableTeacher tool`,
      };
    }
    // Teacher general availability
    if (!teacher.isAvailableAt(normDay, normStart, normEnd)) {
      return {
        success: false,
        error: `Teacher "${teacher.name}" is not generally available on ${normDay} from ${normStart} to ${normEnd}`,
      };
    }
  } else {
    // Auto-select first available teacher for subject
    const candidates = await Teacher.find({ subjects: new RegExp(subject.name, 'i'), isActive: true });
    for (const candidate of candidates) {
      if (candidate.isAvailableAt(normDay, normStart, normEnd)) {
        const tc = await detectConflicts({ classId: classDoc._id, teacherId: candidate._id, roomId: null, day: normDay, startTime: normStart, endTime: normEnd });
        const teacherConflicts = tc.filter((c) => c.type === 'TEACHER_CONFLICT');
        if (teacherConflicts.length === 0) {
          teacher = candidate;
          break;
        }
      }
    }
    if (!teacher) {
      return {
        success: false,
        error: `No available teacher found for "${subject.name}" on ${normDay} from ${normStart} to ${normEnd}`,
      };
    }
  }

  // 3. Validate / auto-select room
  let room = roomName ? await resolveRoom(roomName) : null;
  if (!room) {
    const allRooms = await Room.find({ isActive: true });
    for (const r of allRooms) {
      const conflicts = await detectConflicts({
        classId: classDoc._id, teacherId: teacher._id, roomId: r._id,
        day: normDay, startTime: normStart, endTime: normEnd,
      });
      if (!conflicts.some((c) => c.type === 'ROOM_CONFLICT')) {
        room = r;
        break;
      }
    }
    if (!room) {
      return { success: false, error: `No available room found for ${normDay} from ${normStart} to ${normEnd}` };
    }
  }

  // 4. Full conflict check
  const conflicts = await detectConflicts({
    classId: classDoc._id,
    teacherId: teacher._id,
    roomId: room._id,
    day: normDay,
    startTime: normStart,
    endTime: normEnd,
  });

  if (conflicts.length > 0) {
    // Try to suggest alternatives
    const alternatives = await suggestAlternativeSlots({
      classId: classDoc._id,
      teacherId: teacher._id,
      roomId: room._id,
      day: normDay,
      durationMinutes: timeToMinutes(normEnd) - timeToMinutes(normStart),
    });

    return {
      success: false,
      conflicts: conflicts.map((c) => ({ type: c.type, message: c.message })),
      alternatives,
    };
  }

  // 5. Create the entry
  const entry = await TimetableEntry.create({
    classId: classDoc._id,
    subjectId: subject._id,
    teacherId: teacher._id,
    roomId: room._id,
    day: normDay,
    startTime: normStart,
    endTime: normEnd,
  });

  await entry.populate(['classId', 'subjectId', 'teacherId', 'roomId']);

  return {
    success: true,
    message: `✅ Scheduled ${subject.name} for ${classDoc.name} on ${normDay} from ${normStart} to ${normEnd} in Room ${room.name} with ${teacher.name}`,
    entry: formatEntry(entry),
  };
}

/**
 * Move a timetable entry to a new day/time.
 */
async function moveClass({ entryId, className, subjectName, newDay, newStartTime, newEndTime }) {
  let entry;

  if (entryId) {
    entry = await TimetableEntry.findById(entryId).populate(['classId', 'subjectId', 'teacherId', 'roomId']);
  } else {
    // Look up by class + subject
    const classDoc = await resolveClass(className);
    const subject = await resolveSubject(subjectName);
    if (!classDoc || !subject) throw new Error('Class or subject not found for move operation');
    entry = await TimetableEntry.findOne({ classId: classDoc._id, subjectId: subject._id, isCancelled: false })
      .sort({ createdAt: -1 })
      .populate(['classId', 'subjectId', 'teacherId', 'roomId']);
  }

  if (!entry) throw new Error('Timetable entry not found');

  const normDay = normaliseDay(newDay);
  const normStart = normaliseTime(newStartTime);
  const duration = timeToMinutes(entry.endTime) - timeToMinutes(entry.startTime);
  const normEnd = newEndTime
    ? normaliseTime(newEndTime)
    : minutesToTime(timeToMinutes(normStart) + duration);

  // Conflict check (excluding the current entry)
  const conflicts = await detectConflicts({
    classId: entry.classId._id,
    teacherId: entry.teacherId._id,
    roomId: entry.roomId._id,
    day: normDay,
    startTime: normStart,
    endTime: normEnd,
    excludeEntryId: entry._id,
  });

  if (conflicts.length > 0) {
    const alternatives = await suggestAlternativeSlots({
      classId: entry.classId._id,
      teacherId: entry.teacherId._id,
      roomId: entry.roomId._id,
      day: normDay,
      durationMinutes: duration,
    });
    return {
      success: false,
      conflicts: conflicts.map((c) => ({ type: c.type, message: c.message })),
      alternatives,
    };
  }

  entry.day = normDay;
  entry.startTime = normStart;
  entry.endTime = normEnd;
  await entry.save();

  return {
    success: true,
    message: `✅ Moved ${entry.subjectId.name} for ${entry.classId.name} to ${normDay} from ${normStart} to ${normEnd}`,
    entry: formatEntry(entry),
  };
}

/**
 * Cancel a class session.
 */
async function cancelClass({ entryId, className, subjectName, day, reason }) {
  let entry;

  if (entryId) {
    entry = await TimetableEntry.findById(entryId).populate(['classId', 'subjectId']);
  } else {
    const classDoc = await resolveClass(className);
    const subject = await resolveSubject(subjectName);
    const filter = { isCancelled: false };
    if (classDoc) filter.classId = classDoc._id;
    if (subject) filter.subjectId = subject._id;
    if (day) filter.day = normaliseDay(day);
    entry = await TimetableEntry.findOne(filter).populate(['classId', 'subjectId']);
  }

  if (!entry) return { success: false, error: 'Entry not found' };

  entry.isCancelled = true;
  entry.cancelledReason = reason || 'Cancelled via AI prompt';
  await entry.save();

  return {
    success: true,
    message: `❌ Cancelled ${entry.subjectId?.name} for ${entry.classId?.name} on ${entry.day}`,
  };
}

/**
 * Find teachers available for a subject at a given time.
 */
async function findAvailableTeacher({ subjectName, day, startTime, endTime }) {
  const subject = await resolveSubject(subjectName);
  if (!subject) throw new Error(`Subject not found: "${subjectName}"`);

  const normDay = normaliseDay(day);
  const normStart = normaliseTime(startTime);
  const normEnd = endTime ? normaliseTime(endTime) : minutesToTime(timeToMinutes(normStart) + 60);

  // Find teachers who teach this subject and are generally available
  const teachers = await Teacher.find({
    subjects: new RegExp(subject.name, 'i'),
    isActive: true,
  });

  const available = [];

  for (const teacher of teachers) {
    // Check general availability schedule
    if (!teacher.isAvailableAt(normDay, normStart, normEnd)) continue;

    // Check no scheduling conflict
    const conflicts = await TimetableEntry.findOne({
      teacherId: teacher._id,
      day: normDay,
      isCancelled: false,
    });

    let hasConflict = false;
    if (conflicts) {
      const entries = await TimetableEntry.find({ teacherId: teacher._id, day: normDay, isCancelled: false });
      hasConflict = entries.some((e) => timesOverlap(normStart, normEnd, e.startTime, e.endTime));
    }

    if (!hasConflict) {
      available.push({
        id: teacher._id,
        name: teacher.name,
        subjects: teacher.subjects,
        email: teacher.email,
      });
    }
  }

  if (available.length === 0) {
    return {
      success: true,
      available: [],
      message: `No teachers available for ${subject.name} on ${normDay} from ${normStart} to ${normEnd}`,
    };
  }

  return {
    success: true,
    subject: subject.name,
    day: normDay,
    startTime: normStart,
    endTime: normEnd,
    available,
    message: `Found ${available.length} available teacher(s) for ${subject.name}`,
  };
}

/**
 * Find rooms available for a given time slot.
 */
async function findAvailableRoom({ day, startTime, endTime, minCapacity = 0 }) {
  const normDay = normaliseDay(day);
  const normStart = normaliseTime(startTime);
  const normEnd = endTime ? normaliseTime(endTime) : minutesToTime(timeToMinutes(normStart) + 60);

  const allRooms = await Room.find({ isActive: true, capacity: { $gte: minCapacity } });

  // Get all entries for that day
  const dayEntries = await TimetableEntry.find({ day: normDay, isCancelled: false });

  const available = allRooms.filter((room) => {
    const roomEntries = dayEntries.filter((e) => e.roomId.toString() === room._id.toString());
    return !roomEntries.some((e) => timesOverlap(normStart, normEnd, e.startTime, e.endTime));
  });

  return {
    success: true,
    day: normDay,
    startTime: normStart,
    endTime: normEnd,
    available: available.map((r) => ({
      id: r._id,
      name: r.name,
      capacity: r.capacity,
      building: r.building,
      facilities: r.facilities,
    })),
    message: `Found ${available.length} available room(s) on ${normDay} from ${normStart} to ${normEnd}`,
  };
}

/**
 * Get timetable for a class.
 */
async function getClassTimetable({ className, day }) {
  const classDoc = await resolveClass(className);
  if (!classDoc) throw new Error(`Class not found: "${className}"`);

  const filter = { classId: classDoc._id, isCancelled: false };
  if (day) filter.day = normaliseDay(day);

  const entries = await TimetableEntry.find(filter)
    .populate(['subjectId', 'teacherId', 'roomId'])
    .sort({ day: 1, startTime: 1 });

  return {
    success: true,
    class: { id: classDoc._id, name: classDoc.name, grade: classDoc.grade, section: classDoc.section },
    timetable: groupByDay(entries),
    totalSessions: entries.length,
  };
}

/**
 * Get schedule for a teacher.
 */
async function getTeacherSchedule({ teacherName, day }) {
  const teacher = await resolveTeacher(teacherName);
  if (!teacher) throw new Error(`Teacher not found: "${teacherName}"`);

  const filter = { teacherId: teacher._id, isCancelled: false };
  if (day) filter.day = normaliseDay(day);

  const entries = await TimetableEntry.find(filter)
    .populate(['classId', 'subjectId', 'roomId'])
    .sort({ day: 1, startTime: 1 });

  return {
    success: true,
    teacher: { id: teacher._id, name: teacher.name, subjects: teacher.subjects },
    schedule: groupByDay(entries),
    totalSessions: entries.length,
  };
}

/**
 * Get timetable for a room.
 */
async function getRoomSchedule({ roomName, day }) {
  const room = await resolveRoom(roomName);
  if (!room) throw new Error(`Room not found: "${roomName}"`);

  const filter = { roomId: room._id, isCancelled: false };
  if (day) filter.day = normaliseDay(day);

  const entries = await TimetableEntry.find(filter)
    .populate(['classId', 'subjectId', 'teacherId'])
    .sort({ day: 1, startTime: 1 });

  return {
    success: true,
    room: { id: room._id, name: room.name, building: room.building, capacity: room.capacity },
    schedule: groupByDay(entries),
    totalSessions: entries.length,
  };
}

/**
 * Get full timetable for a specific day.
 */
async function getDayTimetable({ day }) {
  const normDay = normaliseDay(day);
  const entries = await TimetableEntry.find({ day: normDay, isCancelled: false })
    .populate(['classId', 'subjectId', 'teacherId', 'roomId'])
    .sort({ startTime: 1 });

  return {
    success: true,
    day: normDay,
    sessions: entries.map(formatEntry),
    totalSessions: entries.length,
  };
}

// ─── Formatting Helpers ──────────────────────────────────────────────────────

function formatEntry(entry) {
  return {
    id: entry._id,
    class: entry.classId?.name,
    subject: entry.subjectId?.name,
    teacher: entry.teacherId?.name,
    room: entry.roomId?.name,
    day: entry.day,
    startTime: entry.startTime,
    endTime: entry.endTime,
    notes: entry.notes,
  };
}

function groupByDay(entries) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const grouped = {};
  for (const day of days) {
    const dayEntries = entries.filter((e) => e.day === day);
    if (dayEntries.length > 0) {
      grouped[day] = dayEntries.map(formatEntry);
    }
  }
  return grouped;
}

module.exports = {
  scheduleClass,
  moveClass,
  cancelClass,
  findAvailableTeacher,
  findAvailableRoom,
  getClassTimetable,
  getTeacherSchedule,
  getRoomSchedule,
  getDayTimetable,
  detectConflicts,
  normaliseDay,
  normaliseTime,
};
