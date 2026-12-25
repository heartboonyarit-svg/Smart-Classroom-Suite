import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import type {
  ClassroomState,
  LearningResource,
  PortfolioItem,
  RemedialBooking,
  RemedialSlot,
  RewardItem,
  SheetConfig,
  Student,
  StudentTaskRecord,
  Subject,
  TaskItem,
  TeacherTab,
} from './types/classroom';
import { createSeedState, STORAGE_KEY } from './data/seedData';
import {
  computeStudentSummaries,
  computeUnitStats,
  getRecord,
  getStatusLabel,
  parseThaiVoiceCommand,
  safeStorageGet,
  safeStorageSet,
  type ParsedQuizMatch,
} from './utils/classroomLogic';
import { exportPorPor5Excel, exportSummaryCsv } from './utils/exportUtils';
import { useOnlineStatus } from './hooks/usePWA';
import { TopNavbar } from './components/TopNavbar';
import { LeftSidebar } from './components/LeftSidebar';
import { OverviewTab } from './components/OverviewTab';
import { MatrixTab } from './components/MatrixTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { RemedialTab } from './components/RemedialTab';
import { RewardsTab } from './components/RewardsTab';
import { SheetsTab } from './components/SheetsTab';
import { StudentPortal } from './components/StudentPortal';
import {
  BulkAddTasksModal,
  ConfirmDialog,
  DataManagementCrudModal,
  ProjectorModeOverlay,
  QuickAddStudentModal,
  QuickAddSubjectModal,
  QuizCsvImportModal,
  TeacherPinModal,
  VoiceToScoreModal,
} from './components/Modals';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

