/**
 * Smart Classroom Suite — Google Apps Script Backend (Code.gs)
 * รองรับ Multi-Subject Tabs, TEACHER_PIN ผ่าน PropertiesService,
 * AuditLog, Bookings และ Snapshots
 *
 * วิธีตั้งค่าเริ่มต้น:
 * 1. เปิด Google Sheets -> ส่วนขยาย (Extensions) -> Apps Script
 * 2. วางโค้ดนี้ลงใน Code.gs แล้วบันทึก
 * 3. รันฟังก์ชัน setupInitialPin() ครั้งแรก หรือตั้งค่า Script Property ชื่อ TEACHER_PIN
 * 4. กด "ทำให้ใช้งานได้" (Deploy) -> "การทำให้ใช้งานได้รายการใหม่" -> ประเภท: เว็บแอป (Web App)
 *    - ดำเนินการในฐานะ: ฉัน (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง: ทุกคน (Anyone)
 * 5. นำ Web App URL ไปวางในหน้า "เชื่อมต่อ Google Sheet" ของระบบ Smart Classroom Suite
 */

function setupInitialPin() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TEACHER_PIN')) {
    props.setProperty('TEACHER_PIN', '1234');
  }
  ensureSystemSheets_();
}

function getTeacherPin_() {
  var props = PropertiesService.getScriptProperties();
  return props.getProperty('TEACHER_PIN') || '1234';
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length > 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#1877F2')
        .setFontColor('#FFFFFF');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function ensureSystemSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateSheet_(ss, 'AppState', ['Key', 'UpdatedAt', 'PayloadJSON']);
  getOrCreateSheet_(ss, 'AuditLog', [
    'Timestamp', 'SubjectId', 'StudentName', 'TaskTitle', 'Field', 'OldValue', 'NewValue', 'Actor'
  ]);
  getOrCreateSheet_(ss, 'Bookings', [
    'BookingId', 'SubjectId', 'SlotId', 'StudentId', 'StudentName', 'Topic', 'Status', 'CreatedAt'
  ]);
  getOrCreateSheet_(ss, 'Snapshots', [
    'SnapshotId', 'Label', 'CreatedAt', 'SizeBytes', 'PayloadJSON'
  ]);
  return ss;
}

/**
 * GET Endpoint:
 * ?action=ping
 * ?action=pull
 * ?action=pull&role=student&studentId=...&passcode=...
 */
