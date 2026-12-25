import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedState } from '../data/seedData';
import {
  buildPeerTutoringPlan,
  calculateThaiGrade,
  computeRemedialGrouping,
  computeStudentBadges,
  computeStudentSummaries,
  computeUnitStats,
  generateBulkTasks,
  getNextQuickStatus,
  parseQuizCsv,
  parseThaiVoiceCommand,
} from './classroomLogic';

test('calculateThaiGrade maps score boundaries accurately (0 to 4)', () => {
  assert.equal(calculateThaiGrade(80), 4);
  assert.equal(calculateThaiGrade(95), 4);
  assert.equal(calculateThaiGrade(79.9), 3.5);
  assert.equal(calculateThaiGrade(75), 3.5);
  assert.equal(calculateThaiGrade(70), 3);
  assert.equal(calculateThaiGrade(65), 2.5);
  assert.equal(calculateThaiGrade(60), 2);
  assert.equal(calculateThaiGrade(55), 1.5);
  assert.equal(calculateThaiGrade(50), 1);
  assert.equal(calculateThaiGrade(49.9), 0);
  assert.equal(calculateThaiGrade(0), 0);
});

test('getNextQuickStatus cycles missing -> submitted -> late -> missing', () => {
  assert.equal(getNextQuickStatus('missing'), 'submitted');
  assert.equal(getNextQuickStatus('submitted'), 'late');
  assert.equal(getNextQuickStatus('late'), 'missing');
});

test('computeStudentSummaries and Kanban classification work with seed data', () => {
  const state = createSeedState();
  const subject = state.subjects[0];
  const tasks = state.tasks.filter((t) => t.subjectId === subject.id);
  const summaries = computeStudentSummaries(subject, state.students, tasks, state.records);

  assert.equal(summaries.length, 12);
  const st2 = summaries.find((s) => s.student.id === 'st-02')!;
  assert.equal(st2.missingCount, 0);
  assert.equal(st2.kanbanColumn, 'excellent');
  assert.ok(st2.grade >= 3.5);

  const st9 = summaries.find((s) => s.student.id === 'st-09')!;
  assert.ok(st9.missingCount > 0);
  assert.equal(st9.kanbanColumn, 'urgent');
});

test('computeUnitStats and AI remedial grouping cover all 5 units', () => {
  const state = createSeedState();
  const tasks = state.tasks.filter((t) => t.subjectId === 'subj-math-m3');
  const unitStats = computeUnitStats(state.students, tasks, state.records);
  assert.equal(unitStats.length, 5);
  unitStats.forEach((u) => {
    assert.ok(u.postAvgPct >= u.preAvgPct, `Expected post >= pre for ${u.unit}`);
  });

  const groups = computeRemedialGrouping(state.students, tasks, state.records);
  assert.equal(groups.length, 5);
  groups.forEach((g) => {
    assert.equal(g.high.length + g.mid.length + g.support.length, state.students.length);
  });
});

test('buildPeerTutoringPlan creates 1:1 pairs and mixed-ability groups of 4', () => {
  const state = createSeedState();
  const tasks = state.tasks.filter((t) => t.subjectId === 'subj-math-m3');
  const summaries = computeStudentSummaries(state.subjects[0], state.students, tasks, state.records);
  const { pairs, mixedGroups } = buildPeerTutoringPlan(summaries);

  assert.equal(pairs.length, 6);
  assert.ok(pairs[0].mentor.weightedScore >= pairs[0].mentee.weightedScore);
  assert.equal(mixedGroups.length, 3);
  assert.equal(mixedGroups.reduce((acc, g) => acc + g.length, 0), 12);
});

test('parseThaiVoiceCommand parses work, exam, status, and Thai numerals', () => {
  const c1 = parseThaiVoiceCommand('เลขที่ 4 ส่งแล้ว 8 คะแนน');
  assert.deepEqual(c1, {
    studentNo: 4,
    status: 'submitted',
    field: 'work',
    score: 8,
    raw: 'เลขที่ 4 ส่งแล้ว 8 คะแนน',
  });

  const c2 = parseThaiVoiceCommand('เลขที่ 2 สอบหลังเรียน 18 คะแนน');
  assert.equal(c2?.studentNo, 2);
  assert.equal(c2?.field, 'post');
  assert.equal(c2?.score, 18);

  const c3 = parseThaiVoiceCommand('เลขที่ ๕ ส่งช้า ๖');
  assert.equal(c3?.studentNo, 5);
  assert.equal(c3?.status, 'late');
  assert.equal(c3?.score, 6);

  const c4 = parseThaiVoiceCommand('เลขที่ 9 ขาดส่ง');
  assert.equal(c4?.studentNo, 9);
  assert.equal(c4?.status, 'missing');
});

test('parseQuizCsv matches Google Forms and Quizizz rows to students', () => {
  const state = createSeedState();
  const csv = [
    'ชื่อนักเรียน,คะแนน',
    'ด.ญ.ณัฐธิดา รัตนไพศาล,19 / 20',
    'เลขที่ 3 ธนภัทร,14',
    '69006,20',
    'ไม่พบชื่อ,12',
  ].join('\n');

  const matches = parseQuizCsv(csv, state.students);
  assert.equal(matches.length, 4);
  assert.equal(matches[0].matchedStudent?.id, 'st-02');
  assert.equal(matches[0].score, 19);
  assert.equal(matches[1].matchedStudent?.id, 'st-03');
  assert.equal(matches[1].score, 14);
  assert.equal(matches[2].matchedStudent?.id, 'st-06');
  assert.equal(matches[2].score, 20);
  assert.equal(matches[3].matchedStudent, null);
});

test('generateBulkTasks creates up to 300 tasks and clamps overflow', () => {
  const generated = generateBulkTasks({
    subjectId: 'subj-math-m3',
    prefix: 'แบบฝึกหัดชุดที่',
    unit: 'หน่วยเสริมทักษะ',
    startNo: 1,
    count: 350,
    maxWork: 10,
    maxExam: 0,
    startDate: '2026-12-21',
    stepDays: 1,
  });
  assert.equal(generated.length, 300);
  assert.equal(generated[0].title, 'แบบฝึกหัดชุดที่ 1');
  assert.equal(generated[299].title, 'แบบฝึกหัดชุดที่ 300');
});

test('computeStudentBadges awards discipline and grade 4 badges accurately', () => {
  const state = createSeedState();
  const tasks = state.tasks.filter((t) => t.subjectId === 'subj-math-m3');
  const summaries = computeStudentSummaries(state.subjects[0], state.students, tasks, state.records);
  const st2 = summaries.find((s) => s.student.id === 'st-02')!;
  const badges = computeStudentBadges(st2);
  assert.equal(badges.find((b) => b.id === 'badge-perfect-sub')?.earned, true);
  assert.equal(badges.find((b) => b.id === 'badge-grade4')?.earned, true);
});
