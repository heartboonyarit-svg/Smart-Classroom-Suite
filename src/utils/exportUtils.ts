import * as XLSX from 'xlsx';
import type { ClassroomState, StudentSummary, Subject, TaskItem } from '../types/classroom';
import { formatThaiGrade, getRecord, getStatusLabel } from './classroomLogic';

/**
 * ส่งออกเอกสาร ปพ.5 (.xlsx) ด้วย SheetJS พร้อมคำนวณสัดส่วนคะแนนและเกรด 0-4
 */
export function exportPorPor5Excel(
  subject: Subject,
  summaries: StudentSummary[],
  subjectTasks: TaskItem[],
  records: ClassroomState['records'],
  teacherName: string,
  schoolName: string
): void {
  const wb = XLSX.utils.book_new();

  // แผ่นงานที่ 1: สรุปผลการเรียน ปพ.5
  const summaryHeader = [
    [`แบบบันทึกผลการพัฒนาคุณภาพผู้เรียน (ปพ.5) — ${schoolName}`],
    [`รายวิชา: ${subject.code} ${subject.name} | ห้องเรียน: ${subject.classroom} | ${subject.semester} | ครูผู้สอน: ${teacherName}`],
    [`อัตราส่วนคะแนน: คะแนนเก็บ ${subject.workWeight}% : คะแนนสอบ ${subject.examWeight}%`],
    [],
    [
      'เลขที่',
      'รหัสนักเรียน',
      'ชื่อ-สกุล',
      'ส่งงานแล้ว',
      'ค้างส่ง',
      'อัตราส่งงาน (%)',
      `คะแนนเก็บ (${subject.workWeight})`,
      `คะแนนสอบ (${subject.examWeight})`,
      'คะแนนรวม (100)',
      'ระดับผลการเรียน (เกรด)',
      'พัฒนาการ Pre→Post (%)',
    ],
  ];

  const summaryRows = summaries.map((s) => {
    const workWeighted = Math.round(((s.workPct / 100) * subject.workWeight) * 10) / 10;
    const examWeighted = Math.round(((s.postAvgPct / 100) * subject.examWeight) * 10) / 10;
    return [
      s.student.no,
      s.student.studentCode,
      s.student.name,
      s.submittedCount + s.lateCount,
      s.missingCount,
      `${s.submissionRate}%`,
      workWeighted,
      examWeighted,
      s.weightedScore,
      formatThaiGrade(s.grade),
      `${s.growthPct >= 0 ? '+' : ''}${s.growthPct}%`,
    ];
  });

  const ws1 = XLSX.utils.aoa_to_sheet([...summaryHeader, ...summaryRows]);
  ws1['!cols'] = [
    { wch: 8 }, { wch: 13 }, { wch: 28 }, { wch: 11 }, { wch: 9 },
    { wch: 15 }, { wch: 16 }, { wch: 16 }, { wch: 15 }, { wch: 20 }, { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws1, 'สรุป_ปพ5');

  // แผ่นงานที่ 2: ตารางเช็คงานและคะแนนรายชิ้น
  const detailHeader = [
    'รหัสงาน',
    'หน่วยการเรียนรู้',
    'รายการงาน/สอบ',
    'กำหนดส่ง',
    'เต็มงาน',
    'เต็มสอบ',
    ...summaries.map((s) => `เลขที่ ${s.student.no} ${s.student.name}`),
  ];

  const detailRows = subjectTasks.map((task) => [
    task.id,
    task.unit,
    task.title,
    task.dueDate,
    task.maxWork,
    task.maxExam,
    ...summaries.map((s) => {
      const rec = getRecord(records, task.id, s.student.id);
      return `${getStatusLabel(rec.status)} (งาน:${rec.workScore ?? '-'}, ก่อน:${rec.preScore ?? '-'}, หลัง:${rec.postScore ?? '-'})`;
    }),
  ]);

  const ws2 = XLSX.utils.aoa_to_sheet([detailHeader, ...detailRows]);
  ws2['!cols'] = [
    { wch: 12 }, { wch: 24 }, { wch: 36 }, { wch: 12 }, { wch: 9 }, { wch: 9 },
    ...summaries.map(() => ({ wch: 24 })),
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'ตารางเช็คงาน');

  const safeName = `${subject.code}_${subject.classroom}_ปพ5`.replace(/[^\w\u0E00-\u0E7F-]/g, '_');
  XLSX.writeFile(wb, `${safeName}.xlsx`);
}

/**
 * ส่งออก CSV สรุปคะแนนและสถานะการส่งงาน (รองรับ UTF-8 BOM เปิดใน Excel ภาษาไทยไม่เพี้ยน)
 */
export function exportSummaryCsv(subject: Subject, summaries: StudentSummary[]): void {
  const headers = [
    'เลขที่',
    'รหัสนักเรียน',
    'ชื่อ-สกุล',
    'ส่งตรงเวลา',
    'ส่งช้า',
    'ยังไม่ส่ง',
    'อัตราส่งงาน(%)',
    'คะแนนงาน(%)',
    'Pre-test(%)',
    'Post-test(%)',
    'พัฒนาการ(%)',
    'คะแนนรวมสุทธิ',
    'เกรด',
    'แต้มโบนัส',
  ];

  const rows = summaries.map((s) => [
    s.student.no,
    s.student.studentCode,
    `"${s.student.name.replace(/"/g, '""')}"`,
    s.submittedCount,
    s.lateCount,
    s.missingCount,
    s.submissionRate,
    s.workPct,
    s.preAvgPct,
    s.postAvgPct,
    s.growthPct,
    s.weightedScore,
    formatThaiGrade(s.grade),
    s.student.bonusPoints,
  ]);

  const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${subject.code}_${subject.classroom}_gradebook.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
