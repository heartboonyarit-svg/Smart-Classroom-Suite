import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  KanbanSquare,
  Layers,
  LayoutGrid,
  List,
  Mic,
  MonitorPlay,
  Presentation,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import type {
  ClassroomState,
  OverviewSubView,
  StudentSummary,
  Subject,
  TaskItem,
  UnitStats,
} from '../types/classroom';
import { computeStudentSummaries, formatThaiGrade, getRecord } from '../utils/classroomLogic';
import { ChartCanvas } from './ChartCanvas';

interface OverviewTabProps {
  state: ClassroomState;
  activeSubject: Subject;
  subjectTasks: TaskItem[];
  summaries: StudentSummary[];
  unitStats: UnitStats[];
  globalSearch: string;
  onOpenMatrix: (studentFilter?: string) => void;
  onOpenVoice: () => void;
  onOpenBulkAdd: () => void;
  onOpenProjector: () => void;
  onExportPorPor5: () => void;
  onInspectStudent: (studentId: string) => void;
  onOpenCertificateForStudent: (studentId: string) => void;
}

type StatusFilter = 'all' | 'urgent' | 'passed' | 'grade4';
type SortKey = 'no' | 'score' | 'growth' | 'missing';

export const OverviewTab: React.FC<OverviewTabProps> = ({
  state,
  activeSubject,
  subjectTasks,
  summaries,
  unitStats,
  globalSearch,
  onOpenMatrix,
  onOpenVoice,
  onOpenBulkAdd,
  onOpenProjector,
  onExportPorPor5,
  onInspectStudent,
  onOpenCertificateForStudent,
}) => {
  const [subView, setSubView] = useState<OverviewSubView>('subject');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('no');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');

  // KPI calculations
  const kpis = useMemo(() => {
    const totalStudents = summaries.length;
    let submitted = 0;
    let late = 0;
    let missing = 0;

    subjectTasks.forEach((task) => {
      state.students.forEach((st) => {
        const rec = getRecord(state.records, task.id, st.id);
        if (rec.status === 'submitted') submitted += 1;
        else if (rec.status === 'late') late += 1;
        else missing += 1;
      });
    });

    const totalCells = submitted + late + missing;
    const submissionRate = totalCells > 0 ? Math.round(((submitted + late) / totalCells) * 100) : 100;
    const avgPost =
      totalStudents > 0
        ? Math.round((summaries.reduce((acc, s) => acc + s.postAvgPct, 0) / totalStudents) * 10) / 10
        : 0;
    const avgGrowth =
      totalStudents > 0
        ? Math.round((summaries.reduce((acc, s) => acc + s.growthPct, 0) / totalStudents) * 10) / 10
        : 0;
    const urgentCount = summaries.filter((s) => s.kanbanColumn === 'urgent').length;
    const gpa =
      totalStudents > 0
        ? (summaries.reduce((acc, s) => acc + s.grade, 0) / totalStudents).toFixed(2)
        : '0.00';

    return { totalStudents, submitted, late, missing, submissionRate, avgPost, avgGrowth, urgentCount, gpa };
  }, [summaries, subjectTasks, state.students, state.records]);

  const weakestUnit = useMemo(() => {
    if (unitStats.length === 0) return null;
    return [...unitStats].sort((a, b) => a.postAvgPct - b.postAvgPct)[0];
  }, [unitStats]);

  // Charts config
  const prePostChartConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: unitStats.map((u) => u.unit.replace(/^หน่วยที่ \d+\s*/, '')),
        datasets: [
          {
            label: 'Pre-test (%)',
            data: unitStats.map((u) => u.preAvgPct),
            backgroundColor: '#BCC0C4',
            borderRadius: 6,
            maxBarThickness: 28,
          },
          {
            label: 'Post-test (%)',
            data: unitStats.map((u) => u.postAvgPct),
            backgroundColor: '#1877F2',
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
    [unitStats]
  );

  const submissionChartConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'doughnut',
      data: {
        labels: ['ส่งตรงเวลา', 'ส่งช้า', 'ยังไม่ส่ง'],
        datasets: [
          {
            data: [kpis.submitted, kpis.late, kpis.missing],
            backgroundColor: ['#229A48', '#F59E0B', '#E41E3F'],
            borderWidth: 2,
            borderColor: '#FFFFFF',
          },
        ],
      },
      options: {
        cutout: '64%',
        plugins: { legend: { position: 'bottom' } },
      },
    }),
    [kpis.submitted, kpis.late, kpis.missing]
  );

  const gradeBuckets = useMemo(() => {
    const grades = [0, 1, 1.5, 2, 2.5, 3, 3.5, 4];
    return grades.map((g) => ({
      label: formatThaiGrade(g),
      count: summaries.filter((s) => s.grade === g).length,
    }));
  }, [summaries]);

  const gradeChartConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: gradeBuckets.map((b) => `เกรด ${b.label}`),
        datasets: [
          {
            label: 'จำนวนนักเรียน (คน)',
            data: gradeBuckets.map((b) => b.count),
            backgroundColor: gradeBuckets.map((b) =>
              Number(b.label) >= 3.5 ? '#229A48' : Number(b.label) >= 2 ? '#1877F2' : '#E41E3F'
            ),
            borderRadius: 6,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1, precision: 0 } },
          x: { grid: { display: false } },
        },
      },
    }),
    [gradeBuckets]
  );

  // Executive Summary cross-subject data
  const executiveData = useMemo(() => {
    return state.subjects.map((subj) => {
      const sTasks = state.tasks.filter((t) => t.subjectId === subj.id);
      const sSum = computeStudentSummaries(subj, state.students, sTasks, state.records);
      const count = sSum.length || 1;
      const avgSub = Math.round(sSum.reduce((a, b) => a + b.submissionRate, 0) / count);
      const avgScore = Math.round((sSum.reduce((a, b) => a + b.weightedScore, 0) / count) * 10) / 10;
      const avgGrowth = Math.round((sSum.reduce((a, b) => a + b.growthPct, 0) / count) * 10) / 10;
      const gpa = (sSum.reduce((a, b) => a + b.grade, 0) / count).toFixed(2);
      const urgent = sSum.filter((s) => s.kanbanColumn === 'urgent').length;
      return { subject: subj, taskCount: sTasks.length, avgSub, avgScore, avgGrowth, gpa, urgent };
    });
  }, [state.subjects, state.tasks, state.students, state.records]);

  const executiveChartConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: executiveData.map((d) => `${d.subject.code} ${d.subject.name}`),
        datasets: [
          {
            label: 'อัตราการส่งงาน (%)',
            data: executiveData.map((d) => d.avgSub),
            backgroundColor: '#229A48',
            borderRadius: 6,
            maxBarThickness: 38,
          },
          {
            label: 'คะแนนรวมเฉลี่ย (%)',
            data: executiveData.map((d) => d.avgScore),
            backgroundColor: '#1877F2',
            borderRadius: 6,
            maxBarThickness: 38,
          },
          {
            label: 'พัฒนาการ Pre→Post (%)',
            data: executiveData.map((d) => Math.max(0, d.avgGrowth)),
            backgroundColor: '#F59E0B',
            borderRadius: 6,
            maxBarThickness: 38,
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
    [executiveData]
  );

  // Filtered & sorted students
  const filteredStudents = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return summaries
      .filter((s) => {
        if (statusFilter === 'urgent' && s.kanbanColumn !== 'urgent') return false;
        if (statusFilter === 'passed' && (s.missingCount > 0 || s.weightedScore < 50)) return false;
        if (statusFilter === 'grade4' && s.grade < 4) return false;
        if (!q) return true;
        return (
          s.student.name.toLowerCase().includes(q) ||
          String(s.student.no).includes(q) ||
          s.student.studentCode.includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'score') return b.weightedScore - a.weightedScore;
        if (sortBy === 'growth') return b.growthPct - a.growthPct;
        if (sortBy === 'missing') return b.missingCount - a.missingCount;
        return a.student.no - b.student.no;
      });
  }, [summaries, statusFilter, sortBy, globalSearch]);

  const kanbanUrgent = summaries.filter((s) => s.kanbanColumn === 'urgent');
  const kanbanDeveloping = summaries.filter((s) => s.kanbanColumn === 'developing');
  const kanbanExcellent = summaries.filter((s) => s.kanbanColumn === 'excellent');

  return (
    <div className="space-y-4">
      {/* Facebook-style Quick Action Composer */}
      <section className="fb-card p-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#E4E6EB]">
          <img
            src="/src/assets/images/avatar_teacher_profile_1797845795605.jpg"
            alt={state.sheetConfig.teacherName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-[#E4E6EB] shrink-0"
          />
          <button
            type="button"
            onClick={() => onOpenMatrix()}
            className="flex-1 text-left h-10 px-4 rounded-full bg-[#F0F2F5] hover:bg-[#E4E6EB] text-sm text-[#65676B] transition-colors cursor-pointer truncate"
          >
            จัดการห้องเรียน {activeSubject.code} {activeSubject.name} ({activeSubject.classroom}) — คลิกเพื่อเช็คงานทันที...
          </button>
        </div>

        <div className="pt-2.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenMatrix()}
            className="flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg hover:bg-[#F0F2F5] text-xs sm:text-sm font-semibold text-[#050505] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ClipboardCheck className="w-4 h-4 text-[#1877F2] shrink-0" />
            <span>ตาราง 300+ งาน</span>
          </button>
          <button
            type="button"
            onClick={onOpenVoice}
            className="flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg hover:bg-[#F0F2F5] text-xs sm:text-sm font-semibold text-[#050505] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Mic className="w-4 h-4 text-[#E41E3F] shrink-0" />
            <span>กรอกด้วยเสียง</span>
          </button>
          <button
            type="button"
            onClick={onOpenBulkAdd}
            className="flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg hover:bg-[#F0F2F5] text-xs sm:text-sm font-semibold text-[#050505] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-4 h-4 text-[#1877F2] shrink-0" />
            <span>เพิ่มงาน 300+</span>
          </button>
          <button
            type="button"
            onClick={onOpenProjector}
            className="flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg hover:bg-[#F0F2F5] text-xs sm:text-sm font-semibold text-[#050505] transition-colors cursor-pointer whitespace-nowrap"
          >
            <MonitorPlay className="w-4 h-4 text-[#C97A00] shrink-0" />
            <span>ฉายโปรเจกเตอร์</span>
          </button>
          <button
            type="button"
            onClick={onExportPorPor5}
            className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 py-2 px-2.5 rounded-lg hover:bg-[#F0F2F5] text-xs sm:text-sm font-semibold text-[#050505] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#229A48] shrink-0" />
            <span>ส่งออก ปพ.5</span>
          </button>
        </div>
      </section>

      {/* 3 Sub-view Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="มุมมองย่อยภาพรวมห้องเรียน"
          className="inline-flex max-w-full overflow-x-auto bg-white p-1 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.08)] gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'subject'}
            onClick={() => setSubView('subject')}
            className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'subject'
                ? 'bg-[#1877F2] text-white'
                : 'text-[#65676B] hover:bg-[#F0F2F5] hover:text-[#050505]'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>ภาพรวมวิชานี้</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'kanban'}
            onClick={() => setSubView('kanban')}
            className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'kanban'
                ? 'bg-[#1877F2] text-white'
                : 'text-[#65676B] hover:bg-[#F0F2F5] hover:text-[#050505]'
            }`}
          >
            <KanbanSquare className="w-4 h-4 shrink-0" />
            <span>บอร์ดติดตามงาน</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'executive'}
            onClick={() => setSubView('executive')}
            className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'executive'
                ? 'bg-[#1877F2] text-white'
                : 'text-[#65676B] hover:bg-[#F0F2F5] hover:text-[#050505]'
            }`}
          >
            <Presentation className="w-4 h-4 shrink-0" />
            <span>แดชบอร์ดผู้บริหาร</span>
          </button>
        </div>

        <div className="text-xs text-[#65676B]">
          {activeSubject.semester} · งานทั้งหมด <strong className="text-[#050505] tabular-nums">{subjectTasks.length}</strong> รายการ · สัดส่วน {activeSubject.workWeight}:{activeSubject.examWeight}
        </div>
      </div>

      {/* SUBVIEW 1: ภาพรวมวิชานี้ */}
      {subView === 'subject' && (
        <div className="space-y-4">
          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="fb-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#65676B]">
                <span>นักเรียนทั้งหมด</span>
                <Users className="w-4 h-4 text-[#1877F2]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#050505] tabular-nums">
                {kpis.totalStudents} <span className="text-sm font-normal text-[#65676B]">คน</span>
              </div>
              <div className="mt-1 text-xs text-[#65676B]">
                เกรดเฉลี่ยห้อง (GPA) <strong className="text-[#050505] tabular-nums">{kpis.gpa}</strong>
              </div>
            </div>

            <div className="fb-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#65676B]">
                <span>อัตราการส่งงานรวม</span>
                <CheckCircle2 className="w-4 h-4 text-[#229A48]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#229A48] tabular-nums">
                {kpis.submissionRate}%
              </div>
              <div className="mt-1 text-xs text-[#65676B] tabular-nums">
                ตรงเวลา {kpis.submitted} · ช้า {kpis.late} · ขาด {kpis.missing}
              </div>
            </div>

            <div className="fb-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#65676B]">
                <span>คะแนนสอบเฉลี่ย & พัฒนาการ</span>
                <TrendingUp className="w-4 h-4 text-[#1877F2]" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#050505] tabular-nums">{kpis.avgPost}%</span>
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    kpis.avgGrowth >= 0 ? 'text-[#229A48]' : 'text-[#E41E3F]'
                  }`}
                >
                  {kpis.avgGrowth >= 0 ? `+${kpis.avgGrowth}%` : `${kpis.avgGrowth}%`} จาก Pre-test
                </span>
              </div>
              <div className="mt-1 text-xs text-[#65676B]">
                เปรียบเทียบก่อน-หลังเรียนทุกหน่วย
              </div>
            </div>

            <div className="fb-card p-4">
              <div className="flex items-center justify-between text-xs font-medium text-[#65676B]">
                <span>ต้องติดตาม / ซ่อมเสริม</span>
                <AlertTriangle className="w-4 h-4 text-[#E41E3F]" />
              </div>
              <div className="mt-2 text-2xl font-bold text-[#E41E3F] tabular-nums">
                {kpis.urgentCount} <span className="text-sm font-normal text-[#65676B]">คน</span>
              </div>
              <div className="mt-1 text-xs text-[#65676B]">
                ค้างส่งงาน หรือคะแนนสุทธิต่ำกว่า 60%
              </div>
            </div>
          </div>

          {/* 3 Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="fb-card p-4 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-base font-bold text-[#050505]">
                    เปรียบเทียบ Pre-test vs. Post-test รายเรื่อง (%)
                  </h2>
                  <p className="text-xs text-[#65676B]">
                    วัดพัฒนาการความเข้าใจรายหน่วยการเรียนรู้ทั้งห้อง
                  </p>
                </div>
                {weakestUnit && (
                  <div className="text-xs font-semibold text-[#E41E3F] bg-[#FEECEF] px-2.5 py-1 rounded-lg">
                    เรื่องที่อ่อนที่สุด: {weakestUnit.unit} ({weakestUnit.postAvgPct}%)
                  </div>
                )}
              </div>
              <ChartCanvas
                config={prePostChartConfig}
                height={240}
                ariaLabel="กราฟเปรียบเทียบคะแนน Pre-test และ Post-test รายเรื่อง"
                testId="chart-pre-post"
              />
            </div>

            <div className="fb-card p-4 lg:col-span-3">
              <h2 className="text-base font-bold text-[#050505]">สถานะการส่งงานทั้งห้อง</h2>
              <p className="text-xs text-[#65676B] mb-3">สัดส่วนส่งตรงเวลา ส่งช้า และยังไม่ส่ง</p>
              <ChartCanvas
                config={submissionChartConfig}
                height={240}
                ariaLabel="กราฟโดนัทสถานะการส่งงานทั้งห้อง"
                testId="chart-submission"
              />
            </div>

            <div className="fb-card p-4 lg:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <h2 className="text-base font-bold text-[#050505]">การกระจายเกรด 0–4</h2>
                <span className="text-xs font-bold text-[#1877F2] tabular-nums">GPA {kpis.gpa}</span>
              </div>
              <p className="text-xs text-[#65676B] mb-3">จำนวนนักเรียนในแต่ละระดับเกรด</p>
              <ChartCanvas
                config={gradeChartConfig}
                height={240}
                ariaLabel="กราฟแท่งการกระจายเกรด 0 ถึง 4"
                testId="chart-grades"
              />
            </div>
          </div>

          {/* Unit Submission Progress Bars */}
          <section className="fb-card p-4">
            <h2 className="text-base font-bold text-[#050505] mb-3">
              ความคืบหน้าการส่งงานรายเรื่อง (%)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              {unitStats.map((u) => (
                <div key={u.unit} className="p-3 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB]">
                  <div className="text-xs font-semibold text-[#050505] truncate" title={u.unit}>
                    {u.unit}
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between text-xs tabular-nums">
                    <span className="font-bold text-[#1877F2]">{u.submissionRate}%</span>
                    <span className="text-[#65676B]">ขาด {u.missingCells} ช่อง</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-[#E4E6EB] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        u.submissionRate >= 85
                          ? 'bg-[#229A48]'
                          : u.submissionRate >= 65
                          ? 'bg-[#1877F2]'
                          : 'bg-[#E41E3F]'
                      }`}
                      style={{ width: `${u.submissionRate}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Student List with Filter, Sort, Table/Card Toggle */}
          <section className="fb-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E6EB]">
              <div>
                <h2 className="text-base font-bold text-[#050505]">รายชื่อนักเรียนทั้งห้อง</h2>
                <p className="text-xs text-[#65676B]">
                  คลิกชื่อนักเรียนเพื่อดูการวิเคราะห์รายบุคคล หรือกรองตามกลุ่มสถานะ
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Status filter buttons */}
                <div className="inline-flex bg-[#F0F2F5] p-0.5 rounded-lg gap-0.5">
                  {(
                    [
                      ['all', 'ทั้งหมด'],
                      ['urgent', 'ต้องติดตาม'],
                      ['passed', 'ผ่านครบ'],
                      ['grade4', 'เกรด 4'],
                    ] as [StatusFilter, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        statusFilter === val
                          ? 'bg-white text-[#1877F2] shadow-xs'
                          : 'text-[#65676B] hover:text-[#050505]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {/* Sort selector */}
                <label className="inline-flex items-center gap-1.5 text-xs text-[#65676B] bg-[#F0F2F5] px-2.5 py-1.5 rounded-lg">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortKey)}
                    aria-label="เรียงลำดับนักเรียน"
                    className="bg-transparent text-xs font-semibold text-[#050505] focus:outline-none cursor-pointer"
                  >
                    <option value="no">เรียงตามเลขที่</option>
                    <option value="score">คะแนนรวมมาก→น้อย</option>
                    <option value="growth">พัฒนาการมาก→น้อย</option>
                    <option value="missing">งานค้างมาก→น้อย</option>
                  </select>
                </label>

                {/* View mode toggle */}
                <div className="inline-flex bg-[#F0F2F5] p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    aria-label="มุมมองตาราง"
                    className={`p-1.5 rounded-md cursor-pointer ${
                      viewMode === 'table' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-[#65676B]'
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('card')}
                    aria-label="มุมมองการ์ด"
                    className={`p-1.5 rounded-md cursor-pointer ${
                      viewMode === 'card' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-[#65676B]'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#65676B]">
                ไม่พบนักเรียนที่ตรงกับเงื่อนไขการค้นหาหรือการกรอง
              </div>
            ) : viewMode === 'table' ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E6EB] text-xs text-[#65676B]">
                      <th className="py-2.5 px-3 font-semibold">เลขที่</th>
                      <th className="py-2.5 px-3 font-semibold">ชื่อ-สกุล</th>
                      <th className="py-2.5 px-3 font-semibold text-right">ส่งงาน</th>
                      <th className="py-2.5 px-3 font-semibold text-right">งานค้าง</th>
                      <th className="py-2.5 px-3 font-semibold text-right">คะแนนสุทธิ</th>
                      <th className="py-2.5 px-3 font-semibold text-right">พัฒนาการ</th>
                      <th className="py-2.5 px-3 font-semibold text-center">เกรด</th>
                      <th className="py-2.5 px-3 font-semibold text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F2F5]">
                    {filteredStudents.map((s) => (
                      <tr key={s.student.id} className="hover:bg-[#F7FAFF] transition-colors">
                        <td className="py-2.5 px-3 font-mono-num font-semibold text-[#65676B]">
                          {s.student.no}
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            type="button"
                            onClick={() => onInspectStudent(s.student.id)}
                            className="font-semibold text-[#050505] hover:text-[#1877F2] text-left cursor-pointer"
                          >
                            {s.student.name}
                          </button>
                          <div className="text-xs text-[#65676B]">
                            รหัส {s.student.studentCode} · โบนัส {s.student.bonusPoints} แต้ม
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          <span className="font-semibold text-[#050505]">{s.submissionRate}%</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          <span
                            className={
                              s.missingCount > 0
                                ? 'font-bold text-[#E41E3F]'
                                : 'text-[#229A48] font-medium'
                            }
                          >
                            {s.missingCount > 0 ? `${s.missingCount} งาน` : 'ครบแล้ว'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#050505]">
                          {s.weightedScore.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num">
                          <span
                            className={
                              s.growthPct >= 0
                                ? 'text-[#229A48] font-semibold'
                                : 'text-[#E41E3F] font-semibold'
                            }
                          >
                            {s.growthPct >= 0 ? `+${s.growthPct}%` : `${s.growthPct}%`}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono-num font-bold">
                          <span
                            className={
                              s.grade >= 3.5
                                ? 'text-[#229A48]'
                                : s.grade >= 2
                                ? 'text-[#1877F2]'
                                : 'text-[#E41E3F]'
                            }
                          >
                            {formatThaiGrade(s.grade)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onInspectStudent(s.student.id)}
                            className="text-xs font-semibold text-[#1877F2] hover:underline mr-3 cursor-pointer"
                          >
                            วิเคราะห์
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenMatrix(s.student.name)}
                            className="text-xs font-semibold text-[#65676B] hover:text-[#050505] cursor-pointer"
                          >
                            เช็คงาน
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredStudents.map((s) => (
                  <div
                    key={s.student.id}
                    className="p-3.5 rounded-xl border border-[#E4E6EB] bg-white hover:border-[#1877F2]/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[#E7F3FF] text-[#1877F2] font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                          {s.student.no}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onInspectStudent(s.student.id)}
                            className="font-semibold text-sm text-[#050505] hover:text-[#1877F2] truncate block text-left cursor-pointer"
                          >
                            {s.student.name}
                          </button>
                          <div className="text-xs text-[#65676B]">
                            รหัส {s.student.studentCode} · โบนัส {s.student.bonusPoints} แต้ม
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-sm font-bold font-mono-num ${
                          s.grade >= 3.5
                            ? 'text-[#229A48]'
                            : s.grade >= 2
                            ? 'text-[#1877F2]'
                            : 'text-[#E41E3F]'
                        }`}
                      >
                        เกรด {formatThaiGrade(s.grade)}
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#F0F2F5] grid grid-cols-3 gap-2 text-center text-xs tabular-nums">
                      <div>
                        <div className="text-[#65676B]">ส่งงาน</div>
                        <div className="font-bold text-[#050505]">{s.submissionRate}%</div>
                      </div>
                      <div>
                        <div className="text-[#65676B]">คะแนนรวม</div>
                        <div className="font-bold text-[#1877F2]">{s.weightedScore.toFixed(1)}%</div>
                      </div>
                      <div>
                        <div className="text-[#65676B]">พัฒนาการ</div>
                        <div className={`font-bold ${s.growthPct >= 0 ? 'text-[#229A48]' : 'text-[#E41E3F]'}`}>
                          {s.growthPct >= 0 ? `+${s.growthPct}%` : `${s.growthPct}%`}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectStudent(s.student.id)}
                        className="flex-1 py-1.5 rounded-lg bg-[#E7F3FF] text-[#1877F2] text-xs font-semibold hover:bg-[#D8EBFF] cursor-pointer"
                      >
                        ดูวิเคราะห์รายคน
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenMatrix(s.student.name)}
                        className="flex-1 py-1.5 rounded-lg bg-[#F0F2F5] text-[#050505] text-xs font-semibold hover:bg-[#E4E6EB] cursor-pointer"
                      >
                        เช็คงานทันที
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBVIEW 2: บอร์ดติดตามงาน (Classroom Kanban Board) */}
      {subView === 'kanban' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Column 1: Urgent */}
          <div className="fb-card p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#FEECEF]">
              <div>
                <h2 className="text-sm font-bold text-[#E41E3F]">ต้องเร่งติดตาม / ซ่อมเสริม</h2>
                <p className="text-xs text-[#65676B]">ค้างส่งงาน หรือคะแนนรวมต่ำกว่า 60%</p>
              </div>
              <span className="text-sm font-bold text-[#E41E3F] tabular-nums">{kanbanUrgent.length} คน</span>
            </div>
            <div className="mt-3 space-y-2.5 flex-1">
              {kanbanUrgent.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#65676B] bg-[#F7F8FA] rounded-xl">
                  ไม่มีนักเรียนในกลุ่มต้องเร่งติดตาม
                </div>
              ) : (
                kanbanUrgent.map((s) => (
                  <div key={s.student.id} className="p-3 rounded-xl bg-[#FFF8F9] border border-[#F9D0D7]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#050505]">
                        เลขที่ {s.student.no} {s.student.name}
                      </span>
                      <span className="text-xs font-bold text-[#E41E3F] tabular-nums">
                        ขาด {s.missingCount} งาน
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#65676B] tabular-nums">
                      คะแนนสุทธิ {s.weightedScore.toFixed(1)}% · เกรด {formatThaiGrade(s.grade)}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenMatrix(s.student.name)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#E41E3F] hover:bg-[#C81634] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        เช็คงานทันที
                      </button>
                      <button
                        type="button"
                        onClick={() => onInspectStudent(s.student.id)}
                        className="py-1.5 px-2.5 rounded-lg bg-white border border-[#E4E6EB] text-[#050505] text-xs font-semibold hover:bg-[#F0F2F5] cursor-pointer"
                      >
                        วิเคราะห์
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 2: Developing */}
          <div className="fb-card p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#E7F3FF]">
              <div>
                <h2 className="text-sm font-bold text-[#1877F2]">ส่งครบ / กำลังพัฒนา</h2>
                <p className="text-xs text-[#65676B]">ส่งงานครบแล้ว คะแนนอยู่ระหว่าง 60–74.9%</p>
              </div>
              <span className="text-sm font-bold text-[#1877F2] tabular-nums">{kanbanDeveloping.length} คน</span>
            </div>
            <div className="mt-3 space-y-2.5 flex-1">
              {kanbanDeveloping.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#65676B] bg-[#F7F8FA] rounded-xl">
                  ไม่มีนักเรียนในกลุ่มนี้
                </div>
              ) : (
                kanbanDeveloping.map((s) => (
                  <div key={s.student.id} className="p-3 rounded-xl bg-[#F5FAFF] border border-[#CFE3FC]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#050505]">
                        เลขที่ {s.student.no} {s.student.name}
                      </span>
                      <span className="text-xs font-bold text-[#1877F2] tabular-nums">
                        {s.weightedScore.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#65676B] tabular-nums">
                      ส่งงาน {s.submissionRate}% · พัฒนาการ {s.growthPct >= 0 ? `+${s.growthPct}%` : `${s.growthPct}%`}
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectStudent(s.student.id)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        ดูแผนพัฒนาต่อยอด
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Column 3: Excellent */}
          <div className="fb-card p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8F7EE]">
              <div>
                <h2 className="text-sm font-bold text-[#229A48]">ยอดเยี่ยม ครบ &amp; ≥75%</h2>
                <p className="text-xs text-[#65676B]">ส่งงานครบ 100% และทำคะแนนได้ดีมาก</p>
              </div>
              <span className="text-sm font-bold text-[#229A48] tabular-nums">{kanbanExcellent.length} คน</span>
            </div>
            <div className="mt-3 space-y-2.5 flex-1">
              {kanbanExcellent.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#65676B] bg-[#F7F8FA] rounded-xl">
                  ยังไม่มีนักเรียนในกลุ่มยอดเยี่ยม
                </div>
              ) : (
                kanbanExcellent.map((s) => (
                  <div key={s.student.id} className="p-3 rounded-xl bg-[#F4FBF6] border border-[#C6EBD2]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#050505]">
                        เลขที่ {s.student.no} {s.student.name}
                      </span>
                      <span className="text-xs font-bold text-[#229A48] tabular-nums">
                        เกรด {formatThaiGrade(s.grade)} ({s.weightedScore.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-[#65676B] tabular-nums">
                      ส่งครบ {s.totalTasks}/{s.totalTasks} งาน · โบนัส {s.student.bonusPoints} แต้ม
                    </div>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCertificateForStudent(s.student.id)}
                        className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#229A48] hover:bg-[#1C823C] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>ออกเกียรติบัตร</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBVIEW 3: แดชบอร์ดผู้บริหาร / นิเทศการสอน (Executive Summary) */}
      {subView === 'executive' && (
        <div className="space-y-4">
          <section className="fb-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#050505]">
                  แดชบอร์ดผู้บริหาร / นิเทศการสอน (Executive Summary)
                </h2>
                <p className="text-xs text-[#65676B]">
                  เปรียบเทียบผลสัมฤทธิ์ อัตราการส่งงาน และพัฒนาการข้ามทุกวิชาในระบบ ({state.subjects.length} รายวิชา)
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer"
              >
                พิมพ์รายงานนิเทศ
              </button>
            </div>
            <ChartCanvas
              config={executiveChartConfig}
              height={280}
              ariaLabel="กราฟเปรียบเทียบผลสัมฤทธิ์ข้ามทุกรายวิชา"
              testId="chart-executive"
            />
          </section>

          <section className="fb-card p-4 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#E4E6EB] text-xs text-[#65676B]">
                  <th className="py-2.5 px-3 font-semibold">รายวิชา</th>
                  <th className="py-2.5 px-3 font-semibold">ห้อง / ภาคเรียน</th>
                  <th className="py-2.5 px-3 font-semibold text-right">จำนวนงาน</th>
                  <th className="py-2.5 px-3 font-semibold text-right">อัตราส่งงาน</th>
                  <th className="py-2.5 px-3 font-semibold text-right">คะแนนเฉลี่ย</th>
                  <th className="py-2.5 px-3 font-semibold text-right">พัฒนาการเฉลี่ย</th>
                  <th className="py-2.5 px-3 font-semibold text-center">GPA</th>
                  <th className="py-2.5 px-3 font-semibold text-right">ต้องซ่อมเสริม</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0F2F5]">
                {executiveData.map((d) => (
                  <tr key={d.subject.id} className="hover:bg-[#F7FAFF]">
                    <td className="py-3 px-3 font-semibold text-[#050505]">
                      {d.subject.code} {d.subject.name}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#65676B]">
                      {d.subject.classroom} · {d.subject.semester}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num">{d.taskCount}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#229A48]">
                      {d.avgSub}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#1877F2]">
                      {d.avgScore}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-[#C97A00]">
                      {d.avgGrowth >= 0 ? `+${d.avgGrowth}%` : `${d.avgGrowth}%`}
                    </td>
                    <td className="py-3 px-3 text-center font-mono-num font-bold text-[#050505]">
                      {d.gpa}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-[#E41E3F]">
                      {d.urgent} คน
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
};
