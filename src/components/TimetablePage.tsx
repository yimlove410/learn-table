import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Move,
  Play,
  Printer,
  Sparkles,
} from 'lucide-react';
import { DAYS, PERIODS, isActivitySlot } from '../constants/schedule';
import { AppDataState, DayOfWeek, PeriodNumber, TimetableData, TimetableSlot } from '../types';
import { generateTimetable } from '../utils/scheduler';

interface TimetablePageProps {
  data: AppDataState;
  onSaveTimetable: (tt: TimetableData) => Promise<void>;
}

type ViewMode = 'teacher' | 'group' | 'room';

export const TimetablePage: React.FC<TimetablePageProps> = ({
  data,
  onSaveTimetable,
}) => {
  const activeSemester =
    data.semesters.find((s) => s.isActive) || data.semesters[0];

  const [viewMode, setViewMode] = useState<ViewMode>('teacher');
  const [selectedId, setSelectedId] = useState<string>(
    data.teachers[0]?.id || ''
  );
  const [selectedSlot, setSelectedSlot] = useState<TimetableSlot | null>(null);
  const [moveError, setMoveError] = useState('');
  const [generating, setGenerating] = useState(false);

  const timetable = data.timetable;
  const school = data.schools[0];
  const dept = data.departments[0];

  const teacherMap = new Map(data.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(data.studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(data.rooms.map((r) => [r.id, r]));
  const subjectMap = new Map(data.subjects.map((s) => [s.id, s]));

  const currentId =
    viewMode === 'teacher'
      ? teacherMap.has(selectedId)
        ? selectedId
        : data.teachers[0]?.id || ''
      : viewMode === 'group'
      ? groupMap.has(selectedId)
        ? selectedId
        : data.studentGroups[0]?.id || ''
      : roomMap.has(selectedId)
      ? selectedId
      : data.rooms[0]?.id || '';

  const handleAutoSchedule = async () => {
    if (!activeSemester) return;
    setGenerating(true);
    setMoveError('');
    setSelectedSlot(null);
    try {
      const result = generateTimetable({
        semesterId: activeSemester.id,
        teachers: data.teachers,
        subjects: data.subjects,
        groups: data.studentGroups,
        assignments: data.assignments,
      });
      await onSaveTimetable(result);
    } finally {
      setGenerating(false);
    }
  };

  const getSlotAt = (day: DayOfWeek, period: PeriodNumber): TimetableSlot | undefined => {
    if (!timetable) return undefined;
    if (isActivitySlot(day, period)) {
      return timetable.slots.find((s) => s.day === day && s.period === period && s.type === 'activity');
    }
    return timetable.slots.find((s) => {
      if (s.day !== day || s.period !== period) return false;
      if (viewMode === 'teacher') return s.teacherId === currentId;
      if (viewMode === 'group') return s.groupIds.includes(currentId);
      return !s.isOffsite && s.roomId === currentId;
    });
  };

  const handleCellClick = async (day: DayOfWeek, period: PeriodNumber) => {
    if (!timetable) return;
    setMoveError('');
    const existing = getSlotAt(day, period);

    if (!selectedSlot) {
      if (existing && existing.type === 'teach') {
        setSelectedSlot(existing);
      }
      return;
    }

    if (selectedSlot.id === existing?.id) {
      setSelectedSlot(null);
      return;
    }

    if (isActivitySlot(day, period)) {
      setMoveError('วันพุธ คาบ 8-9 สงวนไว้สำหรับคาบกิจกรรม');
      return;
    }

    if (existing) {
      setMoveError('ช่องปลายทางไม่ว่าง กรุณาเลือกช่องว่างเพื่อย้ายคาบ');
      return;
    }

    // Validate Hard Constraints for moving selectedSlot to (day, period)
    const conflicts = timetable.slots.filter(
      (s) => s.id !== selectedSlot.id && s.day === day && s.period === period
    );
    if (conflicts.some((s) => s.teacherId === selectedSlot.teacherId)) {
      setMoveError('ครูผู้สอนมีคาบอื่นในเวลานี้แล้ว');
      return;
    }
    if (
      !selectedSlot.isOffsite &&
      selectedSlot.roomId &&
      conflicts.some((s) => !s.isOffsite && s.roomId === selectedSlot.roomId)
    ) {
      setMoveError('ห้องเรียนนี้ถูกใช้งานในคาบนี้แล้ว');
      return;
    }
    for (const gid of selectedSlot.groupIds) {
      if (conflicts.some((s) => s.groupIds.includes(gid))) {
        setMoveError(`กลุ่มเรียน ${groupMap.get(gid)?.shortName || gid} มีเรียนในคาบนี้แล้ว`);
        return;
      }
      if (period === 4 || period === 5) {
        const otherP = period === 4 ? 5 : 4;
        const otherBusy = timetable.slots.some(
          (s) =>
            s.id !== selectedSlot.id &&
            s.day === day &&
            s.period === otherP &&
            s.groupIds.includes(gid)
        );
        if (otherBusy) {
          setMoveError(`กลุ่ม ${groupMap.get(gid)?.shortName || gid} ต้องมีคาบพักกลางวัน (คาบ 4 หรือ 5) อย่างน้อย 1 คาบ`);
          return;
        }
      }
    }

    const updatedSlots = timetable.slots.map((s) =>
      s.id === selectedSlot.id ? { ...s, day, period } : s
    );
    setSelectedSlot(null);
    await onSaveTimetable({ ...timetable, slots: updatedSlots });
  };

  // Summary subjects for selected teacher (for Print View header like Excel)
  const selectedTeacher = viewMode === 'teacher' ? teacherMap.get(currentId) : undefined;
  const teacherSubjectSummary = React.useMemo(() => {
    if (!timetable || viewMode !== 'teacher') return [];
    const map = new Map<string, { code: string; name: string; t: number; p: number; c: number; count: number }>();
    for (const s of timetable.slots) {
      if (s.type !== 'teach' || s.teacherId !== currentId || !s.subjectId) continue;
      const subj = subjectMap.get(s.subjectId);
      const prev = map.get(s.subjectId) || {
        code: s.subjectCode || '',
        name: s.subjectName || '',
        t: subj?.theoryHours || 0,
        p: subj?.practiceHours || 0,
        c: subj?.credits || 0,
        count: 0,
      };
      prev.count += 1;
      map.set(s.subjectId, prev);
    }
    return Array.from(map.values());
  }, [timetable, viewMode, currentId, subjectMap]);

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">จัดตารางสอนอัตโนมัติ &amp; แสดงผล</h2>
          <p className="text-sm text-slate-500">
            คลิกคาบเรียนแล้วย้ายไปช่องว่างเพื่อปรับแต่งด้วยมือ พร้อมเช็กเงื่อนไขหลักอัตโนมัติ
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleAutoSchedule}
            disabled={generating}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-60"
          >
            <Play className="w-4 h-4" />
            {generating ? 'กำลังจัดตาราง...' : 'Auto-Schedule จัดตารางอัตโนมัติ'}
          </button>
          <button
            onClick={() => window.print()}
            disabled={!timetable}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            พิมพ์ / PDF
          </button>
        </div>
      </div>

      {/* Warnings & Summary */}
      {timetable && (
        <div className="no-print grid md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-xs space-y-1.5">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              สรุปผลการจัดตาราง ({new Date(timetable.generatedAt).toLocaleString('th-TH')})
            </div>
            <div className="text-slate-600">
              • ลงตารางแล้ว {timetable.slots.filter((s) => s.type === 'teach').length} คาบสอน |
              ละเมิดคาบไม่สะดวก {timetable.softSummary.unavailableViolations} คาบ |
              Homeroom {timetable.softSummary.homeroomPlaced}/{timetable.softSummary.homeroomTotal} คาบ
            </div>
            {timetable.unplacedAssignments.length > 0 && (
              <div className="text-rose-600 font-medium">
                • วิชาที่ยังลงไม่ครบ: {timetable.unplacedAssignments.join(', ')}
              </div>
            )}
          </div>

          {timetable.warnings.length > 0 ? (
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-xs text-amber-800 space-y-1 max-h-32 overflow-y-auto">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                การแจ้งเตือน ({timetable.warnings.length} รายการ)
              </div>
              {timetable.warnings.map((w, i) => (
                <div key={i}>• {w}</div>
              ))}
            </div>
          ) : (
            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              ผ่านเงื่อนไขหลักและเงื่อนไขรองครบทุกรายการ
            </div>
          )}
        </div>
      )}

      {/* View Filter */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {(
            [
              { key: 'teacher', label: 'มุมมองรายครู' },
              { key: 'group', label: 'มุมมองรายกลุ่มเรียน' },
              { key: 'room', label: 'มุมมองรายห้องเรียน' },
            ] as { key: ViewMode; label: string }[]
          ).map((m) => (
            <button
              key={m.key}
              onClick={() => {
                setViewMode(m.key);
                setSelectedSlot(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                viewMode === m.key
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <select
          value={currentId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setSelectedSlot(null);
          }}
          className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm font-medium min-w-[240px]"
        >
          {viewMode === 'teacher' &&
            data.teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          {viewMode === 'group' &&
            data.studentGroups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortName} - {g.name}
              </option>
            ))}
          {viewMode === 'room' &&
            data.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code} - {r.name}
              </option>
            ))}
        </select>
      </div>

      {selectedSlot && (
        <div className="no-print p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs flex items-center justify-between">
          <span className="flex items-center gap-2 font-medium">
            <Move className="w-4 h-4" />
            กำลังเลือกย้าย: {selectedSlot.subjectCode} ({selectedSlot.day} คาบ {selectedSlot.period}) — คลิกที่ช่องว่างเพื่อย้าย
          </span>
          <button onClick={() => setSelectedSlot(null)} className="underline cursor-pointer">
            ยกเลิก
          </button>
        </div>
      )}

      {moveError && (
        <div className="no-print p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {moveError}
        </div>
      )}

      {/* Printable & Interactive Timetable Sheet */}
      {!timetable ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
          ยังไม่มีข้อมูลตารางสอน กดปุ่ม &ldquo;Auto-Schedule จัดตารางอัตโนมัติ&rdquo; ด้านบนเพื่อเริ่มจัดตารางได้เลยครับ
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          {/* Header like Rayong Technical College form */}
          <div className="grid md:grid-cols-12 gap-4 items-start border-b border-slate-200 pb-4">
            <div className="md:col-span-4 text-xs space-y-1">
              <div className="text-base font-bold text-slate-900">
                {school?.name || 'วิทยาลัยเทคนิคระยอง'}
              </div>
              <div>
                ภาคเรียน {activeSemester ? `${activeSemester.term}/${activeSemester.academicYear}` : '-'}
              </div>
              {viewMode === 'teacher' && selectedTeacher && (
                <>
                  <div className="font-semibold text-slate-900">ผู้สอน {selectedTeacher.name}</div>
                  <div>วุฒิการศึกษา {selectedTeacher.education || '-'}</div>
                  <div>แผนกวิชา {dept?.name || '-'}</div>
                  <div>หน้าที่พิเศษ {selectedTeacher.position || '-'}</div>
                </>
              )}
              {viewMode === 'group' && (
                <div className="font-semibold text-slate-900">
                  กลุ่มเรียน {groupMap.get(currentId)?.shortName} ({groupMap.get(currentId)?.name})
                </div>
              )}
              {viewMode === 'room' && (
                <div className="font-semibold text-slate-900">
                  ห้องเรียน {roomMap.get(currentId)?.code} ({roomMap.get(currentId)?.name})
                </div>
              )}
            </div>

            {viewMode === 'teacher' && (
              <div className="md:col-span-8 overflow-x-auto">
                <table className="w-full text-[11px] border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="border border-slate-300 px-2 py-1">รหัสวิชา</th>
                      <th className="border border-slate-300 px-2 py-1 text-left">ชื่อรายวิชา</th>
                      <th className="border border-slate-300 px-1.5 py-1">ท.</th>
                      <th className="border border-slate-300 px-1.5 py-1">ป.</th>
                      <th className="border border-slate-300 px-1.5 py-1">น.</th>
                      <th className="border border-slate-300 px-1.5 py-1">ช.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teacherSubjectSummary.map((s) => (
                      <tr key={s.code + s.name}>
                        <td className="border border-slate-300 px-2 py-0.5 font-mono">{s.code}</td>
                        <td className="border border-slate-300 px-2 py-0.5">{s.name}</td>
                        <td className="border border-slate-300 px-1.5 py-0.5 text-center">{s.t}</td>
                        <td className="border border-slate-300 px-1.5 py-0.5 text-center">{s.p}</td>
                        <td className="border border-slate-300 px-1.5 py-0.5 text-center">{s.c}</td>
                        <td className="border border-slate-300 px-1.5 py-0.5 text-center font-semibold">{s.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 5x11 Grid */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse border border-slate-300 min-w-[960px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 w-24">วัน / คาบ</th>
                  {PERIODS.map((p) => (
                    <th key={p.number} className="border border-slate-300 p-1.5 text-center">
                      <div className="font-bold">คาบ {p.number}</div>
                      <div className="text-[10px] font-normal text-slate-500">{p.time}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((d) => (
                  <tr key={d.key}>
                    <td className="border border-slate-300 p-2 font-semibold bg-slate-50">
                      {d.label}
                    </td>
                    {PERIODS.map((p) => {
                      const slot = getSlotAt(d.key, p.number);
                      const isGroupBreak =
                        viewMode === 'group' &&
                        !slot &&
                        timetable.groupBreaks[currentId]?.[d.key] === p.number;
                      const isSelected = selectedSlot && slot?.id === selectedSlot.id;

                      return (
                        <td
                          key={p.number}
                          onClick={() => handleCellClick(d.key, p.number)}
                          className={`border border-slate-300 p-1.5 align-top h-20 w-24 transition ${
                            slot?.type === 'activity'
                              ? 'bg-amber-50'
                              : slot?.type === 'homeroom'
                              ? 'bg-emerald-50'
                              : isGroupBreak
                              ? 'bg-sky-50'
                              : slot
                              ? 'bg-indigo-50/70 hover:bg-indigo-100 cursor-pointer'
                              : 'hover:bg-slate-50 cursor-pointer'
                          } ${isSelected ? 'ring-2 ring-indigo-600' : ''}`}
                        >
                          {slot ? (
                            <div className="space-y-0.5 text-[11px] leading-tight">
                              <div className="font-bold text-slate-900 truncate">
                                {slot.subjectCode}
                              </div>
                              <div className="text-slate-700 line-clamp-2">
                                {slot.subjectName}
                              </div>
                              {slot.type === 'teach' && (
                                <div className="text-[10px] text-indigo-700 font-medium">
                                  {slot.groupIds.map((id) => groupMap.get(id)?.shortName).join(', ')}
                                  {' • '}
                                  {slot.isOffsite
                                    ? 'นอกห้อง'
                                    : roomMap.get(slot.roomId || '')?.code || ''}
                                </div>
                              )}
                              {slot.softViolations && (
                                <div className="text-[9px] text-rose-600 font-semibold">
                                  *คาบไม่สะดวก
                                </div>
                              )}
                            </div>
                          ) : isGroupBreak ? (
                            <div className="h-full flex items-center justify-center text-[11px] font-medium text-sky-700">
                              พักกลางวัน
                            </div>
                          ) : null}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 4 Signatories Footer */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 text-center text-xs text-slate-700">
            <div>
              <div className="mb-6">ลงชื่อ..........................................</div>
              <div className="font-semibold">({school?.signatories.headOfDepartment || '....................'})</div>
              <div>หัวหน้าแผนกวิชา</div>
            </div>
            <div>
              <div className="mb-6">ลงชื่อ..........................................</div>
              <div className="font-semibold">({school?.signatories.headOfCurriculum || '....................'})</div>
              <div>หัวหน้างานพัฒนาหลักสูตรฯ</div>
            </div>
            <div>
              <div className="mb-6">ลงชื่อ..........................................</div>
              <div className="font-semibold">({school?.signatories.deputyDirector || '....................'})</div>
              <div>รองผู้อำนวยการฝ่ายวิชาการ</div>
            </div>
            <div>
              <div className="mb-6">ลงชื่อ..........................................</div>
              <div className="font-semibold">({school?.signatories.director || '....................'})</div>
              <div>ผู้อำนวยการ</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

