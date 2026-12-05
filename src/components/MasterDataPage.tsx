import React, { useState } from 'react';
import {
  BookOpen,
  Building2,
  Calendar,
  DoorOpen,
  Edit2,
  GraduationCap,
  Layers,
  Plus,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { DAYS, PERIODS, isActivitySlot, makeSlotKey } from '../constants/schedule';
import { COLLECTIONS } from '../services/firestoreService';
import {
  AppDataState,
  Department,
  Room,
  RoomType,
  SchoolInfo,
  Semester,
  SlotKey,
  StudentGroup,
  Subject,
  Teacher,
} from '../types';

type EntityTab =
  | 'schools'
  | 'departments'
  | 'semesters'
  | 'teachers'
  | 'studentGroups'
  | 'rooms'
  | 'subjects';

interface MasterDataPageProps {
  data: AppDataState;
  onSave: <T extends { id: string }>(col: string, item: T) => Promise<void>;
  onDelete: (col: string, id: string) => Promise<void>;
}

const TABS: { key: EntityTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'teachers', label: 'ครูผู้สอน', icon: Users },
  { key: 'subjects', label: 'รายวิชา', icon: BookOpen },
  { key: 'studentGroups', label: 'กลุ่มเรียน', icon: GraduationCap },
  { key: 'rooms', label: 'ห้องเรียน', icon: DoorOpen },
  { key: 'departments', label: 'แผนกวิชา', icon: Layers },
  { key: 'semesters', label: 'ภาคเรียน', icon: Calendar },
  { key: 'schools', label: 'สถานศึกษา', icon: Building2 },
];

