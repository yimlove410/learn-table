export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';
export type PeriodNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type SlotKey = `${DayOfWeek}-${PeriodNumber}`;

export interface SchoolInfo {
  id: string;
  name: string;
  signatories: {
    headOfDepartment: string;
    headOfCurriculum: string;
    deputyDirector: string;
    director: string;
  };
}

export interface Department {
  id: string;
  code: string;
  name: string;
}

export interface Semester {
  id: string;
  term: string;
  academicYear: string;
  isActive: boolean;
}

export interface Teacher {
  id: string;
  code: string;
  name: string;
  shortName: string;
  education: string;
  position: string;
  departmentId: string;
  unavailableSlots: SlotKey[];
  homeroomSlot: SlotKey | null;
}

export interface StudentGroup {
  id: string;
  code: string;
  name: string;
  shortName: string;
  level: string;
  departmentId: string;
}

export type RoomType = 'lab' | 'lecture' | 'offsite';

export interface Room {
  id: string;
  code: string;
  name: string;
  type: RoomType;
  capacity: number;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  theoryHours: number;
  practiceHours: number;
  credits: number;
  totalHours: number;
  roomType: RoomType;
}

export interface TeachingAssignment {
  id: string;
  semesterId: string;
  subjectId: string;
  teacherId: string;
  groupIds: string[];
  roomId: string;
  isOffsite: boolean;
}

export interface TimetableSlot {
  id: string;
  day: DayOfWeek;
  period: PeriodNumber;
  type: 'teach' | 'activity' | 'homeroom';
  assignmentId?: string;
  subjectId?: string;
  subjectCode?: string;
  subjectName?: string;
  teacherId?: string;
  groupIds: string[];
  roomId?: string;
  isOffsite?: boolean;
  softViolations?: string[];
}

export interface TimetableData {
  id: string;
  semesterId: string;
  generatedAt: string;
  slots: TimetableSlot[];
  groupBreaks: Record<string, Record<DayOfWeek, 4 | 5>>;
  warnings: string[];
  unplacedAssignments: string[];
  softSummary: {
    unavailableViolations: number;
    homeroomPlaced: number;
    homeroomTotal: number;
  };
}

export interface AppDataState {
  schools: SchoolInfo[];
  departments: Department[];
  semesters: Semester[];
  teachers: Teacher[];
  studentGroups: StudentGroup[];
  rooms: Room[];
  subjects: Subject[];
  assignments: TeachingAssignment[];
  timetable: TimetableData | null;
}

