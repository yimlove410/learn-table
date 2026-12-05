import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  SEED_ASSIGNMENTS,
  SEED_DEPARTMENTS,
  SEED_ROOMS,
  SEED_SCHOOLS,
  SEED_SEMESTERS,
  SEED_STUDENT_GROUPS,
  SEED_SUBJECTS,
  SEED_TEACHERS,
} from '../data/seedData';
import {
  AppDataState,
  Department,
  Room,
  SchoolInfo,
  Semester,
  StudentGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  TimetableData,
} from '../types';

export const COLLECTIONS = {
  schools: 'schools',
  departments: 'departments',
  semesters: 'semesters',
  teachers: 'teachers',
  studentGroups: 'studentGroups',
  rooms: 'rooms',
  subjects: 'subjects',
  assignments: 'teachingAssignments',
  timetables: 'timetables',
} as const;

async function fetchCollection<T>(name: string): Promise<T[]> {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
}

export async function loadAllData(): Promise<AppDataState> {
  const [
    schools,
    departments,
    semesters,
    teachers,
    studentGroups,
    rooms,
    subjects,
    assignments,
    timetables,
  ] = await Promise.all([
    fetchCollection<SchoolInfo>(COLLECTIONS.schools),
    fetchCollection<Department>(COLLECTIONS.departments),
    fetchCollection<Semester>(COLLECTIONS.semesters),
    fetchCollection<Teacher>(COLLECTIONS.teachers),
    fetchCollection<StudentGroup>(COLLECTIONS.studentGroups),
    fetchCollection<Room>(COLLECTIONS.rooms),
    fetchCollection<Subject>(COLLECTIONS.subjects),
    fetchCollection<TeachingAssignment>(COLLECTIONS.assignments),
    fetchCollection<TimetableData>(COLLECTIONS.timetables),
  ]);

  const activeSem = semesters.find((s) => s.isActive) || semesters[0];
  const timetable =
    (activeSem && timetables.find((t) => t.semesterId === activeSem.id)) ||
    timetables[0] ||
    null;

  return {
    schools,
    departments,
    semesters,
    teachers,
    studentGroups,
    rooms,
    subjects,
    assignments,
    timetable,
  };
}

export async function seedDatabase(): Promise<void> {
  const batch = writeBatch(db);

  for (const item of SEED_SCHOOLS) {
    batch.set(doc(db, COLLECTIONS.schools, item.id), item);
  }
  for (const item of SEED_DEPARTMENTS) {
    batch.set(doc(db, COLLECTIONS.departments, item.id), item);
  }
  for (const item of SEED_SEMESTERS) {
    batch.set(doc(db, COLLECTIONS.semesters, item.id), item);
  }
  for (const item of SEED_TEACHERS) {
    batch.set(doc(db, COLLECTIONS.teachers, item.id), item);
  }
  for (const item of SEED_STUDENT_GROUPS) {
    batch.set(doc(db, COLLECTIONS.studentGroups, item.id), item);
  }
  for (const item of SEED_ROOMS) {
    batch.set(doc(db, COLLECTIONS.rooms, item.id), item);
  }
  for (const item of SEED_SUBJECTS) {
    batch.set(doc(db, COLLECTIONS.subjects, item.id), item);
  }
  for (const item of SEED_ASSIGNMENTS) {
    batch.set(doc(db, COLLECTIONS.assignments, item.id), item);
  }

  await batch.commit();
}

export async function saveEntity<T extends { id: string }>(
  colName: string,
  item: T
): Promise<void> {
  await setDoc(doc(db, colName, item.id), item);
}

export async function removeEntity(colName: string, id: string): Promise<void> {
  await deleteDoc(doc(db, colName, id));
}

export async function saveTimetable(timetable: TimetableData): Promise<void> {
  await setDoc(doc(db, COLLECTIONS.timetables, timetable.id), timetable);
}

