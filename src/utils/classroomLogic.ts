import type {
  ClassroomState,
  Student,
  StudentSummary,
  StudentTaskRecord,
  Subject,
  TaskItem,
  UnitStats,
  WorkStatus,
} from '../types/classroom';

/**
 * คำนวณเกรดตามระบบการศึกษาไทย (0, 1, 1.5, 2, 2.5, 3, 3.5, 4)
 */
export function calculateThaiGrade(scorePct: number): number {
  const s = Number.isFinite(scorePct) ? scorePct : 0;
  if (s >= 80) return 4;
  if (s >= 75) return 3.5;
  if (s >= 70) return 3;
  if (s >= 65) return 2.5;
  if (s >= 60) return 2;
  if (s >= 55) return 1.5;
  if (s >= 50) return 1;
  return 0;
}

export function formatThaiGrade(grade: number): string {
  return grade % 1 === 0 ? grade.toFixed(0) : grade.toFixed(1);
}

export function getStatusLabel(status: WorkStatus): string {
  if (status === 'submitted') return 'ส่งตรงเวลา';
  if (status === 'late') return 'ส่งช้า';
  return 'ยังไม่ส่ง';
}

export function getNextQuickStatus(current: WorkStatus): WorkStatus {
  if (current === 'missing') return 'submitted';
  if (current === 'submitted') return 'late';
  return 'missing';
}

export function getRecord(
  records: ClassroomState['records'],
  taskId: string,
  studentId: string
): StudentTaskRecord {
  const rec = records[taskId]?.[studentId];
  if (rec) return rec;
  return { status: 'missing', workScore: null, preScore: null, postScore: null };
}

/**
 * สรุปผลรายบุคคลในรายวิชาที่เลือก
 */
export function computeStudentSummaries(
  subject: Subject,
  students: Student[],
  subjectTasks: TaskItem[],
  records: ClassroomState['records']
): StudentSummary[] {
  const unitList = Array.from(new Set(subjectTasks.map((t) => t.unit)));

  return students.map((student) => {
    let submittedCount = 0;
    let lateCount = 0;
    let missingCount = 0;
    let workEarned = 0;
    let workMax = 0;
    let preEarned = 0;
    let preMax = 0;
    let postEarned = 0;
    let postMax = 0;
    const missingTaskIds: string[] = [];

    const unitScores: Record<string, { earned: number; max: number; missing: number }> = {};
    unitList.forEach((u) => {
      unitScores[u] = { earned: 0, max: 0, missing: 0 };
    });

    subjectTasks.forEach((task) => {
      const rec = getRecord(records, task.id, student.id);
      if (rec.status === 'submitted') submittedCount += 1;
      else if (rec.status === 'late') lateCount += 1;
      else {
        missingCount += 1;
        missingTaskIds.push(task.id);
        if (unitScores[task.unit]) unitScores[task.unit].missing += 1;
      }

      if (task.maxWork > 0) {
        workMax += task.maxWork;
        workEarned += rec.workScore ?? 0;
      }
      if (task.maxExam > 0) {
        if (rec.preScore != null) {
          preEarned += rec.preScore;
          preMax += task.maxExam;
        }
        if (rec.postScore != null) {
          postEarned += rec.postScore;
          postMax += task.maxExam;
          if (unitScores[task.unit]) {
            unitScores[task.unit].earned += rec.postScore;
            unitScores[task.unit].max += task.maxExam;
          }
        } else if (unitScores[task.unit]) {
          unitScores[task.unit].max += task.maxExam;
        }
      }
    });

    const totalTasks = subjectTasks.length;
    const submissionRate = totalTasks > 0 ? Math.round(((submittedCount + lateCount) / totalTasks) * 100) : 100;
    const workPct = workMax > 0 ? (workEarned / workMax) * 100 : 0;
    const preAvgPct = preMax > 0 ? (preEarned / preMax) * 100 : 0;
    const postAvgPct = postMax > 0 ? (postEarned / postMax) * 100 : 0;
    const growthPct = Math.round((postAvgPct - preAvgPct) * 10) / 10;

    // คำนวณคะแนนรวมตามสัดส่วนงาน : สอบ ของรายวิชา (เช่น 70:30)
    const examRatio = subject.examWeight / (subject.workWeight + subject.examWeight || 100);
    const workRatio = subject.workWeight / (subject.workWeight + subject.examWeight || 100);
    const weightedScore =
      Math.round((workPct * workRatio + (postMax > 0 ? postAvgPct : workPct) * examRatio) * 10) / 10;

    const grade = calculateThaiGrade(weightedScore);

    let kanbanColumn: 'urgent' | 'developing' | 'excellent' = 'developing';
    if (missingCount > 0 || weightedScore < 60) {
      kanbanColumn = 'urgent';
    } else if (missingCount === 0 && weightedScore >= 75) {
      kanbanColumn = 'excellent';
    }

    const weakUnits = unitList.filter((u) => {
      const stat = unitScores[u];
      if (!stat) return false;
      const pct = stat.max > 0 ? (stat.earned / stat.max) * 100 : 100;
      return stat.missing > 0 || pct < 60;
    });

    return {
      student,
      totalTasks,
      submittedCount,
      lateCount,
      missingCount,
      submissionRate,
      workEarned,
      workMax,
      workPct: Math.round(workPct * 10) / 10,
      preAvgPct: Math.round(preAvgPct * 10) / 10,
      postAvgPct: Math.round(postAvgPct * 10) / 10,
      growthPct,
      weightedScore,
      grade,
      kanbanColumn,
      missingTaskIds,
      weakUnits,
    };
  });
}

