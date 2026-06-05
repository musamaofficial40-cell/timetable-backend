# 🎓 TimetableAI — AI-Powered Timetable Management Backend

A production-ready Node.js backend that lets educators manage school and university timetables through natural language instead of manual editing. Powered by OpenAI function calling with full conflict detection and auto-resolution.

---

## 🏗️ Architecture Overview

```
User Prompt (natural language)
         │
         ▼
   POST /ai/prompt
         │
         ▼
  ┌─────────────────────────────────┐
  │      TimetableAgent (GPT-4o)    │
  │   (Understands intent, calls    │
  │    tools in an agentic loop)    │
  └───────────┬─────────────────────┘
              │ function calls
              ▼
  ┌─────────────────────────────────┐
  │         Tool Layer              │
  │  scheduleClass  │  moveClass    │
  │  cancelClass    │  findTeacher  │
  │  findRoom       │  getSchedule  │
  └───────────┬─────────────────────┘
              │
              ▼
  ┌─────────────────────────────────┐
  │      TimetableService           │
  │  (Conflict detection, DB ops,   │
  │   alternative suggestions)      │
  └───────────┬─────────────────────┘
              │
              ▼
  ┌─────────────────────────────────┐
  │     MongoDB / Mongoose          │
  │  Room │ Teacher │ Subject       │
  │  Class │ TimetableEntry         │
  └─────────────────────────────────┘
```

---

## 📁 Project Structure

```
src/
├── agents/
│   └── timetableAgent.js       # OpenAI agent with function calling loop
├── models/
│   ├── Room.js                 # Room schema
│   ├── Teacher.js              # Teacher schema with availability
│   ├── Subject.js              # Subject schema
│   ├── Class.js                # Class schema
│   └── TimetableEntry.js       # Timetable entry schema
├── services/
│   └── timetableService.js     # Core scheduling logic & conflict detection
├── tools/
│   ├── scheduleClass.js        # scheduleClass tool definition + handler
│   ├── findTeacher.js          # findAvailableTeacher, getTeacherSchedule
│   ├── findRoom.js             # findAvailableRoom, getRoomSchedule
│   └── classTools.js           # moveClass, cancelClass, getClassTimetable
├── routes/
│   ├── aiRoutes.js             # POST /ai/prompt
│   └── timetableRoutes.js      # REST CRUD + timetable queries
├── controllers/
│   └── aiController.js         # Prompt handler
├── config/
│   ├── db.js                   # MongoDB connection
│   └── openai.js               # OpenAI client singleton
├── index.js                    # Express app entry point
└── seed.js                     # Sample data seeder
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- OpenAI API Key (GPT-4o access recommended)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/timetable_ai
OPENAI_API_KEY=sk-your-key-here
OPENAI_MODEL=gpt-4o
NODE_ENV=development
```

### 3. Seed Sample Data
```bash
npm run seed
```

### 4. Start Server
```bash
# Development (with hot reload)
npm run dev

# Production
npm start
```

---

## 📡 API Reference

### AI Prompt Endpoint

#### `POST /ai/prompt`

Send any natural language command to the timetable AI.

**Request Body:**
```json
{
  "message": "Schedule Math for Class 10A tomorrow at 10am",
  "history": []
}
```

**Response:**
```json
{
  "success": true,
  "response": "✅ Scheduled Mathematics for 10A on Tuesday from 10:00 to 11:00 in Room 201 with Dr. Sarah Johnson",
  "toolCalls": [
    {
      "name": "scheduleClass",
      "args": { "className": "10A", "subjectName": "Mathematics", "day": "Tuesday", "startTime": "10:00" },
      "result": { "success": true, "entry": { ... } }
    }
  ],
  "meta": {
    "iterations": 2,
    "usage": { "prompt_tokens": 850, "completion_tokens": 120, "total_tokens": 970 }
  }
}
```

---

### REST Endpoints

#### Rooms
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/rooms` | Create a room |
| GET | `/api/rooms` | List all rooms |
| GET | `/api/rooms/:id` | Get a room |
| PATCH | `/api/rooms/:id` | Update a room |
| DELETE | `/api/rooms/:id` | Deactivate a room |

#### Teachers
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/teachers` | Create a teacher |
| GET | `/api/teachers` | List teachers (filter: `?subject=Math`) |
| GET | `/api/teachers/:id` | Get a teacher |
| PATCH | `/api/teachers/:id` | Update a teacher |
| DELETE | `/api/teachers/:id` | Deactivate a teacher |

#### Subjects
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/subjects` | Create a subject |
| GET | `/api/subjects` | List subjects |
| GET | `/api/subjects/:id` | Get a subject |
| PATCH | `/api/subjects/:id` | Update a subject |

#### Classes
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/classes` | Create a class |
| GET | `/api/classes` | List classes (filter: `?grade=10`) |
| GET | `/api/classes/:id` | Get a class |
| PATCH | `/api/classes/:id` | Update a class |

