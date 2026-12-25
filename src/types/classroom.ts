export type WorkStatus = 'submitted' | 'late' | 'missing';

export type TeacherTab = 'overview' | 'matrix' | 'analytics' | 'remedial' | 'rewards' | 'sheets';

export type OverviewSubView = 'subject' | 'kanban' | 'executive';

export type StudentPortalTab = 'overview' | 'tasks' | 'remedial' | 'portfolio';

export type MatrixMode = 'all' | 'work' | 'exam' | 'prepost' | 'missingOnly';

export interface Subject {
  id: string;
  code: string;
  name: string;
  classroom: string;
  semester: string;
  sheetTab: string;
  workWeight: number; // e.g., 70
  examWeight: number; // e.g., 30
}

export interface Student {
  id: string;
  no: number;
  studentCode: string;
  name: string;
  passcode: string; // ววดดปปปป
  bonusPoints: number;
}

export interface TaskItem {
  id: string;
  subjectId: string;
  title: string;
  unit: string;
  dueDate: string; // YYYY-MM-DD
  maxWork: number;
  maxExam: number;
}

export interface StudentTaskRecord {
  status: WorkStatus;
  workScore: number | null;
  preScore: number | null;
  postScore: number | null;
  updatedAt?: string;
}

export interface LearningResource {
  id: string;
  subjectId: string;
  unit: string;
  title: string;
  type: 'youtube' | 'pdf';
  url: string;
  description: string;
}

export interface RemedialSlot {
  id: string;
  subjectId: string;
  topic: string;
  date: string; // YYYY-MM-DD
  timeRange: string;
  room: string;
  maxSeats: number;
}

export interface RemedialBooking {
  id: string;
  subjectId: string;
  slotId: string;
  studentId: string;
  studentName: string;
  topic: string;
  status: 'pending' | 'approved' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface PortfolioItem {
  id: string;
  studentId: string;
  subjectId: string;
  title: string;
  description: string;
  url: string;
  date: string;
  tag: string;
}

export interface RewardItem {
  id: string;
  title: string;
  description: string;
  costPoints: number;
  category: string;
}

export interface RewardRedemption {
  id: string;
  studentId: string;
  studentName: string;
  rewardId: string;
  rewardTitle: string;
  costPoints: number;
  status: 'pending' | 'approved';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  subjectId: string;
  studentId: string;
  studentName: string;
  taskId: string;
  taskTitle: string;
  field: string;
  oldValue: string;
  newValue: string;
  actor: string;
}

export interface SyncQueueItem {
  id: string;
  timestamp: string;
  action: string;
  summary: string;
}

export interface SnapshotItem {
  id: string;
  label: string;
  createdAt: string;
  sizeBytes: number;
  payloadJson: string;
}

export interface SheetConfig {
  webAppUrl: string;
  teacherPin: string;
  lastSyncedAt: string | null;
  teacherName: string;
  schoolName: string;
}

export interface ClassroomState {
  activeSubjectId: string;
  subjects: Subject[];
  students: Student[];
  tasks: TaskItem[];
  records: Record<string, Record<string, StudentTaskRecord>>; // taskId -> studentId -> record
  resources: LearningResource[];
  remedialSlots: RemedialSlot[];
  bookings: RemedialBooking[];
  privateNotes: Record<string, string>; // studentId -> private note
  portfolios: PortfolioItem[];
  rewards: RewardItem[];
  redemptions: RewardRedemption[];
  auditLogs: AuditLogEntry[];
  syncQueue: SyncQueueItem[];
  snapshots: SnapshotItem[];
  sheetConfig: SheetConfig;
}

export interface StudentSummary {
  student: Student;
  totalTasks: number;
  submittedCount: number;
  lateCount: number;
  missingCount: number;
  submissionRate: number;
  workEarned: number;
  workMax: number;
  workPct: number;
  preAvgPct: number;
  postAvgPct: number;
  growthPct: number;
  weightedScore: number; // 0-100 for Thai grade
  grade: number; // 0, 1, 1.5, 2, 2.5, 3, 3.5, 4
  kanbanColumn: 'urgent' | 'developing' | 'excellent';
  missingTaskIds: string[];
  weakUnits: string[];
}

export interface UnitStats {
  unit: string;
  taskCount: number;
  preAvgPct: number;
  postAvgPct: number;
  growthPct: number;
  submissionRate: number;
  missingCells: number;
}
