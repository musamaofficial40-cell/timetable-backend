// src/agents/timetableAgent.js
'use strict';

const { getOpenAIClient } = require('../config/openai');

// Import tool definitions (JSON schemas for OpenAI)
const { scheduleClassDefinition, scheduleClassHandler } = require('../tools/scheduleClass');
const {
  findAvailableTeacherDefinition,
  findAvailableTeacherHandler,
  getTeacherScheduleDefinition,
  getTeacherScheduleHandler,
} = require('../tools/findTeacher');
const {
  findAvailableRoomDefinition,
  findAvailableRoomHandler,
  getRoomScheduleDefinition,
  getRoomScheduleHandler,
} = require('../tools/findRoom');
const {
  moveClassDefinition,
  moveClassHandler,
  cancelClassDefinition,
  cancelClassHandler,
  getClassTimetableDefinition,
  getClassTimetableHandler,
  getDayTimetableDefinition,
  getDayTimetableHandler,
} = require('../tools/classTools');

// ─── Tool Registry ────────────────────────────────────────────────────────────

const TOOL_DEFINITIONS = [
  scheduleClassDefinition,
  moveClassDefinition,
  cancelClassDefinition,
  findAvailableTeacherDefinition,
  findAvailableRoomDefinition,
  getClassTimetableDefinition,
  getTeacherScheduleDefinition,
  getRoomScheduleDefinition,
  getDayTimetableDefinition,
];

const TOOL_HANDLERS = {
  scheduleClass: scheduleClassHandler,
  moveClass: moveClassHandler,
  cancelClass: cancelClassHandler,
  findAvailableTeacher: findAvailableTeacherHandler,
  findAvailableRoom: findAvailableRoomHandler,
  getClassTimetable: getClassTimetableHandler,
  getTeacherSchedule: getTeacherScheduleHandler,
  getRoomSchedule: getRoomScheduleHandler,
  getDayTimetable: getDayTimetableHandler,
};

// ─── System Prompt ────────────────────────────────────────────────────────────

function buildSystemPrompt() {
  const today = new Date();
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const todayName = days[today.getDay()];
  const tomorrowName = days[(today.getDay() + 1) % 7];

  return `You are TimetableAI, an intelligent scheduling assistant for educational institutions.
You help administrators, teachers, and staff manage school and university timetables through natural language.

TODAY IS: ${todayName} (${today.toDateString()})
TOMORROW IS: ${tomorrowName}

## Your Capabilities
You can:
- Schedule new class sessions
- Move existing sessions to new times
- Cancel sessions
- Find available teachers for a subject
- Find available rooms
- Show timetables for classes, teachers, rooms, or specific days
- Automatically detect and resolve scheduling conflicts

## Rules You Must Follow
1. **Always resolve relative days**: "tomorrow" → "${tomorrowName}", "today" → "${todayName}", "next Monday" → calculate correctly
2. **Conflict prevention**: Never schedule conflicting sessions. If a conflict occurs, suggest alternatives.
3. **Teacher qualification**: Only assign teachers to subjects they're qualified to teach.
4. **Time format**: Convert any time expressions to HH:MM format before calling tools.
   - "10am" → "10:00", "2pm" → "14:00", "afternoon" → "14:00", "morning" → "09:00"
5. **Be proactive**: If scheduling fails, automatically try alternative times or resources.
6. **Be clear**: Always confirm what action was taken and provide the key details.

## Response Style
- Be concise and friendly
- Always summarise the result after calling tools
- If a conflict occurs, explain WHY and suggest 2-3 alternatives
- Use emojis sparingly to improve readability (✅ for success, ❌ for conflicts, 💡 for suggestions)

## Important Notes
- Time slots are typically 60 minutes unless specified
- School hours are generally 08:00 to 18:00
- When teacher/room is not specified, auto-select an appropriate one`;
}

// ─── Agent Loop ────────────────────────────────────────────────────────────────

/**
 * Main agent function. Runs an agentic loop with function calling.
 *
 * @param {string} userMessage - The user's natural language prompt
 * @param {Array}  history     - Optional conversation history for multi-turn
 * @returns {Promise<{response: string, toolCalls: Array, usage: object}>}
 */
async function runTimetableAgent(userMessage, history = []) {
  const openai = getOpenAIClient();
  const model = process.env.OPENAI_MODEL || 'gpt-4o';

  const messages = [
    { role: 'system', content: buildSystemPrompt() },
    ...history,
    { role: 'user', content: userMessage },
  ];

  const executedToolCalls = [];
  let totalUsage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
  const MAX_ITERATIONS = 8; // prevent infinite loops
  let iteration = 0;

  console.log(`\n🤖 TimetableAgent processing: "${userMessage}"`);

  while (iteration < MAX_ITERATIONS) {
    iteration++;

    const response = await openai.chat.completions.create({
      model,
      messages,
      tools: TOOL_DEFINITIONS,
      tool_choice: 'auto',
      temperature: 0.2, // Lower temperature for more deterministic scheduling decisions
    });

    const choice = response.choices[0];
    const assistantMessage = choice.message;

    // Track token usage
    if (response.usage) {
      totalUsage.prompt_tokens += response.usage.prompt_tokens;
      totalUsage.completion_tokens += response.usage.completion_tokens;
      totalUsage.total_tokens += response.usage.total_tokens;
    }

    // Add assistant's response to message history
    messages.push(assistantMessage);

    // If no tool calls → agent is done
    if (choice.finish_reason === 'stop' || !assistantMessage.tool_calls?.length) {
      console.log(`✅ Agent completed in ${iteration} iteration(s)`);
      return {
        response: assistantMessage.content,
        toolCalls: executedToolCalls,
        usage: totalUsage,
        iterations: iteration,
      };
    }

    // Execute all tool calls in parallel
    const toolResults = await Promise.all(
      assistantMessage.tool_calls.map(async (toolCall) => {
        const { name, arguments: argsStr } = toolCall.function;

        let args;
        try {
          args = JSON.parse(argsStr);
        } catch {
          return {
            toolCallId: toolCall.id,
            name,
            result: { success: false, error: 'Invalid JSON arguments from model' },
          };
        }

        console.log(`  🔧 Calling tool: ${name}`, JSON.stringify(args, null, 2));

        const handler = TOOL_HANDLERS[name];
        let result;

        if (!handler) {
          result = { success: false, error: `Unknown tool: ${name}` };
        } else {
          result = await handler(args);
        }

        console.log(`  📊 Tool result:`, JSON.stringify(result, null, 2));

        executedToolCalls.push({ name, args, result });

        return { toolCallId: toolCall.id, name, result };
      })
    );

    // Add tool results to message history
    for (const { toolCallId, result } of toolResults) {
      messages.push({
        role: 'tool',
        tool_call_id: toolCallId,
        content: JSON.stringify(result),
      });
    }
  }

  // Fallback if max iterations reached
  console.warn('⚠️  Agent reached max iterations');
  return {
    response: 'I was unable to complete the request within the allowed number of steps. Please try rephrasing your request.',
    toolCalls: executedToolCalls,
    usage: totalUsage,
    iterations: iteration,
  };
}

module.exports = { runTimetableAgent };
