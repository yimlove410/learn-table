import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Database,
  DoorOpen,
  Users,
  GraduationCap,
  Play,
} from 'lucide-react';
import { MAX_TEACHER_HOURS, MIN_TEACHER_HOURS } from '../constants/schedule';
import { AppDataState } from '../types';
import { calculateTeacherWeeklyHours } from '../utils/scheduler';

interface DashboardPageProps {
  data: AppDataState;
  seeding: boolean;
  onSeedData: () => void;
  onGoToSchedule: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  seeding,
  onSeedData,
  onGoToSchedule,
}) => {
  const activeSemester =
    data.semesters.find((s) => s.isActive) || data.semesters[0];
  const semAssignments = activeSemester
    ? data.assignments.filter((a) => a.semesterId === activeSemester.id)
    : data.assignments;

  const teacherHours = calculateTeacherWeeklyHours(semAssignments, data.subjects);

  const stats = [
    { label: 'ครูผู้สอน', value: data.teachers.length, icon: Users, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'รายวิชา', value: data.subjects.length, icon: BookOpen, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'กลุ่มเรียน', value: data.studentGroups.length, icon: GraduationCap, color: 'bg-amber-50 text-amber-600' },
    { label: 'ห้องเรียน', value: data.rooms.length, icon: DoorOpen, color: 'bg-sky-50 text-sky-600' },
    { label: 'สถานศึกษา', value: data.schools.length, icon: Building2, color: 'bg-purple-50 text-purple-600' },
  ];

  const outOfRangeTeachers = data.teachers.filter((t) => {
    const h = teacherHours[t.id] || 0;
    return h < MIN_TEACHER_HOURS || h > MAX_TEACHER_HOURS;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">ภาพรวมระบบจัดตารางสอน</h2>
          <p className="text-sm text-slate-500">
            {data.schools[0]?.name || 'ยังไม่ได้ตั้งค่าสถานศึกษา'} • ภาคเรียน{' '}
            {activeSemester ? `${activeSemester.term}/${activeSemester.academicYear}` : '-'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onSeedData}
            disabled={seeding}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Database className="w-4 h-4 text-indigo-600" />
            {seeding ? 'กำลังนำเข้าข้อมูล...' : 'นำเข้าข้อมูลตั้งต้นจาก Excel'}
          </button>
          <button
            onClick={onGoToSchedule}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Play className="w-4 h-4" />
            ไปหน้าจัดตารางสอน
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <div
              key={st.label}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${st.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{st.value}</div>
                <div className="text-xs text-slate-500">{st.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Hard Constraints Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-900 mb-3">เงื่อนไขหลักของระบบ (Hard Constraints)</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="font-semibold text-slate-800">วันและเวลาเรียน:</span> จันทร์–ศุกร์, 11 คาบ/วัน (08:30–19:30 น.)
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="font-semibold text-slate-800">คาบพักกลางวัน:</span> ทุกกลุ่มเรียนได้พัก 1 คาบ (คาบ 4 หรือ 5)
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="font-semibold text-slate-800">คาบกิจกรรม:</span> วันพุธ คาบ 8–9 (15:30–17:30 น.) สงวนไว้
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="font-semibold text-slate-800">ภาระงานครู:</span> 18–50 คาบ/สัปดาห์ (แจ้งเตือนหากไม่ถึงเกณฑ์)
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="font-semibold text-slate-800">ห้องเรียน:</span> ห้ามห้องชน (ยกเว้นวิชาที่ตั้งค่าสอนนอกห้อง)
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <span className="font-semibold text-slate-800">เงื่อนไขรอง:</span> คาบไม่สะดวกสอนของครู + Homeroom 1 คาบ
          </div>
        </div>
      </div>

      {/* Teacher Workload Check */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-semibold text-slate-900">
              ตรวจสอบภาระงานสอนครู ({MIN_TEACHER_HOURS}–{MAX_TEACHER_HOURS} คาบ/สัปดาห์)
            </h3>
            <p className="text-xs text-slate-500">
              หากมีครูที่คาบสอนไม่อยู่ในช่วง {MIN_TEACHER_HOURS}–{MAX_TEACHER_HOURS} คาบ ระบบจะแจ้งเตือนแต่ยังสามารถกดจัดตารางได้
            </p>
          </div>
          {outOfRangeTeachers.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-medium">
              <AlertTriangle className="w-3.5 h-3.5" />
              พบ {outOfRangeTeachers.length} ท่าน นอกเกณฑ์ 18–50 คาบ
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              ครูทุกท่านอยู่ในเกณฑ์ 18–50 คาบ
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 px-3">รหัส</th>
                <th className="py-2.5 px-3">ชื่อ-สกุล</th>
                <th className="py-2.5 px-3">ตำแหน่ง</th>
                <th className="py-2.5 px-3 text-center">คาบสอน/สัปดาห์</th>
                <th className="py-2.5 px-3">สถานะ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.teachers.map((t) => {
                const h = teacherHours[t.id] || 0;
                const ok = h >= MIN_TEACHER_HOURS && h <= MAX_TEACHER_HOURS;
                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-500">{t.code}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{t.name}</td>
                    <td className="py-2.5 px-3 text-slate-600 text-xs">{t.position || '-'}</td>
                    <td className="py-2.5 px-3 text-center font-semibold">{h}</td>
                    <td className="py-2.5 px-3">
                      {ok ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                          ผ่านเกณฑ์
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-xs font-medium">
                          {h < MIN_TEACHER_HOURS ? `ต่ำกว่า ${MIN_TEACHER_HOURS} คาบ` : `เกิน ${MAX_TEACHER_HOURS} คาบ`}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {data.teachers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400 text-sm">
                    ยังไม่มีข้อมูลครู กดปุ่ม &ldquo;นำเข้าข้อมูลตั้งต้นจาก Excel&rdquo; ด้านบนเพื่อเริ่มต้นได้เลย
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

