// src/tools/findRoom.js
'use strict';

const timetableService = require('../services/timetableService');

const findAvailableRoomDefinition = {
  type: 'function',
  function: {
    name: 'findAvailableRoom',
    description:
      'Find rooms that are not booked during a specific time slot. ' +
      'Can optionally filter by minimum capacity.',
    parameters: {
      type: 'object',
      properties: {
        day: {
          type: 'string',
          description: 'Day of the week, e.g. "Monday". Resolve relative terms like "tomorrow" first.',
        },
        startTime: {
          type: 'string',
          description: 'Start time in HH:MM or natural format like "2pm"',
        },
        endTime: {
          type: 'string',
          description: 'End time. Optional — defaults to 1 hour after startTime.',
        },
        minCapacity: {
          type: 'number',
          description: 'Minimum room capacity required. Optional — defaults to 0 (any room).',
        },
      },
      required: ['day', 'startTime'],
    },
  },
};

async function findAvailableRoomHandler(args) {
  try {
    return await timetableService.findAvailableRoom(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ─── Room Schedule ───────────────────────────────────────────────────────────

const getRoomScheduleDefinition = {
  type: 'function',
  function: {
    name: 'getRoomSchedule',
    description: 'Get the booking schedule for a specific room.',
    parameters: {
      type: 'object',
      properties: {
        roomName: {
          type: 'string',
          description: 'Room name, e.g. "Room 101", "Lab A"',
        },
        day: {
          type: 'string',
          description: 'Specific day to filter by. Optional — omit for full weekly schedule.',
        },
      },
      required: ['roomName'],
    },
  },
};

async function getRoomScheduleHandler(args) {
  try {
    return await timetableService.getRoomSchedule(args);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

module.exports = {
  findAvailableRoomDefinition,
  findAvailableRoomHandler,
  getRoomScheduleDefinition,
  getRoomScheduleHandler,
};
