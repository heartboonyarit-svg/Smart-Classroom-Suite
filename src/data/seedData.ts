import type { ClassroomState, StudentTaskRecord } from '../types/classroom';

export const STORAGE_KEY = 'smart_classroom_suite_state_v1';

export function createSeedState(): ClassroomState {
  const subjects = [
    {
      id: 'subj-math-m3',
      code: 'ค23102',
      name: 'คณิตศาสตร์พื้นฐาน ม.3',
      classroom: 'ม.3/1',
      semester: 'ภาคเรียนที่ 2/2569',
      sheetTab: 'คณิต_ม3_1',
      workWeight: 70,
      examWeight: 30,
    },
    {
      id: 'subj-sci-m3',
      code: 'ว23102',
      name: 'วิทยาศาสตร์และเทคโนโลยี ม.3',
      classroom: 'ม.3/1',
      semester: 'ภาคเรียนที่ 2/2569',
      sheetTab: 'วิทย์_ม3_1',
      workWeight: 60,
      examWeight: 40,
    },
  ];

  const students = [
    { id: 'st-01', no: 1, studentCode: '69001', name: 'ด.ช.กิตติภพ วงศ์สุวรรณ', passcode: '12052554', bonusPoints: 45 },
    { id: 'st-02', no: 2, studentCode: '69002', name: 'ด.ญ.ณัฐธิดา รัตนไพศาล', passcode: '08092554', bonusPoints: 65 },
    { id: 'st-03', no: 3, studentCode: '69003', name: 'ด.ช.ธนภัทร ศรีประเสริฐ', passcode: '21032554', bonusPoints: 20 },
    { id: 'st-04', no: 4, studentCode: '69004', name: 'ด.ญ.ปวริศา เจริญสุข', passcode: '14112554', bonusPoints: 55 },
    { id: 'st-05', no: 5, studentCode: '69005', name: 'ด.ช.ภานุวัฒน์ บุญมี', passcode: '03072554', bonusPoints: 15 },
    { id: 'st-06', no: 6, studentCode: '69006', name: 'ด.ญ.พิมพ์ชนก แสงทอง', passcode: '19012555', bonusPoints: 70 },
    { id: 'st-07', no: 7, studentCode: '69007', name: 'ด.ช.วรเมธ แก้วมณี', passcode: '27082554', bonusPoints: 30 },
    { id: 'st-08', no: 8, studentCode: '69008', name: 'ด.ญ.ศุภิสรา พงษ์พิพัฒน์', passcode: '05062554', bonusPoints: 50 },
    { id: 'st-09', no: 9, studentCode: '69009', name: 'ด.ช.สรวิชญ์ อินทรโชติ', passcode: '16102554', bonusPoints: 10 },
    { id: 'st-10', no: 10, studentCode: '69010', name: 'ด.ญ.อภิชญา สุขสำราญ', passcode: '29042554', bonusPoints: 60 },
    { id: 'st-11', no: 11, studentCode: '69011', name: 'ด.ช.ชนาธิป ทองดี', passcode: '11022555', bonusPoints: 25 },
    { id: 'st-12', no: 12, studentCode: '69012', name: 'ด.ญ.กัญญารัตน์ มั่นคง', passcode: '22122554', bonusPoints: 40 },
  ];

  // 5 หน่วยการเรียนรู้ต่อวิชา (พร้อมวันส่งทั้งที่เลยกำหนดแล้วและกำลังจะถึง)
  const tasks = [
    // คณิตศาสตร์ ม.3 (5 หน่วย)
    { id: 't-m1', subjectId: 'subj-math-m3', title: 'ใบงานที่ 1 ระบบสมการเชิงเส้นสองตัวแปร', unit: 'หน่วยที่ 1 ระบบสมการ', dueDate: '2026-12-10', maxWork: 10, maxExam: 20 },
    { id: 't-m2', subjectId: 'subj-math-m3', title: 'แบบฝึกหัดทฤษฎีบทวงกลมและคอร์ด', unit: 'หน่วยที่ 2 วงกลม', dueDate: '2026-12-16', maxWork: 10, maxExam: 20 },
    { id: 't-m3', subjectId: 'subj-math-m3', title: 'ชิ้นงานคำนวณปริมาตรพีระมิด กรวย และทรงกลม', unit: 'หน่วยที่ 3 พีระมิดและทรงกลม', dueDate: '2026-12-23', maxWork: 15, maxExam: 20 },
    { id: 't-m4', subjectId: 'subj-math-m3', title: 'แบบทดสอบย่อยความน่าจะเป็นในชีวิตประจำวัน', unit: 'หน่วยที่ 4 ความน่าจะเป็น', dueDate: '2026-12-26', maxWork: 10, maxExam: 20 },
    { id: 't-m5', subjectId: 'subj-math-m3', title: 'ใบงานอัตราส่วนตรีโกณมิติและการประยุกต์', unit: 'หน่วยที่ 5 อัตราส่วนตรีโกณมิติ', dueDate: '2026-12-30', maxWork: 15, maxExam: 20 },
    // วิทยาศาสตร์ ม.3 (5 หน่วย)
    { id: 't-s1', subjectId: 'subj-sci-m3', title: 'ปฏิบัติการวงจรไฟฟ้าและกฎของโอห์ม', unit: 'หน่วยที่ 1 ไฟฟ้าและอิเล็กทรอนิกส์', dueDate: '2026-12-12', maxWork: 10, maxExam: 20 },
    { id: 't-s2', subjectId: 'subj-sci-m3', title: 'รายงานคลื่นกลและคลื่นแม่เหล็กไฟฟ้า', unit: 'หน่วยที่ 2 คลื่นและแสง', dueDate: '2026-12-18', maxWork: 10, maxExam: 20 },
    { id: 't-s3', subjectId: 'subj-sci-m3', title: 'แผนผังปฏิกิริยาเคมีและสมการเคมี', unit: 'หน่วยที่ 3 ปฏิกิริยาเคมี', dueDate: '2026-12-24', maxWork: 15, maxExam: 20 },
    { id: 't-s4', subjectId: 'subj-sci-m3', title: 'แบบฝึกหัดพันธุศาสตร์และการถ่ายทอดลักษณะ', unit: 'หน่วยที่ 4 พันธุศาสตร์', dueDate: '2026-12-28', maxWork: 10, maxExam: 20 },
    { id: 't-s5', subjectId: 'subj-sci-m3', title: 'โครงงานระบบนิเวศและความหลากหลายทางชีวภาพ', unit: 'หน่วยที่ 5 ระบบนิเวศ', dueDate: '2027-01-04', maxWork: 15, maxExam: 20 },
  ];

  // สร้างคะแนนสมจริง (กลุ่มเก่ง: 2, 4, 6, 8, 10 | กลุ่มปานกลาง: 1, 7, 12 | กลุ่มต้องเสริม/ค้างส่ง: 3, 5, 9, 11)
  const records: Record<string, Record<string, StudentTaskRecord>> = {};
  const studentProfiles: Record<string, { tier: 'high' | 'mid' | 'low'; seed: number }> = {
    'st-01': { tier: 'mid', seed: 1 },
    'st-02': { tier: 'high', seed: 2 },
    'st-03': { tier: 'low', seed: 3 },
    'st-04': { tier: 'high', seed: 4 },
    'st-05': { tier: 'low', seed: 5 },
    'st-06': { tier: 'high', seed: 6 },
    'st-07': { tier: 'mid', seed: 7 },
    'st-08': { tier: 'high', seed: 8 },
    'st-09': { tier: 'low', seed: 9 },
    'st-10': { tier: 'high', seed: 10 },
    'st-11': { tier: 'low', seed: 11 },
    'st-12': { tier: 'mid', seed: 12 },
  };

  tasks.forEach((task, tIdx) => {
    records[task.id] = {};
    // Make unit 2 (วงกลม) and unit 5 (ตรีโกณมิติ) noticeably harder so weakest-unit analytics are insightful
    const difficultyPenalty = task.id === 't-m2' || task.id === 't-m5' || task.id === 't-s3' ? 3 : 0;

    students.forEach((st) => {
      const p = studentProfiles[st.id];
      const mod = (p.seed + tIdx) % 4;
      if (p.tier === 'high') {
        const workScore = Math.max(task.maxWork - (mod === 0 ? 1 : 0), Math.round(task.maxWork * 0.85));
        const pre = Math.min(task.maxExam, Math.max(8, 12 + (p.seed % 3) - difficultyPenalty));
        const post = Math.min(task.maxExam, Math.max(15, 18 + (mod % 2) - Math.floor(difficultyPenalty / 2)));
        records[task.id][st.id] = {
          status: 'submitted',
          workScore,
          preScore: pre,
          postScore: post,
          updatedAt: '2026-12-18T09:15:00.000Z',
        };
      } else if (p.tier === 'mid') {
        const isLate = mod === 2;
        const workScore = Math.round(task.maxWork * (isLate ? 0.6 : 0.7));
        const pre = Math.max(5, 8 + (p.seed % 3) - difficultyPenalty);
        const post = Math.min(task.maxExam, Math.max(10, 13 + (p.seed % 2) - Math.floor(difficultyPenalty / 2)));
        records[task.id][st.id] = {
          status: isLate ? 'late' : 'submitted',
          workScore,
          preScore: pre,
          postScore: post,
          updatedAt: '2026-12-19T14:20:00.000Z',
        };
      } else {
        // low tier: some missing, some late, varied post scores (grades 0 to 1.5)
        const isMissing = tIdx >= 2 || (p.seed === 9 && tIdx >= 1) || (p.seed === 5 && tIdx === 1);
        if (isMissing) {
          records[task.id][st.id] = {
            status: 'missing',
            workScore: 0,
            preScore: Math.max(4, 6 + (p.seed % 3) - Math.floor(difficultyPenalty / 2)),
            postScore: tIdx <= 2 ? Math.max(6, 10 - Math.floor(difficultyPenalty / 2)) : null,
            updatedAt: '2026-12-19T16:00:00.000Z',
          };
        } else {
          records[task.id][st.id] = {
            status: 'late',
            workScore: Math.round(task.maxWork * (p.seed === 11 ? 0.8 : 0.6)),
            preScore: Math.max(5, 7 - Math.floor(difficultyPenalty / 2)),
            postScore: Math.max(8, (p.seed === 11 ? 13 : 11) - difficultyPenalty),
            updatedAt: '2026-12-19T16:00:00.000Z',
          };
        }
      }
    });
  });

  const resources = [
    {
      id: 'res-1',
      subjectId: 'subj-math-m3',
      unit: 'หน่วยที่ 1 ระบบสมการ',
      title: 'คลิปสรุปการแก้ระบบสมการเชิงเส้นสองตัวแปรใน 10 นาที',
      type: 'youtube' as const,
      url: 'https://www.youtube.com/results?search_query=ระบบสมการเชิงเส้นสองตัวแปร+ม.3',
      description: 'ทบทวนวิธีแทนค่าและกำจัดตัวแปรพร้อมตัวอย่างข้อสอบจริง',
    },
    {
      id: 'res-2',
      subjectId: 'subj-math-m3',
      unit: 'หน่วยที่ 2 วงกลม',
      title: 'สรุป 8 ทฤษฎีบทวงกลม ม.3 (ฉบับภาพจำง่าย)',
      type: 'youtube' as const,
      url: 'https://www.youtube.com/results?search_query=ทฤษฎีบทวงกลม+ม.3',
      description: 'เน้นมุมที่จุดศูนย์กลาง มุมในส่วนโค้ง และเส้นสัมผัสวงกลม',
    },
    {
      id: 'res-3',
      subjectId: 'subj-math-m3',
      unit: 'หน่วยที่ 2 วงกลม',
      title: 'ใบงานทบทวนซ่อมเสริม หน่วยที่ 2 วงกลม (PDF)',
      type: 'pdf' as const,
      url: 'https://proj14.ipst.ac.th/m3/m3-math-book2/',
      description: 'แบบฝึกหัดซ่อมเสริม 10 ข้อพร้อมเฉลยละเอียดสำหรับฝึกก่อนสอบซ่อม',
    },
    {
      id: 'res-4',
      subjectId: 'subj-math-m3',
      unit: 'หน่วยที่ 3 พีระมิดและทรงกลม',
      title: 'สูตรหาพื้นที่ผิวและปริมาตร พีระมิด กรวย ทรงกลม',
      type: 'youtube' as const,
      url: 'https://www.youtube.com/results?search_query=ปริมาตรพีระมิด+กรวย+ทรงกลม+ม.3',
      description: 'เทคนิคจำสูตรและโจทย์ประยุกต์ 3 มิติ',
    },
    {
      id: 'res-5',
      subjectId: 'subj-math-m3',
      unit: 'หน่วยที่ 5 อัตราส่วนตรีโกณมิติ',
      title: 'พื้นฐาน sin cos tan และการหาความสูงจากมุมเงย',
      type: 'pdf' as const,
      url: 'https://proj14.ipst.ac.th/m3/m3-math-book2/',
      description: 'ใบสรุปสูตรตรีโกณมิติ ม.3 และตารางค่ามุมพิเศษ 30° 45° 60°',
    },
    {
      id: 'res-6',
      subjectId: 'subj-sci-m3',
      unit: 'หน่วยที่ 3 ปฏิกิริยาเคมี',
      title: 'การดุลสมการเคมีและปฏิกิริยาดูด-คายความร้อน',
      type: 'youtube' as const,
      url: 'https://www.youtube.com/results?search_query=ปฏิกิริยาเคมี+ม.3',
      description: 'ทบทวนหลักการดุลสมการเคมีอย่างง่ายสำหรับสอบเก็บคะแนน',
    },
  ];

  const remedialSlots = [
    {
      id: 'slot-1',
      subjectId: 'subj-math-m3',
      topic: 'ติวซ่อมหน่วยที่ 2 วงกลม & ส่งงานค้าง',
      date: '2026-12-22',
      timeRange: '15:30 - 16:30 น.',
      room: 'ห้องคณิตศาสตร์ 302',
      maxSeats: 8,
    },
    {
      id: 'slot-2',
      subjectId: 'subj-math-m3',
      topic: 'สอบซ่อมหน่วยที่ 3 พีระมิด กรวย และทรงกลม',
      date: '2026-12-24',
      timeRange: '12:15 - 12:55 น.',
      room: 'ห้องพักครูกลุ่มสาระคณิตฯ',
      maxSeats: 6,
    },
    {
      id: 'slot-3',
      subjectId: 'subj-sci-m3',
      topic: 'ซ่อมแล็บไฟฟ้า & ปฏิกิริยาเคมี',
      date: '2026-12-25',
      timeRange: '15:30 - 16:30 น.',
      room: 'ห้องปฏิบัติการวิทย์ 2',
      maxSeats: 8,
    },
  ];

  const bookings = [
    {
      id: 'bk-1',
      subjectId: 'subj-math-m3',
      slotId: 'slot-1',
      studentId: 'st-03',
      studentName: 'ด.ช.ธนภัทร ศรีประเสริฐ',
      topic: 'ติวซ่อมหน่วยที่ 2 วงกลม & ส่งงานค้าง',
      status: 'pending' as const,
      createdAt: '2026-12-20T08:30:00.000Z',
    },
    {
      id: 'bk-2',
      subjectId: 'subj-math-m3',
      slotId: 'slot-1',
      studentId: 'st-05',
      studentName: 'ด.ช.ภานุวัฒน์ บุญมี',
      topic: 'ติวซ่อมหน่วยที่ 2 วงกลม & ส่งงานค้าง',
      status: 'approved' as const,
      createdAt: '2026-12-20T09:10:00.000Z',
    },
  ];

  const privateNotes: Record<string, string> = {
    'st-03': 'ขาดเรียนช่วงต้นเดือนเนื่องจากป่วย ควรนัดติวตัวต่อตัวเรื่องทฤษฎีบทวงกลมและติดตามใบงานที่ 3',
    'st-05': 'เข้าใจเร็วเวลาอธิบายด้วยภาพ แต่ยังส่งงานช้า แนะนำจับคู่บัดดี้กับเลขที่ 2 หรือเลขที่ 6',
    'st-09': 'แจ้งผู้ปกครองทางไลน์กลุ่มแล้วเมื่อ 18 ธ.ค. นัดส่งงานค้างวันอังคารหลังเลิกเรียน',
    'st-02': 'มีความเป็นผู้นำและช่วยอธิบายเพื่อนได้ดี เหมาะเป็นหัวหน้ากลุ่มติว Peer Tutoring',
  };

  const portfolios = [
    {
      id: 'pf-1',
      studentId: 'st-02',
      subjectId: 'subj-math-m3',
      title: 'โมเดลเรขาคณิต 3 มิติ (พีระมิดและทรงกรวย)',
      description: 'ออกแบบโครงสร้างกระดาษแข็งพร้อมตารางคำนวณพื้นที่ผิวและปริมาตรได้อย่างแม่นยำ 100%',
      url: 'https://drive.google.com',
      date: '2026-12-17',
      tag: 'ชิ้นงานดีเด่น',
    },
    {
      id: 'pf-2',
      studentId: 'st-06',
      subjectId: 'subj-math-m3',
      title: 'Mind Map สรุป 8 ทฤษฎีบทวงกลม',
      description: 'สรุปเนื้อหาครบถ้วน สีสันชัดเจน ใช้เป็นสื่อต้นแบบให้เพื่อนในห้องทบทวนก่อนสอบ',
      url: 'https://drive.google.com',
      date: '2026-12-15',
      tag: 'สรุปยอดเยี่ยม',
    },
    {
      id: 'pf-3',
      studentId: 'st-04',
      subjectId: 'subj-math-m3',
      title: 'โครงงานความน่าจะเป็นกับเกมบอร์ด',
      description: 'วิเคราะห์โอกาสการออกแต้มลูกเต๋าและนำเสนอแผนภาพต้นไม้ได้ชัดเจน',
      url: 'https://drive.google.com',
      date: '2026-12-19',
      tag: 'ความคิดสร้างสรรค์',
    },
  ];

  const rewards = [
    { id: 'rw-1', title: 'บัตรขยายเวลาส่งงาน +1 วัน', description: 'ใช้สิทธิ์ส่งใบงานช้าได้ 1 วันโดยไม่ถูกหักคะแนน', costPoints: 20, category: 'สิทธิ์การส่งงาน' },
    { id: 'rw-2', title: 'คะแนนจิตพิสัยพิเศษ +1 คะแนน', description: 'เพิ่มคะแนนเสริมพิเศษในช่องคะแนนเก็บ (สูงสุด 2 ครั้ง/เทอม)', costPoints: 35, category: 'คะแนนเสริม' },
    { id: 'rw-3', title: 'สิทธิ์เลือกที่นั่งพิเศษ 1 สัปดาห์', description: 'เลือกที่นั่งในคาบเรียนได้ตามต้องการตลอดสัปดาห์', costPoints: 25, category: 'กิจกรรมห้องเรียน' },
    { id: 'rw-4', title: 'บัตรคำใบ้ระหว่างทำแบบฝึกหัด', description: 'ขอคำแนะนำแนวคิดจากครู 1 ข้อระหว่างทำแบบฝึกหัดในห้อง', costPoints: 15, category: 'ตัวช่วยการเรียน' },
  ];

  const redemptions = [
    {
      id: 'rd-1',
      studentId: 'st-06',
      studentName: 'ด.ญ.พิมพ์ชนก แสงทอง',
      rewardId: 'rw-3',
      rewardTitle: 'สิทธิ์เลือกที่นั่งพิเศษ 1 สัปดาห์',
      costPoints: 25,
      status: 'approved' as const,
      createdAt: '2026-12-18T11:00:00.000Z',
    },
  ];

  const auditLogs = [
    {
      id: 'aud-1',
      timestamp: '2026-12-20T09:15:00.000Z',
      subjectId: 'subj-math-m3',
      studentId: 'st-02',
      studentName: 'ด.ญ.ณัฐธิดา รัตนไพศาล',
      taskId: 't-m2',
      taskTitle: 'แบบฝึกหัดทฤษฎีบทวงกลมและคอร์ด',
      field: 'คะแนนหลังเรียน (Post-test)',
      oldValue: '16',
      newValue: '18',
      actor: 'ครูสุพัตรา',
    },
    {
      id: 'aud-2',
      timestamp: '2026-12-20T10:05:00.000Z',
      subjectId: 'subj-math-m3',
      studentId: 'st-01',
      studentName: 'ด.ช.กิตติภพ วงศ์สุวรรณ',
      taskId: 't-m3',
      taskTitle: 'ชิ้นงานคำนวณปริมาตรพีระมิด กรวย และทรงกลม',
      field: 'สถานะการส่งงาน',
      oldValue: 'ยังไม่ส่ง',
      newValue: 'ส่งตรงเวลา',
      actor: 'ครูสุพัตรา',
    },
  ];

  return {
    activeSubjectId: 'subj-math-m3',
    subjects,
    students,
    tasks,
    records,
    resources,
    remedialSlots,
    bookings,
    privateNotes,
    portfolios,
    rewards,
    redemptions,
    auditLogs,
    syncQueue: [],
    snapshots: [],
    sheetConfig: {
      webAppUrl: '',
      teacherPin: '1234',
      lastSyncedAt: null,
      teacherName: 'ครูสุพัตรา ใจดี',
      schoolName: 'โรงเรียนสาธิตพัฒนศึกษา',
    },
  };
}
