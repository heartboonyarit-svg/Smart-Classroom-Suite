import React, { useRef, useState } from 'react';
import {
  Check,
  CloudDownload,
  CloudUpload,
  Copy,
  Database,
  Download,
  FileCode2,
  HardDrive,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ClassroomState, SheetConfig } from '../types/classroom';
import codeGsSource from '../../backend/Code.gs?raw';

interface SheetsTabProps {
  state: ClassroomState;
  isOnline: boolean;
  isSyncing: boolean;
  onSaveConfig: (cfg: Partial<SheetConfig>) => void;
  onTestConnection: () => void;
  onPushSync: () => void;
  onPullSync: () => void;
  onCreateSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshotId: string) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onExportJson: () => void;
  onImportJson: (raw: string) => void;
  onResetDemoData: () => void;
  onOpenCrudModal: () => void;
}

export const SheetsTab: React.FC<SheetsTabProps> = ({
  state,
  isOnline,
  isSyncing,
  onSaveConfig,
  onTestConnection,
  onPushSync,
  onPullSync,
  onCreateSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
  onExportJson,
  onImportJson,
  onResetDemoData,
  onOpenCrudModal,
}) => {
  const [webAppUrl, setWebAppUrl] = useState(state.sheetConfig.webAppUrl);
  const [teacherPin, setTeacherPin] = useState(state.sheetConfig.teacherPin);
  const [teacherName, setTeacherName] = useState(state.sheetConfig.teacherName);
  const [schoolName, setSchoolName] = useState(state.sheetConfig.schoolName);
  const [snapLabel, setSnapLabel] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      webAppUrl: webAppUrl.trim(),
      teacherPin: teacherPin.trim() || '1234',
      teacherName: teacherName.trim() || 'ครูผู้สอน',
      schoolName: schoolName.trim() || 'โรงเรียน',
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(codeGsSource);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownloadCodeGs = () => {
    const blob = new Blob([codeGsSource], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Google Sheets Web App Config */}
      <section className="fb-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E6EB]">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#050505]">
              เชื่อมต่อ Google Sheets (ผ่าน Google Apps Script)
            </h1>
            <p className="text-xs text-[#65676B]">
              รองรับ Multi-Subject Tabs, ตรวจสิทธิ์ด้วย TEACHER_PIN, บันทึก AuditLog, Bookings และ Snapshots อัตโนมัติ
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCrudModal}
              className="h-9 px-3 rounded-lg bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>ศูนย์จัดการข้อมูล CRUD</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#050505] mb-1">
              Google Apps Script Web App URL (ลงท้ายด้วย /exec)
            </label>
            <input
              type="url"
              value={webAppUrl}
              onChange={(e) => setWebAppUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#050505] mb-1">
              Teacher PIN (ใช้ยืนยันซิงค์และกลับจากโหมดนักเรียน)
            </label>
            <input
              type="password"
              value={teacherPin}
              onChange={(e) => setTeacherPin(e.target.value)}
              placeholder="ค่าเริ่มต้น 1234"
              className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm font-mono-num"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#050505] mb-1">
              ชื่อครูผู้สอน (แสดงบนเกียรติบัตรและ ปพ.5)
            </label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#050505] mb-1">
              ชื่อสถานศึกษา
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#CED0D4] text-sm"
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>บันทึกการตั้งค่า</span>
            </button>
            <button
              type="button"
              onClick={onTestConnection}
              disabled={isSyncing}
              className="h-9 px-3.5 rounded-lg bg-[#E7F3FF] hover:bg-[#D8EBFF] text-[#1877F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ทดสอบการเชื่อมต่อ</span>
            </button>
            <button
              type="button"
              onClick={onPushSync}
              disabled={isSyncing || !isOnline}
              className="h-9 px-3.5 rounded-lg bg-[#229A48] hover:bg-[#1C823C] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CloudUpload className="w-3.5 h-3.5" />}
              <span>ส่งข้อมูลขึ้น Sheet (Push)</span>
            </button>
            <button
              type="button"
              onClick={onPullSync}
              disabled={isSyncing || !isOnline}
              className="h-9 px-3.5 rounded-lg bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <CloudDownload className="w-3.5 h-3.5" />
              <span>ดึงข้อมูลจาก Sheet (Pull)</span>
            </button>
          </div>
        </form>

        {/* Sync Queue Status */}
        <div className="p-3.5 rounded-xl bg-[#F7F8FA] border border-[#E4E6EB] text-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-semibold text-[#050505]">
              สถานะเครือข่าย: {isOnline ? 'ออนไลน์พร้อมซิงค์' : 'ออฟไลน์ (กำลังเก็บคิวในเครื่อง)'}
            </span>
            <span className="text-[#65676B] ml-3">
              ซิงค์ล่าสุด:{' '}
              {state.sheetConfig.lastSyncedAt
                ? new Date(state.sheetConfig.lastSyncedAt).toLocaleString('th-TH')
                : 'ยังไม่เคยซิงค์ขึ้น Cloud'}
            </span>
          </div>
          <span className="font-mono-num font-bold text-[#1877F2]">
            คิวรอซิงค์: {state.syncQueue.length} รายการ
          </span>
        </div>
      </section>

      {/* Code.gs Script Section */}
      <section className="fb-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
              <FileCode2 className="w-4 h-4 text-[#1877F2]" />
              <span>สคริปต์ฝั่งเซิร์ฟเวอร์ Google Apps Script (backend/Code.gs)</span>
            </h2>
            <p className="text-xs text-[#65676B]">
              คัดลอกไปวางใน Google Sheets → ส่วนขยาย → Apps Script แล้ว Deploy เป็น Web App (สิทธิ์: ทุกคน)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="h-9 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'คัดลอกแล้ว' : 'คัดลอก Code.gs'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadCodeGs}
              className="h-9 px-3 rounded-lg bg-[#E4E6EB] hover:bg-[#D8DADF] text-[#050505] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ดาวน์โหลด .gs</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCode((v) => !v)}
              className="h-9 px-3 rounded-lg border border-[#CED0D4] text-xs font-semibold text-[#050505] cursor-pointer"
            >
              {showCode ? 'ซ่อนโค้ด' : 'ดูโค้ดเต็ม'}
            </button>
          </div>
        </div>

        <ol className="text-xs text-[#65676B] list-decimal pl-5 space-y-1">
          <li>สร้างไฟล์ Google Sheets ใหม่ แล้วไปที่เมนู <strong>ส่วนขยาย (Extensions) → Apps Script</strong></li>
          <li>ลบโค้ดเดิมออกแล้ววางโค้ด <code>Code.gs</code> จากปุ่มคัดลอกด้านบน จากนั้นกดบันทึก</li>
          <li>รันฟังก์ชัน <code>setupInitialPin</code> หนึ่งครั้งเพื่อกำหนดรหัสผ่านเริ่มต้น (1234) และสร้างแท็บระบบ</li>
          <li>กด <strong>ทำให้ใช้งานได้ (Deploy) → การทำให้ใช้งานได้รายการใหม่ → เว็บแอป</strong> เลือก <em>ดำเนินการในฐานะ: ฉัน</em> และ <em>ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน</em></li>
          <li>นำ URL ที่ได้มาวางในช่องด้านบน แล้วกด <strong>ทดสอบการเชื่อมต่อ</strong></li>
        </ol>

        {showCode && (
          <pre className="p-3.5 rounded-xl bg-[#1C1E21] text-[#E4E6EB] text-[11px] font-mono-num overflow-x-auto max-h-80 fb-scroll">
            {codeGsSource}
          </pre>
        )}
      </section>

      {/* Feature #20: Snapshot Backup & Restore */}
      <section className="fb-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#050505] flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-[#1877F2]" />
              <span>สำรองและกู้คืนข้อมูลทั้งระบบ (Snapshot Backup &amp; Restore)</span>
            </h2>
            <p className="text-xs text-[#65676B]">
              สร้างจุดสำรองข้อมูลในเครื่อง หรือส่งออกเป็นไฟล์ JSON เพื่อเก็บไว้สำรองข้ามอุปกรณ์
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportJson}
              className="h-9 px-3 rounded-lg bg-[#E7F3FF] text-[#1877F2] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ส่งออกไฟล์ JSON</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3 rounded-lg bg-[#E4E6EB] text-[#050505] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>นำเข้าไฟล์ JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={onResetDemoData}
              className="h-9 px-3 rounded-lg bg-[#FEECEF] text-[#E41E3F] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>รีเซ็ตข้อมูลตัวอย่าง</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={snapLabel}
            onChange={(e) => setSnapLabel(e.target.value)}
            placeholder="ตั้งชื่อจุดสำรองข้อมูล เช่น ก่อนสอบกลางภาค..."
            className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-[#CED0D4] text-xs"
          />
          <button
            type="button"
            onClick={() => {
              onCreateSnapshot(snapLabel.trim() || `สำรองข้อมูล ${new Date().toLocaleTimeString('th-TH')}`);
              setSnapLabel('');
            }}
            className="h-9 px-4 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-xs font-semibold cursor-pointer"
          >
            + สร้าง Snapshot ทันที
          </button>
        </div>

        {state.snapshots.length === 0 ? (
          <div className="p-4 rounded-xl bg-[#F7F8FA] text-xs text-[#65676B] text-center">
            ยังไม่มี Snapshot ในเครื่อง — กดปุ่ม &quot;สร้าง Snapshot ทันที&quot; เพื่อบันทึกจุดสำรองแรก
          </div>
        ) : (
          <div className="space-y-2">
            {state.snapshots.map((snap) => (
              <div
                key={snap.id}
                className="p-3 rounded-xl border border-[#E4E6EB] bg-white flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-[#050505]">{snap.label}</div>
                  <div className="text-[#65676B] font-mono-num">
                    {new Date(snap.createdAt).toLocaleString('th-TH')} · {(snap.sizeBytes / 1024).toFixed(1)} KB
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRestoreSnapshot(snap.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#E7F3FF] text-[#1877F2] font-semibold cursor-pointer"
                  >
                    กู้คืนจุดนี้
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    aria-label={`ลบ Snapshot ${snap.label}`}
                    className="p-1.5 rounded-lg text-[#E41E3F] hover:bg-[#FEECEF] cursor-pointer"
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
  );
};
