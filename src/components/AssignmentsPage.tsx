import React, { useState } from 'react';
import { MapPin, Plus, Trash2, Edit2, X } from 'lucide-react';
import { COLLECTIONS } from '../services/firestoreService';
import { AppDataState, TeachingAssignment } from '../types';
import { splitHoursAutomatically } from '../utils/scheduler';

interface AssignmentsPageProps {
  data: AppDataState;
  onSave: <T extends { id: string }>(col: string, item: T) => Promise<void>;
  onDelete: (col: string, id: string) => Promise<void>;
}

export const AssignmentsPage: React.FC<AssignmentsPageProps> = ({
  data,
  onSave,
  onDelete,
}) => {
  const activeSemester =
    data.semesters.find((s) => s.isActive) || data.semesters[0];
  const semAssignments = activeSemester
    ? data.assignments.filter((a) => a.semesterId === activeSemester.id)
    : data.assignments;

  const [editing, setEditing] = useState<TeachingAssignment | null>(null);
  const [saving, setSaving] = useState(false);

  const subjectMap = new Map(data.subjects.map((s) => [s.id, s]));
  const teacherMap = new Map(data.teachers.map((t) => [t.id, t]));
  const groupMap = new Map(data.studentGroups.map((g) => [g.id, g]));
  const roomMap = new Map(data.rooms.map((r) => [r.id, r]));

  const openNew = () => {
    setEditing({
      id: `a-${Date.now()}`,
      semesterId: activeSemester?.id || '',
      subjectId: data.subjects[0]?.id || '',
      teacherId: data.teachers[0]?.id || '',
      groupIds: data.studentGroups[0] ? [data.studentGroups[0].id] : [],
      roomId: data.rooms[0]?.id || '',
      isOffsite: false,
    });
  };

  const toggleGroup = (gid: string) => {
    if (!editing) return;
    const has = editing.groupIds.includes(gid);
    const next = has
      ? editing.groupIds.filter((id) => id !== gid)
      : [...editing.groupIds, gid];
    setEditing({ ...editing, groupIds: next });
  };

  const toggleOffsiteQuick = async (a: TeachingAssignment) => {
    await onSave(COLLECTIONS.assignments, { ...a, isOffsite: !a.isOffsite });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || editing.groupIds.length === 0) return;
    setSaving(true);
    try {
      await onSave(COLLECTIONS.assignments, editing);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            มอบหมายงานสอน &amp; เลือกห้องเรียน
          </h2>
          <p className="text-sm text-slate-500">
            จับคู่ รายวิชา + ครู + กลุ่มเรียน (เลือกหลายกลุ่มเพื่อเรียนรวม) + ห้องเรียน (สามารถกดออกสอนนอกห้องได้)
          </p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          เพิ่มรายวิชาสอน
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-4">รายวิชา</th>
                <th className="py-3 px-4 text-center">ชม. (แบ่งคาบอัตโนมัติ)</th>
                <th className="py-3 px-4">ครูผู้สอน</th>
                <th className="py-3 px-4">กลุ่มเรียน</th>
                <th className="py-3 px-4">ห้องเรียน</th>
                <th className="py-3 px-4 text-center">สอนนอกห้อง</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {semAssignments.map((a) => {
                const subj = subjectMap.get(a.subjectId);
                const teacher = teacherMap.get(a.teacherId);
                const room = roomMap.get(a.roomId);
                const blocks = subj ? splitHoursAutomatically(subj.totalHours) : [];
                return (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs text-slate-500">{subj?.code}</div>
                      <div className="font-medium text-slate-900">{subj?.name || a.subjectId}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="font-semibold">{subj?.totalHours || 0}</span>
                      <span className="text-xs text-slate-400 ml-1">({blocks.join('+')})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{teacher?.name || a.teacherId}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {a.groupIds.map((gid) => (
                          <span
                            key={gid}
                            className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-medium"
                          >
                            {groupMap.get(gid)?.shortName || gid}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700">
                      {a.isOffsite ? 'นอกห้อง / สถานประกอบการ' : room?.code || a.roomId || '-'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => toggleOffsiteQuick(a)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition ${
                          a.isOffsite
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        <MapPin className="w-3 h-3" />
                        {a.isOffsite ? 'สอนนอกห้อง' : 'ในห้อง'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditing({ ...a })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.assignments, a.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900">มอบหมายงานสอน</h3>
              <button onClick={() => setEditing(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">รายวิชา</label>
                <select
                  value={editing.subjectId}
                  onChange={(e) => setEditing({ ...editing, subjectId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                >
                  {data.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} - {s.name} ({s.totalHours} ชม.)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">ครูผู้สอน</label>
                <select
                  value={editing.teacherId}
                  onChange={(e) => setEditing({ ...editing, teacherId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                >
                  {data.teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1.5">
                  กลุ่มเรียน (เลือกได้มากกว่า 1 กลุ่มกรณีเรียนรวม)
                </label>
                <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto p-2 border border-slate-200 rounded-xl">
                  {data.studentGroups.map((g) => {
                    const checked = editing.groupIds.includes(g.id);
                    return (
                      <label
                        key={g.id}
                        className={`flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs cursor-pointer ${
                          checked ? 'bg-indigo-50 text-indigo-800 font-semibold' : 'hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGroup(g.id)}
                        />
                        {g.shortName}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-amber-50 border border-amber-200">
                <div>
                  <div className="font-medium text-amber-900 text-xs">ออกสอนนอกห้อง / สถานประกอบการ</div>
                  <div className="text-[11px] text-amber-700">หากเปิดใช้งาน ระบบจะไม่นำห้องเรียนไปเช็กคาบชน</div>
                </div>
                <input
                  type="checkbox"
                  checked={editing.isOffsite}
                  onChange={(e) => setEditing({ ...editing, isOffsite: e.target.checked })}
                  className="w-4 h-4"
                />
              </div>

              {!editing.isOffsite && (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">ห้องเรียน</label>
                  <select
                    value={editing.roomId}
                    onChange={(e) => setEditing({ ...editing, roomId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  >
                    {data.rooms
                      .filter((r) => r.type !== 'offsite')
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.code} - {r.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving || editing.groupIds.length === 0}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

