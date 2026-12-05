import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  CalendarDays,
  ClipboardList,
  Database,
  LayoutDashboard,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import { AssignmentsPage } from './components/AssignmentsPage';
import { DashboardPage } from './components/DashboardPage';
import { LoginPage } from './components/LoginPage';
import { MasterDataPage } from './components/MasterDataPage';
import { TimetablePage } from './components/TimetablePage';
import { auth, isFirebaseConfigured } from './lib/firebase';
import {
  loadAllData,
  removeEntity,
  saveEntity,
  saveTimetable,
  seedDatabase,
} from './services/firestoreService';
import { AppDataState, TimetableData } from './types';

type Page = 'dashboard' | 'master' | 'assignments' | 'timetable';

const EMPTY_STATE: AppDataState = {
  schools: [],
  departments: [],
  semesters: [],
  teachers: [],
  studentGroups: [],
  rooms: [],
  subjects: [],
  assignments: [],
  timetable: null,
};

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [page, setPage] = useState<Page>('dashboard');
  const [data, setData] = useState<AppDataState>(EMPTY_STATE);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthReady(true);
      return;
    }
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  const refreshData = async () => {
    setLoading(true);
    setError('');
    try {
      const loaded = await loadAllData();
      setData(loaded);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'ไม่สามารถโหลดข้อมูลจาก Firestore ได้';
      setError(`เชื่อมต่อ Firestore ไม่สำเร็จ: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      refreshData();
    }
  }, [user]);

  const handleSeedData = async () => {
    setSeeding(true);
    setError('');
    try {
      await seedDatabase();
      await refreshData();
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || 'ไม่สามารถนำเข้าข้อมูลได้';
      setError(`นำเข้าข้อมูลไม่สำเร็จ: ${msg}`);
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveEntity = async <T extends { id: string }>(
    col: string,
    item: T
  ) => {
    await saveEntity(col, item);
    await refreshData();
  };

  const handleDeleteEntity = async (col: string, id: string) => {
    if (!window.confirm('ยืนยันการลบข้อมูลรายการนี้?')) return;
    await removeEntity(col, id);
    await refreshData();
  };

  const handleSaveTimetable = async (tt: TimetableData) => {
    setData((prev) => ({ ...prev, timetable: tt }));
    await saveTimetable(tt);
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
          <h1 className="text-lg font-bold text-slate-900">ยังไม่ได้ตั้งค่า Firebase Secrets</h1>
          <p className="text-sm text-slate-600">
            กรุณาเพิ่มค่า <code className="bg-slate-100 px-1.5 py-0.5 rounded">VITE_FIREBASE_*</code> ทั้ง 6 ตัวจากไฟล์ <code className="bg-slate-100 px-1.5 py-0.5 rounded">.env</code> ในหน้า GitHub:
            <br />
            <strong>Settings → Secrets and variables → Actions → New repository secret</strong>
            <br />
            แล้วกด <strong>Re-run all jobs</strong> ในแท็บ Actions ครับ
          </p>
          <ul className="text-xs font-mono bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1 text-slate-700">
            <li>VITE_FIREBASE_API_KEY</li>
            <li>VITE_FIREBASE_AUTH_DOMAIN</li>
            <li>VITE_FIREBASE_PROJECT_ID</li>
            <li>VITE_FIREBASE_STORAGE_BUCKET</li>
            <li>VITE_FIREBASE_MESSAGING_SENDER_ID</li>
            <li>VITE_FIREBASE_APP_ID</li>
          </ul>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        กำลังตรวจสอบสถานะการเข้าสู่ระบบ...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const navItems: { key: Page; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
    { key: 'master', label: 'ข้อมูลพื้นฐาน (CRUD)', icon: Database },
    { key: 'assignments', label: 'มอบหมายงานสอน', icon: ClipboardList },
    { key: 'timetable', label: 'จัดตารางสอน', icon: CalendarDays },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 leading-tight">Learn-Table</div>
              <div className="text-[11px] text-slate-500">ระบบจัดตารางสอน</div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((n) => {
              const Icon = n.icon;
              const active = page === n.key;
              return (
                <button
                  key={n.key}
                  onClick={() => setPage(n.key)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition cursor-pointer ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {n.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={refreshData}
              title="รีเฟรชข้อมูล"
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <span className="hidden sm:inline text-xs text-slate-500">{user.email}</span>
            <button
              onClick={() => signOut(auth)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              ออกจากระบบ
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden flex border-t border-slate-100 px-2 py-1.5 gap-1 overflow-x-auto">
          {navItems.map((n) => {
            const Icon = n.icon;
            const active = page === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setPage(n.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {n.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-4">
        {error && (
          <div className="no-print p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {page === 'dashboard' && (
          <DashboardPage
            data={data}
            seeding={seeding}
            onSeedData={handleSeedData}
            onGoToSchedule={() => setPage('timetable')}
          />
        )}
        {page === 'master' && (
          <MasterDataPage
            data={data}
            onSave={handleSaveEntity}
            onDelete={handleDeleteEntity}
          />
        )}
        {page === 'assignments' && (
          <AssignmentsPage
            data={data}
            onSave={handleSaveEntity}
            onDelete={handleDeleteEntity}
          />
        )}
        {page === 'timetable' && (
          <TimetablePage data={data} onSaveTimetable={handleSaveTimetable} />
        )}
      </main>
    </div>
  );
}

export default App;