function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || 'ping';
    var ss = ensureSystemSheets_();

    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        app: 'Smart Classroom Suite',
        spreadsheetName: ss.getName(),
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'pull') {
      var stateSheet = ss.getSheetByName('AppState');
      var lastRow = stateSheet.getLastRow();
      if (lastRow < 2) {
        return jsonResponse_({ ok: true, state: null, message: 'No saved state yet' });
      }
      var raw = stateSheet.getRange(2, 3).getValue();
      var state = raw ? JSON.parse(raw) : null;

      // กรองข้อมูลลับหากเรียกจากโหมดนักเรียน
      if (state && params.role === 'student') {
        var studentId = params.studentId || '';
        var passcode = params.passcode || '';
        var validStudent = (state.students || []).filter(function (s) {
          return (String(s.id) === String(studentId) || String(s.no) === String(studentId)) &&
                 String(s.passcode) === String(passcode);
        })[0];
        if (!validStudent) {
          return jsonResponse_({ ok: false, error: 'รหัสนักเรียนหรือรหัสผ่านไม่ถูกต้อง' });
        }
        // ซ่อนโน้ตส่วนตัวครูและคะแนนรายบุคคลของเพื่อน
        state.privateNotes = {};
        state.auditLogs = [];
        state.students = [validStudent];
      }

      return jsonResponse_({
        ok: true,
        state: state,
        updatedAt: stateSheet.getRange(2, 2).getValue()
      });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

/**
 * POST Endpoint:
 * Body JSON: { action: 'pushState' | 'createSnapshot' | 'bookRemedial' | 'updatePin', pin, payload }
 */
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var action = body.action || 'pushState';
    var ss = ensureSystemSheets_();

    // นักเรียนจองคิวซ่อมได้โดยไม่ต้องใช้ Teacher PIN
    if (action === 'bookRemedial') {
      var b = body.payload || {};
      var bookingsSheet = ss.getSheetByName('Bookings');
      bookingsSheet.appendRow([
        b.id || Utilities.getUuid(),
        b.subjectId || '',
        b.slotId || '',
        b.studentId || '',
        b.studentName || '',
        b.topic || '',
        b.status || 'pending',
        new Date().toISOString()
      ]);
      return jsonResponse_({ ok: true, message: 'บันทึกการจองคิวสอบซ่อมสำเร็จ' });
    }

    // ตรวจสอบ Teacher PIN สำหรับคำสั่งผู้ดูแลระบบ
    var expectedPin = getTeacherPin_();
    if (String(body.pin || '') !== String(expectedPin)) {
      return jsonResponse_({ ok: false, error: 'รหัสผ่านครู (TEACHER_PIN) ไม่ถูกต้อง' });
    }

    if (action === 'updatePin') {
      var newPin = String((body.payload && body.payload.newPin) || '').trim();
      if (newPin.length < 4) {
        return jsonResponse_({ ok: false, error: 'PIN ต้องมีอย่างน้อย 4 หลัก' });
      }
      PropertiesService.getScriptProperties().setProperty('TEACHER_PIN', newPin);
      return jsonResponse_({ ok: true, message: 'อัปเดต TEACHER_PIN สำเร็จ' });
    }

    if (action === 'pushState') {
      var state = body.payload;
      var now = new Date().toISOString();
      var stateSheet = ss.getSheetByName('AppState');
      stateSheet.getRange(2, 1, 1, 3).setValues([['PRIMARY_STATE', now, JSON.stringify(state)]]);

      // อัปเดตแท็บแยกตามรายวิชา (Multi-Subject Tabs)
      var subjects = state.subjects || [];
      var students = state.students || [];
      subjects.forEach(function (subj) {
        var tabName = (subj.sheetTab || subj.name || 'Subject').substring(0, 90);
        var tasks = (state.tasks || []).filter(function (t) { return t.subjectId === subj.id; });
        var headers = ['รหัสงาน', 'ชื่องาน/สอบ', 'หน่วยการเรียนรู้', 'กำหนดส่ง', 'เต็มงาน', 'เต็มสอบ'];
        students.forEach(function (st) {
          headers.push('เลขที่ ' + st.no + ' ' + st.name);
        });
        var subjSheet = getOrCreateSheet_(ss, tabName, headers);
        subjSheet.clearContents();
        var rows = [headers];
        tasks.forEach(function (task) {
          var row = [task.id, task.title, task.unit, task.dueDate, task.maxWork, task.maxExam];
          students.forEach(function (st) {
            var rec = (state.records && state.records[task.id] && state.records[task.id][st.id]) || {};
            var summary = (rec.status || 'missing') + ' | งาน:' + (rec.workScore != null ? rec.workScore : '-') +
              ' | ก่อน:' + (rec.preScore != null ? rec.preScore : '-') +
              ' | หลัง:' + (rec.postScore != null ? rec.postScore : '-');
            row.push(summary);
          });
          rows.push(row);
        });
        subjSheet.getRange(1, 1, rows.length, headers.length).setValues(rows);
        subjSheet.getRange(1, 1, 1, headers.length)
          .setFontWeight('bold')
          .setBackground('#1877F2')
          .setFontColor('#FFFFFF');
        subjSheet.setFrozenRows(1);
        subjSheet.setFrozenColumns(2);
      });

      // บันทึก AuditLog ล่าสุด
      if (state.auditLogs && state.auditLogs.length > 0) {
        var auditSheet = ss.getSheetByName('AuditLog');
        auditSheet.clearContents();
        var auditRows = [['Timestamp', 'SubjectId', 'StudentName', 'TaskTitle', 'Field', 'OldValue', 'NewValue', 'Actor']];
        state.auditLogs.slice(0, 500).forEach(function (log) {
          auditRows.push([
            log.timestamp, log.subjectId, log.studentName, log.taskTitle,
            log.field, String(log.oldValue), String(log.newValue), log.actor
          ]);
        });
        auditSheet.getRange(1, 1, auditRows.length, 8).setValues(auditRows);
      }

      // บันทึก Bookings ล่าสุด
      if (state.bookings && state.bookings.length > 0) {
        var bSheet = ss.getSheetByName('Bookings');
        bSheet.clearContents();
        var bRows = [['BookingId', 'SubjectId', 'SlotId', 'StudentId', 'StudentName', 'Topic', 'Status', 'CreatedAt']];
        state.bookings.forEach(function (bk) {
          bRows.push([
            bk.id, bk.subjectId, bk.slotId, bk.studentId, bk.studentName, bk.topic, bk.status, bk.createdAt
          ]);
        });
        bSheet.getRange(1, 1, bRows.length, 8).setValues(bRows);
      }

      return jsonResponse_({
        ok: true,
        syncedAt: now,
        subjectsSynced: subjects.length
      });
    }

    if (action === 'createSnapshot') {
      var snap = body.payload || {};
      var snapJson = JSON.stringify(snap.state || {});
      var snapSheet = ss.getSheetByName('Snapshots');
      snapSheet.appendRow([
        snap.id || Utilities.getUuid(),
        snap.label || 'Manual Snapshot',
        new Date().toISOString(),
        snapJson.length,
        snapJson
      ]);
      return jsonResponse_({ ok: true, message: 'สร้าง Snapshot บน Google Sheet สำเร็จ' });
    }

    return jsonResponse_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}
