import {
  ACTIVITY_DAY,
  ACTIVITY_PERIODS,
  DAYS,
  MAX_TEACHER_HOURS,
  MIN_TEACHER_HOURS,
  PERIODS,
  isActivitySlot,
  makeSlotKey,
  parseSlotKey,
} from '../constants/schedule';
import {
  DayOfWeek,
  PeriodNumber,
  StudentGroup,
  Subject,
  Teacher,
  TeachingAssignment,
  TimetableData,
  TimetableSlot,
} from '../types';

export function splitHoursAutomatically(totalHours: number): number[] {
  if (totalHours <= 0) return [];
  if (totalHours === 1) return [1];
  if (totalHours === 2) return [2];
  if (totalHours === 3) return [3];
  if (totalHours === 4) return [2, 2];
  if (totalHours === 5) return [3, 2];
  if (totalHours === 6) return [3, 3];
  const blocks: number[] = [];
  let rem = totalHours;
  while (rem > 0) {
    if (rem === 4) {
      blocks.push(2, 2);
      rem = 0;
    } else if (rem >= 3) {
      blocks.push(3);
      rem -= 3;
    } else {
      blocks.push(rem);
      rem = 0;
    }
  }
  return blocks;
}

export function calculateTeacherWeeklyHours(
  assignments: TeachingAssignment[],
  subjects: Subject[]
): Record<string, number> {
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const hours: Record<string, number> = {};
  for (const a of assignments) {
    const subj = subjectMap.get(a.subjectId);
    if (!subj) continue;
    hours[a.teacherId] = (hours[a.teacherId] || 0) + subj.totalHours;
  }
  return hours;
}

interface BlockTask {
  assignment: TeachingAssignment;
  subject: Subject;
  length: number;
  blockIndex: number;
}

