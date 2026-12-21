/**
 * Jembatan Simpul ke Google Calendar Coach.
 * Pasang di Google Apps Script (script.google.com, proyek baru), lalu Deploy sebagai Web app.
 * Langkah lengkap: panduan di thread Simpul. Hanya mengelola acara "121 · Nama" yang dibuat Simpul.
 */

// Ganti dengan kata sandi bebas. Isi sama persis di Simpul: Pengaturan, Google Calendar.
const TOKEN = 'GANTI-DENGAN-KATA-SANDI-ANDA';

/** Jalankan sekali dari editor (tombol Run) untuk memberi izin ke Calendar. */
function izinkan() {
  CalendarApp.getDefaultCalendar().getName();
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Tes sambungan dari Simpul.
function doGet(e) {
  if ((e.parameter.token || '') !== TOKEN) return out({ ok: false, error: 'token' });
  return out({ ok: true, kalender: CalendarApp.getDefaultCalendar().getName() });
}

// Buat, ubah, atau hapus acara. Isi: { token, eventId, nama, mulai (ISO), menit, tempat, agenda, hapus }
function doPost(e) {
  let r;
  try { r = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'isi' }); }
  if (r.token !== TOKEN) return out({ ok: false, error: 'token' });
  const cal = CalendarApp.getDefaultCalendar();
  let ev = null;
  if (r.eventId) { try { ev = cal.getEventById(r.eventId); } catch (x) { ev = null; } }

  if (r.hapus) {
    if (ev) { try { ev.deleteEvent(); } catch (x) {} }
    return out({ ok: true, eventId: '' });
  }
  const start = new Date(r.mulai);
  const end = new Date(start.getTime() + (Number(r.menit) || 60) * 60000);
  const judul = '121 · ' + r.nama;
  const desc = (r.agenda ? 'Agenda:\n' + r.agenda + '\n\n' : '') + 'Dibuat dari Simpul';
  if (ev) {
    ev.setTitle(judul).setTime(start, end).setLocation(r.tempat || '').setDescription(desc);
  } else {
    ev = cal.createEvent(judul, start, end, { location: r.tempat || '', description: desc });
    ev.addPopupReminder(60);
  }
  return out({ ok: true, eventId: ev.getId() });
}