export const MasterDataPage: React.FC<MasterDataPageProps> = ({
  data,
  onSave,
  onDelete,
}) => {
  const [activeTab, setActiveTab] = useState<EntityTab>('teachers');
  const [editingItem, setEditingItem] = useState<Record<string, unknown> | null>(null);
  const [constraintTeacher, setConstraintTeacher] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    const id = `${activeTab}-${Date.now()}`;
    if (activeTab === 'schools') {
      setEditingItem({
        id,
        name: '',
        signatories: {
          headOfDepartment: '',
          headOfCurriculum: '',
          deputyDirector: '',
          director: '',
        },
      });
    } else if (activeTab === 'departments') {
      setEditingItem({ id, code: '', name: '' });
    } else if (activeTab === 'semesters') {
      setEditingItem({ id, term: '1', academicYear: '2569', isActive: false });
    } else if (activeTab === 'teachers') {
      setEditingItem({
        id,
        code: '',
        name: '',
        shortName: '',
        education: '',
        position: 'ครูผู้สอน',
        departmentId: data.departments[0]?.id || '',
        unavailableSlots: [],
        homeroomSlot: null,
      });
    } else if (activeTab === 'studentGroups') {
      setEditingItem({
        id,
        code: '',
        name: '',
        shortName: '',
        level: 'ปวช.1',
        departmentId: data.departments[0]?.id || '',
      });
    } else if (activeTab === 'rooms') {
      setEditingItem({ id, code: '', name: '', type: 'lab', capacity: 40 });
    } else if (activeTab === 'subjects') {
      setEditingItem({
        id,
        code: '',
        name: '',
        theoryHours: 1,
        practiceHours: 2,
        credits: 2,
        totalHours: 3,
        roomType: 'lab',
      });
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    try {
      await onSave(COLLECTIONS[activeTab], editingItem as { id: string });
      setEditingItem(null);
    } finally {
      setSaving(false);
    }
  };

  const toggleUnavailable = (slot: SlotKey) => {
    if (!constraintTeacher) return;
    const exists = constraintTeacher.unavailableSlots.includes(slot);
    const next = exists
      ? constraintTeacher.unavailableSlots.filter((s) => s !== slot)
      : [...constraintTeacher.unavailableSlots, slot];
    setConstraintTeacher({ ...constraintTeacher, unavailableSlots: next });
  };

  const saveTeacherConstraints = async () => {
    if (!constraintTeacher) return;
    setSaving(true);
    try {
      await onSave(COLLECTIONS.teachers, constraintTeacher);
      setConstraintTeacher(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">จัดการข้อมูลพื้นฐาน (CRUD)</h2>
          <p className="text-sm text-slate-500">เพิ่ม แก้ไข ลบ ข้อมูลทั้ง 7 หมวด และตั้งค่าเงื่อนไขรองของครู</p>
        </div>
        <button
          onClick={openNew}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          เพิ่มข้อมูลใหม่
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'teachers' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">รหัส</th>
                  <th className="py-3 px-4">ชื่อ-สกุล</th>
                  <th className="py-3 px-4">วุฒิการศึกษา</th>
                  <th className="py-3 px-4">ตำแหน่ง</th>
                  <th className="py-3 px-4">เงื่อนไขรอง (Soft)</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.teachers.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs">{t.code}</td>
                    <td className="py-3 px-4 font-medium">{t.name}</td>
                    <td className="py-3 px-4 text-slate-600 text-xs">{t.education}</td>
                    <td className="py-3 px-4 text-slate-600 text-xs">{t.position}</td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => setConstraintTeacher({ ...t })}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        ไม่สะดวก {t.unavailableSlots?.length || 0} คาบ
                        {t.homeroomSlot ? ` • HR: ${t.homeroomSlot}` : ''}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...t })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.teachers, t.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'subjects' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">รหัสวิชา</th>
                  <th className="py-3 px-4">ชื่อรายวิชา</th>
                  <th className="py-3 px-4 text-center">ท-ป-น</th>
                  <th className="py-3 px-4 text-center">ชม./สัปดาห์</th>
                  <th className="py-3 px-4">ประเภทห้อง</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.subjects.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs">{s.code}</td>
                    <td className="py-3 px-4 font-medium">{s.name}</td>
                    <td className="py-3 px-4 text-center text-xs">
                      {s.theoryHours}-{s.practiceHours}-{s.credits}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold">{s.totalHours}</td>
                    <td className="py-3 px-4 text-xs">{s.roomType}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...s })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.subjects, s.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'studentGroups' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">รหัสกลุ่มเรียน</th>
                  <th className="py-3 px-4">ชื่อกลุ่มเรียน</th>
                  <th className="py-3 px-4">ชื่อย่อ</th>
                  <th className="py-3 px-4">ระดับชั้น</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.studentGroups.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs">{g.code}</td>
                    <td className="py-3 px-4 font-medium">{g.name}</td>
                    <td className="py-3 px-4 font-semibold text-indigo-700">{g.shortName}</td>
                    <td className="py-3 px-4 text-xs">{g.level}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...g })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.studentGroups, g.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'rooms' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">รหัสห้อง</th>
                  <th className="py-3 px-4">ชื่อห้องเรียน</th>
                  <th className="py-3 px-4">ประเภท</th>
                  <th className="py-3 px-4 text-center">ความจุ</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.rooms.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold">{r.code}</td>
                    <td className="py-3 px-4 font-medium">{r.name}</td>
                    <td className="py-3 px-4 text-xs">
                      {r.type === 'lab' ? 'ปฏิบัติการ' : r.type === 'lecture' ? 'ทฤษฎี' : 'สอนนอกห้อง'}
                    </td>
                    <td className="py-3 px-4 text-center">{r.capacity}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...r })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.rooms, r.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'departments' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">รหัสแผนก</th>
                  <th className="py-3 px-4">ชื่อแผนกวิชา</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.departments.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs">{d.code}</td>
                    <td className="py-3 px-4 font-medium">{d.name}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...d })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.departments, d.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'semesters' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">ภาคเรียนที่</th>
                  <th className="py-3 px-4">ปีการศึกษา</th>
                  <th className="py-3 px-4">สถานะ</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.semesters.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium">{s.term}</td>
                    <td className="py-3 px-4">{s.academicYear}</td>
                    <td className="py-3 px-4">
                      {s.isActive ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                          ใช้งานอยู่
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">ไม่ได้ใช้งาน</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...s })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.semesters, s.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'schools' && (
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-4">ชื่อสถานศึกษา</th>
                  <th className="py-3 px-4">ผู้อำนวยการ</th>
                  <th className="py-3 px-4">หัวหน้าแผนก</th>
                  <th className="py-3 px-4 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.schools.map((sc) => (
                  <tr key={sc.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium">{sc.name}</td>
                    <td className="py-3 px-4 text-xs">{sc.signatories?.director}</td>
                    <td className="py-3 px-4 text-xs">{sc.signatories?.headOfDepartment}</td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setEditingItem({ ...sc })}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(COLLECTIONS.schools, sc.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900">
                {TABS.find((t) => t.key === activeTab)?.label}
              </h3>
              <button onClick={() => setEditingItem(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveForm} className="space-y-3 text-sm">
              {activeTab === 'teachers' && (
                <>
                  <Input label="รหัสครู" value={String(editingItem.code || '')} onChange={(v) => setEditingItem({ ...editingItem, code: v })} required />
                  <Input label="ชื่อ-สกุล" value={String(editingItem.name || '')} onChange={(v) => setEditingItem({ ...editingItem, name: v })} required />
                  <Input label="ชื่อย่อ" value={String(editingItem.shortName || '')} onChange={(v) => setEditingItem({ ...editingItem, shortName: v })} />
                  <Input label="วุฒิการศึกษา" value={String(editingItem.education || '')} onChange={(v) => setEditingItem({ ...editingItem, education: v })} />
                  <Input label="ตำแหน่ง" value={String(editingItem.position || '')} onChange={(v) => setEditingItem({ ...editingItem, position: v })} />
                </>
              )}
              {activeTab === 'subjects' && (
                <>
                  <Input label="รหัสวิชา" value={String(editingItem.code || '')} onChange={(v) => setEditingItem({ ...editingItem, code: v })} required />
                  <Input label="ชื่อรายวิชา" value={String(editingItem.name || '')} onChange={(v) => setEditingItem({ ...editingItem, name: v })} required />
                  <div className="grid grid-cols-4 gap-2">
                    <Input label="ท." type="number" value={String(editingItem.theoryHours ?? 1)} onChange={(v) => setEditingItem({ ...editingItem, theoryHours: Number(v) })} />
                    <Input label="ป." type="number" value={String(editingItem.practiceHours ?? 2)} onChange={(v) => setEditingItem({ ...editingItem, practiceHours: Number(v) })} />
                    <Input label="น." type="number" value={String(editingItem.credits ?? 2)} onChange={(v) => setEditingItem({ ...editingItem, credits: Number(v) })} />
                    <Input label="ชม./สัปดาห์" type="number" value={String(editingItem.totalHours ?? 3)} onChange={(v) => setEditingItem({ ...editingItem, totalHours: Number(v) })} required />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ประเภทห้อง</label>
                    <select
                      value={String(editingItem.roomType || 'lab')}
                      onChange={(e) => setEditingItem({ ...editingItem, roomType: e.target.value as RoomType })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    >
                      <option value="lab">ปฏิบัติการ (Lab)</option>
                      <option value="lecture">ทฤษฎี (Lecture)</option>
                      <option value="offsite">สอนนอกห้อง (Offsite)</option>
                    </select>
                  </div>
                </>
              )}
              {activeTab === 'studentGroups' && (
                <>
                  <Input label="รหัสกลุ่มเรียน" value={String(editingItem.code || '')} onChange={(v) => setEditingItem({ ...editingItem, code: v })} required />
                  <Input label="ชื่อกลุ่มเรียน" value={String(editingItem.name || '')} onChange={(v) => setEditingItem({ ...editingItem, name: v })} required />
                  <Input label="ชื่อย่อ (เช่น IT.1/1)" value={String(editingItem.shortName || '')} onChange={(v) => setEditingItem({ ...editingItem, shortName: v })} required />
                  <Input label="ระดับชั้น (เช่น ปวช.1, ปวส.1)" value={String(editingItem.level || '')} onChange={(v) => setEditingItem({ ...editingItem, level: v })} required />
                </>
              )}
              {activeTab === 'rooms' && (
                <>
                  <Input label="รหัสห้อง" value={String(editingItem.code || '')} onChange={(v) => setEditingItem({ ...editingItem, code: v })} required />
                  <Input label="ชื่อห้องเรียน" value={String(editingItem.name || '')} onChange={(v) => setEditingItem({ ...editingItem, name: v })} required />
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">ประเภทห้อง</label>
                    <select
                      value={String(editingItem.type || 'lab')}
                      onChange={(e) => setEditingItem({ ...editingItem, type: e.target.value as RoomType })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    >
                      <option value="lab">ปฏิบัติการ</option>
                      <option value="lecture">ทฤษฎี</option>
                      <option value="offsite">สอนนอกห้อง / สถานประกอบการ</option>
                    </select>
                  </div>
                  <Input label="ความจุ (คน)" type="number" value={String(editingItem.capacity ?? 40)} onChange={(v) => setEditingItem({ ...editingItem, capacity: Number(v) })} />
                </>
              )}
              {activeTab === 'departments' && (
                <>
                  <Input label="รหัสแผนกวิชา" value={String(editingItem.code || '')} onChange={(v) => setEditingItem({ ...editingItem, code: v })} required />
                  <Input label="ชื่อแผนกวิชา" value={String(editingItem.name || '')} onChange={(v) => setEditingItem({ ...editingItem, name: v })} required />
                </>
              )}
              {activeTab === 'semesters' && (
                <>
                  <Input label="ภาคเรียนที่" value={String(editingItem.term || '')} onChange={(v) => setEditingItem({ ...editingItem, term: v })} required />
                  <Input label="ปีการศึกษา" value={String(editingItem.academicYear || '')} onChange={(v) => setEditingItem({ ...editingItem, academicYear: v })} required />
                  <label className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(editingItem.isActive)}
                      onChange={(e) => setEditingItem({ ...editingItem, isActive: e.target.checked })}
                    />
                    <span className="text-sm text-slate-700">ตั้งเป็นภาคเรียนที่ใช้งานอยู่</span>
                  </label>
                </>
              )}
              {activeTab === 'schools' && (() => {
                const schoolItem = editingItem as unknown as SchoolInfo;
                return (
                  <>
                    <Input label="ชื่อสถานศึกษา" value={String(editingItem.name || '')} onChange={(v) => setEditingItem({ ...editingItem, name: v })} required />
                    <Input
                      label="หัวหน้าแผนกวิชา"
                      value={String(schoolItem.signatories?.headOfDepartment || '')}
                      onChange={(v) =>
                        setEditingItem({
                          ...editingItem,
                          signatories: { ...(schoolItem.signatories || {}), headOfDepartment: v },
                        })
                      }
                    />
                    <Input
                      label="หัวหน้างานพัฒนาหลักสูตรฯ"
                      value={String(schoolItem.signatories?.headOfCurriculum || '')}
                      onChange={(v) =>
                        setEditingItem({
                          ...editingItem,
                          signatories: { ...(schoolItem.signatories || {}), headOfCurriculum: v },
                        })
                      }
                    />
                    <Input
                      label="รองผู้อำนวยการฝ่ายวิชาการ"
                      value={String(schoolItem.signatories?.deputyDirector || '')}
                      onChange={(v) =>
                        setEditingItem({
                          ...editingItem,
                          signatories: { ...(schoolItem.signatories || {}), deputyDirector: v },
                        })
                      }
                    />
                    <Input
                      label="ผู้อำนวยการ"
                      value={String(schoolItem.signatories?.director || '')}
                      onChange={(v) =>
                        setEditingItem({
                          ...editingItem,
                          signatories: { ...(schoolItem.signatories || {}), director: v },
                        })
                      }
                    />
                  </>
                );
              })()}

              <div className="flex justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Teacher Soft Constraints Modal */}
      {constraintTeacher && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-900">
                  ตั้งค่าเงื่อนไขรอง (Soft Constraints): {constraintTeacher.name}
                </h3>
                <p className="text-xs text-slate-500">
                  คลิกเลือกคาบที่ครูไม่สะดวกสอน (สีแดง) และเลือกคาบ Homeroom 1 คาบด้านล่าง
                </p>
              </div>
              <button onClick={() => setConstraintTeacher(null)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-x-auto mb-4">
              <table className="w-full text-xs border-collapse border border-slate-200">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="border border-slate-200 p-2 text-left">วัน / คาบ</th>
                    {PERIODS.map((p) => (
                      <th key={p.number} className="border border-slate-200 p-1.5 text-center">
                        <div>คาบ {p.number}</div>
                        <div className="text-[10px] font-normal text-slate-400">{p.time}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((d) => (
                    <tr key={d.key}>
                      <td className="border border-slate-200 p-2 font-medium">{d.label}</td>
                      {PERIODS.map((p) => {
                        const sk = makeSlotKey(d.key, p.number);
                        const activity = isActivitySlot(d.key, p.number);
                        const blocked = constraintTeacher.unavailableSlots?.includes(sk);
                        const isHR = constraintTeacher.homeroomSlot === sk;
                        return (
                          <td key={p.number} className="border border-slate-200 p-1 text-center">
                            {activity ? (
                              <span className="inline-block px-1.5 py-1 rounded bg-slate-100 text-slate-400 text-[10px]">
                                กิจกรรม
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => toggleUnavailable(sk)}
                                className={`w-full py-1.5 rounded text-[11px] font-medium cursor-pointer transition ${
                                  isHR
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : blocked
                                    ? 'bg-rose-100 text-rose-700 border border-rose-300'
                                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                                }`}
                              >
                                {isHR ? 'HR' : blocked ? 'ไม่สอน' : 'ว่าง'}
                              </button>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
              <div className="flex items-center gap-2 text-sm">
                <label className="font-medium text-slate-700">คาบ Homeroom (1 คาบ):</label>
                <select
                  value={constraintTeacher.homeroomSlot || ''}
                  onChange={(e) =>
                    setConstraintTeacher({
                      ...constraintTeacher,
                      homeroomSlot: (e.target.value || null) as SlotKey | null,
                    })
                  }
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-sm"
                >
                  <option value="">-- ไม่กำหนด --</option>
                  {DAYS.flatMap((d) =>
                    PERIODS.filter((p) => !isActivitySlot(d.key, p.number)).map((p) => {
                      const sk = makeSlotKey(d.key, p.number);
                      return (
                        <option key={sk} value={sk}>
                          {d.label} คาบ {p.number} ({p.time})
                        </option>
                      );
                    })
                  )}
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConstraintTeacher(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={saveTeacherConstraints}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'กำลังบันทึก...' : 'บันทึกเงื่อนไขครู'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Input: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  type?: string;
  required?: boolean;
}> = ({ label, value, onChange, type = 'text', required }) => (
  <div>
    <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
    <input
      type={type}
      required={required}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-indigo-500 outline-none"
    />
  </div>
);

