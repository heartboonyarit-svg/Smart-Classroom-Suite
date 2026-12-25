import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Coins,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Gift,
  GraduationCap,
  Lock,
  LogOut,
  ShieldAlert,
  Youtube,
} from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import type {
  ClassroomState,
  Student,
  StudentPortalTab,
  Subject,
} from '../types/classroom';
import {
  computeStudentBadges,
  computeStudentSummaries,
  computeUnitStats,
  formatThaiGrade,
  getDaysRemaining,
  getRecord,
  getStatusLabel,
} from '../utils/classroomLogic';
import { ChartCanvas } from './ChartCanvas';

interface StudentPortalProps {
  state: ClassroomState;
  activeSubject: Subject;
  onChangeSubject: (subjectId: string) => void;
  onRequestTeacherMode: () => void;
  onBookRemedial: (student: Student, slotId: string, topic: string) => void;
  onRedeemReward: (student: Student, rewardId: string) => void;
}

export const StudentPortal: React.FC<StudentPortalProps> = ({
  state,
  activeSubject,
  onChangeSubject,
  onRequestTeacherMode,
  onBookRemedial,
  onRedeemReward,
}) => {
  const [loggedInStudentId, setLoggedInStudentId] = useState<string | null>(null);
  const [loginId, setLoginId] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<StudentPortalTab>('overview');

  const loggedInStudent = useMemo(
    () => state.students.find((s) => s.id === loggedInStudentId) ?? null,
    [state.students, loggedInStudentId]
  );

  const subjectTasks = useMemo(
    () => state.tasks.filter((t) => t.subjectId === activeSubject.id),
    [state.tasks, activeSubject.id]
  );

  const unitStats = useMemo(
    () => computeUnitStats(state.students, subjectTasks, state.records),
    [state.students, subjectTasks, state.records]
  );

  const personalSummary = useMemo(() => {
    if (!loggedInStudent) return null;
    // คำนวณเฉพาะข้อมูลของนักเรียนที่ล็อกอิน (ไม่แสดงคะแนนเพื่อนรายคน)
    return (
      computeStudentSummaries(activeSubject, [loggedInStudent], subjectTasks, state.records)[0] ??
      null
    );
  }, [activeSubject, loggedInStudent, subjectTasks, state.records]);

  const badges = useMemo(
    () => (personalSummary ? computeStudentBadges(personalSummary) : []),
    [personalSummary]
  );

  const personalUnitScores = useMemo(() => {
    if (!loggedInStudent) return [];
    return unitStats.map((u) => {
      const tasksInUnit = subjectTasks.filter((t) => t.unit === u.unit);
      let preE = 0, preM = 0, postE = 0, postM = 0;
      tasksInUnit.forEach((t) => {
        const rec = getRecord(state.records, t.id, loggedInStudent.id);
        if (t.maxExam > 0) {
          if (rec.preScore != null) {
            preE += rec.preScore;
            preM += t.maxExam;
          }
          if (rec.postScore != null) {
            postE += rec.postScore;
            postM += t.maxExam;
          }
        }
      });
      return {
        unit: u.unit.replace(/^หน่วยที่ \d+\s*/, ''),
        fullUnit: u.unit,
        prePct: preM > 0 ? Math.round((preE / preM) * 100) : 0,
        postPct: postM > 0 ? Math.round((postE / postM) * 100) : 0,
        classAvgPct: u.postAvgPct,
      };
    });
  }, [loggedInStudent, unitStats, subjectTasks, state.records]);

  const radarConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'radar',
      data: {
        labels: personalUnitScores.map((u) => u.unit),
        datasets: [
          {
            label: 'คะแนนของฉัน (%)',
            data: personalUnitScores.map((u) => u.postPct),
            backgroundColor: 'rgba(24, 119, 242, 0.22)',
            borderColor: '#1877F2',
            borderWidth: 2,
          },
          {
            label: 'ค่าเฉลี่ยรวมของห้อง (%)',
            data: personalUnitScores.map((u) => u.classAvgPct),
            backgroundColor: 'rgba(101, 103, 107, 0.12)',
            borderColor: '#65676B',
            borderDash: [4, 4],
            borderWidth: 1.5,
          },
        ],
      },
      options: {
        scales: { r: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } } },
        plugins: { legend: { position: 'bottom' } },
      },
    }),
    [personalUnitScores]
  );

  const prePostConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: personalUnitScores.map((u) => u.unit),
        datasets: [
          {
            label: 'ก่อนเรียน (Pre-test %)',
            data: personalUnitScores.map((u) => u.prePct),
            backgroundColor: '#BCC0C4',
            borderRadius: 6,
            maxBarThickness: 28,
          },
          {
            label: 'หลังเรียน (Post-test %)',
            data: personalUnitScores.map((u) => u.postPct),
            backgroundColor: '#229A48',
            borderRadius: 6,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        plugins: { legend: { position: 'bottom' } },
        scales: {
          y: { beginAtZero: true, max: 100, ticks: { callback: (v) => `${v}%` } },
          x: { grid: { display: false } },
        },
      },
    }),
    [personalUnitScores]
  );

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const idClean = loginId.trim();
    const passClean = loginPass.trim();
    const found = state.students.find(
      (s) =>
        (String(s.no) === idClean || s.studentCode === idClean) &&
        s.passcode === passClean
    );
    if (!found) {
      setLoginError('ไม่พบรหัสนักเรียน/เลขที่ หรือรหัสผ่านส่วนตัว (ววดดปปปป) ไม่ถูกต้อง');
      return;
    }
    setLoginError('');
    setLoggedInStudentId(found.id);
    setActiveTab('overview');
  };

  const quickLogin = (student: Student) => {
    setLoginId(String(student.no));
    setLoginPass(student.passcode);
    setLoginError('');
    setLoggedInStudentId(student.id);
    setActiveTab('overview');
  };

  const demoStudents = [state.students[1], state.students[2]].filter(Boolean);

  /* LOGIN SCREEN */
  if (!loggedInStudent || !personalSummary) {
    return (
      <div className="min-h-screen bg-[#F0F2F5] flex flex-col">
        <header className="h-14 bg-white border-b border-[#E4E6EB] px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <span className="text-base font-bold text-[#050505]">Smart Classroom — โหมดนักเรียน</span>
          </div>
          <button
            type="button"
            onClick={onRequestTeacherMode}
            className="h-9 px-3.5 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-xs font-semibold text-[#050505] flex items-center gap-1.5 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>กลับโหมดครู</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md fb-card p-6 space-y-5">
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#E7F3FF] text-[#1877F2] flex items-center justify-center mb-3">
                <GraduationCap className="w-8 h-8" />
              </div>
              <h1 className="text-xl font-bold text-[#050505]">เข้าสู่ระบบนักเรียน (ดูข้อมูลส่วนตัว)</h1>
              <p className="mt-1 text-xs text-[#65676B]">
                ตรวจสอบสถานะการส่งงาน คะแนนพัฒนาการ จองคิวสอบซ่อม และแลกแต้มโบนัส
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#050505] mb-1">
                  เลขที่ หรือ รหัสนักเรียน
                </label>
                <input
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="เช่น 2 หรือ 69002"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CED0D4] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#050505] mb-1">
                  รหัสผ่านส่วนตัว (วันเดือนปีเกิด ววดดปปปป)
                </label>
                <input
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="เช่น 08092554"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#CED0D4] text-sm font-mono-num"
                />
              </div>

              {loginError && (
                <div className="p-2.5 rounded-lg bg-[#FEECEF] text-[#E41E3F] text-xs font-semibold">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                เข้าดูข้อมูลของฉัน
              </button>
            </form>

            {/* Demo Quick-Login Accounts */}
            <div className="pt-4 border-t border-[#E4E6EB] space-y-2">
              <div className="text-xs font-semibold text-[#65676B]">
                บัญชีตัวอย่าง (คลิกเพื่อทดลองเข้าสู่ระบบทันที):
              </div>
              <div className="space-y-2">
                {demoStudents.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => quickLogin(st)}
                    className="w-full p-3 rounded-xl bg-[#F7F8FA] hover:bg-[#E7F3FF] border border-[#E4E6EB] flex items-center justify-between text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#050505]">
                        เลขที่ {st.no} {st.name}
                      </div>
                      <div className="text-[11px] text-[#65676B] font-mono-num">
                        รหัส {st.studentCode} · รหัสผ่าน {st.passcode} ·{' '}
                        {idx === 0 ? 'ตัวอย่างส่งงานครบ/เกรด 4' : 'ตัวอย่างมีงานค้าง/จองสอบซ่อม'}
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#1877F2] shrink-0">เข้าดู →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  /* LOGGED-IN FACEBOOK PROFILE STYLE STUDENT PORTAL */
  const subjectResources = state.resources.filter((r) => r.subjectId === activeSubject.id);
  const subjectSlots = state.remedialSlots.filter((s) => s.subjectId === activeSubject.id);
  const myBookings = state.bookings.filter(
    (b) => b.studentId === loggedInStudent.id && b.subjectId === activeSubject.id
  );
  const myPortfolios = state.portfolios.filter((p) => p.studentId === loggedInStudent.id);

  return (
    <div className="min-h-screen bg-[#F0F2F5] pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-14 bg-white border-b border-[#E4E6EB] px-4">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <select
              value={activeSubject.id}
              onChange={(e) => onChangeSubject(e.target.value)}
              aria-label="เลือกรายวิชาในโหมดนักเรียน"
              className="h-9 max-w-[200px] sm:max-w-xs px-3 rounded-full bg-[#E7F3FF] text-[#1877F2] text-xs sm:text-sm font-semibold truncate cursor-pointer"
            >
              {state.subjects.map((s) => (
                <option key={s.id} value={s.id} className="text-[#050505] bg-white">
                  {s.code} {s.name} ({s.classroom})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLoggedInStudentId(null)}
              className="h-9 px-3 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-xs font-semibold text-[#050505] flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">สลับบัญชี</span>
            </button>
            <button
              type="button"
              onClick={onRequestTeacherMode}
              className="h-9 px-3 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-xs font-semibold text-[#050505] flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>กลับโหมดครู</span>
            </button>
          </div>
        </div>
      </header>

      {/* Facebook Profile Header */}
      <div className="bg-white border-b border-[#E4E6EB] shadow-[0_1px_2px_rgba(0,0,0,0.06)]">
        <div className="max-w-5xl mx-auto">
          {/* Gradient Cover Banner */}
          <div className="h-36 sm:h-44 rounded-b-2xl bg-gradient-to-r from-[#1877F2] via-[#2563EB] to-[#0EA5E9] relative px-6 py-4 flex items-end justify-end">
            <div className="text-right text-white/95">
              <div className="text-xs font-medium">{state.sheetConfig.schoolName}</div>
              <div className="text-sm font-bold">
                {activeSubject.code} {activeSubject.name} · {activeSubject.semester}
              </div>
            </div>
          </div>

          {/* Profile Info Row */}
          <div className="px-4 sm:px-6 pb-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 sm:-mt-12 relative z-10">
              <div className="flex items-end gap-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#1877F2] text-white border-4 border-white shadow-md flex flex-col items-center justify-center shrink-0">
                  <span className="text-[11px] font-medium opacity-90">เลขที่</span>
                  <span className="text-3xl font-bold font-mono-num leading-none">
                    {loggedInStudent.no}
                  </span>
                </div>
                <div className="pb-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-[#050505]">
                    {loggedInStudent.name}
                  </h1>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#65676B]">
                    <span>รหัสนักเรียน {loggedInStudent.studentCode}</span>
                    <span>·</span>
                    <span>ห้อง {activeSubject.classroom}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1877F2]">
                      <Eye className="w-3.5 h-3.5" /> ดูข้อมูลอย่างเดียว
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 pb-1">
                <div className="px-4 py-2 rounded-xl bg-[#FEF5E6] border border-[#F6D59D] text-right">
                  <div className="text-[11px] text-[#9A5B00] font-semibold">แต้มโบนัสสะสม</div>
                  <div className="text-lg font-bold text-[#9A5B00] font-mono-num flex items-center gap-1 justify-end">
                    <Coins className="w-4 h-4" /> {loggedInStudent.bonusPoints} แต้ม
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Sub-tabs */}
            <nav
              aria-label="แท็บข้อมูลนักเรียน"
              className="mt-4 pt-2 border-t border-[#E4E6EB] flex gap-1 overflow-x-auto"
            >
              {(
                [
                  ['overview', 'ภาพรวม & กราฟ', BarChart3],
                  ['tasks', 'งาน & สื่อทบทวน', BookOpen],
                  ['remedial', 'จองคิวซ่อม & รางวัล', Gift],
                  ['portfolio', 'แฟ้มผลงาน', FolderOpen],
                ] as const
              ).map(([tabKey, label, Icon]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`relative px-4 py-2.5 text-sm font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === tabKey
                      ? 'text-[#1877F2] bg-[#E7F3FF]/60'
                      : 'text-[#65676B] hover:bg-[#F0F2F5]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                  {activeTab === tabKey && (
                    <span className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#1877F2]" />
                  )}
                </button>
              ))}
            </nav>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 mt-4 space-y-4">
        {/* TAB 1: ภาพรวม & กราฟ */}
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              <div className="fb-card p-4">
                <div className="text-xs text-[#65676B]">ระดับเกรดคาดการณ์</div>
                <div className="mt-1 text-2xl font-bold text-[#1877F2]">
                  {formatThaiGrade(personalSummary.grade)}
                </div>
                <div className="text-xs text-[#65676B]">
                  คะแนนสุทธิ {personalSummary.weightedScore.toFixed(1)}%
                </div>
              </div>
              <div className="fb-card p-4">
                <div className="text-xs text-[#65676B]">อัตราการส่งงาน</div>
                <div className="mt-1 text-2xl font-bold text-[#229A48]">
                  {personalSummary.submissionRate}%
                </div>
                <div className="text-xs text-[#65676B]">
                  ส่งแล้ว {personalSummary.submittedCount + personalSummary.lateCount}/{personalSummary.totalTasks} งาน
                </div>
              </div>
              <div className="fb-card p-4">
                <div className="text-xs text-[#65676B]">พัฒนาการ Pre→Post</div>
                <div
                  className={`mt-1 text-2xl font-bold ${
                    personalSummary.growthPct >= 0 ? 'text-[#229A48]' : 'text-[#E41E3F]'
                  }`}
                >
                  {personalSummary.growthPct >= 0
                    ? `+${personalSummary.growthPct}%`
                    : `${personalSummary.growthPct}%`}
                </div>
                <div className="text-xs text-[#65676B]">เฉลี่ย Post-test {personalSummary.postAvgPct}%</div>
              </div>
              <div className="fb-card p-4">
                <div className="text-xs text-[#65676B]">งานค้างส่ง</div>
                <div
                  className={`mt-1 text-2xl font-bold ${
                    personalSummary.missingCount > 0 ? 'text-[#E41E3F]' : 'text-[#229A48]'
                  }`}
                >
                  {personalSummary.missingCount} งาน
                </div>
                <div className="text-xs text-[#65676B]">
                  {personalSummary.missingCount > 0 ? 'รีบส่งหรือจองคิวซ่อมนะ' : 'ส่งครบทุกงานแล้ว'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="fb-card p-4">
                <h2 className="text-sm font-bold text-[#050505] mb-1">
                  แผนภาพเรดาร์เทียบค่าเฉลี่ยรวมของห้อง
                </h2>
                <p className="text-xs text-[#65676B] mb-3">
                  เปรียบเทียบเฉพาะคะแนนของตัวเองกับค่าเฉลี่ยรวมเพื่อดูจุดแข็งและจุดที่ควรพัฒนา
                </p>
                <ChartCanvas
                  config={radarConfig}
                  height={260}
                  ariaLabel="กราฟเรดาร์คะแนนส่วนตัวเทียบค่าเฉลี่ยห้อง"
                />
              </section>
              <section className="fb-card p-4">
                <h2 className="text-sm font-bold text-[#050505] mb-1">
                  กราฟพัฒนาการก่อนเรียน (Pre) vs หลังเรียน (Post)
                </h2>
                <p className="text-xs text-[#65676B] mb-3">
                  ความก้าวหน้าการเรียนรู้ในแต่ละหน่วยการเรียนรู้
                </p>
                <ChartCanvas
                  config={prePostConfig}
                  height={260}
                  ariaLabel="กราฟพัฒนาการก่อนเรียนและหลังเรียนของนักเรียน"
                />
              </section>
            </div>
          </>
        )}

        {/* TAB 2: งาน & สื่อทบทวน */}
        {activeTab === 'tasks' && (
          <div className="space-y-4">
            {/* Deadline countdown */}
            <section className="fb-card p-4">
              <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5 mb-3">
                <CalendarClock className="w-4 h-4 text-[#1877F2]" />
                <span>ปฏิทินนับถอยหลังวันส่งงาน</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {subjectTasks.map((t) => {
                  const rec = getRecord(state.records, t.id, loggedInStudent.id);
                  const days = getDaysRemaining(t.dueDate);
                  return (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD] text-xs"
                    >
                      <div className="font-bold text-[#050505]">{t.title}</div>
                      <div className="mt-1 flex items-center justify-between font-mono-num">
                        <span className="text-[#65676B]">ส่ง {t.dueDate}</span>
                        <span
                          className={
                            rec.status !== 'missing'
                              ? 'text-[#229A48] font-semibold'
                              : days < 0
                              ? 'text-[#E41E3F] font-bold'
                              : 'text-[#C97A00] font-semibold'
                          }
                        >
                          {rec.status !== 'missing'
                            ? 'ส่งแล้ว'
                            : days < 0
                            ? `เลยกำหนด ${Math.abs(days)} วัน`
                            : `เหลือ ${days} วัน`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Personal task & score table + review resources */}
            <section className="fb-card p-4 overflow-x-auto">
              <h2 className="text-sm font-bold text-[#050505] mb-3">
                รายการงาน คะแนนสอบ และสื่อทบทวนประจำเรื่อง
              </h2>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E4E6EB] text-[#65676B]">
                    <th className="py-2.5 px-3 font-semibold">รายการงาน / หน่วย</th>
                    <th className="py-2.5 px-3 font-semibold">สถานะ</th>
                    <th className="py-2.5 px-3 font-semibold text-right">คะแนนงาน</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Pre → Post</th>
                    <th className="py-2.5 px-3 font-semibold">สื่อทบทวนแนะนำ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F2F5]">
                  {subjectTasks.map((t) => {
                    const rec = getRecord(state.records, t.id, loggedInStudent.id);
                    const unitRes = subjectResources.filter((r) => r.unit === t.unit);
                    const isWeak =
                      rec.status === 'missing' ||
                      (t.maxExam > 0 && rec.postScore != null && (rec.postScore / t.maxExam) * 100 < 60);
                    return (
                      <tr key={t.id} className="hover:bg-[#F7FAFF]">
                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#050505]">{t.title}</div>
                          <div className="text-[11px] text-[#65676B]">{t.unit}</div>
                        </td>
                        <td className="py-3 px-3 font-semibold">
                          <span
                            className={
                              rec.status === 'submitted'
                                ? 'text-[#229A48]'
                                : rec.status === 'late'
                                ? 'text-[#C97A00]'
                                : 'text-[#E41E3F]'
                            }
                          >
                            {getStatusLabel(rec.status)}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num font-semibold">
                          {rec.workScore ?? 0}/{t.maxWork}
                        </td>
                        <td className="py-3 px-3 text-right font-mono-num">
                          {t.maxExam > 0 ? `${rec.preScore ?? '-'} → ${rec.postScore ?? '-'}/${t.maxExam}` : '—'}
                        </td>
                        <td className="py-3 px-3">
                          {unitRes.length === 0 ? (
                            <span className="text-[#65676B]">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {unitRes.map((r) => (
                                <a
                                  key={r.id}
                                  href={r.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                                    isWeak
                                      ? 'bg-[#FEECEF] text-[#E41E3F] hover:bg-[#FBD7DE]'
                                      : 'bg-[#E7F3FF] text-[#1877F2] hover:bg-[#D8EBFF]'
                                  }`}
                                >
                                  {r.type === 'youtube' ? (
                                    <Youtube className="w-3.5 h-3.5" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5" />
                                  )}
                                  <span>{r.type === 'youtube' ? 'ดูคลิปทบทวน' : 'เปิดใบงาน PDF'}</span>
                                </a>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </div>
        )}

        {/* TAB 3: จองคิวซ่อม & รางวัล */}
        {activeTab === 'remedial' && (
          <div className="space-y-4">
            {/* Remedial Booking */}
            <section className="fb-card p-4 space-y-3">
              <div>
                <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#E41E3F]" />
                  <span>จองคิวติว / สอบซ่อมเสริมกับครูผู้สอน</span>
                </h2>
                <p className="text-xs text-[#65676B]">
                  {personalSummary.missingCount > 0
                    ? `คุณมีงานค้างส่ง ${personalSummary.missingCount} รายการ สามารถเลือกรอบเวลาที่สะดวกด้านล่างได้เลย`
                    : 'คุณส่งงานครบแล้ว สามารถจองรอบติวเพิ่มเติมหากต้องการทบทวนเนื้อหา'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {subjectSlots.map((slot) => {
                  const alreadyBooked = myBookings.find(
                    (b) => b.slotId === slot.id && b.status !== 'cancelled'
                  );
                  const usedSeats = state.bookings.filter(
                    (b) => b.slotId === slot.id && b.status !== 'cancelled'
                  ).length;
                  const isFull = usedSeats >= slot.maxSeats;

                  return (
                    <div
                      key={slot.id}
                      className="p-3.5 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD] flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#050505]">{slot.topic}</div>
                        <div className="text-xs text-[#65676B] mt-0.5 tabular-nums">
                          วันที่ {slot.date} · {slot.timeRange} · {slot.room}
                        </div>
                        <div className="text-xs text-[#1877F2] font-semibold mt-1 tabular-nums">
                          ที่นั่งว่าง {Math.max(0, slot.maxSeats - usedSeats)} / {slot.maxSeats}
                        </div>
                      </div>
                      {alreadyBooked ? (
                        <div className="py-2 px-3 rounded-lg bg-[#E8F7EE] text-[#177234] text-xs font-semibold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>
                            จองคิวแล้ว (สถานะ:{' '}
                            {alreadyBooked.status === 'pending'
                              ? 'รอครูอนุมัติ'
                              : alreadyBooked.status === 'approved'
                              ? 'ครูอนุมัติแล้ว'
                              : 'เสร็จสิ้น'}
                            )
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isFull}
                          onClick={() => onBookRemedial(loggedInStudent, slot.id, slot.topic)}
                          className="w-full py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          {isFull ? 'รอบนี้เต็มแล้ว' : 'กดจองคิวสอบซ่อมรอบนี้'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Feature #4: Gamification Badges */}
            <section className="fb-card p-4">
              <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5 mb-3">
                <Award className="w-4 h-4 text-[#C97A00]" />
                <span>เหรียญรางวัลความสำเร็จของฉัน (Gamification Badges)</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    className={`p-3.5 rounded-xl border transition-opacity ${
                      b.earned
                        ? 'bg-[#FFFDF5] border-[#F6D59D]'
                        : 'bg-[#F7F8FA] border-[#E4E6EB] opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#050505]">{b.title}</span>
                      <span
                        className={`text-[11px] font-bold ${
                          b.earned ? 'text-[#229A48]' : 'text-[#65676B]'
                        }`}
                      >
                        {b.earned ? 'ได้รับแล้ว' : 'ยังไม่ปลดล็อก'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#65676B]">{b.description}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Reward Shop */}
            <section className="fb-card p-4">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-[#1877F2]" />
                  <span>ร้านแลกสิทธิ์พิเศษด้วยแต้มโบนัส</span>
                </h2>
                <span className="text-xs font-bold text-[#C97A00] font-mono-num">
                  แต้มคงเหลือ: {loggedInStudent.bonusPoints} แต้ม
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.rewards.map((rw) => {
                  const canAfford = loggedInStudent.bonusPoints >= rw.costPoints;
                  return (
                    <div
                      key={rw.id}
                      className="p-3.5 rounded-xl border border-[#E4E6EB] bg-white flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#050505]">{rw.title}</div>
                        <div className="text-xs text-[#65676B] mt-0.5">{rw.description}</div>
                        <div className="text-xs font-bold text-[#C97A00] mt-1 font-mono-num">
                          ใช้ {rw.costPoints} แต้ม
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onRedeemReward(loggedInStudent, rw.id)}
                        className="px-3.5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold disabled:opacity-40 shrink-0 cursor-pointer"
                      >
                        แลกสิทธิ์
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: แฟ้มผลงาน */}
        {activeTab === 'portfolio' && (
          <section className="fb-card p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5">
              <FolderOpen className="w-4 h-4 text-[#1877F2]" />
              <span>แฟ้มสะสมผลงานดิจิทัลของฉัน (Digital Portfolio)</span>
            </h2>
            {myPortfolios.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#65676B] bg-[#F7F8FA] rounded-xl">
                ยังไม่มีชิ้นงานเด่นที่ครูบันทึกไว้ในแฟ้มผลงาน
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {myPortfolios.map((pf) => (
                  <div
                    key={pf.id}
                    className="p-4 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD] flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#1877F2]">
                        {pf.tag} · {pf.date}
                      </div>
                      <div className="mt-1 text-base font-bold text-[#050505]">{pf.title}</div>
                      <p className="mt-1 text-xs text-[#65676B]">{pf.description}</p>
                    </div>
                    <a
                      href={pf.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1877F2] hover:underline pt-2 border-t border-[#E4E6EB]"
                    >
                      <span>เปิดดูชิ้นงาน</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