/**
 * สรุปรายหน่วยการเรียนรู้ (Pre vs Post และอัตราการส่งงาน)
 */
export function computeUnitStats(
  students: Student[],
  subjectTasks: TaskItem[],
  records: ClassroomState['records']
): UnitStats[] {
  const unitMap = new Map<string, TaskItem[]>();
  subjectTasks.forEach((t) => {
    const arr = unitMap.get(t.unit) ?? [];
    arr.push(t);
    unitMap.set(t.unit, arr);
  });

  const results: UnitStats[] = [];
  unitMap.forEach((tasksInUnit, unit) => {
    let preEarned = 0;
    let preMax = 0;
    let postEarned = 0;
    let postMax = 0;
    let delivered = 0;
    let totalCells = 0;
    let missingCells = 0;

    tasksInUnit.forEach((task) => {
      students.forEach((st) => {
        totalCells += 1;
        const rec = getRecord(records, task.id, st.id);
        if (rec.status === 'submitted' || rec.status === 'late') delivered += 1;
        else missingCells += 1;

        if (task.maxExam > 0) {
          if (rec.preScore != null) {
            preEarned += rec.preScore;
            preMax += task.maxExam;
          }
          if (rec.postScore != null) {
            postEarned += rec.postScore;
            postMax += task.maxExam;
          }
        }
      });
    });

    const preAvgPct = preMax > 0 ? Math.round((preEarned / preMax) * 1000) / 10 : 0;
    const postAvgPct = postMax > 0 ? Math.round((postEarned / postMax) * 1000) / 10 : 0;
    const submissionRate = totalCells > 0 ? Math.round((delivered / totalCells) * 100) : 100;

    results.push({
      unit,
      taskCount: tasksInUnit.length,
      preAvgPct,
      postAvgPct,
      growthPct: Math.round((postAvgPct - preAvgPct) * 10) / 10,
      submissionRate,
      missingCells,
    });
  });

  return results;
}

/**
 * จัดกลุ่มอัตโนมัติ 3 ระดับ (AI Remedial Grouping) รายหน่วยการเรียนรู้พร้อมแนวทางสอนซ่อม
 */
export interface RemedialGroupResult {
  unit: string;
  high: { student: Student; pct: number }[];
  mid: { student: Student; pct: number }[];
  support: { student: Student; pct: number }[];
  teachingPlan: string;
}

