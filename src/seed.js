// src/seed.js
// Run: node src/seed.js
'use strict';

require('dotenv').config();
const mongoose = require('mongoose');

const Room = require('./models/Room');
const Teacher = require('./models/Teacher');
const Subject = require('./models/Subject');
const Class = require('./models/Class');
const TimetableEntry = require('./models/TimetableEntry');

const MONGODB_URI = process.env.MONGODB_URI 
console.log(MONGODB_URI)

const rooms = [
  { name: 'Room 101', capacity: 35, building: 'Main Block', facilities: ['projector', 'whiteboard'] },
  { name: 'Room 102', capacity: 35, building: 'Main Block', facilities: ['whiteboard'] },
  { name: 'Room 201', capacity: 40, building: 'Main Block', facilities: ['projector', 'whiteboard', 'ac'] },
  { name: 'Room 202', capacity: 40, building: 'Main Block', facilities: ['whiteboard', 'ac'] },
  { name: 'Lab A',    capacity: 25, building: 'Science Block', facilities: ['lab_equipment', 'projector'] },
  { name: 'Lab B',    capacity: 25, building: 'Science Block', facilities: ['lab_equipment'] },
  { name: 'Computer Lab', capacity: 30, building: 'Tech Block', facilities: ['computers', 'projector'] },
  { name: 'Hall 1',  capacity: 80, building: 'Main Block', facilities: ['projector', 'sound_system'] },
];

const subjects = [
  { name: 'Mathematics',      code: 'MATH', defaultDurationMinutes: 60 },
  { name: 'Physics',          code: 'PHY',  defaultDurationMinutes: 60 },
  { name: 'Chemistry',        code: 'CHEM', defaultDurationMinutes: 60 },
  { name: 'Biology',          code: 'BIO',  defaultDurationMinutes: 60 },
  { name: 'English',          code: 'ENG',  defaultDurationMinutes: 60 },
  { name: 'History',          code: 'HIST', defaultDurationMinutes: 60 },
  { name: 'Geography',        code: 'GEO',  defaultDurationMinutes: 60 },
  { name: 'Computer Science', code: 'CS',   defaultDurationMinutes: 60 },
  { name: 'Physical Education', code: 'PE', defaultDurationMinutes: 60 },
  { name: 'Art',              code: 'ART',  defaultDurationMinutes: 60 },
];

const weekdayAvailability = [
  { day: 'Monday',    start: '08:00', end: '17:00' },
  { day: 'Tuesday',   start: '08:00', end: '17:00' },
  { day: 'Wednesday', start: '08:00', end: '17:00' },
  { day: 'Thursday',  start: '08:00', end: '17:00' },
  { day: 'Friday',    start: '08:00', end: '17:00' },
];

const teachers = [
  {
    name: 'Dr. Sarah Johnson',
    email: 'sarah.johnson@school.edu',
    subjects: ['Mathematics', 'Physics'],
    availability: weekdayAvailability,
  },
  {
    name: 'Mr. David Chen',
    email: 'david.chen@school.edu',
    subjects: ['Physics', 'Chemistry'],
    availability: [
      { day: 'Monday',    start: '09:00', end: '16:00' },
      { day: 'Tuesday',   start: '09:00', end: '16:00' },
      { day: 'Wednesday', start: '09:00', end: '16:00' },
      { day: 'Thursday',  start: '09:00', end: '16:00' },
      { day: 'Friday',    start: '09:00', end: '14:00' },
    ],
  },
  {
    name: 'Ms. Emily Roberts',
    email: 'emily.roberts@school.edu',
    subjects: ['Biology', 'Chemistry'],
    availability: weekdayAvailability,
  },
  {
    name: 'Prof. Michael Williams',
    email: 'michael.williams@school.edu',
    subjects: ['Mathematics'],
    availability: [
      { day: 'Monday',    start: '10:00', end: '17:00' },
      { day: 'Tuesday',   start: '10:00', end: '17:00' },
      { day: 'Wednesday', start: '10:00', end: '17:00' },
      { day: 'Thursday',  start: '10:00', end: '17:00' },
      { day: 'Friday',    start: '10:00', end: '17:00' },
    ],
  },
  {
    name: 'Mrs. Patricia Brown',
    email: 'patricia.brown@school.edu',
    subjects: ['English', 'History'],
    availability: weekdayAvailability,
  },
  {
    name: 'Mr. James Wilson',
    email: 'james.wilson@school.edu',
    subjects: ['History', 'Geography'],
    availability: weekdayAvailability,
  },
  {
    name: 'Ms. Lisa Zhang',
    email: 'lisa.zhang@school.edu',
    subjects: ['Computer Science', 'Mathematics'],
    availability: [
      { day: 'Monday',    start: '08:00', end: '16:00' },
      { day: 'Tuesday',   start: '08:00', end: '16:00' },
      { day: 'Wednesday', start: '08:00', end: '16:00' },
      { day: 'Thursday',  start: '08:00', end: '16:00' },
      { day: 'Friday',    start: '08:00', end: '13:00' },
    ],
  },
  {
    name: 'Mr. Robert Martinez',
    email: 'robert.martinez@school.edu',
    subjects: ['Physical Education', 'Biology'],
    availability: weekdayAvailability,
  },
];

