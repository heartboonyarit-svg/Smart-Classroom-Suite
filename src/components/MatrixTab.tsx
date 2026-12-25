import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  FileUp,
  Layers,
  Mic,
  Minimize2,
  Maximize2,
  Search,
  X,
  Zap,
} from 'lucide-react';
import type {
  ClassroomState,
  MatrixMode,
  Student,
  StudentSummary,
  StudentTaskRecord,
  Subject,
  TaskItem,
  WorkStatus,
} from '../types/classroom';
import { formatThaiGrade, getNextQuickStatus, getRecord, getStatusLabel } from '../utils/classroomLogic';

interface MatrixTabProps {
  state: ClassroomState;
  activeSubject: Subject;
  subjectTasks: TaskItem[];
  summaries: StudentSummary[];
  initialStudentFilter: string;
  globalSearch: string;
  onUpdateCell: (
    taskId: string,
    studentId: string,
    next: Partial<StudentTaskRecord>,
    fieldLabel?: string
  ) => void;
  onMarkRowAllSubmitted: (taskId: string) => void;
  onOpenBulkAdd: () => void;
  onOpenQuizImport: () => void;
  onOpenVoice: () => void;
  onExportPorPor5: () => void;
}

export const MatrixTab: React.FC<MatrixTabProps> = ({
  state,
  activeSubject,
  subjectTasks,
  summaries,
  initialStudentFilter,
  globalSearch,
  onUpdateCell,
  onMarkRowAllSubmitted,
  onOpenBulkAdd,
  onOpenQuizImport,
  onOpenVoice,
  onExportPorPor5,
}) => {
  const [taskSearch, setTaskSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState(initialStudentFilter);
  const [matrixMode, setMatrixMode] = useState<MatrixMode>('all');
  const [quickCheck, setQuickCheck] = useState(false);
  const [compact, setCompact] = useState(false);
  const [pageSize, setPageSize] = useState<number>(30);
  const [page, setPage] = useState<number>(1);
  const [editingCell, setEditingCell] = useState<{
    task: TaskItem;
    student: Student;
    status: WorkStatus;
    workScore: string;
    preScore: string;
    postScore: string;
  } | null>(null);

  React.useEffect(() => {
    if (initialStudentFilter) {
      setStudentSearch(initialStudentFilter);
    }
  }, [initialStudentFilter]);

  const effectiveTaskQuery = (taskSearch || globalSearch).trim().toLowerCase();
  const effectiveStudentQuery = studentSearch.trim().toLowerCase();

  // Horizontal student filter
  const visibleStudents = useMemo(() => {
    if (!effectiveStudentQuery) return state.students;
    return state.students.filter(
      (s) =>
        s.name.toLowerCase().includes(effectiveStudentQuery) ||
        String(s.no) === effectiveStudentQuery ||
        s.studentCode.includes(effectiveStudentQuery)
    );
  }, [state.students, effectiveStudentQuery]);

  // Vertical task filter
  const filteredTasks = useMemo(() => {
    return subjectTasks.filter((task) => {
      if (effectiveTaskQuery) {
        const hit =
          task.title.toLowerCase().includes(effectiveTaskQuery) ||
          task.unit.toLowerCase().includes(effectiveTaskQuery);
        if (!hit) return false;
      }
      if (matrixMode === 'missingOnly') {
        const hasMissing = visibleStudents.some(
          (st) => getRecord(state.records, task.id, st.id).status === 'missing'
        );
        if (!hasMissing) return false;
      }
      return true;
    });
  }, [subjectTasks, effectiveTaskQuery, matrixMode, visibleStudents, state.records]);

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredTasks.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTasks = useMemo(() => {
    if (pageSize === 0) return filteredTasks;
    const start = (safePage - 1) * pageSize;
    return filteredTasks.slice(start, start + pageSize);
  }, [filteredTasks, pageSize, safePage]);

  const summaryMap = useMemo(() => {
    const map = new Map<string, StudentSummary>();
    summaries.forEach((s) => map.set(s.student.id, s));
    return map;
  }, [summaries]);

  const handleCellClick = (task: TaskItem, student: Student) => {
    const rec = getRecord(state.records, task.id, student.id);
    if (quickCheck) {
      const nextStatus = getNextQuickStatus(rec.status);
      const nextWorkScore =
        nextStatus === 'submitted'
          ? task.maxWork
          : nextStatus === 'late'
          ? Math.max(1, Math.round(task.maxWork * 0.7))
          : 0;
      onUpdateCell(
        task.id,
        student.id,
        { status: nextStatus, workScore: nextWorkScore },
        'เช็คด่วน 1 คลิก'
      );
      return;
    }

    setEditingCell({
      task,
      student,
      status: rec.status,
      workScore: rec.workScore !== null ? String(rec.workScore) : '',
      preScore: rec.preScore !== null ? String(rec.preScore) : '',
      postScore: rec.postScore !== null ? String(rec.postScore) : '',
    });
  };

  const handleSaveEditModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCell) return;
    const parseNum = (v: string, max: number) => {
      if (v.trim() === '') return null;
      const n = parseFloat(v);
      if (!Number.isFinite(n)) return null;
      return Math.max(0, Math.min(max || 100, n));
    };
    onUpdateCell(
      editingCell.task.id,
      editingCell.student.id,
      {
        status: editingCell.status,
        workScore: parseNum(editingCell.workScore, editingCell.task.maxWork),
        preScore: parseNum(editingCell.preScore, editingCell.task.maxExam),
        postScore: parseNum(editingCell.postScore, editingCell.task.maxExam),
      },
      'แก้ไขคะแนนในตาราง Matrix'
    );
    setEditingCell(null);
  };

  return (
    <div className="space-y-3">
      {/* Header & Main Actions */}
      <section className="fb-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#050505]">
              ตารางเช็คงานและคะแนนสอบแนวตั้ง (รองรับ 300+ งาน)
            </h1>
            <p className="text-xs text-[#65676B]">
              วิชา {activeSubject.code} {activeSubject.name} · แสดง {pagedTasks.length} จาก {filteredTasks.length} รายการ (ทั้งหมด {subjectTasks.length} งาน) · ตรึงหัวตาราง 2 มิติ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenBulkAdd}
              className="h-9 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>เพิ่มงานหลายรายการ (300+)</span>
            </button>
            <button
              type="button"
              onClick={onOpenQuizImport}
              className="h-9 px-3 rounded-lg bg-[#E7F3FF] hover:bg-[#D8EBFF] text-[#1877F2] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>นำเข้า CSV ควิซ</span>
            </button>
            <button
              type="button"
              onClick={onOpenVoice}
              className="h-9 px-3 rounded-lg bg-[#FEECEF] hover:bg-[#FBD7DE] text-[#E41E3F] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>กรอกด้วยเสียง</span>
            </button>
            <button
              type="button"
              onClick={onExportPorPor5}
              className="h-9 px-3 rounded-lg bg-[#E8F7EE] hover:bg-[#D5F0DF] text-[#229A48] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>ส่งออก ปพ.5</span>
            </button>
          </div>
        </div>

        {/* Filter & Mode Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E4E6EB]">
          {/* Vertical task search */}
          <div className="relative flex-1 min-w-[180px] max-w-[260px]">
            <Search className="w-3.5 h-3.5 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={taskSearch}
              onChange={(e) => {
                setTaskSearch(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหาชื่องาน / หน่วย..."
              aria-label="ค้นหาชื่องานแนวตั้ง"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F0F2F5] text-xs text-[#050505] placeholder-[#65676B] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
            />
          </div>

          {/* Horizontal student filter */}
          <div className="relative flex-1 min-w-[160px] max-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="กรองชื่อ / เลขที่นักเรียน..."
              aria-label="กรองชื่อนักเรียนแนวนอน"
              className="w-full h-9 pl-8 pr-7 rounded-lg bg-[#F0F2F5] text-xs text-[#050505] placeholder-[#65676B] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
            />
            {studentSearch && (
              <button
                type="button"
                onClick={() => setStudentSearch('')}
                aria-label="ล้างตัวกรองนักเรียน"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#65676B] hover:text-[#050505] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Matrix display mode segmented buttons */}
          <div className="inline-flex bg-[#F0F2F5] p-0.5 rounded-lg gap-0.5 flex-wrap">
            {(
              [
                ['all', 'งาน+สอบ'],
                ['work', 'เฉพาะงาน'],
                ['exam', 'เฉพาะสอบ'],
                ['prepost', 'ก่อน-หลัง'],
                ['missingOnly', 'เฉพาะแถวที่มีคนขาด'],
              ] as [MatrixMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMatrixMode(m);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  matrixMode === m
                    ? 'bg-white text-[#1877F2] shadow-xs'
                    : 'text-[#65676B] hover:text-[#050505]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 1-Click Quick-Check Toggle */}
          <button
            type="button"
            onClick={() => setQuickCheck((v) => !v)}
            aria-pressed={quickCheck}
            className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
              quickCheck
                ? 'bg-[#FEF5E6] border-[#F59E0B] text-[#9A5B00]'
                : 'bg-white border-[#CED0D4] text-[#050505] hover:bg-[#F0F2F5]'
            }`}
          >
            <Zap className={`w-3.5 h-3.5 ${quickCheck ? 'text-[#D97706]' : 'text-[#65676B]'}`} />
            <span>เช็คด่วน 1 คลิก: {quickCheck ? 'เปิด' : 'ปิด'}</span>
          </button>

          {/* Compact Density Toggle */}
          <button
            type="button"
            onClick={() => setCompact((v) => !v)}
            aria-pressed={compact}
            className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
              compact
                ? 'bg-[#E7F3FF] border-[#1877F2] text-[#1877F2]'
                : 'bg-white border-[#CED0D4] text-[#050505] hover:bg-[#F0F2F5]'
            }`}
          >
            {compact ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            <span>โหมดกะทัดรัด</span>
          </button>
        </div>

        {/* Quick-Check helper notice + Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#65676B]">
          <div>
            {quickCheck ? (
              <span className="text-[#9A5B00] font-semibold">
                โหมดเช็คด่วนเปิดอยู่: คลิกที่ช่องงานเพื่อสลับ ขาด → ส่งแล้ว (เต็ม) → ส่งช้า → ขาด ทันที
              </span>
            ) : (
              <span>คลิกที่ช่องงานของนักเรียนแต่ละคนเพื่อกรอกคะแนนงาน, Pre-test และ Post-test</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5">
              <span>แสดงหน้าละ:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                aria-label="จำนวนแถวต่อหน้า"
                className="h-7 px-2 rounded-md border border-[#CED0D4] bg-white text-xs font-semibold text-[#050505] cursor-pointer"
              >
                <option value={30}>30 งาน</option>
                <option value={50}>50 งาน</option>
                <option value={100}>100 งาน</option>
                <option value={0}>ทั้งหมด ({filteredTasks.length})</option>
              </select>
            </label>

            {pageSize > 0 && totalPages > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="หน้าก่อนหน้า"
                  className="w-7 h-7 rounded-md border border-[#CED0D4] flex items-center justify-center disabled:opacity-40 hover:bg-[#F0F2F5] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-1.5 font-mono-num font-semibold text-[#050505]">
                  {safePage}/{totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="หน้าถัดไป"
                  className="w-7 h-7 rounded-md border border-[#CED0D4] flex items-center justify-center disabled:opacity-40 hover:bg-[#F0F2F5] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2D Sticky Transposed Matrix Table */}
      <div className={`matrix-scroll-container fb-scroll ${compact ? 'matrix-compact' : ''}`}>
        <table className="matrix-table text-xs" data-testid="transposed-matrix-table">
          <thead>
            <tr>
              <th className="sticky-col text-left px-3 py-2.5 min-w-[270px] max-w-[300px]">
                <div className="font-bold text-[#050505]">รายการงาน / สอบ (แนวตั้ง)</div>
                <div className="text-[11px] font-normal text-[#65676B]">
                  หน่วย · กำหนดส่ง · กด ✓ ครบ เพื่อเช็คทั้งห้อง
                </div>
              </th>
              {visibleStudents.map((st) => (
                <th key={st.id} className="px-2 py-2 text-center min-w-[104px] max-w-[120px]">
                  <div className="text-[11px] font-bold text-[#1877F2] tabular-nums">
                    เลขที่ {st.no}
                  </div>
                  <div
                    className="text-xs font-semibold text-[#050505] truncate max-w-[105px] mx-auto"
                    title={st.name}
                  >
                    {st.name.replace(/^(ด\.ช\.|ด\.ญ\.|นาย|นางสาว)/, '')}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {pagedTasks.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleStudents.length + 1}
                  className="py-12 text-center text-sm text-[#65676B]"
                >
                  ไม่พบรายการงานที่ตรงกับเงื่อนไข — ลองล้างคำค้นหาหรือกด &quot;เพิ่มงานหลายรายการ&quot;
                </td>
              </tr>
            ) : (
              pagedTasks.map((task, idx) => {
                const rowNumber = pageSize === 0 ? idx + 1 : (safePage - 1) * pageSize + idx + 1;
                return (
                  <tr key={task.id}>
                    <td className="sticky-col px-3 py-2 align-middle">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div
                            className="font-semibold text-[#050505] truncate max-w-[205px]"
                            title={task.title}
                          >
                            <span className="text-[#65676B] font-mono-num mr-1">
                              {rowNumber}.
                            </span>
                            {task.title}
                          </div>
                          {!compact && (
                            <div className="text-[11px] text-[#65676B] truncate max-w-[205px]">
                              {task.unit} · ส่ง {task.dueDate} · งาน {task.maxWork} / สอบ {task.maxExam}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onMarkRowAllSubmitted(task.id)}
                          title={`เช็คส่งครบทั้งห้องสำหรับ ${task.title}`}
                          aria-label={`เช็คส่งครบทั้งห้อง ${task.title}`}
                          className="shrink-0 px-2 py-1 rounded-md bg-[#E8F7EE] hover:bg-[#229A48] text-[#229A48] hover:text-white text-[11px] font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                        >
                          <CheckCheck className="w-3 h-3" />
                          <span>ครบ</span>
                        </button>
                      </div>
                    </td>

                    {visibleStudents.map((st) => {
                      const rec = getRecord(state.records, task.id, st.id);
                      const statusTone =
                        rec.status === 'submitted'
                          ? 'bg-[#E8F7EE] text-[#177234] border-[#C3E9CE]'
                          : rec.status === 'late'
                          ? 'bg-[#FEF5E6] text-[#9A5B00] border-[#F6D59D]'
                          : 'bg-[#FEECEF] text-[#C81634] border-[#F8C2CB]';

                      return (
                        <td key={st.id} className="p-1 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => handleCellClick(task, st)}
                            aria-label={`${task.title} เลขที่ ${st.no} ${st.name} สถานะ ${getStatusLabel(rec.status)}`}
                            className={`matrix-cell-btn w-full min-h-[42px] px-1.5 py-1 rounded-lg border transition-transform active:scale-[0.98] cursor-pointer flex flex-col items-center justify-center gap-0.5 ${statusTone}`}
                          >
                            {matrixMode === 'exam' ? (
                              <span className="font-mono-num font-bold text-xs">
                                {rec.postScore != null ? `${rec.postScore}/${task.maxExam}` : 'ยังไม่สอบ'}
                              </span>
                            ) : matrixMode === 'prepost' ? (
                              <span className="font-mono-num text-[11px] font-semibold">
                                {rec.preScore ?? '-'} → <strong>{rec.postScore ?? '-'}</strong>
                              </span>
                            ) : (
                              <>
                                <span className="flex items-center gap-1 font-semibold leading-none">
                                  {rec.status === 'submitted' ? (
                                    <Check className="w-3 h-3" />
                                  ) : rec.status === 'late' ? (
                                    <Clock className="w-3 h-3" />
                                  ) : (
                                    <X className="w-3 h-3" />
                                  )}
                                  <span className="font-mono-num">
                                    {rec.status === 'missing'
                                      ? 'ขาด'
                                      : `${rec.workScore ?? 0}/${task.maxWork}`}
                                  </span>
                                </span>
                                {matrixMode === 'all' && !compact && task.maxExam > 0 && (
                                  <span className="text-[10px] opacity-85 font-mono-num leading-none">
                                    สอบ {rec.postScore ?? '-'}/{task.maxExam}
                                  </span>
                                )}
                              </>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>

          {/* Bottom Sticky Summary Row (Total Score & Grade 0-4) */}
          <tfoot>
            <tr>
              <td className="sticky-col px-3 py-2.5 text-[#1877F2]">
                <div className="font-bold">สรุปคะแนนรวมสุทธิ / เกรด (0–4)</div>
                <div className="text-[11px] font-normal text-[#65676B]">
                  คำนวณอัตโนมัติตามสัดส่วน {activeSubject.workWeight}:{activeSubject.examWeight}
                </div>
              </td>
              {visibleStudents.map((st) => {
                const sum = summaryMap.get(st.id);
                if (!sum) return <td key={st.id} />;
                return (
                  <td key={st.id} className="px-2 py-2 text-center font-mono-num">
                    <div className="text-xs font-bold text-[#050505]">
                      {sum.weightedScore.toFixed(1)}%
                    </div>
                    <div
                      className={`text-[11px] font-bold ${
                        sum.grade >= 3.5
                          ? 'text-[#229A48]'
                          : sum.grade >= 2
                          ? 'text-[#1877F2]'
                          : 'text-[#E41E3F]'
                      }`}
                    >
                      เกรด {formatThaiGrade(sum.grade)}
                    </div>
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Cell Edit Modal (when Quick-Check is OFF) */}
      {editingCell && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="แก้ไขคะแนนและสถานะการส่งงาน"
        >
          <form
            onSubmit={handleSaveEditModal}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#050505]">บันทึกงานและคะแนนสอบ</h3>
                <p className="text-xs text-[#65676B]">
                  เลขที่ {editingCell.student.no} {editingCell.student.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                aria-label="ปิดหน้าต่างแก้ไขคะแนน"
                className="w-8 h-8 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="p-3 rounded-xl bg-[#F0F2F5] text-xs">
                <div className="font-bold text-[#050505]">{editingCell.task.title}</div>
                <div className="text-[#65676B] mt-0.5">
                  {editingCell.task.unit} · กำหนดส่ง {editingCell.task.dueDate}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#050505] mb-1.5">
                  สถานะการส่งงาน
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['submitted', 'ส่งตรงเวลา', 'bg-[#E8F7EE] border-[#229A48] text-[#177234]'],
                      ['late', 'ส่งช้า', 'bg-[#FEF5E6] border-[#F59E0B] text-[#9A5B00]'],
                      ['missing', 'ยังไม่ส่ง', 'bg-[#FEECEF] border-[#E41E3F] text-[#C81634]'],
                    ] as [WorkStatus, string, string][]
                  ).map(([val, lbl, activeCls]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setEditingCell((prev) =>
                          prev
                            ? {
                                ...prev,
                                status: val,
                                workScore:
                                  val === 'submitted' && (!prev.workScore || prev.workScore === '0')
                                    ? String(prev.task.maxWork)
                                    : val === 'missing'
                                    ? '0'
                                    : prev.workScore,
                              }
                            : null
                        )
                      }
                      className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                        editingCell.status === val
                          ? activeCls
                          : 'bg-white border-[#CED0D4] text-[#65676B]'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#050505] mb-1">
                    คะแนนงาน (/{editingCell.task.maxWork})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max={editingCell.task.maxWork || 100}
                    value={editingCell.workScore}
                    onChange={(e) =>
                      setEditingCell((prev) => (prev ? { ...prev, workScore: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#050505] mb-1">
                    Pre-test (/{editingCell.task.maxExam})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max={editingCell.task.maxExam || 100}
                    value={editingCell.preScore}
                    onChange={(e) =>
                      setEditingCell((prev) => (prev ? { ...prev, preScore: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#050505] mb-1">
                    Post-test (/{editingCell.task.maxExam})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max={editingCell.task.maxExam || 100}
                    value={editingCell.postScore}
                    onChange={(e) =>
                      setEditingCell((prev) => (prev ? { ...prev, postScore: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
                  />
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCell(null)}
                className="px-4 py-2 rounded-lg bg-[#E4E6EB] hover:bg-[#D8DADF] text-xs font-semibold text-[#050505] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-xs font-semibold text-white cursor-pointer"
              >
                บันทึกคะแนน
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