#### Timetable Queries
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/timetable/class/:id` | Class timetable (add `?day=Monday`) |
| GET | `/api/timetable/teacher/:id` | Teacher schedule |
| GET | `/api/timetable/room/:id` | Room schedule |
| GET | `/api/timetable/day/:day` | All sessions on a given day |
| GET | `/api/timetable/entries` | All entries with filters |
| DELETE | `/api/timetable/entries/:id` | Cancel an entry |

---

## 💬 Natural Language Prompt Examples

### Scheduling
```
"Schedule Math for Class 10A tomorrow at 10am"
"Book a Chemistry class for 9B on Wednesday at 2pm for 90 minutes"
"Add a Biology session for Class 11A on Friday morning with Ms. Emily Roberts"
"Schedule Computer Science for 8A in the Computer Lab on Thursday at 3pm"
```

### Moving Sessions
```
"Move Physics class for 10A to Friday afternoon"
"Reschedule the Tuesday Chemistry session for 9B to Thursday at 11am"
"Change the Math class timing to Monday at 8am"
```

### Cancellations
```
"Cancel the Biology class for 10A on Monday"
"Cancel all Physics sessions for this week"
"Mark Tuesday's Chemistry class as cancelled - teacher is sick"
```

### Finding Resources
```
"Find an available teacher for Biology for Class 9"
"Which teacher is free tomorrow at 11am to teach Mathematics?"
"What rooms are available on Friday at 2pm?"
"Find a lab available on Wednesday morning"
```

### Viewing Schedules
```
"Show timetable for Class 8B"
"What does Dr. Sarah Johnson teach this week?"
"Show me Monday's full schedule"
"What's happening in Room 201 tomorrow?"
"Show Dr. Chen's schedule for Tuesday"
```

---

## ⚙️ Conflict Detection

The system automatically prevents these conflicts:

| Conflict Type | Description |
|---------------|-------------|
| **Teacher Conflict** | A teacher cannot teach two classes at the same time |
| **Room Conflict** | A room cannot host multiple classes at the same time |
| **Class Conflict** | A class cannot have multiple subjects at the same time |
| **Subject Mismatch** | Teachers are only assigned subjects they're qualified for |
| **Availability Check** | Teacher must be within their availability hours |

When a conflict is detected, the AI automatically:
1. Explains the conflict clearly
2. Suggests 3 alternative time slots
3. Optionally suggests alternative teachers or rooms

### Conflict Response Example
```json
{
  "success": false,
  "conflicts": [
    {
      "type": "TEACHER_CONFLICT",
      "message": "Teacher is already teaching Class 10B from 10:00 to 11:00 on Monday"
    }
  ],
  "alternatives": [
    { "day": "Monday", "startTime": "11:00", "endTime": "12:00" },
    { "day": "Monday", "startTime": "14:00", "endTime": "15:00" },
    { "day": "Monday", "startTime": "15:00", "endTime": "16:00" }
  ]
}
```

---

## 🧩 Data Models

### Room
```json
{
  "name": "Lab A",
  "capacity": 25,
  "building": "Science Block",
  "facilities": ["lab_equipment", "projector"]
}
```

### Teacher
```json
{
  "name": "Dr. Sarah Johnson",
  "email": "sarah@school.edu",
  "subjects": ["Mathematics", "Physics"],
  "availability": [
    { "day": "Monday", "start": "08:00", "end": "17:00" },
    { "day": "Tuesday", "start": "08:00", "end": "17:00" }
  ]
}
```

### Subject
```json
{
  "name": "Mathematics",
  "code": "MATH",
  "defaultDurationMinutes": 60
}
```

### Class
```json
{
  "name": "10A",
  "grade": 10,
  "section": "A",
  "studentCount": 29
}
```

### TimetableEntry
```json
{
  "classId": "<ObjectId>",
  "subjectId": "<ObjectId>",
  "teacherId": "<ObjectId>",
  "roomId": "<ObjectId>",
  "day": "Monday",
  "startTime": "10:00",
  "endTime": "11:00",
  "notes": "",
  "isCancelled": false
}
```

---

## 🔧 AI Agent Tools

| Tool | Description |
|------|-------------|
| `scheduleClass` | Create a new timetable session with conflict detection |
| `moveClass` | Relocate an existing session to a new time/day |
| `cancelClass` | Mark a session as cancelled |
| `findAvailableTeacher` | Find qualified, free teachers for a subject/time |
| `findAvailableRoom` | Find free rooms for a given time slot |
| `getClassTimetable` | Retrieve a class's weekly or daily schedule |
| `getTeacherSchedule` | View a teacher's teaching schedule |
| `getRoomSchedule` | View a room's booking schedule |
| `getDayTimetable` | See all sessions on a specific day |

---

## 🌐 Example cURL Commands

```bash
# Seed the database
npm run seed

# Send an AI prompt
curl -X POST http://localhost:3000/ai/prompt \
  -H "Content-Type: application/json" \
  -d '{"message": "Schedule Biology for Class 9A on Friday at 10am"}'

# Create a room
curl -X POST http://localhost:3000/api/rooms \
  -H "Content-Type: application/json" \
  -d '{"name": "Room 301", "capacity": 35, "building": "East Wing"}'

# Get Class 10A timetable
curl http://localhost:3000/api/timetable/class/10A

# Health check
curl http://localhost:3000/health
```

---

## 📊 MongoDB Indexes

Indexes are created for optimal query performance:

- `TimetableEntry`: compound indexes on `(teacherId, day, startTime)`, `(roomId, day, startTime)`, `(classId, day, startTime)`
- `Teacher`: indexes on `name`, `subjects`
- `Class`: unique compound index on `(grade, section)`
- `Subject`: unique index on `code`

---

## 🛡️ Error Handling

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": "Description of the error",
  "details": ["Validation detail 1", "Validation detail 2"]
}
```

HTTP Status codes used:
- `200` — Success
- `201` — Created
- `400` — Bad Request / Validation Error
- `404` — Not Found
- `409` — Conflict (duplicate key)
- `429` — Rate Limited (OpenAI)
- `500` — Internal Server Error
# AI-powered-timetable-management-system
#   t i m e t a b l e - b a c k e n d  
 #   t i m e t a b l e - b a c k e n d  
 