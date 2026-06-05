// src/tools/scheduleClass.js
'use strict';

const timetableService = require('../services/timetableService');

/**
 * OpenAI function definition for scheduleClass.
 * This is the schema exposed to the AI agent.
 */
const scheduleClassDefinition = {
  type: 'function',
  function: {
    name: 'scheduleClass',
    description:
      'Schedule a class session in the timetable. Automatically detects conflicts and suggests alternatives. ' +
      'If teacher or room is not specified, auto-selects an available one. ' +
      'Returns the created timetable entry or conflict details with alternatives.',
    parameters: {
      type: 'object',
      properties: {
        className: {
          type: 'string',
          description: 'The class name or identifier, e.g. "10A", "Class 9B", "8C"',
        },
        subjectName: {
          type: 'string',
          description: 'The subject name or code, e.g. "Mathematics", "MATH", "Physics"',
        },
        day: {
          type: 'string',
          description:
            'Day of the week: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, or Sunday. ' +
            'If the user says "tomorrow", resolve to the actual day name before calling this tool.',
        },
        startTime: {
          type: 'string',
          description: 'Start time in HH:MM format or natural language like "10am", "2pm", "14:30"',
        },
        endTime: {
          type: 'string',
          description:
            'End time in HH:MM format. Optional — if not provided, defaults to 1 hour after startTime.',
        },
        teacherName: {
          type: 'string',
          description:
            'Name of the teacher. Optional — if omitted, an available teacher will be auto-selected.',
        },
        roomName: {
          type: 'string',
          description:
            'Room name, e.g. "Room 101", "Lab A". Optional — if omitted, an available room is auto-selected.',
        },
        durationMinutes: {
          type: 'number',
          description: 'Duration in minutes if endTime is not provided. Defaults to 60.',
        },
      },
      required: ['className', 'subjectName', 'day', 'startTime'],
    },
  },
};

/**
 * Execute the scheduleClass tool.
 * @param {object} args - Parsed arguments from the AI agent.
 * @returns {Promise<object>} Result of the scheduling operation.
 */
async function scheduleClassHandler(args) {
  try {
    const result = await timetableService.scheduleClass(args);
    return result;
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

module.exports = { scheduleClassDefinition, scheduleClassHandler };