export function generateTimetable(params: {
  semesterId: string;
  teachers: Teacher[];
  subjects: Subject[];
  groups: StudentGroup[];
  assignments: TeachingAssignment[];
}): TimetableData {
  const { semesterId, teachers, subjects, groups, assignments } = params;
  const semesterAssignments = assignments.filter((a) => a.semesterId === semesterId);
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(teachers.map((t) => [t.id, t]));
  const warnings: string[] = [];

  // 1. Check Hard Constraint: Teacher 18-50 periods/week (warn and proceed)
  const teacherHours = calculateTeacherWeeklyHours(semesterAssignments, subjects);
  for (const t of teachers) {
    const h = teacherHours[t.id] || 0;
    if (h < MIN_TEACHER_HOURS || h > MAX_TEACHER_HOURS) {
      warnings.push(
        `ครู ${t.name} มีคาบสอน ${h} คาบ/สัปดาห์ (เกณฑ์คือ ${MIN_TEACHER_HOURS}-${MAX_TEACHER_HOURS} คาบ)`
      );
    }
  }

  // Occupancy maps
  const teacherBusy = new Set<string>(); // `${teacherId}|${day}|${period}`
  const groupBusy = new Set<string>();   // `${groupId}|${day}|${period}`
  const roomBusy = new Set<string>();    // `${roomId}|${day}|${period}`
  const assignmentDays = new Map<string, Set<DayOfWeek>>();

  const slots: TimetableSlot[] = [];

  // Reserve Wednesday Periods 8-9 for Activity (Hard Constraint)
  for (const p of ACTIVITY_PERIODS) {
    slots.push({
      id: `activity-${ACTIVITY_DAY}-${p}`,
      day: ACTIVITY_DAY,
      period: p,
      type: 'activity',
      subjectCode: 'กิจกรรม',
      subjectName: 'คาบกิจกรรม (สงวนเวลาตามเงื่อนไขหลัก)',
      groupIds: groups.map((g) => g.id),
    });
  }

  const isSlotFreeForTask = (
    task: { assignment: TeachingAssignment },
    day: DayOfWeek,
    period: PeriodNumber
  ): boolean => {
    if (isActivitySlot(day, period)) return false;

    const tKey = `${task.assignment.teacherId}|${day}|${period}`;
    if (teacherBusy.has(tKey)) return false;

    if (!task.assignment.isOffsite && task.assignment.roomId) {
      const rKey = `${task.assignment.roomId}|${day}|${period}`;
      if (roomBusy.has(rKey)) return false;
    }

    for (const gid of task.assignment.groupIds) {
      if (groupBusy.has(`${gid}|${day}|${period}`)) return false;
      // Lunch break rule: at least one of period 4 or 5 must remain free per day per group
      if (period === 4 && groupBusy.has(`${gid}|${day}|5`)) return false;
      if (period === 5 && groupBusy.has(`${gid}|${day}|4`)) return false;
    }
    return true;
  };

  // Build block tasks
  const tasks: BlockTask[] = [];
  for (const a of semesterAssignments) {
    const subj = subjectMap.get(a.subjectId);
    if (!subj || subj.totalHours <= 0) continue;
    const lengths = splitHoursAutomatically(subj.totalHours);
    lengths.forEach((len, idx) => {
      tasks.push({ assignment: a, subject: subj, length: len, blockIndex: idx });
    });
  }

  // Most constrained first: merged groups > larger block > higher teacher load
  tasks.sort((a, b) => {
    const gDiff = b.assignment.groupIds.length - a.assignment.groupIds.length;
    if (gDiff !== 0) return gDiff;
    const lDiff = b.length - a.length;
    if (lDiff !== 0) return lDiff;
    return (teacherHours[b.assignment.teacherId] || 0) - (teacherHours[a.assignment.teacherId] || 0);
  });

  const placeBlock = (
    task: BlockTask,
    day: DayOfWeek,
    startPeriod: PeriodNumber
  ): boolean => {
    const periods: PeriodNumber[] = [];
    for (let i = 0; i < task.length; i++) {
      const p = (startPeriod + i) as PeriodNumber;
      if (p > 11 || !isSlotFreeForTask(task, day, p)) return false;
      periods.push(p);
    }
    // Also ensure a single multi-hour block doesn't consume both 4 and 5
    if (periods.includes(4) && periods.includes(5)) return false;

    const teacher = teacherMap.get(task.assignment.teacherId);
    for (const p of periods) {
      teacherBusy.add(`${task.assignment.teacherId}|${day}|${p}`);
      if (!task.assignment.isOffsite && task.assignment.roomId) {
        roomBusy.add(`${task.assignment.roomId}|${day}|${p}`);
      }
      for (const gid of task.assignment.groupIds) {
        groupBusy.add(`${gid}|${day}|${p}`);
      }
      const slotKey = makeSlotKey(day, p);
      const softViolations: string[] = [];
      if (teacher?.unavailableSlots.includes(slotKey)) {
        softViolations.push('ลงในคาบที่ครูไม่สะดวกสอน');
      }
      slots.push({
        id: `${task.assignment.id}-${day}-${p}`,
        day,
        period: p,
        type: 'teach',
        assignmentId: task.assignment.id,
        subjectId: task.subject.id,
        subjectCode: task.subject.code,
        subjectName: task.subject.name,
        teacherId: task.assignment.teacherId,
        groupIds: task.assignment.groupIds,
        roomId: task.assignment.roomId,
        isOffsite: task.assignment.isOffsite,
        softViolations: softViolations.length > 0 ? softViolations : undefined,
      });
    }

    if (!assignmentDays.has(task.assignment.id)) {
      assignmentDays.set(task.assignment.id, new Set());
    }
    assignmentDays.get(task.assignment.id)!.add(day);
    return true;
  };

  const scoreCandidate = (
    task: BlockTask,
    day: DayOfWeek,
    startPeriod: PeriodNumber
  ): number | null => {
    const periods: PeriodNumber[] = [];
    for (let i = 0; i < task.length; i++) {
      const p = (startPeriod + i) as PeriodNumber;
      if (p > 11 || !isSlotFreeForTask(task, day, p)) return null;
      periods.push(p);
    }
    if (periods.includes(4) && periods.includes(5)) return null;

    let penalty = 0;
    const teacher = teacherMap.get(task.assignment.teacherId);

    for (const p of periods) {
      const sk = makeSlotKey(day, p);
      if (teacher?.unavailableSlots.includes(sk)) penalty += 100;
      if (teacher?.homeroomSlot === sk) penalty += 50;
      if (p >= 10) penalty += 8; // prefer daytime over evening 17:30-19:30
      if (p >= 8) penalty += 2;
    }

    if (assignmentDays.get(task.assignment.id)?.has(day)) {
      penalty += 15; // prefer spreading same subject across days
    }

    return penalty;
  };

  const unplacedAssignments: string[] = [];

  const tryPlaceTask = (task: BlockTask): boolean => {
    let best: { day: DayOfWeek; period: PeriodNumber; score: number } | null = null;
    for (const d of DAYS) {
      for (const pObj of PERIODS) {
        const s = scoreCandidate(task, d.key, pObj.number);
        if (s !== null && (best === null || s < best.score)) {
          best = { day: d.key, period: pObj.number, score: s };
        }
      }
    }
    if (best) {
      return placeBlock(task, best.day, best.period);
    }
    return false;
  };

  for (const task of tasks) {
    if (tryPlaceTask(task)) continue;

    // Fallback: split block into 1-hour chunks if contiguous block failed
    if (task.length > 1) {
      let allSubPlaced = true;
      for (let i = 0; i < task.length; i++) {
        const subTask: BlockTask = { ...task, length: 1, blockIndex: task.blockIndex * 10 + i };
        if (!tryPlaceTask(subTask)) {
          allSubPlaced = false;
        }
      }
      if (!allSubPlaced) {
        unplacedAssignments.push(`${task.subject.code} ${task.subject.name}`);
      }
    } else {
      unplacedAssignments.push(`${task.subject.code} ${task.subject.name}`);
    }
  }

  // Soft Constraint 2: Place Homeroom (1 period) if configured and free
  let homeroomTotal = 0;
  let homeroomPlaced = 0;
  for (const t of teachers) {
    if (!t.homeroomSlot) continue;
    homeroomTotal++;
    const { day, period } = parseSlotKey(t.homeroomSlot);
    if (isActivitySlot(day, period) || teacherBusy.has(`${t.id}|${day}|${period}`)) {
      warnings.push(`ไม่สามารถลงคาบ Homeroom ของ ${t.name} (${t.homeroomSlot}) ได้เนื่องจากติดคาบสอน/กิจกรรม`);
      continue;
    }
    teacherBusy.add(`${t.id}|${day}|${period}`);
    slots.push({
      id: `homeroom-${t.id}-${day}-${period}`,
      day,
      period,
      type: 'homeroom',
      subjectCode: 'Homeroom',
      subjectName: `Homeroom (${t.shortName || t.name})`,
      teacherId: t.id,
      groupIds: [],
    });
    homeroomPlaced++;
  }

  // Determine each group's break period (4 or 5) per day
  const groupBreaks: Record<string, Record<DayOfWeek, 4 | 5>> = {};
  for (const g of groups) {
    groupBreaks[g.id] = { mon: 4, tue: 4, wed: 4, thu: 4, fri: 4 };
    for (const d of DAYS) {
      const p4Busy = groupBusy.has(`${g.id}|${d.key}|4`);
      groupBreaks[g.id][d.key] = p4Busy ? 5 : 4;
    }
  }

  const unavailableViolations = slots.filter(
    (s) => s.softViolations && s.softViolations.length > 0
  ).length;

  return {
    id: `tt-${semesterId}`,
    semesterId,
    generatedAt: new Date().toISOString(),
    slots,
    groupBreaks,
    warnings,
    unplacedAssignments: Array.from(new Set(unplacedAssignments)),
    softSummary: {
      unavailableViolations,
      homeroomPlaced,
      homeroomTotal,
    },
  };
}