export function computeRemedialGrouping(
  students: Student[],
  subjectTasks: TaskItem[],
  records: ClassroomState['records']
): RemedialGroupResult[] {
  const units = Array.from(new Set(subjectTasks.map((t) => t.unit)));

  return units.map((unit) => {
    const unitTasks = subjectTasks.filter((t) => t.unit === unit);
    const high: { student: Student; pct: number }[] = [];
    const mid: { student: Student; pct: number }[] = [];
    const support: { student: Student; pct: number }[] = [];

    students.forEach((student) => {
      let earned = 0;
      let max = 0;
      unitTasks.forEach((t) => {
        const rec = getRecord(records, t.id, student.id);
        if (t.maxExam > 0) {
          max += t.maxExam;
          earned += rec.postScore ?? 0;
        } else if (t.maxWork > 0) {
          max += t.maxWork;
          earned += rec.workScore ?? 0;
        }
      });
      const pct = max > 0 ? Math.round((earned / max) * 100) : 0;
      if (pct >= 80) high.push({ student, pct });
      else if (pct >= 60) mid.push({ student, pct });
      else support.push({ student, pct });
    });

    let teachingPlan = 'ทบทวนสรุปประเด็นสำคัญท้ายคาบและมอบหมายโจทย์ท้าทายสำหรับกลุ่มเก่ง';
    if (support.length >= Math.ceil(students.length * 0.35)) {
      teachingPlan = `พบนักเรียนกลุ่มต้องเสริม ${support.length} คน ควรสอนทบทวนมโนทัศน์หลักทั้งห้องด้วยสื่อภาพ/คลิปสั้น แล้วให้กลุ่มเก่งทำหน้าที่บัดดี้ช่วยฝึกทำโจทย์พื้นฐาน 5 ข้อก่อนสอบซ่อม`;
    } else if (support.length > 0) {
      teachingPlan = `เปิดรอบคลินิกซ่อมเสริมกลุ่มย่อยสำหรับ ${support.length} คน เน้นแบบฝึกหัดแบบมีขั้นตอน (Scaffolded Worksheet) และให้กลุ่มปานกลางฝึกโจทย์ประยุกต์เพิ่มความแม่นยำ`;
    }

    return { unit, high, mid, support, teachingPlan };
  });
}

/**
 * จับคู่เพื่อนช่วยเพื่อน 1:1 และจัดกลุ่มคละความสามารถกลุ่มละ 4 คน (Peer Tutoring Matcher)
 */
export interface PeerPair {
  mentor: StudentSummary;
  mentee: StudentSummary;
  focusUnits: string[];
}

export function buildPeerTutoringPlan(summaries: StudentSummary[]): {
  pairs: PeerPair[];
  mixedGroups: StudentSummary[][];
} {
  const sorted = [...summaries].sort((a, b) => b.weightedScore - a.weightedScore);
  const half = Math.floor(sorted.length / 2);
  const pairs: PeerPair[] = [];

  for (let i = 0; i < half; i++) {
    const mentor = sorted[i];
    const mentee = sorted[sorted.length - 1 - i];
    pairs.push({
      mentor,
      mentee,
      focusUnits: mentee.weakUnits.length > 0 ? mentee.weakUnits : ['ทบทวนภาพรวมและฝึกโจทย์ประยุกต์'],
    });
  }

  // Snake draft into mixed-ability groups of 4
  const groupCount = Math.max(1, Math.ceil(sorted.length / 4));
  const mixedGroups: StudentSummary[][] = Array.from({ length: groupCount }, () => []);
  sorted.forEach((item, idx) => {
    const round = Math.floor(idx / groupCount);
    const pos = idx % groupCount;
    const groupIdx = round % 2 === 0 ? pos : groupCount - 1 - pos;
    mixedGroups[groupIdx].push(item);
  });

  return { pairs, mixedGroups };
}

/**
 * แปลงคำสั่งเสียงภาษาไทยเป็นข้อมูลคะแนน/สถานะ
 * ตัวอย่าง: "เลขที่ 4 ส่งแล้ว 8 คะแนน", "เลขที่ 2 สอบหลังเรียน 18", "เลขที่ 5 ส่งช้า 6", "เลขที่ 3 ขาดส่ง"
 */
export interface VoiceCommandParsed {
  studentNo: number;
  status?: WorkStatus;
  field: 'work' | 'pre' | 'post';
  score?: number;
  raw: string;
}

