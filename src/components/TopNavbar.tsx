import React from 'react';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  Cloud,
  CloudOff,
  Download,
  GraduationCap,
  LayoutDashboard,
  Link2,
  RefreshCw,
  Search,
  Sheet,
  UserCheck,
  UserPlus,
  Users,
  WifiOff,
} from 'lucide-react';
import type { Subject, TeacherTab } from '../types/classroom';

interface TopNavbarProps {
  activeTab: TeacherTab;
  onSelectTab: (tab: TeacherTab) => void;
  subjects: Subject[];
  activeSubjectId: string;
  onChangeSubject: (subjectId: string) => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  urgentStudentCount: number;
  pendingSyncCount: number;
  isOnline: boolean;
  isSyncing: boolean;
  onSyncSheet: () => void;
  onEnterStudentMode: () => void;
  onCopyStudentLink: () => void;
  onOpenAddStudent: () => void;
  onExportCsv: () => void;
}

const NAV_TABS: { id: TeacherTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'ภาพรวมห้องเรียน', shortLabel: 'ภาพรวม', icon: LayoutDashboard },
  { id: 'matrix', label: 'เช็คงาน & คะแนนสอบ', shortLabel: 'เช็คงาน', icon: ClipboardCheck },
  { id: 'analytics', label: 'วิเคราะห์รายบุคคล', shortLabel: 'วิเคราะห์', icon: BarChart3 },
  { id: 'remedial', label: 'เช็คคนขาด / ซ่อมเสริม', shortLabel: 'ซ่อมเสริม', icon: UserCheck },
  { id: 'rewards', label: 'โบนัส & เกียรติบัตร', shortLabel: 'รางวัล', icon: Award },
  { id: 'sheets', label: 'เชื่อมต่อ Google Sheet', shortLabel: 'Sheet', icon: Sheet },
];

