// src/tools/classTools.js
'use strict';

const timetableService = require('../services/timetableService');

// ─── Move Class ──────────────────────────────────────────────────────────────

const moveClassDefinition = {
  type: 'function',
  function: {
    name: 'moveClass',
    description:
      'Move an existing timetable session to a new day and/or time. ' +
      'Checks for conflicts at the new slot and suggests alternatives if needed.',
    parameters: {
      type: 'object',
      properties: {
        className: {
          type: 'string',
          description: 'The class name, e.g. "10A", "Class 9B"',
        },
        subjectName: {
          type: 'string',
          description: 'The subject to move, e.g. "Physics", "Chemistry"',
        },
        newDay: {
          type: 'string',
          description: 'New day of the week for the session',
        },
        newStartTime: {
          type: 'string',
          description: 'New start time in HH:MM or natural format',
        },
        newEndTime: {
          type: 'string',
          description: 'New end time. Optional — preserves original duration if not provided.',
        },
        entryId: {
          type: 'string',
          description:
            'MongoDB ObjectId of the timetable entry. Use this if you already know the exact entry ID.',
        },
      },
      required: ['newDay', 'newStartTime'],
    },
  },
};

async function moveClassHandler(args) {
  try {
    return await timetableService.moveClass(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ─── Cancel Class ────────────────────────────────────────────────────────────

const cancelClassDefinition = {
  type: 'function',
  function: {
    name: 'cancelClass',
    description: 'Cancel a scheduled class session. The entry is marked as cancelled, not deleted.',
    parameters: {
      type: 'object',
      properties: {
        className: {
          type: 'string',
          description: 'The class name, e.g. "10A"',
        },
        subjectName: {
          type: 'string',
          description: 'Subject name to cancel',
        },
        day: {
          type: 'string',
          description: 'Day of the session to cancel',
        },
        reason: {
          type: 'string',
          description: 'Reason for cancellation, e.g. "Teacher absent", "Holiday"',
        },
        entryId: {
          type: 'string',
          description: 'Specific entry ID to cancel if known',
        },
      },
    },
  },
};

async function cancelClassHandler(args) {
  try {
    return await timetableService.cancelClass(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ─── Get Class Timetable ─────────────────────────────────────────────────────

const getClassTimetableDefinition = {
  type: 'function',
  function: {
    name: 'getClassTimetable',
    description:
      'Retrieve the full weekly timetable or a single-day schedule for a specific class. ' +
      'Shows all subjects, teachers, rooms, and times.',
    parameters: {
      type: 'object',
      properties: {
        className: {
          type: 'string',
          description: 'Class name, e.g. "8B", "Class 10A", "9C"',
        },
        day: {
          type: 'string',
          description: 'Specific day filter. Optional — omit for the full weekly timetable.',
        },
      },
      required: ['className'],
    },
  },
};

async function getClassTimetableHandler(args) {
  try {
    return await timetableService.getClassTimetable(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ─── Get Day Timetable ───────────────────────────────────────────────────────

const getDayTimetableDefinition = {
  type: 'function',
  function: {
    name: 'getDayTimetable',
    description: 'Get all scheduled sessions across all classes and teachers for a specific day.',
    parameters: {
      type: 'object',
      properties: {
        day: {
          type: 'string',
          description: 'Day of the week, e.g. "Monday". Resolve relative terms like "tomorrow" first.',
        },
      },
      required: ['day'],
    },
  },
};

async function getDayTimetableHandler(args) {
  try {
    return await timetableService.getDayTimetable(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  moveClassDefinition,
  moveClassHandler,
  cancelClassDefinition,
  cancelClassHandler,
  getClassTimetableDefinition,
  getClassTimetableHandler,
  getDayTimetableDefinition,
  getDayTimetableHandler,
};