const classes = [
  { name: '8A',  grade: 8,  section: 'A', studentCount: 30 },
  { name: '8B',  grade: 8,  section: 'B', studentCount: 32 },
  { name: '9A',  grade: 9,  section: 'A', studentCount: 28 },
  { name: '9B',  grade: 9,  section: 'B', studentCount: 31 },
  { name: '10A', grade: 10, section: 'A', studentCount: 29 },
  { name: '10B', grade: 10, section: 'B', studentCount: 30 },
  { name: '11A', grade: 11, section: 'A', studentCount: 25 },
  { name: '11B', grade: 11, section: 'B', studentCount: 26 },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      Room.deleteMany({}),
      Teacher.deleteMany({}),
      Subject.deleteMany({}),
      Class.deleteMany({}),
      TimetableEntry.deleteMany({}),
    ]);
    console.log('🗑️  Cleared existing data');

    // Insert base data
    const [insertedRooms, insertedSubjects, insertedTeachers, insertedClasses] = await Promise.all([
      Room.insertMany(rooms),
      Subject.insertMany(subjects),
      Teacher.insertMany(teachers),
      Class.insertMany(classes),
    ]);

    console.log(`✅ Inserted ${insertedRooms.length} rooms`);
    console.log(`✅ Inserted ${insertedSubjects.length} subjects`);
    console.log(`✅ Inserted ${insertedTeachers.length} teachers`);
    console.log(`✅ Inserted ${insertedClasses.length} classes`);

    // Create a sample timetable
    const subjectMap = Object.fromEntries(insertedSubjects.map((s) => [s.name, s._id]));
    const teacherMap = Object.fromEntries(insertedTeachers.map((t) => [t.name, t._id]));
    const classMap   = Object.fromEntries(insertedClasses.map((c) => [c.name, c._id]));
    const roomMap    = Object.fromEntries(insertedRooms.map((r) => [r.name, r._id]));

    const sampleEntries = [
      // Class 10A - Monday
      {
        classId:   classMap['10A'],
        subjectId: subjectMap['Mathematics'],
        teacherId: teacherMap['Dr. Sarah Johnson'],
        roomId:    roomMap['Room 201'],
        day: 'Monday', startTime: '08:00', endTime: '09:00',
      },
      {
        classId:   classMap['10A'],
        subjectId: subjectMap['Physics'],
        teacherId: teacherMap['Mr. David Chen'],
        roomId:    roomMap['Lab A'],
        day: 'Monday', startTime: '10:00', endTime: '11:00',
      },
      {
        classId:   classMap['10A'],
        subjectId: subjectMap['English'],
        teacherId: teacherMap['Mrs. Patricia Brown'],
        roomId:    roomMap['Room 201'],
        day: 'Monday', startTime: '11:00', endTime: '12:00',
      },
      // Class 10A - Tuesday
      {
        classId:   classMap['10A'],
        subjectId: subjectMap['Chemistry'],
        teacherId: teacherMap['Ms. Emily Roberts'],
        roomId:    roomMap['Lab B'],
        day: 'Tuesday', startTime: '09:00', endTime: '10:00',
      },
      {
        classId:   classMap['10A'],
        subjectId: subjectMap['Biology'],
        teacherId: teacherMap['Ms. Emily Roberts'],
        roomId:    roomMap['Lab A'],
        day: 'Tuesday', startTime: '11:00', endTime: '12:00',
      },
      // Class 9A - Monday
      {
        classId:   classMap['9A'],
        subjectId: subjectMap['Mathematics'],
        teacherId: teacherMap['Prof. Michael Williams'],
        roomId:    roomMap['Room 101'],
        day: 'Monday', startTime: '08:00', endTime: '09:00',
      },
      {
        classId:   classMap['9A'],
        subjectId: subjectMap['Biology'],
        teacherId: teacherMap['Mr. Robert Martinez'],
        roomId:    roomMap['Lab B'],
        day: 'Monday', startTime: '10:00', endTime: '11:00',
      },
      // Class 9B - Wednesday
      {
        classId:   classMap['9B'],
        subjectId: subjectMap['Computer Science'],
        teacherId: teacherMap['Ms. Lisa Zhang'],
        roomId:    roomMap['Computer Lab'],
        day: 'Wednesday', startTime: '09:00', endTime: '10:00',
      },
      {
        classId:   classMap['9B'],
        subjectId: subjectMap['Mathematics'],
        teacherId: teacherMap['Prof. Michael Williams'],
        roomId:    roomMap['Room 102'],
        day: 'Wednesday', startTime: '11:00', endTime: '12:00',
      },
      // Class 8B - Thursday
      {
        classId:   classMap['8B'],
        subjectId: subjectMap['English'],
        teacherId: teacherMap['Mrs. Patricia Brown'],
        roomId:    roomMap['Room 101'],
        day: 'Thursday', startTime: '09:00', endTime: '10:00',
      },
      {
        classId:   classMap['8B'],
        subjectId: subjectMap['History'],
        teacherId: teacherMap['Mr. James Wilson'],
        roomId:    roomMap['Room 102'],
        day: 'Thursday', startTime: '10:00', endTime: '11:00',
      },
    ];

    const insertedEntries = await TimetableEntry.insertMany(sampleEntries);
    console.log(`✅ Inserted ${insertedEntries.length} sample timetable entries`);

    console.log('\n🎉 Database seeded successfully!');
    console.log('\nSample data summary:');
    console.log('  Classes: 8A, 8B, 9A, 9B, 10A, 10B, 11A, 11B');
    console.log('  Subjects: Math, Physics, Chemistry, Biology, English, History, Geography, CS, PE, Art');
    console.log('  Teachers: 8 teachers across various subjects');
    console.log('  Rooms: 8 rooms including labs and computer lab');
    console.log('\nTry these prompts:');
    console.log('  "Show timetable for Class 10A"');
    console.log('  "Schedule Chemistry for 9A on Wednesday at 2pm"');
    console.log('  "Find an available teacher for Biology on Friday at 10am"');
    console.log('  "Which rooms are free on Monday at 11am?"');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

seed();