export function parseThaiVoiceCommand(input: string): VoiceCommandParsed | null {
  const text = input.trim().replace(/\s+/g, ' ');
  if (!text) return null;

  // แปลงเลขไทยเป็นเลขอารบิก
  const thaiDigits = '๐๑๒๓๔๕๖๗๘๙';
  const normalized = text.replace(/[๐-๙]/g, (d) => String(thaiDigits.indexOf(d)));

  const noMatch = normalized.match(/(?:เลขที่|ที่|เบอร์|no\.?)\s*(\d{1,3})/i) || normalized.match(/^(\d{1,3})\b/);
  if (!noMatch) return null;
  const studentNo = parseInt(noMatch[1], 10);
  if (!Number.isFinite(studentNo) || studentNo <= 0) return null;

  const afterNo = normalized.slice((noMatch.index ?? 0) + noMatch[0].length).trim();

  let field: 'work' | 'pre' | 'post' = 'work';
  if (/ก่อนเรียน|pre/i.test(afterNo)) field = 'pre';
  else if (/หลังเรียน|สอบหลัง|คะแนนสอบ|post/i.test(afterNo)) field = 'post';

  let status: WorkStatus | undefined;
  if (/ขาด|ยังไม่ส่ง|ไม่ส่ง/.test(afterNo)) status = 'missing';
  else if (/ส่งช้า|ช้า|สาย/.test(afterNo)) status = 'late';
  else if (/ส่งแล้ว|ส่งตรง|ครบ|ส่งงาน|ผ่าน/.test(afterNo)) status = 'submitted';

  const scoreMatch = afterNo.match(/(\d+(?:\.\d+)?)\s*(?:คะแนน|แต้ม)?/);
  const score = scoreMatch ? parseFloat(scoreMatch[1]) : undefined;

  if (status === undefined && field === 'work' && score !== undefined) {
    status = score > 0 ? 'submitted' : 'missing';
  }

  return { studentNo, status, field, score, raw: input };
}

/**
 * แปลงไฟล์ CSV จาก Google Forms / Quizizz / Kahoot / Blooket และจับคู่กับนักเรียน
 */
export interface ParsedQuizMatch {
  rowIndex: number;
  rawIdentifier: string;
  matchedStudent: Student | null;
  score: number;
}

