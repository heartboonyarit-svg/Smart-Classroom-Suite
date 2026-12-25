import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookPlus,
  ClipboardCheck,
  Database,
  FileSpreadsheet,
  LayoutDashboard,
  Layers,
  Mic,
  MonitorPlay,
  Sheet,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import type { Subject, TeacherTab } from '../types/classroom';
import { usePWAInstall } from '../hooks/usePWA';

interface LeftSidebarProps {
  activeTab: TeacherTab;
  onSelectTab: (tab: TeacherTab) => void;
  teacherName: string;
  schoolName: string;
  activeSubject: Subject;
  urgentStudentCount: number;
  onOpenBulkAdd: () => void;
  onOpenVoice: () => void;
  onOpenProjector: () => void;
  onExportPorPor5: () => void;
  onOpenAddSubject: () => void;
  onOpenCrudModal: () => void;
}

const MENU_ITEMS: { id: TeacherTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'ภาพรวมห้องเรียน', icon: LayoutDashboard },
  { id: 'matrix', label: 'เช็คงาน & คะแนนสอบ', icon: ClipboardCheck },
  { id: 'analytics', label: 'วิเคราะห์รายบุคคล', icon: BarChart3 },
  { id: 'remedial', label: 'เช็คคนขาด / ซ่อมเสริม', icon: UserCheck },
  { id: 'rewards', label: 'โบนัส & เกียรติบัตร', icon: Award },
  { id: 'sheets', label: 'เชื่อมต่อ Google Sheet', icon: Sheet },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTab,
  onSelectTab,
  teacherName,
  schoolName,
  activeSubject,
  urgentStudentCount,
  onOpenBulkAdd,
  onOpenVoice,
  onOpenProjector,
  onExportPorPor5,
  onOpenAddSubject,
  onOpenCrudModal,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <aside className="no-print hidden xl:flex flex-col w-[268px] shrink-0 sticky top-16 self-start max-h-[calc(100vh-72px)] overflow-y-auto fb-scroll pr-2 pb-6">
      {/* Teacher Profile Card */}
      <div className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-[#E4E6EB]/70 transition-colors mb-2">
        <div className="w-10 h-10 rounded-full overflow-hidden bg-[#E7F3FF] border border-[#D8DADF] shrink-0">
          <img
            src="/src/assets/images/avatar_teacher_profile_1797845795605.jpg"
            alt={teacherName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-[#050505] truncate">{teacherName}</div>
          <div className="text-xs text-[#65676B] truncate">
            {schoolName} · {activeSubject.classroom}
          </div>
        </div>
      </div>

      {/* Main 6 Navigation Tabs */}
      <nav aria-label="แถบเมนูด้านซ้าย" className="space-y-0.5">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#E7F3FF] text-[#1877F2] font-semibold'
                  : 'text-[#050505] hover:bg-[#E4E6EB]/70'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-[#1877F2] text-white' : 'bg-[#E4E6EB] text-[#050505]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'remedial' && urgentStudentCount > 0 && (
                <span className="text-xs font-bold text-[#E41E3F] tabular-nums">
                  {urgentStudentCount} คน
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="my-3 border-t border-[#CED0D4]" />

      {/* Quick Shortcuts Section */}
      <div className="px-3 mb-1.5 text-xs font-semibold text-[#65676B]">
        ทางลัดใช้งานด่วน
      </div>
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={onOpenBulkAdd}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#050505] hover:bg-[#E4E6EB]/70 transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#E7F3FF] text-[#1877F2] flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4" />
          </span>
          <span className="truncate">เพิ่มงานหลายรายการ 300+</span>
        </button>

        <button
          type="button"
          onClick={onOpenVoice}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#050505] hover:bg-[#E4E6EB]/70 transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#FEECEF] text-[#E41E3F] flex items-center justify-center shrink-0">
            <Mic className="w-4 h-4" />
          </span>
          <span className="truncate">กรอกคะแนนด้วยเสียง</span>
        </button>

        <button
          type="button"
          onClick={onOpenProjector}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#050505] hover:bg-[#E4E6EB]/70 transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#FEF5E6] text-[#C97A00] flex items-center justify-center shrink-0">
            <MonitorPlay className="w-4 h-4" />
          </span>
          <span className="truncate">ฉายจอหน้าห้อง Projector</span>
        </button>

        <button
          type="button"
          onClick={onExportPorPor5}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#050505] hover:bg-[#E4E6EB]/70 transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#E8F7EE] text-[#229A48] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" />
          </span>
          <span className="truncate">ส่งออก ปพ.5 .xlsx</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddSubject}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#050505] hover:bg-[#E4E6EB]/70 transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#E4E6EB] text-[#050505] flex items-center justify-center shrink-0">
            <BookPlus className="w-4 h-4" />
          </span>
          <span className="truncate">เพิ่มวิชาใหม่</span>
        </button>

        <button
          type="button"
          onClick={onOpenCrudModal}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#050505] hover:bg-[#E4E6EB]/70 transition-colors cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#E4E6EB] text-[#050505] flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" />
          </span>
          <span className="truncate">จัดการข้อมูล นักเรียน/งาน</span>
        </button>

        {!isInstalled && (isInstallable || isIOS) && (
          <button
            type="button"
            onClick={() => (isInstallable ? install() : setShowIOSGuide(true))}
            className="w-full mt-2 flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold text-white bg-[#1877F2] hover:bg-[#166FE5] transition-colors cursor-pointer"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span className="truncate">ติดตั้งแอปบนเครื่อง (PWA)</span>
          </button>
        )}
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h3 className="text-base font-bold text-[#050505]">ติดตั้งบน iPhone / iPad</h3>
            <p className="mt-2 text-sm text-[#65676B] leading-relaxed">
              1. แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบด้านล่างของ Safari
              <br />
              2. เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full py-2 rounded-lg bg-[#1877F2] text-white text-sm font-semibold cursor-pointer"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </aside>
  );
};
