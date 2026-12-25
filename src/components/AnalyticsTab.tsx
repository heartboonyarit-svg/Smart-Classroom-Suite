import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FolderPlus,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { ChartConfiguration } from 'chart.js';
import type {
  ClassroomState,
  PortfolioItem,
  StudentSummary,
  Subject,
  TaskItem,
  UnitStats,
} from '../types/classroom';
import {
  buildPeerTutoringPlan,
  computeRemedialGrouping,
  formatThaiGrade,
  getRecord,
} from '../utils/classroomLogic';
import { ChartCanvas } from './ChartCanvas';

interface AnalyticsTabProps {
  state: ClassroomState;
  activeSubject: Subject;
  subjectTasks: TaskItem[];
  summaries: StudentSummary[];
  unitStats: UnitStats[];
  selectedStudentId: string;
  onSelectStudent: (id: string) => void;
  onSavePrivateNote: (studentId: string, note: string) => void;
  onAddPortfolio: (item: Omit<PortfolioItem, 'id'>) => void;
  onDeletePortfolio: (id: string) => void;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  state,
  activeSubject,
  subjectTasks,
  summaries,
  unitStats,
  selectedStudentId,
  onSelectStudent,
  onSavePrivateNote,
  onAddPortfolio,
  onDeletePortfolio,
}) => {
  const activeSummary =
    summaries.find((s) => s.student.id === selectedStudentId) ?? summaries[0] ?? null;

  const [noteDraft, setNoteDraft] = useState(
    activeSummary ? state.privateNotes[activeSummary.student.id] ?? '' : ''
  );
  const [pfTitle, setPfTitle] = useState('');
  const [pfDesc, setPfDesc] = useState('');
  const [pfUrl, setPfUrl] = useState('');
  const [pfTag, setPfTag] = useState('ชิ้นงานดีเด่น');
  const [peerView, setPeerView] = useState<'pairs' | 'groups'>('pairs');

  React.useEffect(() => {
    if (activeSummary) {
      setNoteDraft(state.privateNotes[activeSummary.student.id] ?? '');
    }
  }, [activeSummary?.student.id, state.privateNotes]);

  const remedialGroups = useMemo(
    () => computeRemedialGrouping(state.students, subjectTasks, state.records),
    [state.students, subjectTasks, state.records]
  );

  const peerPlan = useMemo(() => buildPeerTutoringPlan(summaries), [summaries]);

  // Individual student per-unit scores
  const studentUnitScores = useMemo(() => {
    if (!activeSummary) return [];
    return unitStats.map((u) => {
      const tasksInUnit = subjectTasks.filter((t) => t.unit === u.unit);
      let preE = 0, preM = 0, postE = 0, postM = 0;
      tasksInUnit.forEach((t) => {
        const rec = getRecord(state.records, t.id, activeSummary.student.id);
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
        prePct: preM > 0 ? Math.round((preE / preM) * 100) : 0,
        postPct: postM > 0 ? Math.round((postE / postM) * 100) : 0,
        classPostPct: u.postAvgPct,
      };
    });
  }, [activeSummary, unitStats, subjectTasks, state.records]);

  const radarConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'radar',
      data: {
        labels: studentUnitScores.map((u) => u.unit),
        datasets: [
          {
            label: activeSummary ? activeSummary.student.name : 'นักเรียน',
            data: studentUnitScores.map((u) => u.postPct),
            backgroundColor: 'rgba(24, 119, 242, 0.2)',
            borderColor: '#1877F2',
            borderWidth: 2,
            pointBackgroundColor: '#1877F2',
          },
          {
            label: 'ค่าเฉลี่ยห้อง',
            data: studentUnitScores.map((u) => u.classPostPct),
            backgroundColor: 'rgba(101, 103, 107, 0.12)',
            borderColor: '#65676B',
            borderDash: [4, 4],
            borderWidth: 1.5,
            pointBackgroundColor: '#65676B',
          },
        ],
      },
      options: {
        scales: { r: { beginAtZero: true, max: 100, ticks: { stepSize: 20 } } },
        plugins: { legend: { position: 'bottom' } },
      },
    }),
    [studentUnitScores, activeSummary]
  );

  const growthConfig = useMemo<ChartConfiguration>(
    () => ({
      type: 'bar',
      data: {
        labels: studentUnitScores.map((u) => u.unit),
        datasets: [
          {
            label: 'Pre-test (%)',
            data: studentUnitScores.map((u) => u.prePct),
            backgroundColor: '#BCC0C4',
            borderRadius: 6,
            maxBarThickness: 26,
          },
          {
            label: 'Post-test (%)',
            data: studentUnitScores.map((u) => u.postPct),
            backgroundColor: '#229A48',
            borderRadius: 6,
            maxBarThickness: 26,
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
    [studentUnitScores]
  );

  const studentPortfolios = useMemo(() => {
    if (!activeSummary) return [];
    return state.portfolios.filter((p) => p.studentId === activeSummary.student.id);
  }, [state.portfolios, activeSummary]);

  const handleAddPortfolioSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSummary || !pfTitle.trim()) return;
    onAddPortfolio({
      studentId: activeSummary.student.id,
      subjectId: activeSubject.id,
      title: pfTitle.trim(),
      description: pfDesc.trim() || 'ผลงานดีเด่นประจำรายวิชา',
      url: pfUrl.trim() || 'https://drive.google.com',
      date: new Date().toISOString().slice(0, 10),
      tag: pfTag,
    });
    setPfTitle('');
    setPfDesc('');
    setPfUrl('');
  };

  if (!activeSummary) {
    return (
      <div className="fb-card p-8 text-center text-sm text-[#65676B]">
        ยังไม่มีรายชื่อนักเรียนในระบบ กรุณาเพิ่มนักเรียนก่อนเริ่มการวิเคราะห์
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Individual Selector + KPI Bar */}
      <section className="fb-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E6EB]">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#050505]">
              วิเคราะห์ความรู้รายบุคคล &amp; จัดกลุ่มสอนซ่อมเสริม
            </h1>
            <p className="text-xs text-[#65676B]">
              เปรียบเทียบศักยภาพรายหน่วย พัฒนาการ Pre/Post โน้ตส่วนตัวครู และแฟ้มผลงานดิจิทัล
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-[#65676B]">
            <span>เลือกนักเรียน:</span>
            <select
              value={activeSummary.student.id}
              onChange={(e) => onSelectStudent(e.target.value)}
              aria-label="เลือกนักเรียนเพื่อวิเคราะห์"
              className="h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-sm font-semibold text-[#050505] cursor-pointer"
            >
              {summaries.map((s) => (
                <option key={s.student.id} value={s.student.id}>
                  เลขที่ {s.student.no} {s.student.name} (เกรด {formatThaiGrade(s.grade)})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
          <div className="p-3 rounded-xl bg-[#F7F8FA]">
            <div className="text-xs text-[#65676B]">คะแนนรวมสุทธิ</div>
            <div className="text-xl font-bold text-[#1877F2]">{activeSummary.weightedScore.toFixed(1)}%</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F8FA]">
            <div className="text-xs text-[#65676B]">ระดับเกรด</div>
            <div className="text-xl font-bold text-[#050505]">{formatThaiGrade(activeSummary.grade)}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F8FA]">
            <div className="text-xs text-[#65676B]">อัตราการส่งงาน</div>
            <div className="text-xl font-bold text-[#229A48]">{activeSummary.submissionRate}%</div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F8FA]">
            <div className="text-xs text-[#65676B]">พัฒนาการ Pre→Post</div>
            <div
              className={`text-xl font-bold ${
                activeSummary.growthPct >= 0 ? 'text-[#229A48]' : 'text-[#E41E3F]'
              }`}
            >
              {activeSummary.growthPct >= 0 ? `+${activeSummary.growthPct}%` : `${activeSummary.growthPct}%`}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F8FA]">
            <div className="text-xs text-[#65676B]">แต้มโบนัสสะสม</div>
            <div className="text-xl font-bold text-[#C97A00]">{activeSummary.student.bonusPoints} แต้ม</div>
          </div>
        </div>
      </section>

      {/* Radar + Growth Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="fb-card p-4">
          <h2 className="text-sm font-bold text-[#050505] mb-1">
            เรดาร์ความถนัดรายหน่วย (เทียบค่าเฉลี่ยห้อง)
          </h2>
          <p className="text-xs text-[#65676B] mb-3">
            {activeSummary.weakUnits.length > 0
              ? `หน่วยที่ควรทบทวนเพิ่มเติม: ${activeSummary.weakUnits.join(', ')}`
              : 'ทำคะแนนได้ผ่านเกณฑ์ทุกหน่วยการเรียนรู้'}
          </p>
          <ChartCanvas
            config={radarConfig}
            height={260}
            ariaLabel="กราฟเรดาร์คะแนนนักเรียนเทียบค่าเฉลี่ยห้อง"
            testId="chart-student-radar"
          />
        </section>

        <section className="fb-card p-4">
          <h2 className="text-sm font-bold text-[#050505] mb-1">
            กราฟพัฒนาการก่อนเรียน (Pre-test) vs หลังเรียน (Post-test)
          </h2>
          <p className="text-xs text-[#65676B] mb-3">
            เปรียบเทียบคะแนนสอบรายหน่วยของ {activeSummary.student.name}
          </p>
          <ChartCanvas
            config={growthConfig}
            height={260}
            ariaLabel="กราฟเปรียบเทียบ Pre-test และ Post-test รายบุคคล"
            testId="chart-student-growth"
          />
        </section>
      </div>

      {/* Private Teacher Notes + Student Digital Portfolio */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Feature #11: Teacher Private Notes */}
        <section className="fb-card p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#C97A00]" />
              <span>โน้ตส่วนตัวครู (ซ่อนสนิทในโหมดนักเรียน)</span>
            </h2>
            <span className="text-[11px] font-medium text-[#65676B]">เฉพาะครูผู้สอนเท่านั้น</span>
          </div>
          <textarea
            rows={4}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="บันทึกพฤติกรรมการเรียน การติดต่อผู้ปกครอง หรือแนวทางช่วยเหลือเฉพาะรายบุคคล..."
            aria-label="โน้ตส่วนตัวครู"
            className="w-full p-3 rounded-xl border border-[#CED0D4] bg-[#FFFDF7] text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
          />
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => onSavePrivateNote(activeSummary.student.id, noteDraft)}
              className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer"
            >
              บันทึกโน้ตส่วนตัว
            </button>
          </div>
        </section>

        {/* Feature #18: Student Digital Portfolio */}
        <section className="fb-card p-4">
          <h2 className="text-sm font-bold text-[#050505] flex items-center gap-1.5 mb-2">
            <FolderPlus className="w-4 h-4 text-[#1877F2]" />
            <span>แฟ้มสะสมผลงานดิจิทัล (Student Portfolio)</span>
          </h2>
          <form onSubmit={handleAddPortfolioSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
            <input
              type="text"
              required
              value={pfTitle}
              onChange={(e) => setPfTitle(e.target.value)}
              placeholder="ชื่อชิ้นงานเด่น..."
              className="h-9 px-3 rounded-lg border border-[#CED0D4] text-xs"
            />
            <input
              type="url"
              value={pfUrl}
              onChange={(e) => setPfUrl(e.target.value)}
              placeholder="ลิงก์ผลงาน (Drive / Canva / YouTube)"
              className="h-9 px-3 rounded-lg border border-[#CED0D4] text-xs"
            />
            <input
              type="text"
              value={pfDesc}
              onChange={(e) => setPfDesc(e.target.value)}
              placeholder="คำอธิบายจุดเด่นของชิ้นงาน..."
              className="h-9 px-3 rounded-lg border border-[#CED0D4] text-xs sm:col-span-2"
            />
            <div className="sm:col-span-2 flex items-center justify-between gap-2">
              <select
                value={pfTag}
                onChange={(e) => setPfTag(e.target.value)}
                aria-label="หมวดหมู่ผลงาน"
                className="h-8 px-2.5 rounded-lg border border-[#CED0D4] text-xs bg-white"
              >
                <option value="ชิ้นงานดีเด่น">ชิ้นงานดีเด่น</option>
                <option value="สรุปยอดเยี่ยม">สรุปยอดเยี่ยม</option>
                <option value="ความคิดสร้างสรรค์">ความคิดสร้างสรรค์</option>
                <option value="โครงงานกลุ่ม">โครงงานกลุ่ม</option>
              </select>
              <button
                type="submit"
                className="h-8 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มลงแฟ้มผลงาน</span>
              </button>
            </div>
          </form>

          {studentPortfolios.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#65676B] bg-[#F7F8FA] rounded-xl">
              ยังไม่มีชิ้นงานในแฟ้มสะสมผลงานของนักเรียนคนนี้
            </div>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto fb-scroll">
              {studentPortfolios.map((pf) => (
                <div
                  key={pf.id}
                  className="p-2.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#050505]">{pf.title}</div>
                    <div className="text-[11px] text-[#65676B]">
                      {pf.tag} · {pf.date} — {pf.description}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={pf.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`เปิดลิงก์ผลงาน ${pf.title}`}
                      className="p-1.5 rounded-lg bg-white border border-[#E4E6EB] text-[#1877F2] hover:bg-[#E7F3FF]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onDeletePortfolio(pf.id)}
                      aria-label={`ลบผลงาน ${pf.title}`}
                      className="p-1.5 rounded-lg bg-white border border-[#E4E6EB] text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Feature #2: AI Remedial Grouping & Teaching Plan */}
      <section className="fb-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-4 h-4 text-[#1877F2]" />
          <h2 className="text-base font-bold text-[#050505]">
            จัดกลุ่มนักเรียนอัตโนมัติ 3 ระดับ &amp; แนวทางสอนซ่อมเสริมรายเรื่อง
          </h2>
        </div>

        <div className="space-y-3">
          {remedialGroups.map((g) => (
            <div key={g.unit} className="p-3.5 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-sm font-bold text-[#050505] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#1877F2]" />
                  <span>{g.unit}</span>
                </h3>
                <div className="text-xs text-[#65676B] tabular-nums">
                  เก่ง {g.high.length} · ปานกลาง {g.mid.length} · ต้องเสริม{' '}
                  <strong className="text-[#E41E3F]">{g.support.length}</strong> คน
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-[#F4FBF6] border border-[#C6EBD2]">
                  <div className="font-bold text-[#229A48] mb-1">กลุ่มเก่ง (≥80%)</div>
                  <div className="text-[#050505] leading-relaxed">
                    {g.high.length > 0
                      ? g.high.map((x) => `${x.student.no}.${x.student.name.split(' ')[0].replace(/^(ด\.ช\.|ด\.ญ\.)/, '')} (${x.pct}%)`).join(', ')
                      : '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F5FAFF] border border-[#CFE3FC]">
                  <div className="font-bold text-[#1877F2] mb-1">กลุ่มปานกลาง (60–79%)</div>
                  <div className="text-[#050505] leading-relaxed">
                    {g.mid.length > 0
                      ? g.mid.map((x) => `${x.student.no}.${x.student.name.split(' ')[0].replace(/^(ด\.ช\.|ด\.ญ\.)/, '')} (${x.pct}%)`).join(', ')
                      : '—'}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#FFF8F9] border border-[#F9D0D7]">
                  <div className="font-bold text-[#E41E3F] mb-1">กลุ่มต้องเสริม (&lt;60%)</div>
                  <div className="text-[#050505] leading-relaxed">
                    {g.support.length > 0
                      ? g.support.map((x) => `${x.student.no}.${x.student.name.split(' ')[0].replace(/^(ด\.ช\.|ด\.ญ\.)/, '')} (${x.pct}%)`).join(', ')
                      : 'ไม่มีนักเรียนกลุ่มต้องเสริม'}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 text-xs text-[#050505] bg-white p-2.5 rounded-lg border border-[#E4E6EB]">
                <strong className="text-[#1877F2]">แนวทางสอนซ่อมแนะนำ:</strong> {g.teachingPlan}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature #7: Peer Tutoring Matcher */}
      <section className="fb-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#1877F2]" />
              <span>ระบบจับคู่เพื่อนช่วยเพื่อน (Peer Tutoring Matcher)</span>
            </h2>
            <p className="text-xs text-[#65676B]">
              จับคู่อัตโนมัติจากคะแนนสุทธิและหน่วยการเรียนรู้ที่ต้องพัฒนา
            </p>
          </div>
          <div className="inline-flex bg-[#F0F2F5] p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setPeerView('pairs')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                peerView === 'pairs' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-[#65676B]'
              }`}
            >
              จับคู่บัดดี้ 1:1 ({peerPlan.pairs.length} คู่)
            </button>
            <button
              type="button"
              onClick={() => setPeerView('groups')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                peerView === 'groups' ? 'bg-white text-[#1877F2] shadow-xs' : 'text-[#65676B]'
              }`}
            >
              กลุ่มคละความสามารถ 4 คน ({peerPlan.mixedGroups.length} กลุ่ม)
            </button>
          </div>
        </div>

        {peerView === 'pairs' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {peerPlan.pairs.map((p, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD] text-xs">
                <div className="font-bold text-[#1877F2] mb-1.5">คู่บัดดี้ที่ {idx + 1}</div>
                <div className="flex items-center justify-between py-1">
                  <span className="font-semibold text-[#229A48]">พี่เลี้ยง:</span>
                  <span className="text-[#050505] font-medium">
                    เลขที่ {p.mentor.student.no} {p.mentor.student.name} ({p.mentor.weightedScore.toFixed(0)}%)
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-t border-[#ECEEF2]">
                  <span className="font-semibold text-[#C97A00]">คู่ฝึก:</span>
                  <span className="text-[#050505] font-medium">
                    เลขที่ {p.mentee.student.no} {p.mentee.student.name} ({p.mentee.weightedScore.toFixed(0)}%)
                  </span>
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-[#ECEEF2] text-[11px] text-[#65676B]">
                  เรื่องเน้นทบทวน: {p.focusUnits.slice(0, 2).join(', ')}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {peerPlan.mixedGroups.map((grp, idx) => (
              <div key={idx} className="p-3.5 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD] text-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#1877F2]">กลุ่มที่ {idx + 1}</span>
                  <span className="text-[#65676B] tabular-nums">
                    เฉลี่ย{' '}
                    {(
                      grp.reduce((a, b) => a + b.weightedScore, 0) / (grp.length || 1)
                    ).toFixed(1)}
                    %
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {grp.map((m, mIdx) => (
                    <li
                      key={m.student.id}
                      className="flex items-center justify-between py-1 border-t border-[#ECEEF2]"
                    >
                      <span className="text-[#050505]">
                        {mIdx === 0 ? '★ ' : ''}เลขที่ {m.student.no} {m.student.name}
                      </span>
                      <span className="font-mono-num text-[#65676B]">{m.weightedScore.toFixed(0)}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
