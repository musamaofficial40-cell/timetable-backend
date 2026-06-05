// src/tools/findTeacher.js
'use strict';

const timetableService = require('../services/timetableService');

const findAvailableTeacherDefinition = {
  type: 'function',
  function: {
    name: 'findAvailableTeacher',
    description:
      'Find teachers who are qualified to teach a given subject and are free at a specified time. ' +
      'Returns a list of available teachers with their details.',
    parameters: {
      type: 'object',
      properties: {
        subjectName: {
          type: 'string',
          description: 'The subject name or code, e.g. "Biology", "BIO", "Mathematics"',
        },
        day: {
          type: 'string',
          description: 'Day of the week, e.g. "Monday", "Friday". Resolve relative days like "tomorrow" first.',
        },
        startTime: {
          type: 'string',
          description: 'Start time in HH:MM or natural format like "11am"',
        },
        endTime: {
          type: 'string',
          description: 'End time. Optional — defaults to 1 hour after startTime.',
        },
      },
      required: ['subjectName', 'day', 'startTime'],
    },
  },
};

async function findAvailableTeacherHandler(args) {
  try {
    return await timetableService.findAvailableTeacher(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ─── Teacher Schedule ────────────────────────────────────────────────────────

const getTeacherScheduleDefinition = {
  type: 'function',
  function: {
    name: 'getTeacherSchedule',
    description:
      'Retrieve the full weekly schedule or a single-day schedule for a specific teacher. ' +
      'Shows all classes they are assigned to teach.',
    parameters: {
      type: 'object',
      properties: {
        teacherName: {
          type: 'string',
          description: 'Name of the teacher, e.g. "Mr. Smith", "Sarah Johnson"',
        },
        day: {
          type: 'string',
          description: 'Specific day to filter by. Optional — omit for the full weekly schedule.',
        },
      },
      required: ['teacherName'],
    },
  },
};

async function getTeacherScheduleHandler(args) {
  try {
    return await timetableService.getTeacherSchedule(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  findAvailableTeacherDefinition,
  findAvailableTeacherHandler,
  getTeacherScheduleDefinition,
  getTeacherScheduleHandler,
};