export const TopNavbar: React.FC<TopNavbarProps> = ({
  activeTab,
  onSelectTab,
  subjects,
  activeSubjectId,
  onChangeSubject,
  globalSearch,
  onGlobalSearchChange,
  urgentStudentCount,
  pendingSyncCount,
  isOnline,
  isSyncing,
  onSyncSheet,
  onEnterStudentMode,
  onCopyStudentLink,
  onOpenAddStudent,
  onExportCsv,
}) => {
  const [mobileSearchOpen, setMobileSearchOpen] = React.useState(false);

  return (
    <>
      <header className="no-print sticky top-0 z-40 h-14 bg-white border-b border-[#E4E6EB] shadow-[0_1px_2px_rgba(0,0,0,0.08)]">
        <div className="h-full max-w-[1600px] mx-auto px-3 lg:px-4 flex items-center justify-between gap-2 lg:gap-4">
          {/* Zone 1 (Left): Brand circle + Capsule Search + Multi-Subject Selector */}
          <div className="flex items-center gap-2 min-w-0 shrink">
            <button
              type="button"
              onClick={() => onSelectTab('overview')}
              aria-label="Smart Classroom Suite หน้าแรก"
              className="w-10 h-10 rounded-full bg-[#1877F2] hover:bg-[#166FE5] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <GraduationCap className="w-5 h-5" />
            </button>

            <div className="relative hidden sm:block w-44 md:w-52 lg:w-56">
              <Search className="w-4 h-4 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="ค้นหานักเรียน หรือ งาน..."
                aria-label="ค้นหานักเรียน หรือ งาน"
                className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F0F2F5] text-sm text-[#050505] placeholder-[#65676B] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
              />
            </div>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="เปิดช่องค้นหา"
              className="sm:hidden w-9 h-9 rounded-full bg-[#F0F2F5] text-[#65676B] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <select
              value={activeSubjectId}
              onChange={(e) => onChangeSubject(e.target.value)}
              aria-label="เลือกรายวิชา"
              className="h-9 max-w-[138px] sm:max-w-[175px] md:max-w-[205px] px-2.5 sm:px-3 rounded-full bg-[#E7F3FF] text-[#1877F2] text-xs md:text-sm font-semibold border border-[#1877F2]/20 focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30 truncate cursor-pointer"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id} className="text-[#050505] bg-white">
                  {s.code} {s.name} ({s.classroom})
                </option>
              ))}
            </select>
          </div>

          {/* Zone 2 (Center): 6 Icon Tabs with active bottom blue bar */}
          <nav
            aria-label="เมนูหลักครูผู้สอน"
            className="hidden md:flex items-center h-full gap-1 shrink-0"
          >
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const showAlert = tab.id === 'remedial' && urgentStudentCount > 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  title={tab.label}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative h-full px-3 lg:px-4 xl:px-5 flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#1877F2]'
                      : 'text-[#65676B] hover:bg-[#F0F2F5] rounded-lg my-1 h-11'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {showAlert && (
                    <span
                      aria-label={`ต้องติดตาม ${urgentStudentCount} คน`}
                      className="absolute top-2 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                    >
                      {urgentStudentCount}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-1 right-1 h-[3px] rounded-t-full bg-[#1877F2]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3 (Right): Student Mode + Circular Utility Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onEnterStudentMode}
              className="h-9 px-2.5 sm:px-3 rounded-full bg-[#E7F3FF] hover:bg-[#D8EBFF] text-[#1877F2] text-xs md:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">โหมดนักเรียน</span>
            </button>

            <button
              type="button"
              onClick={onCopyStudentLink}
              title="คัดลอกลิงก์นักเรียน (?role=student)"
              aria-label="คัดลอกลิงก์นักเรียน"
              className="w-9 h-9 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Link2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onSyncSheet}
              disabled={isSyncing}
              title={isOnline ? 'ซิงค์ข้อมูลกับ Google Sheet' : 'ออฟไลน์ — รอซิงค์เมื่อออนไลน์'}
              aria-label="ซิงค์ข้อมูลกับ Google Sheet"
              className="relative w-9 h-9 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isSyncing ? (
                <RefreshCw className="w-4 h-4 animate-spin text-[#1877F2]" />
              ) : isOnline ? (
                <Cloud className="w-4 h-4 text-[#1877F2]" />
              ) : (
                <CloudOff className="w-4 h-4 text-[#C97A00]" />
              )}
              {pendingSyncCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E41E3F] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {pendingSyncCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAddStudent}
              title="เพิ่มนักเรียน"
              aria-label="เพิ่มนักเรียน"
              className="hidden sm:flex w-9 h-9 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              title="ส่งออก CSV"
              aria-label="ส่งออก CSV"
              className="hidden sm:flex w-9 h-9 rounded-full bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Expandable Search Drawer */}
      {mobileSearchOpen && (
        <div className="no-print sm:hidden bg-white border-b border-[#E4E6EB] px-3 py-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#65676B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              autoFocus
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              placeholder="ค้นหานักเรียน หรือ งาน..."
              aria-label="ค้นหานักเรียนหรือรายการงานบนมือถือ"
              className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F0F2F5] text-sm text-[#050505] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/30"
            />
          </div>
        </div>
      )}

      {/* Offline Status Banner (Only shown when offline) */}
      {!isOnline && (
        <div
          role="status"
          className="no-print bg-[#FEF5E6] border-b border-[#F2C97D] text-[#8A5300] px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            โหมดออฟไลน์ — ข้อมูลถูกบันทึกในเครื่องอัตโนมัติ (คิวรอซิงค์ Google Sheet: {pendingSyncCount} รายการ)
          </span>
        </div>
      )}

      {/* Mobile Sticky Bottom Tab Bar (Compact 52px so header+bottom stays well within 15% of 844px) */}
      <nav
        aria-label="เมนูนำทางมือถือ"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 h-[52px] bg-white border-t border-[#E4E6EB] shadow-[0_-1px_3px_rgba(0,0,0,0.06)] grid grid-cols-6"
      >
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const showAlert = tab.id === 'remedial' && urgentStudentCount > 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-[#1877F2]' : 'text-[#65676B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">{tab.shortLabel}</span>
              {showAlert && (
                <span className="absolute top-1 right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#E41E3F] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {urgentStudentCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
};