export function parseQuizCsv(csvText: string, students: Student[]): ParsedQuizMatch[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const splitRow = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if ((ch === ',' || ch === '\t') && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const firstCols = splitRow(lines[0]).map((c) => c.toLowerCase());
  const hasHeader = firstCols.some((c) =>
    /(name|student|score|points|ชื่อ|เลขที่|คะแนน|accuracy|รหัส)/i.test(c)
  );

  let nameCol = 0;
  let scoreCol = 1;
  if (hasHeader) {
    const foundName = firstCols.findIndex((c) => /(ชื่อ|name|student|player|เลขที่|รหัส)/i.test(c));
    const foundScore = firstCols.findIndex((c) => /(คะแนน|score|points|total|correct)/i.test(c));
    if (foundName >= 0) nameCol = foundName;
    if (foundScore >= 0) scoreCol = foundScore;
  }

  const dataLines = hasHeader ? lines.slice(1) : lines;
  const matches: ParsedQuizMatch[] = [];

  dataLines.forEach((line, idx) => {
    const cols = splitRow(line);
    if (cols.length < 2) return;
    const rawId = cols[nameCol] ?? cols[0] ?? '';
    const rawScoreStr = cols[scoreCol] ?? cols[cols.length - 1] ?? '';
    // รองรับรูปแบบ "18 / 20" จาก Google Forms
    const scoreMatch = rawScoreStr.match(/(\d+(?:\.\d+)?)/);
    if (!scoreMatch) return;
    const score = parseFloat(scoreMatch[1]);

    // จับคู่นักเรียนจากเลขที่ รหัสนักเรียน หรือชื่อ
    const cleanId = rawId.replace(/^(ด\.ช\.|ด\.ญ\.|นาย|นางสาว)\s*/g, '').trim().toLowerCase();
    const numOnly = rawId.match(/\b(\d{1,5})\b/)?.[1];

    const matched =
      students.find((s) => {
        if (numOnly && (String(s.no) === numOnly || s.studentCode === numOnly)) return true;
        const cleanStudentName = s.name.replace(/^(ด\.ช\.|ด\.ญ\.|นาย|นางสาว)\s*/g, '').trim().toLowerCase();
        return cleanId.length >= 2 && (cleanStudentName.includes(cleanId) || cleanId.includes(cleanStudentName.split(' ')[0]));
      }) ?? null;

    matches.push({
      rowIndex: idx + 1,
      rawIdentifier: rawId,
      matchedStudent: matched,
      score,
    });
  });

  return matches;
}

/**
 * สร้างรายการงานหลายรายการ (รองรับสูงสุด 300 รายการในครั้งเดียว)
 */
export function generateBulkTasks(params: {
  subjectId: string;
  prefix: string;
  unit: string;
  startNo: number;
  count: number;
  maxWork: number;
  maxExam: number;
  startDate: string;
  stepDays: number;
}): TaskItem[] {
  const safeCount = Math.min(300, Math.max(1, Math.floor(params.count)));
  const baseDate = new Date(params.startDate || '2026-12-21');
  const validDate = Number.isNaN(baseDate.getTime()) ? new Date('2026-12-21') : baseDate;
  const nowStamp = Date.now();

  const created: TaskItem[] = [];
  for (let i = 0; i < safeCount; i++) {
    const due = new Date(validDate.getTime() + i * Math.max(0, params.stepDays) * 86400000);
    const isoDate = due.toISOString().slice(0, 10);
    const num = params.startNo + i;
    created.push({
      id: `task-${nowStamp}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      subjectId: params.subjectId,
      title: `${params.prefix.trim() || 'ใบงานที่'} ${num}`,
      unit: params.unit.trim() || 'หน่วยการเรียนรู้เพิ่มเติม',
      dueDate: isoDate,
      maxWork: Math.max(0, params.maxWork),
      maxExam: Math.max(0, params.maxExam),
    });
  }
  return created;
}

/**
 * คำนวณเหรียญรางวัลอัตโนมัติ (Gamification Badges) สำหรับนักเรียนแต่ละคน
 */
export interface StudentBadge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  tone: 'blue' | 'green' | 'amber' | 'violet';
}

export function computeStudentBadges(summary: StudentSummary): StudentBadge[] {
  return [
    {
      id: 'badge-perfect-sub',
      title: 'วินัยยอดเยี่ยม 100%',
      description: 'ส่งงานครบทุกรายการไม่มีงานค้าง',
      earned: summary.totalTasks > 0 && summary.missingCount === 0,
      tone: 'green',
    },
    {
      id: 'badge-growth',
      title: 'พัฒนาการก้าวกระโดด',
      description: 'คะแนน Post-test เพิ่มขึ้นจาก Pre-test อย่างน้อย +15%',
      earned: summary.growthPct >= 15,
      tone: 'blue',
    },
    {
      id: 'badge-grade4',
      title: 'นักเรียนเรียนดี (เกรด 4)',
      description: 'ทำคะแนนรวมสุทธิได้ตั้งแต่ 80% ขึ้นไป',
      earned: summary.grade >= 4,
      tone: 'amber',
    },
    {
      id: 'badge-punctual',
      title: 'ตรงต่อเวลาเสมอ',
      description: 'ส่งงานตรงเวลาทั้งหมดไม่มีรายการส่งช้า',
      earned: summary.totalTasks > 0 && summary.lateCount === 0 && summary.missingCount === 0,
      tone: 'violet',
    },
    {
      id: 'badge-bonus',
      title: 'ดาวเด่นประจำห้อง',
      description: 'สะสมแต้มโบนัสห้องเรียนได้ครบ 40 แต้มขึ้นไป',
      earned: summary.student.bonusPoints >= 40,
      tone: 'amber',
    },
  ];
}

/**
 * Wrapper ปลอดภัยสำหรับ localStorage เพื่อรองรับข้อมูลขนาดใหญ่ (300+ งาน)
 */
export function safeStorageGet<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeStorageSet(key: string, value: unknown): { ok: boolean; error?: string } {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ok: false, error: 'Storage unavailable' };
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'พื้นที่จัดเก็บเต็ม (QuotaExceededError)',
    };
  }
}

/**
 * คำนวณวันนับถอยหลังกำหนดส่ง (Deadline Tracker)
 */
export function getDaysRemaining(dueDateStr: string, referenceDateStr?: string): number {
  const today = referenceDateStr ? new Date(referenceDateStr) : new Date();
  const due = new Date(dueDateStr);
  if (Number.isNaN(due.getTime())) return 0;
  const startToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const startDue = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  return Math.round((startDue - startToday) / 86400000);
}
