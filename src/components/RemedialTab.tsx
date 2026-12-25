import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  MonitorPlay,
  Plus,
  Trash2,
  Youtube,
} from 'lucide-react';
import type {
  ClassroomState,
  LearningResource,
  RemedialBooking,
  RemedialSlot,
  StudentSummary,
  Subject,
  TaskItem,
} from '../types/classroom';
import { getDaysRemaining } from '../utils/classroomLogic';

interface RemedialTabProps {
  state: ClassroomState;
  activeSubject: Subject;
  subjectTasks: TaskItem[];
  summaries: StudentSummary[];
  onOpenMatrix: (studentName?: string) => void;
  onOpenProjector: () => void;
  onAddResource: (res: Omit<LearningResource, 'id'>) => void;
  onDeleteResource: (id: string) => void;
  onAddSlot: (slot: Omit<RemedialSlot, 'id'>) => void;
  onDeleteSlot: (id: string) => void;
  onUpdateBookingStatus: (bookingId: string, status: RemedialBooking['status']) => void;
}

export const RemedialTab: React.FC<RemedialTabProps> = ({
  state,
  activeSubject,
  subjectTasks,
  summaries,
  onOpenMatrix,
  onOpenProjector,
  onAddResource,
  onDeleteResource,
  onAddSlot,
  onDeleteSlot,
  onUpdateBookingStatus,
}) => {
  const units = useMemo(
    () => Array.from(new Set(subjectTasks.map((t) => t.unit))),
    [subjectTasks]
  );

  // Resource form state
  const [resUnit, setResUnit] = useState(units[0] ?? 'หน่วยที่ 1');
  const [resType, setResType] = useState<'youtube' | 'pdf'>('youtube');
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resDesc, setResDesc] = useState('');

  // Slot form state
  const [slotTopic, setSlotTopic] = useState('');
  const [slotDate, setSlotDate] = useState('2026-12-25');
  const [slotTime, setSlotTime] = useState('15:30 - 16:30 น.');
  const [slotRoom, setSlotRoom] = useState('ห้องพักครู');
  const [slotMax, setSlotMax] = useState('8');

  const missingStudents = useMemo(
    () => summaries.filter((s) => s.missingCount > 0).sort((a, b) => b.missingCount - a.missingCount),
    [summaries]
  );

  const subjectResources = useMemo(
    () => state.resources.filter((r) => r.subjectId === activeSubject.id),
    [state.resources, activeSubject.id]
  );

  const subjectSlots = useMemo(
    () => state.remedialSlots.filter((s) => s.subjectId === activeSubject.id),
    [state.remedialSlots, activeSubject.id]
  );

  const subjectBookings = useMemo(
    () => state.bookings.filter((b) => b.subjectId === activeSubject.id),
    [state.bookings, activeSubject.id]
  );

  const taskMap = useMemo(() => {
    const m = new Map<string, TaskItem>();
    subjectTasks.forEach((t) => m.set(t.id, t));
    return m;
  }, [subjectTasks]);

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTitle.trim() || !resUrl.trim()) return;
    onAddResource({
      subjectId: activeSubject.id,
      unit: resUnit || units[0] || 'ทั่วไป',
      type: resType,
      title: resTitle.trim(),
      url: resUrl.trim(),
      description: resDesc.trim() || 'สื่อทบทวนประกอบการเรียนรู้',
    });
    setResTitle('');
    setResUrl('');
    setResDesc('');
  };

  const handleCreateSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotTopic.trim() || !slotDate) return;
    onAddSlot({
      subjectId: activeSubject.id,
      topic: slotTopic.trim(),
      date: slotDate,
      timeRange: slotTime.trim() || '15:30 - 16:30 น.',
      room: slotRoom.trim() || 'ห้องเรียน',
      maxSeats: Math.max(1, parseInt(slotMax, 10) || 8),
    });
    setSlotTopic('');
  };

  return (
    <div className="space-y-4">
      {/* Missing Work Tracker + Projector Launch */}
      <section className="fb-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E6EB]">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#050505]">
              ติดตามคนขาดส่งงาน &amp; คลินิกซ่อมเสริม
            </h1>
            <p className="text-xs text-[#65676B]">
              พบนักเรียนค้างส่งงาน {missingStudents.length} คน ในวิชา {activeSubject.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenProjector}
            className="h-9 px-3.5 rounded-lg bg-[#C97A00] hover:bg-[#AE6900] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <MonitorPlay className="w-4 h-4" />
            <span>เปิดจอ Projector หน้าห้อง</span>
          </button>
        </div>

        {missingStudents.length === 0 ? (
          <div className="mt-4 p-6 text-center rounded-xl bg-[#F4FBF6] text-[#229A48] text-sm font-semibold">
            ยอดเยี่ยม! นักเรียนทุกคนส่งงานครบทุกรายการแล้ว
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
            {missingStudents.map((s) => (
              <div
                key={s.student.id}
                className="p-3.5 rounded-xl border border-[#F9D0D7] bg-[#FFF9FA] flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#050505]">
                      เลขที่ {s.student.no} {s.student.name}
                    </div>
                    <div className="text-xs text-[#E41E3F] font-semibold mt-0.5 tabular-nums">
                      ค้างส่ง {s.missingCount} รายการ
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenMatrix(s.student.name)}
                    className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    ไปเช็คงาน
                  </button>
                </div>
                <ul className="text-xs text-[#65676B] space-y-0.5 pl-4 list-disc">
                  {s.missingTaskIds.slice(0, 4).map((tid) => {
                    const t = taskMap.get(tid);
                    return (
                      <li key={tid}>
                        {t ? `${t.title} (ส่ง ${t.dueDate})` : tid}
                      </li>
                    );
                  })}
                  {s.missingTaskIds.length > 4 && (
                    <li className="text-[#E41E3F] font-medium">
                      และอีก {s.missingTaskIds.length - 4} รายการ...
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Feature #5: Deadline Tracker */}
      <section className="fb-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <CalendarClock className="w-4 h-4 text-[#1877F2]" />
          <h2 className="text-base font-bold text-[#050505]">ปฏิทินนับถอยหลังกำหนดส่งงาน (Deadline Tracker)</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {subjectTasks.slice(0, 10).map((task) => {
            const days = getDaysRemaining(task.dueDate);
            const isOverdue = days < 0;
            const isUrgent = days >= 0 && days <= 3;
            return (
              <div
                key={task.id}
                className={`p-3 rounded-xl border text-xs ${
                  isOverdue
                    ? 'bg-[#FFF8F9] border-[#F9D0D7]'
                    : isUrgent
                    ? 'bg-[#FFFBF2] border-[#F6D59D]'
                    : 'bg-[#FAFBFD] border-[#E4E6EB]'
                }`}
              >
                <div className="font-bold text-[#050505] line-clamp-2 min-h-[32px]">{task.title}</div>
                <div className="mt-1 text-[11px] text-[#65676B] truncate">{task.unit}</div>
                <div className="mt-2 flex items-center justify-between font-mono-num">
                  <span className="text-[#65676B]">{task.dueDate}</span>
                  <span
                    className={`font-bold ${
                      isOverdue
                        ? 'text-[#E41E3F]'
                        : isUrgent
                        ? 'text-[#C97A00]'
                        : 'text-[#229A48]'
                    }`}
                  >
                    {isOverdue ? `เลยกำหนด ${Math.abs(days)} วัน` : days === 0 ? 'ครบกำหนดวันนี้' : `อีก ${days} วัน`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Feature #10: Remedial Booking Manager */}
      <section className="fb-card p-4 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-[#E41E3F]" />
            <span>ระบบเปิดรอบสอบซ่อม &amp; อนุมัติคิวจากนักเรียน (Remedial Booking)</span>
          </h2>
          <p className="text-xs text-[#65676B]">
            นักเรียนสามารถกดจองคิวจากโหมดนักเรียน แล้วรายการจะมาขึ้นให้ครูอนุมัติและบันทึกเสร็จสิ้นที่นี่
          </p>
        </div>

        {/* Create new slot */}
        <form
          onSubmit={handleCreateSlot}
          className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2"
        >
          <input
            type="text"
            required
            value={slotTopic}
            onChange={(e) => setSlotTopic(e.target.value)}
            placeholder="หัวข้อติว/สอบซ่อม..."
            className="h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs lg:col-span-2"
          />
          <input
            type="date"
            required
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
            aria-label="วันที่สอบซ่อม"
            className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white text-xs"
          />
          <input
            type="text"
            value={slotTime}
            onChange={(e) => setSlotTime(e.target.value)}
            placeholder="เวลา เช่น 15:30-16:30"
            className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white text-xs"
          />
          <input
            type="text"
            value={slotRoom}
            onChange={(e) => setSlotRoom(e.target.value)}
            placeholder="ห้องเรียน"
            className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white text-xs"
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              min="1"
              max="50"
              value={slotMax}
              onChange={(e) => setSlotMax(e.target.value)}
              aria-label="จำนวนที่นั่ง"
              className="w-16 h-9 px-2 rounded-lg border border-[#CED0D4] bg-white text-xs font-mono-num"
            />
            <button
              type="submit"
              className="flex-1 h-9 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>เปิดรอบ</span>
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Open slots */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#65676B]">รอบเวลาที่เปิดรับ ({subjectSlots.length} รอบ)</h3>
            {subjectSlots.map((slot) => {
              const bookedCount = subjectBookings.filter(
                (b) => b.slotId === slot.id && b.status !== 'cancelled'
              ).length;
              return (
                <div
                  key={slot.id}
                  className="p-3 rounded-xl border border-[#E4E6EB] bg-white flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-bold text-[#050505]">{slot.topic}</div>
                    <div className="text-xs text-[#65676B] tabular-nums">
                      {slot.date} · {slot.timeRange} · {slot.room} · จองแล้ว {bookedCount}/{slot.maxSeats} ที่นั่ง
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSlot(slot.id)}
                    aria-label={`ลบรอบซ่อม ${slot.topic}`}
                    className="p-2 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Incoming student bookings */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#65676B]">
              คำขอจองคิวจากนักเรียน ({subjectBookings.length} รายการ)
            </h3>
            {subjectBookings.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F7F8FA] text-xs text-[#65676B] text-center">
                ยังไม่มีนักเรียนจองคิวสอบซ่อมในวิชานี้
              </div>
            ) : (
              subjectBookings.map((bk) => (
                <div
                  key={bk.id}
                  className="p-3 rounded-xl border border-[#E4E6EB] bg-white flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-bold text-[#050505]">{bk.studentName}</div>
                    <div className="text-xs text-[#65676B]">
                      {bk.topic} · สถานะ:{' '}
                      <strong
                        className={
                          bk.status === 'completed'
                            ? 'text-[#229A48]'
                            : bk.status === 'approved'
                            ? 'text-[#1877F2]'
                            : bk.status === 'cancelled'
                            ? 'text-[#65676B]'
                            : 'text-[#C97A00]'
                        }
                      >
                        {bk.status === 'pending'
                          ? 'รออนุมัติ'
                          : bk.status === 'approved'
                          ? 'อนุมัติแล้ว'
                          : bk.status === 'completed'
                          ? 'สอบซ่อมเสร็จสิ้น'
                          : 'ยกเลิก'}
                      </strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {bk.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => onUpdateBookingStatus(bk.id, 'approved')}
                        className="px-2.5 py-1 rounded-lg bg-[#1877F2] text-white text-xs font-semibold cursor-pointer"
                      >
                        อนุมัติ
                      </button>
                    )}
                    {bk.status !== 'completed' && bk.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => onUpdateBookingStatus(bk.id, 'completed')}
                        className="px-2.5 py-1 rounded-lg bg-[#229A48] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>เสร็จสิ้น</span>
                      </button>
                    )}
                    {bk.status !== 'cancelled' && bk.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onUpdateBookingStatus(bk.id, 'cancelled')}
                        className="px-2.5 py-1 rounded-lg bg-[#E4E6EB] text-[#050505] text-xs font-semibold cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Feature #9: Learning Resources Hub */}
      <section className="fb-card p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#1877F2]" />
            <span>คลังสื่อทบทวนรายเรื่อง (Learning Resources Hub)</span>
          </h2>
          <p className="text-xs text-[#65676B]">
            ผูกลิงก์คลิป YouTube และใบงาน PDF ตามหน่วยการเรียนรู้ — จะแสดงปุ่มทบทวนอัตโนมัติในหน้าโหมดนักเรียนสำหรับเรื่องที่อ่อนหรือค้างส่ง
          </p>
        </div>

        <form
          onSubmit={handleCreateResource}
          className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2"
        >
          <select
            value={resUnit}
            onChange={(e) => setResUnit(e.target.value)}
            aria-label="เลือกหน่วยการเรียนรู้"
            className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white text-xs"
          >
            {units.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <select
            value={resType}
            onChange={(e) => setResType(e.target.value as 'youtube' | 'pdf')}
            aria-label="ประเภทสื่อทบทวน"
            className="h-9 px-2.5 rounded-lg border border-[#CED0D4] bg-white text-xs"
          >
            <option value="youtube">คลิป YouTube</option>
            <option value="pdf">ใบงาน / เอกสาร PDF</option>
          </select>
          <input
            type="text"
            required
            value={resTitle}
            onChange={(e) => setResTitle(e.target.value)}
            placeholder="ชื่อคลิปหรือใบงาน..."
            className="h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs"
          />
          <input
            type="url"
            required
            value={resUrl}
            onChange={(e) => setResUrl(e.target.value)}
            placeholder="https://youtube.com/... หรือลิงก์ PDF"
            className="h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs"
          />
          <button
            type="submit"
            className="h-9 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มสื่อทบทวน</span>
          </button>
          <input
            type="text"
            value={resDesc}
            onChange={(e) => setResDesc(e.target.value)}
            placeholder="คำอธิบายสั้น ๆ (ไม่บังคับ)"
            className="h-9 px-3 rounded-lg border border-[#CED0D4] bg-white text-xs sm:col-span-2 lg:col-span-5"
          />
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {subjectResources.map((r) => (
            <div
              key={r.id}
              className="p-3.5 rounded-xl border border-[#E4E6EB] bg-white flex flex-col justify-between gap-2"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#1877F2]">{r.unit}</span>
                  <span
                    className={`text-[11px] font-semibold flex items-center gap-1 ${
                      r.type === 'youtube' ? 'text-[#E41E3F]' : 'text-[#229A48]'
                    }`}
                  >
                    {r.type === 'youtube' ? <Youtube className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                    {r.type === 'youtube' ? 'YouTube' : 'PDF'}
                  </span>
                </div>
                <div className="mt-1 text-sm font-bold text-[#050505]">{r.title}</div>
                <p className="mt-1 text-xs text-[#65676B]">{r.description}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[#F0F2F5]">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-[#1877F2] hover:underline flex items-center gap-1"
                >
                  <span>เปิดสื่อทบทวน</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => onDeleteResource(r.id)}
                  aria-label={`ลบสื่อ ${r.title}`}
                  className="p-1.5 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