export default function App() {
  const [state, setState] = useState<ClassroomState>(() => {
    const saved = safeStorageGet<ClassroomState | null>(STORAGE_KEY, null);
    if (saved && Array.isArray(saved.subjects) && saved.subjects.length > 0) {
      return saved;
    }
    return createSeedState();
  });

  const [role, setRole] = useState<'teacher' | 'student'>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('role') === 'student' ? 'student' : 'teacher';
  });

  const [activeTab, setActiveTab] = useState<TeacherTab>('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [matrixStudentFilter, setMatrixStudentFilter] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(state.students[0]?.id || '');
  const [certStudentId, setCertStudentId] = useState<string | null>(null);

  // Modals
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [showProjector, setShowProjector] = useState(false);
  const [showQuizImport, setShowQuizImport] = useState(false);
  const [showCrudModal, setShowCrudModal] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const isOnline = useOnlineStatus();

  const showToast = useCallback((message: string, tone: ToastState['tone'] = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3600);
  }, []);

  // Persist to localStorage safely with try/catch
  useEffect(() => {
    const res = safeStorageSet(STORAGE_KEY, state);
    if (!res.ok) {
      showToast('พื้นที่จัดเก็บเบราว์เซอร์ใกล้เต็ม แนะนำส่งออก JSON สำรองข้อมูล', 'error');
    }
  }, [state, showToast]);

  const activeSubject = useMemo(
    () => state.subjects.find((s) => s.id === state.activeSubjectId) ?? state.subjects[0],
    [state.subjects, state.activeSubjectId]
  );

  const subjectTasks = useMemo(
    () => state.tasks.filter((t) => t.subjectId === activeSubject.id),
    [state.tasks, activeSubject.id]
  );

  const summaries = useMemo(
    () => computeStudentSummaries(activeSubject, state.students, subjectTasks, state.records),
    [activeSubject, state.students, subjectTasks, state.records]
  );

  const unitStats = useMemo(
    () => computeUnitStats(state.students, subjectTasks, state.records),
    [state.students, subjectTasks, state.records]
  );

  const urgentStudentCount = useMemo(
    () => summaries.filter((s) => s.kanbanColumn === 'urgent').length,
    [summaries]
  );

  // Helper to append to offline sync queue whenever state mutates
  const enqueueSync = (prev: ClassroomState, action: string, summary: string) => [
    ...prev.syncQueue.slice(-99),
    {
      id: `sq-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      timestamp: new Date().toISOString(),
      action,
      summary,
    },
  ];

  // Cell update with automatic Audit Log
  const handleUpdateCell = useCallback(
    (
      taskId: string,
      studentId: string,
      patch: Partial<StudentTaskRecord>,
      fieldLabel = 'แก้ไขคะแนน'
    ) => {
      setState((prev) => {
        const prevRec = getRecord(prev.records, taskId, studentId);
        const nextRec: StudentTaskRecord = {
          ...prevRec,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const task = prev.tasks.find((t) => t.id === taskId);
        const student = prev.students.find((s) => s.id === studentId);

        const oldSummary = `${getStatusLabel(prevRec.status)} (งาน:${prevRec.workScore ?? '-'} สอบ:${prevRec.postScore ?? '-'})`;
        const newSummary = `${getStatusLabel(nextRec.status)} (งาน:${nextRec.workScore ?? '-'} สอบ:${nextRec.postScore ?? '-'})`;

        const newAudit = {
          id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: new Date().toISOString(),
          subjectId: prev.activeSubjectId,
          studentId,
          studentName: student?.name ?? studentId,
          taskId,
          taskTitle: task?.title ?? taskId,
          field: fieldLabel,
          oldValue: oldSummary,
          newValue: newSummary,
          actor: prev.sheetConfig.teacherName || 'ครูผู้สอน',
        };

        return {
          ...prev,
          records: {
            ...prev.records,
            [taskId]: {
              ...(prev.records[taskId] ?? {}),
              [studentId]: nextRec,
            },
          },
          auditLogs: [newAudit, ...prev.auditLogs].slice(0, 300),
          syncQueue: enqueueSync(prev, 'updateCell', `${student?.name ?? ''}: ${task?.title ?? ''}`),
        };
      });
    },
    []
  );

  // Mark entire row submitted (full work score) in 1 click
  const handleMarkRowAllSubmitted = useCallback(
    (taskId: string) => {
      setState((prev) => {
        const task = prev.tasks.find((t) => t.id === taskId);
        if (!task) return prev;
        const rowRecords: Record<string, StudentTaskRecord> = { ...(prev.records[taskId] ?? {}) };
        const now = new Date().toISOString();
        prev.students.forEach((st) => {
          const cur = getRecord(prev.records, taskId, st.id);
          rowRecords[st.id] = {
            ...cur,
            status: 'submitted',
            workScore: cur.workScore != null && cur.workScore > 0 ? cur.workScore : task.maxWork,
            updatedAt: now,
          };
        });
        const newAudit = {
          id: `aud-${Date.now()}`,
          timestamp: now,
          subjectId: prev.activeSubjectId,
          studentId: 'ALL',
          studentName: `ทั้งห้อง (${prev.students.length} คน)`,
          taskId,
          taskTitle: task.title,
          field: 'เช็คส่งครบทั้งห้อง',
          oldValue: 'สถานะเดิม',
          newValue: `ส่งตรงเวลา (${task.maxWork} คะแนน)`,
          actor: prev.sheetConfig.teacherName || 'ครูผู้สอน',
        };
        return {
          ...prev,
          records: { ...prev.records, [taskId]: rowRecords },
          auditLogs: [newAudit, ...prev.auditLogs].slice(0, 300),
          syncQueue: enqueueSync(prev, 'markAll', task.title),
        };
      });
      showToast('เช็คส่งงานครบทั้งห้องเรียบร้อยแล้ว');
    },
    [showToast]
  );

  // Bulk Add Tasks
  const handleAddBulkTasks = useCallback(
    (newTasks: TaskItem[]) => {
      setState((prev) => ({
        ...prev,
        tasks: [...prev.tasks, ...newTasks],
        syncQueue: enqueueSync(prev, 'bulkAddTasks', `เพิ่มงาน ${newTasks.length} รายการ`),
      }));
      showToast(`เพิ่มรายการงานใหม่ ${newTasks.length} รายการเรียบร้อยแล้ว`);
    },
    [showToast]
  );

  // Voice-to-Score command executor
  const handleVoiceCommand = useCallback(
    (taskId: string, commandText: string): { ok: boolean; message: string } => {
      const parsed = parseThaiVoiceCommand(commandText);
      if (!parsed) {
        return { ok: false, message: 'ไม่พบเลขที่นักเรียนในคำสั่ง (เช่น "เลขที่ 4 ส่งแล้ว 8 คะแนน")' };
      }
      const student = state.students.find((s) => s.no === parsed.studentNo);
      if (!student) {
        return { ok: false, message: `ไม่พบนักเรียนเลขที่ ${parsed.studentNo}` };
      }
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) return { ok: false, message: 'ไม่พบรายการงานที่เลือก' };

      const patch: Partial<StudentTaskRecord> = {};
      if (parsed.status) patch.status = parsed.status;
      if (parsed.field === 'work') {
        if (parsed.score !== undefined) patch.workScore = Math.min(task.maxWork || 100, parsed.score);
        else if (parsed.status === 'submitted') patch.workScore = task.maxWork;
        else if (parsed.status === 'missing') patch.workScore = 0;
      } else if (parsed.field === 'pre' && parsed.score !== undefined) {
        patch.preScore = Math.min(task.maxExam || 100, parsed.score);
      } else if (parsed.field === 'post' && parsed.score !== undefined) {
        patch.postScore = Math.min(task.maxExam || 100, parsed.score);
      }

      handleUpdateCell(taskId, student.id, patch, 'กรอกคะแนนด้วยเสียง');
      showToast(`บันทึกเลขที่ ${student.no} (${student.name}) สำเร็จ`);
      return { ok: true, message: `บันทึกเลขที่ ${student.no} สำเร็จ` };
    },
    [state.students, state.tasks, handleUpdateCell, showToast]
  );

  // Quiz CSV Importer executor
  const handleImportQuizScores = useCallback(
    (
      taskId: string,
      targetField: 'workScore' | 'preScore' | 'postScore',
      matches: ParsedQuizMatch[]
    ) => {
      const valid = matches.filter((m) => m.matchedStudent);
      if (valid.length === 0) return;
      const task = state.tasks.find((t) => t.id === taskId);
      const maxCap = targetField === 'workScore' ? task?.maxWork || 100 : task?.maxExam || 100;

      valid.forEach((m) => {
        if (!m.matchedStudent) return;
        const clamped = Math.max(0, Math.min(maxCap, m.score));
        const patch: Partial<StudentTaskRecord> = { [targetField]: clamped };
        if (targetField === 'workScore' && clamped > 0) patch.status = 'submitted';
        handleUpdateCell(taskId, m.matchedStudent.id, patch, 'นำเข้าคะแนน CSV ควิซ');
      });
      showToast(`นำเข้าคะแนนจาก CSV สำเร็จ ${valid.length} คน`);
    },
    [state.tasks, handleUpdateCell, showToast]
  );

  // Google Sheets Sync Actions
  const handleTestSheetConnection = async () => {
    const url = state.sheetConfig.webAppUrl.trim();
    if (!url) {
      showToast('กรุณากรอก Google Apps Script Web App URL ก่อนทดสอบ', 'error');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=ping`);
      const data = await res.json();
      if (data.ok) {
        showToast(`เชื่อมต่อ Google Sheet "${data.spreadsheetName || 'สำเร็จ'}" เรียบร้อยแล้ว`);
      } else {
        showToast(data.error || 'เชื่อมต่อไม่สำเร็จ ตรวจสอบสิทธิ์การ Deploy Web App', 'error');
      }
    } catch {
      showToast('ไม่สามารถติดต่อ Web App URL ได้ (ตรวจสอบ URL และสิทธิ์เข้าถึง "ทุกคน")', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePushSync = async () => {
    if (!isOnline) {
      showToast('ขณะนี้อยู่ในโหมดออฟไลน์ ข้อมูลถูกเก็บในคิวรอซิงค์แล้ว', 'info');
      return;
    }
    const url = state.sheetConfig.webAppUrl.trim();
    if (!url) {
      setActiveTab('sheets');
      showToast('กรุณาตั้งค่า Web App URL ในหน้าเชื่อมต่อ Google Sheet ก่อนซิงค์', 'info');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'pushState',
          pin: state.sheetConfig.teacherPin,
          payload: { ...state, snapshots: [] },
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setState((prev) => ({
          ...prev,
          syncQueue: [],
          sheetConfig: { ...prev.sheetConfig, lastSyncedAt: new Date().toISOString() },
        }));
        showToast('ซิงค์ข้อมูลขึ้น Google Sheets สำเร็จแล้ว');
      } else {
        showToast(data.error || 'ซิงค์ไม่สำเร็จ ตรวจสอบ TEACHER_PIN', 'error');
      }
    } catch {
      showToast('ส่งข้อมูลไม่สำเร็จ ตรวจสอบการเชื่อมต่ออินเทอร์เน็ตหรือ URL', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullSync = async () => {
    const url = state.sheetConfig.webAppUrl.trim();
    if (!url) {
      showToast('กรุณากรอก Web App URL ก่อนดึงข้อมูล', 'error');
      return;
    }
    setIsSyncing(true);
    try {
      const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}action=pull`);
      const data = await res.json();
      if (data.ok && data.state) {
        setState((prev) => ({
          ...data.state,
          sheetConfig: {
            ...prev.sheetConfig,
            ...(data.state.sheetConfig || {}),
            webAppUrl: prev.sheetConfig.webAppUrl,
            lastSyncedAt: new Date().toISOString(),
          },
        }));
        showToast('ดึงข้อมูลล่าสุดจาก Google Sheets เรียบร้อยแล้ว');
      } else {
        showToast(data.message || data.error || 'ยังไม่มีข้อมูลบันทึกบน Google Sheet', 'info');
      }
    } catch {
      showToast('ดึงข้อมูลจาก Google Sheet ไม่สำเร็จ', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopyStudentLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?role=student`;
    try {
      await navigator.clipboard.writeText(url);
      showToast('คัดลอกลิงก์โหมดนักเรียน (?role=student) แล้ว');
    } catch {
      showToast(`ลิงก์นักเรียน: ${url}`, 'info');
    }
  };

  // Student Mode Portal
  if (role === 'student') {
    return (
      <>
        <StudentPortal
          state={state}
          activeSubject={activeSubject}
          onChangeSubject={(id) => setState((p) => ({ ...p, activeSubjectId: id }))}
          onRequestTeacherMode={() => setShowPinModal(true)}
          onBookRemedial={(student, slotId, topic) => {
            setState((prev) => ({
              ...prev,
              bookings: [
                {
                  id: `bk-${Date.now()}`,
                  subjectId: activeSubject.id,
                  slotId,
                  studentId: student.id,
                  studentName: student.name,
                  topic,
                  status: 'pending',
                  createdAt: new Date().toISOString(),
                },
                ...prev.bookings,
              ],
              syncQueue: enqueueSync(prev, 'bookRemedial', `${student.name} จอง ${topic}`),
            }));
            showToast('ส่งคำขอจองคิวสอบซ่อมเรียบร้อยแล้ว รอครูอนุมัติ');
          }}
          onRedeemReward={(student, rewardId) => {
            const reward = state.rewards.find((r) => r.id === rewardId);
            if (!reward || student.bonusPoints < reward.costPoints) return;
            setState((prev) => ({
              ...prev,
              students: prev.students.map((s) =>
                s.id === student.id ? { ...s, bonusPoints: s.bonusPoints - reward.costPoints } : s
              ),
              redemptions: [
                {
                  id: `rd-${Date.now()}`,
                  studentId: student.id,
                  studentName: student.name,
                  rewardId: reward.id,
                  rewardTitle: reward.title,
                  costPoints: reward.costPoints,
                  status: 'pending',
                  createdAt: new Date().toISOString(),
                },
                ...prev.redemptions,
              ],
              syncQueue: enqueueSync(prev, 'redeemReward', `${student.name} แลก ${reward.title}`),
            }));
            showToast(`แลกสิทธิ์ "${reward.title}" สำเร็จแล้ว!`);
          }}
        />

        {showPinModal && (
          <TeacherPinModal
            expectedPin={state.sheetConfig.teacherPin}
            onSuccess={() => {
              setShowPinModal(false);
              setRole('teacher');
              window.history.replaceState({}, '', window.location.pathname);
              showToast('เข้าสู่โหมดครูผู้สอนเรียบร้อยแล้ว');
            }}
            onClose={() => setShowPinModal(false)}
          />
        )}

        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold text-white flex items-center gap-2 ${
              toast.tone === 'error'
                ? 'bg-[#E41E3F]'
                : toast.tone === 'info'
                ? 'bg-[#1877F2]'
                : 'bg-[#229A48]'
            }`}
          >
            {toast.tone === 'info' ? <Info className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="ปิดการแจ้งเตือน" className="ml-1 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  /* TEACHER ADMIN MODE */
  return (
    <div className="min-h-screen bg-[#F0F2F5] pb-16 md:pb-8">
      <TopNavbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        subjects={state.subjects}
        activeSubjectId={activeSubject.id}
        onChangeSubject={(id) => setState((p) => ({ ...p, activeSubjectId: id }))}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        urgentStudentCount={urgentStudentCount}
        pendingSyncCount={state.syncQueue.length}
        isOnline={isOnline}
        isSyncing={isSyncing}
        onSyncSheet={handlePushSync}
        onEnterStudentMode={() => {
          setRole('student');
          window.history.replaceState({}, '', `${window.location.pathname}?role=student`);
        }}
        onCopyStudentLink={handleCopyStudentLink}
        onOpenAddStudent={() => setShowAddStudent(true)}
        onExportCsv={() => {
          exportSummaryCsv(activeSubject, summaries);
          showToast('ส่งออกไฟล์ CSV เรียบร้อยแล้ว');
        }}
      />

      <div className="max-w-[1600px] mx-auto px-3 lg:px-4 pt-4 flex items-start gap-4">
        <LeftSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          teacherName={state.sheetConfig.teacherName}
          schoolName={state.sheetConfig.schoolName}
          activeSubject={activeSubject}
          urgentStudentCount={urgentStudentCount}
          onOpenBulkAdd={() => setShowBulkAdd(true)}
          onOpenVoice={() => setShowVoice(true)}
          onOpenProjector={() => setShowProjector(true)}
          onExportPorPor5={() => {
            exportPorPor5Excel(
              activeSubject,
              summaries,
              subjectTasks,
              state.records,
              state.sheetConfig.teacherName,
              state.sheetConfig.schoolName
            );
            showToast('ส่งออกไฟล์ ปพ.5 (.xlsx) เรียบร้อยแล้ว');
          }}
          onOpenAddSubject={() => setShowAddSubject(true)}
          onOpenCrudModal={() => setShowCrudModal(true)}
        />

        <main className="flex-1 min-w-0">
          {activeTab === 'overview' && (
            <OverviewTab
              state={state}
              activeSubject={activeSubject}
              subjectTasks={subjectTasks}
              summaries={summaries}
              unitStats={unitStats}
              globalSearch={globalSearch}
              onOpenMatrix={(studentFilter) => {
                setMatrixStudentFilter(studentFilter ?? '');
                setActiveTab('matrix');
              }}
              onOpenVoice={() => setShowVoice(true)}
              onOpenBulkAdd={() => setShowBulkAdd(true)}
              onOpenProjector={() => setShowProjector(true)}
              onExportPorPor5={() => {
                exportPorPor5Excel(
                  activeSubject,
                  summaries,
                  subjectTasks,
                  state.records,
                  state.sheetConfig.teacherName,
                  state.sheetConfig.schoolName
                );
                showToast('ส่งออกไฟล์ ปพ.5 (.xlsx) เรียบร้อยแล้ว');
              }}
              onInspectStudent={(studentId) => {
                setSelectedStudentId(studentId);
                setActiveTab('analytics');
              }}
              onOpenCertificateForStudent={(studentId) => {
                setCertStudentId(studentId);
                setActiveTab('rewards');
              }}
            />
          )}

          {activeTab === 'matrix' && (
            <MatrixTab
              state={state}
              activeSubject={activeSubject}
              subjectTasks={subjectTasks}
              summaries={summaries}
              initialStudentFilter={matrixStudentFilter}
              globalSearch={globalSearch}
              onUpdateCell={handleUpdateCell}
              onMarkRowAllSubmitted={handleMarkRowAllSubmitted}
              onOpenBulkAdd={() => setShowBulkAdd(true)}
              onOpenQuizImport={() => setShowQuizImport(true)}
              onOpenVoice={() => setShowVoice(true)}
              onExportPorPor5={() => {
                exportPorPor5Excel(
                  activeSubject,
                  summaries,
                  subjectTasks,
                  state.records,
                  state.sheetConfig.teacherName,
                  state.sheetConfig.schoolName
                );
                showToast('ส่งออกไฟล์ ปพ.5 (.xlsx) เรียบร้อยแล้ว');
              }}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsTab
              state={state}
              activeSubject={activeSubject}
              subjectTasks={subjectTasks}
              summaries={summaries}
              unitStats={unitStats}
              selectedStudentId={selectedStudentId}
              onSelectStudent={setSelectedStudentId}
              onSavePrivateNote={(studentId, note) => {
                setState((prev) => ({
                  ...prev,
                  privateNotes: { ...prev.privateNotes, [studentId]: note },
                  syncQueue: enqueueSync(prev, 'privateNote', 'อัปเดตโน้ตส่วนตัวครู'),
                }));
                showToast('บันทึกโน้ตส่วนตัวครูแล้ว (ซ่อนในโหมดนักเรียน)');
              }}
              onAddPortfolio={(item: Omit<PortfolioItem, 'id'>) => {
                setState((prev) => ({
                  ...prev,
                  portfolios: [{ ...item, id: `pf-${Date.now()}` }, ...prev.portfolios],
                  syncQueue: enqueueSync(prev, 'addPortfolio', item.title),
                }));
                showToast('เพิ่มชิ้นงานลงแฟ้มผลงานเรียบร้อยแล้ว');
              }}
              onDeletePortfolio={(id) => {
                setState((prev) => ({
                  ...prev,
                  portfolios: prev.portfolios.filter((p) => p.id !== id),
                }));
                showToast('ลบชิ้นงานออกจากแฟ้มผลงานแล้ว', 'info');
              }}
            />
          )}

          {activeTab === 'remedial' && (
            <RemedialTab
              state={state}
              activeSubject={activeSubject}
              subjectTasks={subjectTasks}
              summaries={summaries}
              onOpenMatrix={(studentName) => {
                setMatrixStudentFilter(studentName ?? '');
                setActiveTab('matrix');
              }}
              onOpenProjector={() => setShowProjector(true)}
              onAddResource={(res: Omit<LearningResource, 'id'>) => {
                setState((prev) => ({
                  ...prev,
                  resources: [{ ...res, id: `res-${Date.now()}` }, ...prev.resources],
                  syncQueue: enqueueSync(prev, 'addResource', res.title),
                }));
                showToast('เพิ่มสื่อทบทวนเรียบร้อยแล้ว');
              }}
              onDeleteResource={(id) => {
                setState((prev) => ({
                  ...prev,
                  resources: prev.resources.filter((r) => r.id !== id),
                }));
                showToast('ลบสื่อทบทวนแล้ว', 'info');
              }}
              onAddSlot={(slot: Omit<RemedialSlot, 'id'>) => {
                setState((prev) => ({
                  ...prev,
                  remedialSlots: [{ ...slot, id: `slot-${Date.now()}` }, ...prev.remedialSlots],
                  syncQueue: enqueueSync(prev, 'addSlot', slot.topic),
                }));
                showToast('เปิดรอบสอบซ่อมใหม่เรียบร้อยแล้ว');
              }}
              onDeleteSlot={(id) => {
                setState((prev) => ({
                  ...prev,
                  remedialSlots: prev.remedialSlots.filter((s) => s.id !== id),
                }));
                showToast('ลบรอบสอบซ่อมแล้ว', 'info');
              }}
              onUpdateBookingStatus={(bookingId, status: RemedialBooking['status']) => {
                setState((prev) => ({
                  ...prev,
                  bookings: prev.bookings.map((b) =>
                    b.id === bookingId ? { ...b, status } : b
                  ),
                  syncQueue: enqueueSync(prev, 'bookingStatus', `สถานะคิวซ่อม -> ${status}`),
                }));
                showToast('อัปเดตสถานะการจองคิวซ่อมแล้ว');
              }}
            />
          )}

          {activeTab === 'rewards' && (
            <RewardsTab
              state={state}
              activeSubject={activeSubject}
              summaries={summaries}
              initialCertStudentId={certStudentId}
              onAdjustBonus={(studentId, delta, reason) => {
                setState((prev) => {
                  const st = prev.students.find((s) => s.id === studentId);
                  if (!st) return prev;
                  const nextPts = Math.max(0, st.bonusPoints + delta);
                  return {
                    ...prev,
                    students: prev.students.map((s) =>
                      s.id === studentId ? { ...s, bonusPoints: nextPts } : s
                    ),
                    auditLogs: [
                      {
                        id: `aud-${Date.now()}`,
                        timestamp: new Date().toISOString(),
                        subjectId: prev.activeSubjectId,
                        studentId,
                        studentName: st.name,
                        taskId: 'BONUS',
                        taskTitle: reason,
                        field: 'แต้มโบนัส',
                        oldValue: String(st.bonusPoints),
                        newValue: String(nextPts),
                        actor: prev.sheetConfig.teacherName,
                      },
                      ...prev.auditLogs,
                    ],
                    syncQueue: enqueueSync(prev, 'bonus', `${st.name} ${delta > 0 ? '+' : ''}${delta}`),
                  };
                });
                showToast(delta > 0 ? `เพิ่มแต้มโบนัส +${delta} แต้มแล้ว` : `หักแต้มโบนัส ${delta} แต้มแล้ว`);
              }}
              onAddRewardItem={(item: Omit<RewardItem, 'id'>) => {
                setState((prev) => ({
                  ...prev,
                  rewards: [...prev.rewards, { ...item, id: `rw-${Date.now()}` }],
                }));
                showToast('เพิ่มสิทธิ์พิเศษในร้านรางวัลแล้ว');
              }}
              onDeleteRewardItem={(id) => {
                setState((prev) => ({
                  ...prev,
                  rewards: prev.rewards.filter((r) => r.id !== id),
                }));
                showToast('ลบรายการรางวัลแล้ว', 'info');
              }}
              onApproveRedemption={(redemptionId) => {
                setState((prev) => ({
                  ...prev,
                  redemptions: prev.redemptions.map((rd) =>
                    rd.id === redemptionId ? { ...rd, status: 'approved' } : rd
                  ),
                }));
                showToast('อนุมัติการใช้สิทธิ์ของนักเรียนเรียบร้อยแล้ว');
              }}
            />
          )}

          {activeTab === 'sheets' && (
            <SheetsTab
              state={state}
              isOnline={isOnline}
              isSyncing={isSyncing}
              onSaveConfig={(cfg: Partial<SheetConfig>) => {
                setState((prev) => ({
                  ...prev,
                  sheetConfig: { ...prev.sheetConfig, ...cfg },
                }));
                showToast('บันทึกการตั้งค่า Google Sheet และ Teacher PIN แล้ว');
              }}
              onTestConnection={handleTestSheetConnection}
              onPushSync={handlePushSync}
              onPullSync={handlePullSync}
              onCreateSnapshot={(label) => {
                setState((prev) => {
                  const snapshotBody = JSON.stringify({ ...prev, snapshots: [] });
                  return {
                    ...prev,
                    snapshots: [
                      {
                        id: `snap-${Date.now()}`,
                        label,
                        createdAt: new Date().toISOString(),
                        sizeBytes: snapshotBody.length,
                        payloadJson: snapshotBody,
                      },
                      ...prev.snapshots,
                    ].slice(0, 10),
                  };
                });
                showToast(`สร้างจุดสำรอง "${label}" เรียบร้อยแล้ว`);
              }}
              onRestoreSnapshot={(snapshotId) => {
                const snap = state.snapshots.find((s) => s.id === snapshotId);
                if (!snap) return;
                setConfirmDialog({
                  title: 'ยืนยันการกู้คืนข้อมูลจาก Snapshot',
                  message: `ระบบจะแทนที่ข้อมูลปัจจุบันด้วยจุดสำรอง "${snap.label}" ต้องการดำเนินการต่อหรือไม่?`,
                  onConfirm: () => {
                    try {
                      const restored = JSON.parse(snap.payloadJson) as ClassroomState;
                      setState((prev) => ({ ...restored, snapshots: prev.snapshots }));
                      showToast('กู้คืนข้อมูลจาก Snapshot สำเร็จแล้ว');
                    } catch {
                      showToast('ไฟล์ Snapshot เสียหายไม่สามารถกู้คืนได้', 'error');
                    }
                    setConfirmDialog(null);
                  },
                });
              }}
              onDeleteSnapshot={(snapshotId) => {
                setState((prev) => ({
                  ...prev,
                  snapshots: prev.snapshots.filter((s) => s.id !== snapshotId),
                }));
                showToast('ลบ Snapshot แล้ว', 'info');
              }}
              onExportJson={() => {
                const blob = new Blob([JSON.stringify(state, null, 2)], {
                  type: 'application/json;charset=utf-8',
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `smart_classroom_backup_${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
                showToast('ส่งออกไฟล์สำรองข้อมูล JSON เรียบร้อยแล้ว');
              }}
              onImportJson={(raw) => {
                try {
                  const parsed = JSON.parse(raw) as ClassroomState;
                  if (!Array.isArray(parsed.subjects) || !Array.isArray(parsed.students)) {
                    throw new Error('Invalid format');
                  }
                  setState(parsed);
                  showToast('นำเข้าและกู้คืนข้อมูลจากไฟล์ JSON สำเร็จ');
                } catch {
                  showToast('ไฟล์ JSON ไม่ถูกต้อง กรุณาเลือกไฟล์ที่ส่งออกจากระบบนี้', 'error');
                }
              }}
              onResetDemoData={() => {
                setConfirmDialog({
                  title: 'รีเซ็ตข้อมูลกลับเป็นข้อมูลตัวอย่าง',
                  message: 'ข้อมูลที่แก้ไขไว้ทั้งหมดในเครื่องจะถูกรีเซ็ตกลับเป็นข้อมูลเริ่มต้น 2 วิชา 12 นักเรียน ต้องการดำเนินการต่อหรือไม่?',
                  danger: true,
                  onConfirm: () => {
                    setState(createSeedState());
                    setConfirmDialog(null);
                    showToast('รีเซ็ตข้อมูลตัวอย่างเริ่มต้นเรียบร้อยแล้ว');
                  },
                });
              }}
              onOpenCrudModal={() => setShowCrudModal(true)}
            />
          )}
        </main>
      </div>

      {/* MODALS & OVERLAYS */}
      {showBulkAdd && (
        <BulkAddTasksModal
          activeSubject={activeSubject}
          existingCount={subjectTasks.length}
          onClose={() => setShowBulkAdd(false)}
          onAddTasks={handleAddBulkTasks}
        />
      )}

      {showVoice && (
        <VoiceToScoreModal
          subjectTasks={subjectTasks}
          students={state.students}
          onClose={() => setShowVoice(false)}
          onApplyCommand={handleVoiceCommand}
        />
      )}

      {showProjector && (
        <ProjectorModeOverlay
          activeSubject={activeSubject}
          subjectTasks={subjectTasks}
          summaries={summaries}
          onClose={() => setShowProjector(false)}
        />
      )}

      {showQuizImport && (
        <QuizCsvImportModal
          subjectTasks={subjectTasks}
          students={state.students}
          onClose={() => setShowQuizImport(false)}
          onImportScores={handleImportQuizScores}
        />
      )}

      {showCrudModal && (
        <DataManagementCrudModal
          state={state}
          activeSubject={activeSubject}
          onClose={() => setShowCrudModal(false)}
          onUpdateStudent={(id, patch) => {
            setState((prev) => ({
              ...prev,
              students: prev.students
                .map((s) => (s.id === id ? { ...s, ...patch } : s))
                .sort((a, b) => a.no - b.no),
            }));
          }}
          onDeleteStudent={(id) => {
            setState((prev) => ({
              ...prev,
              students: prev.students.filter((s) => s.id !== id),
            }));
            showToast('ลบข้อมูลนักเรียนแล้ว', 'info');
          }}
          onBulkAddStudents={(rawLines) => {
            const lines = rawLines
              .split(/\r?\n/)
              .map((l) => l.trim())
              .filter(Boolean);
            if (lines.length === 0) return;
            setState((prev) => {
              let nextNo = prev.students.reduce((m, s) => Math.max(m, s.no), 0) + 1;
              const added: Student[] = lines.map((line, i) => {
                const [rawName, rawPass] = line.split(/[,\t]/).map((x) => x.trim());
                const no = nextNo++;
                return {
                  id: `st-${Date.now()}-${i}`,
                  no,
                  studentCode: `690${String(no).padStart(2, '0')}`,
                  name: rawName || `นักเรียนเลขที่ ${no}`,
                  passcode: rawPass || '01012555',
                  bonusPoints: 0,
                };
              });
              return { ...prev, students: [...prev.students, ...added] };
            });
            showToast(`เพิ่มนักเรียน ${lines.length} คนเรียบร้อยแล้ว`);
          }}
          onUpdateTask={(id, patch) => {
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
            }));
          }}
          onDeleteTasks={(ids) => {
            const setIds = new Set(ids);
            setState((prev) => ({
              ...prev,
              tasks: prev.tasks.filter((t) => !setIds.has(t.id)),
            }));
            showToast(`ลบรายการงาน ${ids.length} รายการแล้ว`, 'info');
          }}
          onUpdateSubject={(id, patch) => {
            setState((prev) => ({
              ...prev,
              subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
            }));
          }}
          onDeleteSubject={(id) => {
            setState((prev) => {
              if (prev.subjects.length <= 1) return prev;
              const remaining = prev.subjects.filter((s) => s.id !== id);
              return {
                ...prev,
                subjects: remaining,
                activeSubjectId:
                  prev.activeSubjectId === id ? remaining[0].id : prev.activeSubjectId,
              };
            });
            showToast('ลบรายวิชาเรียบร้อยแล้ว', 'info');
          }}
          onAddSubject={(subj: Omit<Subject, 'id'>) => {
            const id = `subj-${Date.now()}`;
            setState((prev) => ({
              ...prev,
              subjects: [...prev.subjects, { ...subj, id }],
              activeSubjectId: id,
            }));
            showToast(`สร้างรายวิชา "${subj.name}" เรียบร้อยแล้ว`);
          }}
        />
      )}

      {showAddStudent && (
        <QuickAddStudentModal
          nextNo={state.students.reduce((m, s) => Math.max(m, s.no), 0) + 1}
          onAdd={(student) => {
            setState((prev) => ({
              ...prev,
              students: [...prev.students, { ...student, id: `st-${Date.now()}` }].sort(
                (a, b) => a.no - b.no
              ),
              syncQueue: enqueueSync(prev, 'addStudent', student.name),
            }));
            showToast(`เพิ่มนักเรียน "${student.name}" เรียบร้อยแล้ว`);
          }}
          onClose={() => setShowAddStudent(false)}
        />
      )}

      {showAddSubject && (
        <QuickAddSubjectModal
          onAdd={(subj) => {
            const id = `subj-${Date.now()}`;
            setState((prev) => ({
              ...prev,
              subjects: [...prev.subjects, { ...subj, id }],
              activeSubjectId: id,
              syncQueue: enqueueSync(prev, 'addSubject', subj.name),
            }));
            showToast(`เพิ่มรายวิชา "${subj.name}" เรียบร้อยแล้ว`);
          }}
          onClose={() => setShowAddSubject(false)}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          danger={confirmDialog.danger}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
        />
      )}

      {/* Toast Notification (replaces window.alert) */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-16 md:bottom-5 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-xs font-semibold text-white flex items-center gap-2 ${
            toast.tone === 'error'
              ? 'bg-[#E41E3F]'
              : toast.tone === 'info'
              ? 'bg-[#1877F2]'
              : 'bg-[#229A48]'
          }`}
        >
          {toast.tone === 'info' ? <Info className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="ปิดการแจ้งเตือน"
            className="ml-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
