import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Coins,
  Download,
  Gift,
  History,
  Minus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { ClassroomState, RewardItem, StudentSummary, Subject } from '../types/classroom';

interface RewardsTabProps {
  state: ClassroomState;
  activeSubject: Subject;
  summaries: StudentSummary[];
  initialCertStudentId: string | null;
  onAdjustBonus: (studentId: string, delta: number, reason: string) => void;
  onAddRewardItem: (item: Omit<RewardItem, 'id'>) => void;
  onDeleteRewardItem: (id: string) => void;
  onApproveRedemption: (redemptionId: string) => void;
}

const AWARD_TEMPLATES = [
  'รางวัลเรียนดีเด่น ประจำรายวิชา',
  'รางวัลวินัยยอดเยี่ยม ส่งงานครบ 100%',
  'รางวัลพัฒนาการทางการเรียนก้าวกระโดด',
  'รางวัลจิตอาสาและเพื่อนช่วยเพื่อนดีเด่น',
];

export const RewardsTab: React.FC<RewardsTabProps> = ({
  state,
  activeSubject,
  summaries,
  initialCertStudentId,
  onAdjustBonus,
  onAddRewardItem,
  onDeleteRewardItem,
  onApproveRedemption,
}) => {
  const [certStudentId, setCertStudentId] = useState(
    initialCertStudentId || state.students[1]?.id || state.students[0]?.id || ''
  );
  const [awardTitle, setAwardTitle] = useState(AWARD_TEMPLATES[0]);
  const [customNote, setCustomNote] = useState(
    `ในรายวิชา ${activeSubject.code} ${activeSubject.name} ${activeSubject.semester}`
  );
  const [auditSearch, setAuditSearch] = useState('');

  // Bonus form
  const [bonusStudentId, setBonusStudentId] = useState(state.students[0]?.id || '');
  const [bonusAmount, setBonusAmount] = useState('5');
  const [bonusReason, setBonusReason] = useState('ตอบคำถามในห้องเรียนและช่วยเหลือเพื่อน');

  // Reward Shop form
  const [rwTitle, setRwTitle] = useState('');
  const [rwDesc, setRwDesc] = useState('');
  const [rwCost, setRwCost] = useState('25');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (initialCertStudentId) {
      setCertStudentId(initialCertStudentId);
    }
  }, [initialCertStudentId]);

  useEffect(() => {
    setCustomNote(`ในรายวิชา ${activeSubject.code} ${activeSubject.name} ${activeSubject.semester}`);
  }, [activeSubject]);

  const certStudent = useMemo(
    () => state.students.find((s) => s.id === certStudentId) ?? state.students[0] ?? null,
    [state.students, certStudentId]
  );

  // Draw Certificate on HTML5 <canvas>
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !certStudent) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1000;
    const H = 700;
    canvas.width = W;
    canvas.height = H;

    // Cream parchment background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(1, '#F8FAFF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Outer Facebook Blue + Gold double frame
    ctx.strokeStyle = '#1877F2';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, W - 84, H - 84);

    // Subtle decorative corners
    ctx.fillStyle = '#D4AF37';
    const corners = [
      [42, 42],
      [W - 58, 42],
      [42, H - 58],
      [W - 58, H - 58],
    ];
    corners.forEach(([cx, cy]) => ctx.fillRect(cx, cy, 16, 16));

    // Emblem circle
    ctx.beginPath();
    ctx.arc(W / 2, 118, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#1877F2';
    ctx.fill();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', W / 2, 128);

    // School Header
    ctx.fillStyle = '#1877F2';
    ctx.font = 'bold 24px "Noto Sans Thai", sans-serif';
    ctx.fillText(state.sheetConfig.schoolName || 'โรงเรียนสาธิตพัฒนศึกษา', W / 2, 195);

    ctx.fillStyle = '#050505';
    ctx.font = 'bold 42px "Noto Sans Thai", sans-serif';
    ctx.fillText('เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า', W / 2, 255);

    // Student Name
    ctx.fillStyle = '#1877F2';
    ctx.font = 'bold 44px "Noto Sans Thai", sans-serif';
    ctx.fillText(certStudent.name, W / 2, 332);

    // Gold underline
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 240, 352);
    ctx.lineTo(W / 2 + 240, 352);
    ctx.stroke();

    // Award Title
    ctx.fillStyle = '#050505';
    ctx.font = 'bold 28px "Noto Sans Thai", sans-serif';
    ctx.fillText(`ได้รับ ${awardTitle}`, W / 2, 412);

    // Subject & Term
    ctx.fillStyle = '#65676B';
    ctx.font = '21px "Noto Sans Thai", sans-serif';
    ctx.fillText(customNote, W / 2, 460);

    ctx.fillStyle = '#65676B';
    ctx.font = '18px "Noto Sans Thai", sans-serif';
    const thaiDate = new Date().toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    ctx.fillText(`ให้ไว้ ณ วันที่ ${thaiDate}`, W / 2, 505);

    // Signature block
    ctx.strokeStyle = '#65676B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 130, 588);
    ctx.lineTo(W / 2 + 130, 588);
    ctx.stroke();

    ctx.fillStyle = '#050505';
    ctx.font = 'bold 20px "Noto Sans Thai", sans-serif';
    ctx.fillText(`(${state.sheetConfig.teacherName || 'ครูผู้สอน'})`, W / 2, 618);

    ctx.fillStyle = '#65676B';
    ctx.font = '16px "Noto Sans Thai", sans-serif';
    ctx.fillText(`ครูประจำวิชา ${activeSubject.name}`, W / 2, 644);
  }, [certStudent, awardTitle, customNote, state.sheetConfig, activeSubject]);

  const handleDownloadCertificate = () => {
    const canvas = canvasRef.current;
    if (!canvas || !certStudent) return;
    const link = document.createElement('a');
    link.download = `เกียรติบัตร_${certStudent.no}_${certStudent.name}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleBonusSubmit = (deltaSign: 1 | -1) => {
    const val = Math.max(1, parseInt(bonusAmount, 10) || 5);
    if (!bonusStudentId) return;
    onAdjustBonus(bonusStudentId, deltaSign * val, bonusReason.trim() || 'ปรับแต้มโบนัส');
  };

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rwTitle.trim()) return;
    onAddRewardItem({
      title: rwTitle.trim(),
      description: rwDesc.trim() || 'สิทธิ์พิเศษในชั้นเรียน',
      costPoints: Math.max(1, parseInt(rwCost, 10) || 20),
      category: 'สิทธิ์พิเศษ',
    });
    setRwTitle('');
    setRwDesc('');
  };

  const filteredLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return state.auditLogs.filter((log) => {
      if (!q) return true;
      return (
        log.studentName.toLowerCase().includes(q) ||
        log.taskTitle.toLowerCase().includes(q) ||
        log.field.toLowerCase().includes(q)
      );
    });
  }, [state.auditLogs, auditSearch]);

  return (
    <div className="space-y-4">
      {/* Feature #16: Auto Certificate Generator */}
      <section className="fb-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E6EB]">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#050505] flex items-center gap-2">
              <Award className="w-5 h-5 text-[#1877F2]" />
              <span>สร้างเกียรติบัตรอัตโนมัติ (Auto Certificate Generator)</span>
            </h1>
            <p className="text-xs text-[#65676B]">
              สร้างภาพเกียรติบัตรความละเอียดสูงบน HTML5 Canvas พร้อมดาวน์โหลดเป็นไฟล์ PNG ทันที
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCertificate}
            className="h-9 px-4 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลดเกียรติบัตร (PNG)</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#050505] mb-1">
                เลือกนักเรียนผู้รับเกียรติบัตร
              </label>
              <select
                value={certStudentId}
                onChange={(e) => setCertStudentId(e.target.value)}
                aria-label="เลือกนักเรียนรับเกียรติบัตร"
                className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] bg-white text-sm"
              >
                {summaries.map((s) => (
                  <option key={s.student.id} value={s.student.id}>
                    เลขที่ {s.student.no} {s.student.name} ({s.weightedScore.toFixed(0)}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#050505] mb-1">
                ประเภทรางวัล
              </label>
              <select
                value={awardTitle}
                onChange={(e) => setAwardTitle(e.target.value)}
                aria-label="เลือกรางวัลเกียรติบัตร"
                className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] bg-white text-sm"
              >
                {AWARD_TEMPLATES.map((tpl) => (
                  <option key={tpl} value={tpl}>
                    {tpl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#050505] mb-1">
                ข้อความรายละเอียดเพิ่มเติม
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm"
              />
            </div>
          </div>

          <div className="lg:col-span-8 bg-[#F0F2F5] p-3 rounded-xl flex items-center justify-center">
            <canvas
              ref={canvasRef}
              data-testid="certificate-canvas"
              aria-label="ตัวอย่างเกียรติบัตรนักเรียน"
              className="w-full max-w-[660px] h-auto rounded-lg shadow-md bg-white"
            />
          </div>
        </div>
      </section>

      {/* Feature #19: Bonus Points & Classroom Reward Shop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="fb-card p-4 lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-[#C97A00]" />
            <span>ให้/หักแต้มโบนัสนักเรียน</span>
          </h2>

          <div className="space-y-2.5 p-3 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB]">
            <select
              value={bonusStudentId}
              onChange={(e) => setBonusStudentId(e.target.value)}
              aria-label="เลือกนักเรียนปรับแต้มโบนัส"
              className="w-full h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs font-semibold"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  เลขที่ {s.no} {s.name} (คงเหลือ {s.bonusPoints} แต้ม)
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min="1"
                max="100"
                value={bonusAmount}
                onChange={(e) => setBonusAmount(e.target.value)}
                aria-label="จำนวนแต้มโบนัส"
                className="h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs font-mono-num"
              />
              <input
                type="text"
                value={bonusReason}
                onChange={(e) => setBonusReason(e.target.value)}
                placeholder="เหตุผล..."
                className="col-span-2 h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleBonusSubmit(1)}
                className="flex-1 h-9 rounded-lg bg-[#229A48] hover:bg-[#1C823C] text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>เพิ่มแต้มโบนัส</span>
              </button>
              <button
                type="button"
                onClick={() => handleBonusSubmit(-1)}
                className="flex-1 h-9 rounded-lg bg-[#FEECEF] hover:bg-[#FBD7DE] text-[#E41E3F] text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>หักแต้ม</span>
              </button>
            </div>
          </div>

          {/* Pending Redemptions */}
          <div>
            <h3 className="text-xs font-bold text-[#65676B] mb-2">
              รายการแลกสิทธิ์จากนักเรียน ({state.redemptions.length})
            </h3>
            <div className="space-y-2 max-h-52 overflow-y-auto fb-scroll">
              {state.redemptions.map((rd) => (
                <div
                  key={rd.id}
                  className="p-2.5 rounded-xl border border-[#E4E6EB] bg-white flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#050505]">{rd.studentName}</div>
                    <div className="text-[#65676B]">
                      {rd.rewardTitle} ({rd.costPoints} แต้ม)
                    </div>
                  </div>
                  {rd.status === 'pending' ? (
                    <button
                      type="button"
                      onClick={() => onApproveRedemption(rd.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#1877F2] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      อนุมัติสิทธิ์
                    </button>
                  ) : (
                    <span className="text-[#229A48] font-semibold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> อนุมัติแล้ว
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="fb-card p-4 lg:col-span-7 space-y-3">
          <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-[#1877F2]" />
            <span>ร้านแลกสิทธิ์พิเศษในห้องเรียน (Classroom Reward Shop)</span>
          </h2>

          <form onSubmit={handleAddReward} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              required
              value={rwTitle}
              onChange={(e) => setRwTitle(e.target.value)}
              placeholder="ชื่อสิทธิ์พิเศษใหม่..."
              className="sm:col-span-4 h-9 px-3 rounded-lg border border-[#CED0D4] text-xs"
            />
            <input
              type="text"
              value={rwDesc}
              onChange={(e) => setRwDesc(e.target.value)}
              placeholder="เงื่อนไขการใช้สิทธิ์..."
              className="sm:col-span-4 h-9 px-3 rounded-lg border border-[#CED0D4] text-xs"
            />
            <input
              type="number"
              min="1"
              value={rwCost}
              onChange={(e) => setRwCost(e.target.value)}
              aria-label="แต้มที่ใช้แลก"
              className="sm:col-span-2 h-9 px-3 rounded-lg border border-[#CED0D4] text-xs font-mono-num"
            />
            <button
              type="submit"
              className="sm:col-span-2 h-9 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer"
            >
              + เพิ่มของรางวัล
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {state.rewards.map((rw) => (
              <div
                key={rw.id}
                className="p-3 rounded-xl border border-[#E4E6EB] bg-[#FAFBFD] flex items-start justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-[#050505]">{rw.title}</div>
                  <div className="text-xs text-[#65676B] mt-0.5">{rw.description}</div>
                  <div className="mt-1.5 text-xs font-bold text-[#C97A00] font-mono-num">
                    ใช้ {rw.costPoints} แต้มโบนัส
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteRewardItem(rw.id)}
                  aria-label={`ลบของรางวัล ${rw.title}`}
                  className="p-1.5 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Feature #17: Audit Log */}
      <section className="fb-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E6EB]">
          <div>
            <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#1877F2]" />
              <span>ประวัติการแก้ไขคะแนนย้อนหลัง (Audit Log)</span>
            </h2>
            <p className="text-xs text-[#65676B]">
              บันทึกทุกการเปลี่ยนแปลงคะแนนและสถานะการส่งงานโดยอัตโนมัติ ({state.auditLogs.length} รายการ)
            </p>
          </div>
          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="ค้นหาชื่อนักเรียน หรืองาน..."
              aria-label="ค้นหาประวัติการแก้ไข"
              className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#F0F2F5] text-xs"
            />
          </div>
        </div>

        <div className="mt-3 overflow-x-auto max-h-72 overflow-y-auto fb-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E4E6EB] text-[#65676B]">
                <th className="py-2 px-3 font-semibold">เวลา</th>
                <th className="py-2 px-3 font-semibold">นักเรียน</th>
                <th className="py-2 px-3 font-semibold">รายการงาน/สอบ</th>
                <th className="py-2 px-3 font-semibold">หัวข้อที่แก้</th>
                <th className="py-2 px-3 font-semibold">ค่าเดิม → ค่าใหม่</th>
                <th className="py-2 px-3 font-semibold">ผู้บันทึก</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0F2F5]">
              {filteredLogs.slice(0, 60).map((log) => (
                <tr key={log.id} className="hover:bg-[#F7FAFF]">
                  <td className="py-2 px-3 font-mono-num text-[#65676B] whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString('th-TH', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-2 px-3 font-semibold text-[#050505]">{log.studentName}</td>
                  <td className="py-2 px-3 text-[#050505]">{log.taskTitle}</td>
                  <td className="py-2 px-3 text-[#65676B]">{log.field}</td>
                  <td className="py-2 px-3 font-mono-num">
                    <span className="text-[#E41E3F] line-through mr-1.5">{log.oldValue}</span>
                    <span className="text-[#65676B] mr-1.5">→</span>
                    <span className="text-[#229A48] font-bold">{log.newValue}</span>
                  </td>
                  <td className="py-2 px-3 text-[#65676B]">{log.actor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
