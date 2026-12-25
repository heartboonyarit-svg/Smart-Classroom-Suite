import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  Layers,
  Lock,
  Mic,
  MicOff,
  MonitorPlay,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ClassroomState,
  Student,
  StudentSummary,
  Subject,
  TaskItem,
} from '../types/classroom';
import {
  generateBulkTasks,
  parseQuizCsv,
  parseThaiVoiceCommand,
  type ParsedQuizMatch,
} from '../utils/classroomLogic';

/* 1. Bulk Add 300+ Tasks Modal */
export const BulkAddTasksModal: React.FC<{
  activeSubject: Subject;
  existingCount: number;
  onClose: () => void;
  onAddTasks: (tasks: TaskItem[]) => void;
}> = ({ activeSubject, existingCount, onClose, onAddTasks }) => {
  const [mode, setMode] = useState<'auto' | 'paste'>('auto');
  const [prefix, setPrefix] = useState('ใบงานที่');
  const [unit, setUnit] = useState('หน่วยเสริมทักษะ');
  const [startNo, setStartNo] = useState(String(existingCount + 1));
  const [count, setCount] = useState('10');
  const [maxWork, setMaxWork] = useState('10');
  const [maxExam, setMaxExam] = useState('0');
  const [startDate, setStartDate] = useState('2026-12-22');
  const [stepDays, setStepDays] = useState('2');
  const [pasteText, setPasteText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'auto') {
      const tasks = generateBulkTasks({
        subjectId: activeSubject.id,
        prefix,
        unit,
        startNo: Math.max(1, parseInt(startNo, 10) || 1),
        count: Math.min(300, Math.max(1, parseInt(count, 10) || 1)),
        maxWork: Math.max(0, parseInt(maxWork, 10) || 0),
        maxExam: Math.max(0, parseInt(maxExam, 10) || 0),
        startDate,
        stepDays: Math.max(0, parseInt(stepDays, 10) || 0),
      });
      onAddTasks(tasks);
    } else {
      const lines = pasteText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 300);
      if (lines.length === 0) return;
      const now = Date.now();
      const tasks: TaskItem[] = lines.map((title, i) => ({
        id: `task-p-${now}-${i}`,
        subjectId: activeSubject.id,
        title,
        unit: unit.trim() || 'หน่วยการเรียนรู้เพิ่มเติม',
        dueDate: startDate || '2026-12-25',
        maxWork: Math.max(0, parseInt(maxWork, 10) || 10),
        maxExam: Math.max(0, parseInt(maxExam, 10) || 0),
      }));
      onAddTasks(tasks);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="เพิ่มงานหลายรายการ 300+"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1877F2]" />
            <h3 className="text-base font-bold text-[#050505]">เพิ่มงานหลายรายการ (สูงสุด 300 งาน)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างเพิ่มงานหลายรายการ"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 bg-[#F0F2F5] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('auto')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'auto' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-[#65676B]'
              }`}
            >
              สร้างรันเลขอัตโนมัติ (1–300)
            </button>
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'paste' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-[#65676B]'
              }`}
            >
              วางรายชื่องานหลายบรรทัด
            </button>
          </div>

          {mode === 'auto' ? (
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">คำนำหน้าชื่องาน</label>
                <input
                  type="text"
                  required
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">หน่วยการเรียนรู้</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">เริ่มเลขที่</label>
                <input
                  type="number"
                  min="1"
                  value={startNo}
                  onChange={(e) => setStartNo(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">จำนวนงานที่สร้าง (สูงสุด 300)</label>
                <input
                  type="number"
                  min="1"
                  max="300"
                  value={count}
                  onChange={(e) => setCount(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">คะแนนเต็มงาน</label>
                <input
                  type="number"
                  min="0"
                  value={maxWork}
                  onChange={(e) => setMaxWork(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">คะแนนเต็มสอบ (0 = ไม่มีสอบ)</label>
                <input
                  type="number"
                  min="0"
                  value={maxExam}
                  onChange={(e) => setMaxExam(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">วันกำหนดส่งเริ่มต้น</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">เว้นระยะห่าง (วัน/งาน)</label>
                <input
                  type="number"
                  min="0"
                  value={stepDays}
                  onChange={(e) => setStepDays(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">หน่วยการเรียนรู้</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CED0D4]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">เต็มงาน</label>
                  <input
                    type="number"
                    min="0"
                    value={maxWork}
                    onChange={(e) => setMaxWork(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CED0D4] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">เต็มสอบ</label>
                  <input
                    type="number"
                    min="0"
                    value={maxExam}
                    onChange={(e) => setMaxExam(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-[#CED0D4] font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">วางรายชื่องาน (บรรทัดละ 1 รายการ)</label>
                <textarea
                  rows={6}
                  required
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder={'แบบฝึกหัดที่ 6 การแยกตัวประกอบ\nแบบฝึกหัดที่ 7 กราฟพาราโบลา\nใบงานสรุปท้ายบท'}
                  className="w-full p-3 rounded-lg border border-[#CED0D4]"
                />
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#E4E6EB] text-xs font-semibold text-[#050505] cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-xs font-semibold text-white cursor-pointer"
          >
            สร้างรายการงาน
          </button>
        </div>
      </form>
    </div>
  );
};

/* 2. Feature #14: Voice-to-Score Modal */
export const VoiceToScoreModal: React.FC<{
  subjectTasks: TaskItem[];
  students: Student[];
  onClose: () => void;
  onApplyCommand: (taskId: string, commandText: string) => { ok: boolean; message: string };
}> = ({ subjectTasks, onClose, onApplyCommand }) => {
  const [selectedTaskId, setSelectedTaskId] = useState(subjectTasks[0]?.id || '');
  const [commandInput, setCommandInput] = useState('');
  const [listening, setListening] = useState(false);
  const [logs, setLogs] = useState<{ text: string; ok: boolean; message: string }[]>([]);
  const recognitionRef = useRef<any>(null);

  const runCommand = (raw: string) => {
    if (!raw.trim() || !selectedTaskId) return;
    const result = onApplyCommand(selectedTaskId, raw);
    setLogs((prev) => [{ text: raw, ...result }, ...prev.slice(0, 14)]);
    if (result.ok) setCommandInput('');
  };

  const toggleMic = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setLogs((prev) => [
        {
          text: 'ไมโครโฟน',
          ok: false,
          message: 'เบราว์เซอร์นี้ไม่รองรับ Web Speech API — สามารถพิมพ์คำสั่งด้านล่างแทนได้ทันที',
        },
        ...prev,
      ]);
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'th-TH';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setCommandInput(transcript);
        runCommand(transcript);
      }
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const previewParsed = parseThaiVoiceCommand(commandInput);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="กรอกคะแนนด้วยเสียงภาษาไทย"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mic className="w-5 h-5 text-[#E41E3F]" />
            <h3 className="text-base font-bold text-[#050505]">กรอกคะแนนด้วยเสียง (Voice-to-Score th-TH)</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างกรอกคะแนนด้วยเสียง"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#050505] mb-1">
              เลือกรายการงาน/สอบที่กำลังบันทึก
            </label>
            <select
              value={selectedTaskId}
              onChange={(e) => setSelectedTaskId(e.target.value)}
              aria-label="เลือกงานสำหรับกรอกด้วยเสียง"
              className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm bg-white"
            >
              {subjectTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} (งาน {t.maxWork} / สอบ {t.maxExam})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col items-center p-4 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] text-center">
            <button
              type="button"
              onClick={toggleMic}
              className={`w-16 h-16 rounded-full flex items-center justify-center text-white shadow-md transition-transform active:scale-95 cursor-pointer ${
                listening ? 'bg-[#E41E3F]' : 'bg-[#1877F2] hover:bg-[#166FE5]'
              }`}
              aria-label={listening ? 'หยุดฟังเสียง' : 'เริ่มพูดคำสั่งภาษาไทย'}
            >
              {listening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            <div className="mt-2 text-xs font-semibold text-[#050505]">
              {listening ? 'กำลังรับฟังเสียงภาษาไทย...' : 'กดปุ่มไมโครโฟนเพื่อพูด หรือพิมพ์คำสั่งด้านล่าง'}
            </div>
            <div className="mt-1 text-[11px] text-[#65676B]">
              ตัวอย่าง: &quot;เลขที่ 4 ส่งแล้ว 8 คะแนน&quot;, &quot;เลขที่ 2 สอบหลังเรียน 18&quot;, &quot;เลขที่ 5 ส่งช้า 6&quot;
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(commandInput);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              placeholder='พิมพ์คำสั่ง เช่น "เลขที่ 3 ส่งแล้ว 9 คะแนน"'
              aria-label="ช่องพิมพ์คำสั่งเสียงสำรอง"
              className="flex-1 h-10 px-3 rounded-lg border border-[#CED0D4] text-sm"
            />
            <button
              type="submit"
              className="px-4 h-10 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              บันทึกคำสั่ง
            </button>
          </form>

          {previewParsed && (
            <div className="p-2.5 rounded-lg bg-[#E7F3FF] text-xs text-[#1877F2] font-medium">
              ตีความได้: เลขที่ {previewParsed.studentNo} · ช่อง{' '}
              {previewParsed.field === 'work'
                ? 'คะแนนงาน'
                : previewParsed.field === 'pre'
                ? 'Pre-test'
                : 'Post-test'}
              {previewParsed.status ? ` · สถานะ ${previewParsed.status}` : ''}
              {previewParsed.score !== undefined ? ` · คะแนน ${previewParsed.score}` : ''}
            </div>
          )}

          {logs.length > 0 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto fb-scroll">
              {logs.map((l, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-lg text-xs flex items-center justify-between gap-2 ${
                    l.ok ? 'bg-[#E8F7EE] text-[#177234]' : 'bg-[#FEECEF] text-[#C81634]'
                  }`}
                >
                  <span className="font-semibold">&quot;{l.text}&quot;</span>
                  <span>{l.message}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. Feature #8: Projector / TV Mode Fullscreen Overlay */
export const ProjectorModeOverlay: React.FC<{
  activeSubject: Subject;
  subjectTasks: TaskItem[];
  summaries: StudentSummary[];
  onClose: () => void;
}> = ({ activeSubject, subjectTasks, summaries, onClose }) => {
  const [hideNames, setHideNames] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('all');

  const taskMap = useMemo(() => {
    const m = new Map<string, TaskItem>();
    subjectTasks.forEach((t) => m.set(t.id, t));
    return m;
  }, [subjectTasks]);

  const missingList = useMemo(() => {
    return summaries
      .map((s) => {
        const filteredMissing =
          selectedTaskId === 'all'
            ? s.missingTaskIds
            : s.missingTaskIds.filter((id) => id === selectedTaskId);
        return { ...s, filteredMissing };
      })
      .filter((s) => s.filteredMissing.length > 0)
      .sort((a, b) => a.student.no - b.student.no);
  }, [summaries, selectedTaskId]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A] text-white flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="โหมดฉายโปรเจกเตอร์ติดตามงานค้าง"
    >
      <div className="px-6 py-4 bg-[#1E293B] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <MonitorPlay className="w-7 h-7 text-[#60A5FA]" />
          <div>
            <h2 className="text-xl font-bold">
              บอร์ดติดตามงานค้างส่ง — {activeSubject.code} {activeSubject.name} ({activeSubject.classroom})
            </h2>
            <p className="text-xs text-slate-300">
              โหมดฉายหน้าห้อง (ซ่อนคะแนนสอบทั้งหมดเพื่อความเป็นส่วนตัวของนักเรียน)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedTaskId}
            onChange={(e) => setSelectedTaskId(e.target.value)}
            aria-label="กรองงานบนจอโปรเจกเตอร์"
            className="h-10 px-3 rounded-lg bg-[#0F172A] border border-white/20 text-sm text-white"
          >
            <option value="all">แสดงงานค้างทั้งหมด</option>
            {subjectTasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setHideNames((v) => !v)}
            className="h-10 px-4 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            {hideNames ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>{hideNames ? 'แสดงชื่อ-สกุล' : 'ซ่อนชื่อ (เหลือเฉพาะเลขที่)'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg bg-[#E41E3F] hover:bg-[#C81634] text-sm font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>ปิดหน้าจอ</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {missingList.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="w-20 h-20 text-emerald-400 mb-4" />
            <div className="text-3xl font-bold">ยอดเยี่ยมมาก! ส่งงานครบทั้งห้องแล้ว</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-[1500px] mx-auto">
            {missingList.map((item) => (
              <div
                key={item.student.id}
                className="p-5 rounded-2xl bg-[#1E293B] border border-white/10 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#1877F2] text-white text-xl font-bold flex items-center justify-center font-mono-num shrink-0">
                      {item.student.no}
                    </div>
                    <div className="text-xl font-bold">
                      {hideNames ? `นักเรียนเลขที่ ${item.student.no}` : item.student.name}
                    </div>
                  </div>
                  <span className="text-lg font-bold text-rose-400 font-mono-num shrink-0">
                    ค้าง {item.filteredMissing.length}
                  </span>
                </div>
                <ul className="space-y-1.5 text-base text-slate-200 pl-5 list-disc">
                  {item.filteredMissing.slice(0, 5).map((tid) => {
                    const t = taskMap.get(tid);
                    return <li key={tid}>{t ? t.title : tid}</li>;
                  })}
                  {item.filteredMissing.length > 5 && (
                    <li className="text-amber-300">และอีก {item.filteredMissing.length - 5} รายการ</li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* 4. Feature #12: Online Quiz CSV Importer Modal */
export const QuizCsvImportModal: React.FC<{
  subjectTasks: TaskItem[];
  students: Student[];
  onClose: () => void;
  onImportScores: (
    taskId: string,
    targetField: 'workScore' | 'preScore' | 'postScore',
    matches: ParsedQuizMatch[]
  ) => void;
}> = ({ subjectTasks, students, onClose, onImportScores }) => {
  const [taskId, setTaskId] = useState(subjectTasks[0]?.id || '');
  const [targetField, setTargetField] = useState<'workScore' | 'preScore' | 'postScore'>('postScore');
  const [csvText, setCsvText] = useState(
    'ชื่อนักเรียน,คะแนน\nด.ญ.ณัฐธิดา รัตนไพศาล,19 / 20\nเลขที่ 3 ธนภัทร,15\nเลขที่ 5 ภานุวัฒน์,14'
  );

  const matches = useMemo(() => parseQuizCsv(csvText, students), [csvText, students]);
  const matchedCount = matches.filter((m) => m.matchedStudent).length;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="นำเข้าคะแนนจากไฟล์ CSV ควิซออนไลน์"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileUp className="w-5 h-5 text-[#1877F2]" />
            <h3 className="text-base font-bold text-[#050505]">
              นำเข้าคะแนนควิซออนไลน์ (Google Forms / Quizizz / Kahoot / Blooket)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างนำเข้า CSV"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto fb-scroll">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">ลงคะแนนเข้างาน/สอบรายการใด</label>
              <select
                value={taskId}
                onChange={(e) => setTaskId(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white"
              >
                {subjectTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">ช่องคะแนนปลายทาง</label>
              <select
                value={targetField}
                onChange={(e) =>
                  setTargetField(e.target.value as 'workScore' | 'preScore' | 'postScore')
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white"
              >
                <option value="postScore">คะแนนหลังเรียน (Post-test)</option>
                <option value="preScore">คะแนนก่อนเรียน (Pre-test)</option>
                <option value="workScore">คะแนนงาน (Work Score)</option>
              </select>
            </div>
          </div>

          <div className="text-xs">
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold">วางข้อมูล CSV หรืออัปโหลดไฟล์ .csv</label>
              <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="text-xs" />
            </div>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full p-2.5 rounded-lg border border-[#CED0D4] font-mono-num text-xs"
            />
          </div>

          <div className="border border-[#E4E6EB] rounded-xl overflow-hidden">
            <div className="px-3 py-2 bg-[#F7F8FA] text-xs font-bold text-[#050505] flex justify-between">
              <span>ตัวอย่างการจับคู่อัตโนมัติ</span>
              <span className="text-[#229A48]">
                จับคู่สำเร็จ {matchedCount} / {matches.length} แถว
              </span>
            </div>
            <div className="max-h-44 overflow-y-auto fb-scroll divide-y divide-[#F0F2F5] text-xs">
              {matches.map((m) => (
                <div key={m.rowIndex} className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[#65676B]">{m.rawIdentifier}</span>
                  <span
                    className={
                      m.matchedStudent ? 'font-semibold text-[#229A48]' : 'text-[#E41E3F]'
                    }
                  >
                    {m.matchedStudent
                      ? `→ เลขที่ ${m.matchedStudent.no} ${m.matchedStudent.name}`
                      : 'ไม่พบนักเรียนที่ตรงกัน'}
                  </span>
                  <span className="font-mono-num font-bold text-[#050505]">{m.score} คะแนน</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#E4E6EB] text-xs font-semibold text-[#050505] cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={matchedCount === 0}
            onClick={() => {
              onImportScores(taskId, targetField, matches);
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
          >
            นำเข้าคะแนน ({matchedCount} คน)
          </button>
        </div>
      </div>
    </div>
  );
};

/* 5. Section 4.3: Data Management CRUD Modal (Students / Tasks / Subjects) */
export const DataManagementCrudModal: React.FC<{
  state: ClassroomState;
  activeSubject: Subject;
  onClose: () => void;
  onUpdateStudent: (id: string, patch: Partial<Student>) => void;
  onDeleteStudent: (id: string) => void;
  onBulkAddStudents: (rawLines: string) => void;
  onUpdateTask: (id: string, patch: Partial<TaskItem>) => void;
  onDeleteTasks: (ids: string[]) => void;
  onUpdateSubject: (id: string, patch: Partial<Subject>) => void;
  onDeleteSubject: (id: string) => void;
  onAddSubject: (subj: Omit<Subject, 'id'>) => void;
}> = ({
  state,
  activeSubject,
  onClose,
  onUpdateStudent,
  onDeleteStudent,
  onBulkAddStudents,
  onUpdateTask,
  onDeleteTasks,
  onUpdateSubject,
  onDeleteSubject,
  onAddSubject,
}) => {
  const [tab, setTab] = useState<'students' | 'tasks' | 'subjects'>('students');
  const [bulkStudentText, setBulkStudentText] = useState('');
  const [taskSearch, setTaskSearch] = useState('');
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);

  // New subject quick inputs
  const [newSubjCode, setNewSubjCode] = useState('');
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjRoom, setNewSubjRoom] = useState('ม.3/1');
  const [newSubjTab, setNewSubjTab] = useState('');

  const subjectTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return state.tasks.filter(
      (t) =>
        t.subjectId === activeSubject.id &&
        (!q || t.title.toLowerCase().includes(q) || t.unit.toLowerCase().includes(q))
    );
  }, [state.tasks, activeSubject.id, taskSearch]);

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ศูนย์จัดการข้อมูล นักเรียน งาน และรายวิชา"
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#050505]">ศูนย์จัดการข้อมูลแบบครบวงจร (CRUD)</h3>
            <p className="text-xs text-[#65676B]">แก้ไข ลบ หรือเพิ่มนักเรียน รายการงาน และรายวิชา</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างศูนย์จัดการข้อมูล"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-1.5 border-b border-[#E4E6EB]">
          {(
            [
              ['students', `นักเรียน (${state.students.length})`],
              ['tasks', `รายการงาน/สอบ (${subjectTasks.length})`],
              ['subjects', `รายวิชา (${state.subjects.length})`],
            ] as const
          ).map(([tKey, label]) => (
            <button
              key={tKey}
              type="button"
              onClick={() => setTab(tKey)}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                tab === tKey
                  ? 'border-[#1877F2] text-[#1877F2]'
                  : 'border-transparent text-[#65676B] hover:text-[#050505]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto fb-scroll flex-1 space-y-4">
          {tab === 'students' && (
            <>
              <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] space-y-2">
                <div className="text-xs font-bold text-[#050505]">
                  วางรายชื่อเพิ่มทีเดียวหลายคน (Bulk Paste — บรรทัดละ 1 คน รูปแบบ: ชื่อ-สกุล หรือ ชื่อ-สกุล, รหัสผ่าน)
                </div>
                <textarea
                  rows={3}
                  value={bulkStudentText}
                  onChange={(e) => setBulkStudentText(e.target.value)}
                  placeholder={'ด.ช.ต้นกล้า รักเรียน, 01012555\nด.ญ.ปลายฟ้า สดใส, 14022555'}
                  className="w-full p-2.5 rounded-lg border border-[#CED0D4] bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!bulkStudentText.trim()) return;
                    onBulkAddStudents(bulkStudentText);
                    setBulkStudentText('');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-semibold cursor-pointer"
                >
                  + เพิ่มนักเรียนจากข้อความที่วาง
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E6EB] text-[#65676B]">
                      <th className="py-2 px-2 w-16">เลขที่</th>
                      <th className="py-2 px-2 w-24">รหัส</th>
                      <th className="py-2 px-2">ชื่อ-สกุล</th>
                      <th className="py-2 px-2 w-32">รหัสผ่าน (ววดดปปปป)</th>
                      <th className="py-2 px-2 w-14 text-right">ลบ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F2F5]">
                    {state.students.map((st) => (
                      <tr key={st.id}>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            value={st.no}
                            onChange={(e) =>
                              onUpdateStudent(st.id, { no: Math.max(1, parseInt(e.target.value, 10) || 1) })
                            }
                            aria-label={`เลขที่ของ ${st.name}`}
                            className="w-14 h-8 px-2 rounded border border-[#CED0D4] font-mono-num"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={st.studentCode}
                            onChange={(e) => onUpdateStudent(st.id, { studentCode: e.target.value })}
                            aria-label={`รหัสนักเรียนของ ${st.name}`}
                            className="w-20 h-8 px-2 rounded border border-[#CED0D4] font-mono-num"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={st.name}
                            onChange={(e) => onUpdateStudent(st.id, { name: e.target.value })}
                            aria-label={`ชื่อนักเรียนเลขที่ ${st.no}`}
                            className="w-full h-8 px-2 rounded border border-[#CED0D4]"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={st.passcode}
                            onChange={(e) => onUpdateStudent(st.id, { passcode: e.target.value })}
                            aria-label={`รหัสผ่านของ ${st.name}`}
                            className="w-28 h-8 px-2 rounded border border-[#CED0D4] font-mono-num"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(st.id)}
                            aria-label={`ลบนักเรียน ${st.name}`}
                            className="p-1.5 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'tasks' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="ค้นหารายการงานในวิชานี้..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F0F2F5] text-xs"
                  />
                </div>
                {selectedTaskIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteTasks(selectedTaskIds);
                      setSelectedTaskIds([]);
                    }}
                    className="h-9 px-3 rounded-lg bg-[#E41E3F] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบที่เลือก ({selectedTaskIds.length} งาน)</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E4E6EB] text-[#65676B]">
                      <th className="py-2 px-2 w-8">
                        <input
                          type="checkbox"
                          aria-label="เลือกงานทั้งหมด"
                          checked={
                            subjectTasks.length > 0 &&
                            selectedTaskIds.length === subjectTasks.length
                          }
                          onChange={(e) =>
                            setSelectedTaskIds(
                              e.target.checked ? subjectTasks.map((t) => t.id) : []
                            )
                          }
                        />
                      </th>
                      <th className="py-2 px-2">ชื่องาน / สอบ</th>
                      <th className="py-2 px-2 w-20">เต็มงาน</th>
                      <th className="py-2 px-2 w-20">เต็มสอบ</th>
                      <th className="py-2 px-2 w-32">กำหนดส่ง</th>
                      <th className="py-2 px-2 w-12 text-right">ลบ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F2F5]">
                    {subjectTasks.map((t) => (
                      <tr key={t.id}>
                        <td className="py-1.5 px-2">
                          <input
                            type="checkbox"
                            checked={selectedTaskIds.includes(t.id)}
                            onChange={() => toggleSelectTask(t.id)}
                            aria-label={`เลือกงาน ${t.title}`}
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={t.title}
                            onChange={(e) => onUpdateTask(t.id, { title: e.target.value })}
                            className="w-full h-8 px-2 rounded border border-[#CED0D4]"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            min="0"
                            value={t.maxWork}
                            onChange={(e) =>
                              onUpdateTask(t.id, { maxWork: Math.max(0, parseInt(e.target.value, 10) || 0) })
                            }
                            className="w-16 h-8 px-2 rounded border border-[#CED0D4] font-mono-num"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="number"
                            min="0"
                            value={t.maxExam}
                            onChange={(e) =>
                              onUpdateTask(t.id, { maxExam: Math.max(0, parseInt(e.target.value, 10) || 0) })
                            }
                            className="w-16 h-8 px-2 rounded border border-[#CED0D4] font-mono-num"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="date"
                            value={t.dueDate}
                            onChange={(e) => onUpdateTask(t.id, { dueDate: e.target.value })}
                            className="h-8 px-2 rounded border border-[#CED0D4]"
                          />
                        </td>
                        <td className="py-1.5 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteTasks([t.id])}
                            aria-label={`ลบงาน ${t.title}`}
                            className="p-1.5 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === 'subjects' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
                <input
                  type="text"
                  value={newSubjCode}
                  onChange={(e) => setNewSubjCode(e.target.value)}
                  placeholder="รหัสวิชา เช่น ท23102"
                  className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white"
                />
                <input
                  type="text"
                  value={newSubjName}
                  onChange={(e) => setNewSubjName(e.target.value)}
                  placeholder="ชื่อรายวิชา..."
                  className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white sm:col-span-2"
                />
                <input
                  type="text"
                  value={newSubjTab}
                  onChange={(e) => setNewSubjTab(e.target.value)}
                  placeholder="ชื่อแท็บ Google Sheet"
                  className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubjName.trim()) return;
                    onAddSubject({
                      code: newSubjCode.trim() || 'ว00001',
                      name: newSubjName.trim(),
                      classroom: newSubjRoom.trim() || 'ม.3/1',
                      semester: 'ภาคเรียนที่ 2/2569',
                      sheetTab: newSubjTab.trim() || newSubjName.trim().slice(0, 20),
                      workWeight: 70,
                      examWeight: 30,
                    });
                    setNewSubjCode('');
                    setNewSubjName('');
                    setNewSubjTab('');
                  }}
                  className="h-9 rounded-lg bg-[#1877F2] text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> เพิ่มวิชา
                </button>
              </div>

              <div className="space-y-2">
                {state.subjects.map((subj) => (
                  <div
                    key={subj.id}
                    className="p-3 rounded-xl border border-[#E4E6EB] grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                  >
                    <input
                      type="text"
                      value={subj.code}
                      onChange={(e) => onUpdateSubject(subj.id, { code: e.target.value })}
                      className="sm:col-span-2 h-8 px-2 rounded border border-[#CED0D4] font-mono-num"
                    />
                    <input
                      type="text"
                      value={subj.name}
                      onChange={(e) => onUpdateSubject(subj.id, { name: e.target.value })}
                      className="sm:col-span-4 h-8 px-2 rounded border border-[#CED0D4] font-semibold"
                    />
                    <input
                      type="text"
                      value={subj.classroom}
                      onChange={(e) => onUpdateSubject(subj.id, { classroom: e.target.value })}
                      className="sm:col-span-2 h-8 px-2 rounded border border-[#CED0D4]"
                    />
                    <input
                      type="text"
                      value={subj.sheetTab}
                      onChange={(e) => onUpdateSubject(subj.id, { sheetTab: e.target.value })}
                      placeholder="ชื่อแท็บ Sheet"
                      className="sm:col-span-3 h-8 px-2 rounded border border-[#CED0D4]"
                    />
                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        disabled={state.subjects.length <= 1}
                        onClick={() => onDeleteSubject(subj.id)}
                        aria-label={`ลบวิชา ${subj.name}`}
                        className="p-1.5 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 6. Teacher PIN Guard Modal (Returning from Student Mode) */
export const TeacherPinModal: React.FC<{
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}> = ({ expectedPin, onSuccess, onClose }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      onSuccess();
    } else {
      setError('รหัส PIN ครูไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง (ค่าเริ่มต้น 1234)');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ยืนยันรหัสผ่านครู (Teacher PIN)"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#050505] flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#1877F2]" />
            <span>ยืนยันกลับสู่โหมดครูผู้สอน</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างยืนยัน PIN"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-xs text-[#65676B]">
            กรอกรหัสผ่านครู (Teacher PIN) เพื่อออกจากโหมดนักเรียน (ค่าเริ่มต้นคือ <strong>1234</strong>)
          </p>
          <input
            type="password"
            autoFocus
            required
            value={pin}
            onChange={(e) => {
              setPin(e.target.value);
              setError('');
            }}
            placeholder="กรอก PIN 4 หลัก"
            aria-label="รหัสผ่านครู PIN"
            className="w-full h-11 px-3 rounded-lg border border-[#CED0D4] text-center text-lg font-mono-num tracking-widest"
          />
          {error && <div className="text-xs text-[#E41E3F] font-semibold">{error}</div>}
        </div>
        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#E4E6EB] text-xs font-semibold text-[#050505] cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1877F2] text-xs font-semibold text-white cursor-pointer"
          >
            ยืนยันเข้าโหมดครู
          </button>
        </div>
      </form>
    </div>
  );
};

/* 7. Quick Add Student Modal */
export const QuickAddStudentModal: React.FC<{
  nextNo: number;
  onAdd: (student: Omit<Student, 'id'>) => void;
  onClose: () => void;
}> = ({ nextNo, onAdd, onClose }) => {
  const [no, setNo] = useState(String(nextNo));
  const [studentCode, setStudentCode] = useState(`690${String(nextNo).padStart(2, '0')}`);
  const [name, setName] = useState('');
  const [passcode, setPasscode] = useState('01012555');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      no: Math.max(1, parseInt(no, 10) || nextNo),
      studentCode: studentCode.trim() || String(nextNo),
      name: name.trim(),
      passcode: passcode.trim() || '01012555',
      bonusPoints: 0,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="เพิ่มนักเรียนใหม่"
    >
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#050505]">เพิ่มนักเรียนใหม่</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างเพิ่มนักเรียน"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">เลขที่</label>
              <input
                type="number"
                required
                min="1"
                value={no}
                onChange={(e) => setNo(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">รหัสนักเรียน</label>
              <input
                type="text"
                required
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">ชื่อ-สกุล</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ด.ช.ภาคิน สุขใจ"
              className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">รหัสผ่านส่วนตัว (วันเดือนปีเกิด ววดดปปปป)</label>
            <input
              type="text"
              required
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] font-mono-num"
            />
          </div>
        </div>
        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#E4E6EB] text-xs font-semibold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-semibold cursor-pointer"
          >
            เพิ่มนักเรียน
          </button>
        </div>
      </form>
    </div>
  );
};

/* 8. Quick Add Subject Modal */
export const QuickAddSubjectModal: React.FC<{
  onAdd: (subj: Omit<Subject, 'id'>) => void;
  onClose: () => void;
}> = ({ onAdd, onClose }) => {
  const [code, setCode] = useState('ท23102');
  const [name, setName] = useState('');
  const [classroom, setClassroom] = useState('ม.3/1');
  const [semester, setSemester] = useState('ภาคเรียนที่ 2/2569');
  const [sheetTab, setSheetTab] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      code: code.trim() || 'ว00001',
      name: name.trim(),
      classroom: classroom.trim() || 'ม.3/1',
      semester: semester.trim() || 'ภาคเรียนที่ 2/2569',
      sheetTab: sheetTab.trim() || `${code.trim()}_${classroom.trim().replace('/', '_')}`,
      workWeight: 70,
      examWeight: 30,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="เพิ่มรายวิชาใหม่"
    >
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E6EB] flex items-center justify-between">
          <h3 className="text-base font-bold text-[#050505]">เพิ่มรายวิชาใหม่</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างเพิ่มวิชา"
            className="w-8 h-8 rounded-full bg-[#E4E6EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">รหัสวิชา</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">ห้องเรียน</label>
              <input
                type="text"
                required
                value={classroom}
                onChange={(e) => setClassroom(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">ชื่อรายวิชา</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น ภาษาไทยพื้นฐาน ม.3"
              className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">ภาคเรียน</label>
              <input
                type="text"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">ชื่อแท็บใน Google Sheet</label>
              <input
                type="text"
                value={sheetTab}
                onChange={(e) => setSheetTab(e.target.value)}
                placeholder="เช่น ไทย_ม3_1"
                className="w-full h-9 px-3 rounded-lg border border-[#CED0D4]"
              />
            </div>
          </div>
        </div>
        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#E4E6EB] text-xs font-semibold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-semibold cursor-pointer"
          >
            สร้างรายวิชา
          </button>
        </div>
      </form>
    </div>
  );
};

/* 9. In-Page Confirm Dialog (replaces window.confirm) */
export const ConfirmDialog: React.FC<{
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ title, message, confirmLabel = 'ยืนยัน', danger = false, onConfirm, onCancel }) => (
  <div
    className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden">
      <div className="p-5">
        <h3 className="text-base font-bold text-[#050505]">{title}</h3>
        <p className="mt-2 text-xs text-[#65676B] leading-relaxed">{message}</p>
      </div>
      <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E4E6EB] flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg bg-[#E4E6EB] text-xs font-semibold text-[#050505] cursor-pointer"
        >
          ยกเลิก
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer ${
            danger ? 'bg-[#E41E3F] hover:bg-[#C81634]' : 'bg-[#1877F2] hover:bg-[#166FE5]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
);
