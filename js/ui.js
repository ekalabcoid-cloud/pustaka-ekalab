/* ui.js — ikon, dialog, format, dan pembuat Excel. Tanpa pustaka luar. */
function h(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
var IKON = {
  baca: '<path d="M12 6.500C10 5 7 4.500 3 4.500v13.500c4 0 7 .5 9 2 2-1.500 5-2 9-2V4.500c-4 0-7 .5-9 2zM12 6.500V20"/>',
  aset: '<rect x="3.500" y="4.500" width="17" height="15" rx="2"/><circle cx="9" cy="9.500" r="1.700"/><path d="m4 17 5-4.500 3.500 3 3.500-3.500 4.500 4.500"/>', usulan: '<path d="M4 13v6h16v-6M12 15V4M7.500 8.500 12 4l4.500 4.500"/>', bintang: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
  matahari: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>', bulan: '<path d="M20 14.500A8.300 8.300 0 0 1 9.500 4 8.300 8.300 0 1 0 20 14.500z"/>',
  lapor: '<path d="M5 21V4M5 4.500h13l-2.500 4.500 2.500 4.500H5"/>', beranda: '<path d="M3 11 12 4l9 7v9H3z"/><path d="M9 20v-6h6v6"/>', pustaka: '<path d="M4 5v14M8 5v14M12 5v14"/><path d="m15.5 5.6 4.9 13"/>', legalitas: '<path d="M12 3 5 6v5c0 4.6 3 8 7 10 4-2 7-5.400 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  pengguna: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6"/><path d="M16 4.800a3.500 3.500 0 0 1 0 6.400M18.500 14.800c1.800.9 2.800 2.600 3 5.200"/>', log: '<path d="M4 6h16M4 12h16M4 18h9"/>',
  atur: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.500"/><circle cx="8" cy="17" r="2.500"/>', akun: '<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.6-4.600 3.400-7 7.500-7s6.900 2.400 7.500 7"/>', cari: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 5 5"/>',
  cek: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', ubah: '<path d="M4 9h13l-3.500-3.500M20 15H7l3.500 3.500"/>', larang: '<circle cx="12" cy="12" r="8.500"/><path d="m6 6 12 12"/>', tanya: '<path d="M9 9a3 3 0 1 1 4 2.800c-.7.3-1 .8-1 1.700v.5M12 17.500v.1"/><circle cx="12" cy="12" r="9.200"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>', unduh: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M4 20h16"/>', cetak: '<path d="M7 9V4h10v5M7 17H4V9h16v8h-3"/><path d="M7 14h10v6H7z"/>', edit: '<path d="m4 20 1-4L16 5l3 3L8 19z"/>', arsip: '<path d="M4 8h16v12H4zM3 4h18v4H3zM10 12h4"/>',
  tutup: '<path d="m6 6 12 12M18 6 6 18"/>', saring: '<path d="M4 6h16M7 12h10M10 18h4"/>', luar: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>', kunci: '<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', kembali: '<path d="m14 6-6 6 6 6"/>',
  awas: '<path d="M12 4 2.500 20h19z"/><path d="M12 10v4.500M12 17.300v.1"/>', berkas: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>', keluar: '<path d="M14 4H5v16h9M10 12h11M17.500 8.500 21 12l-3.500 3.500"/>', relasi: '<circle cx="6" cy="6" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M8.500 6H15a3 3 0 0 1 3 3v6.500"/>', kurang: '<path d="M5 12h14"/>', jam: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', segar: '<path d="M19.500 9A8 8 0 1 0 20 13M20 4v5h-5"/>'
};
function tombolTema() { var t = 'Ganti ke tampilan ' + (Tema.gelap() ? 'terang' : 'gelap'); return '<button type="button" class="ikb tm" data-tema-tombol aria-label="' + t + '" title="' + t + '">' + ik('bulan', 'ik-gelap') + ik('matahari', 'ik-terang') + '</button>'; }
function ik(n, k) { return '<svg class="ik ' + (k || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + IKON[n] + '</svg>'; }
var STATUS = { Diperbaiki: ['cek', 'st-berlaku'], 'Tidak diubah': ['larang', 'st-belum'], Disetujui: ['cek', 'st-berlaku'], Dibatalkan: ['larang', 'st-belum'], 'Berlaku': ['cek', 'st-berlaku'], 'Diubah': ['ubah', 'st-diubah'], 'Dicabut': ['larang', 'st-dicabut'], 'Belum Diverifikasi': ['tanya', 'st-belum'], Aktif: ['cek', 'st-berlaku'], Menunggu: ['jam', 'st-diubah'], Ditolak: ['larang', 'st-dicabut'], Nonaktif: ['larang', 'st-belum'] };
function status(s) { var x = STATUS[s] || STATUS['Belum Diverifikasi']; return '<span class="st ' + x[1] + '">' + ik(x[0]) + h(s) + '</span>'; }
var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tanggal(s) { var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? +m[3] + ' ' + BULAN[m[2] - 1] + ' ' + m[1] : ''; }
function waktu(s) { var d = new Date(s); if (isNaN(d)) return ''; var l = new Date(d.getTime() + 7 * 36e5).toISOString(); return tanggal(l) + ' ' + l.slice(11, 16); }
function hariIni() { var b = Data.lihat('auth.boot'); return (b && b.hari_ini) || new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); }
function sisaHari(t) { return Math.round((Date.parse(t) - Date.parse(hariIni())) / 864e5); }
function ukuran(n) { n = +n; return !n ? '' : n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1).replace('.', ',') + ' MB'; }
function angka(n) { return Number(n).toLocaleString('id-ID'); }

function toast(pesan, jenis) {
  var e = document.createElement('div'); e.className = 'tst ' + (jenis || ''); e.innerHTML = ik(jenis === 'galat' ? 'awas' : 'cek') + '<span>' + h(pesan) + '</span>';
  var w = document.getElementById('toast'); w.textContent = ''; w.appendChild(e); setTimeout(function () { e.remove(); }, jenis === 'galat' ? 7000 : 3500);
}
function gagal(e) { if (e.code !== 'PERLU_MASUK') toast(e.message || 'Terjadi kesalahan.', 'galat'); }
/* Tombol langsung memberi tanda saat ditekan dan tidak bisa ditekan dua kali. */
function sibuk(btn, janji) {
  if (btn) { btn.disabled = true; btn.classList.add('sibuk'); }
  var lepas = function () { if (btn) { btn.disabled = false; btn.classList.remove('sibuk'); } };
  return janji.then(function (v) { lepas(); return v; }, function (e) { lepas(); throw e; });
}
/* dialog({judul, isi, tombol, bahaya, kirim(data, form, btn) → Promise}) */
function dialog(o) {
  var d = document.createElement('dialog'); d.className = 'dlg ' + (o.kelas || '');
  d.innerHTML = '<form method="dialog" novalidate><header><h2>' + h(o.judul) + '</h2><button type="button" class="ikb" data-tutup aria-label="Tutup">' + ik('tutup') + '</button></header><div class="dlg-isi">' + o.isi + '<p class="galat" role="alert" hidden></p></div>' +
    (o.kirim ? '<footer><button type="button" class="btn" data-tutup>Batal</button><button class="btn ' + (o.bahaya ? 'bahaya' : 'utama') + '">' + h(o.tombol || 'Simpan') + '</button></footer>' : '') + '</form>';
  document.body.appendChild(d);
  var f = d.querySelector('form'), g = d.querySelector('.galat'), tutup = function () { d.close(); };
  d.addEventListener('close', function () { d.remove(); App.tertunda(); });
  d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-tutup]')) tutup(); });
  f.addEventListener('submit', function (e) {
    e.preventDefault(); if (!o.kirim) return; g.hidden = true; var b = f.querySelector('footer .btn:last-child'); if (b.disabled) return;
    var p; try { p = o.kirim(isiForm(f), f); } catch (x) { p = Promise.reject(x); }
    sibuk(b, Promise.resolve(p)).then(function (v) { if (v !== false) tutup(); }, function (x) { g.textContent = x.message; g.hidden = false; tandai(f, x); });
  });
  if (o.siap) o.siap(d, tutup); d.showModal(); return d;
}
function isiForm(f) { var o = {}; Array.prototype.forEach.call(f.elements, function (e) { if (e.name && e.type !== 'file') o[e.name] = e.type === 'checkbox' ? e.checked : e.value.trim(); }); return o; }
function tandai(f, e) {
  Array.prototype.forEach.call(f.querySelectorAll('[aria-invalid]'), function (x) { x.removeAttribute('aria-invalid'); });
  var k = e.info && e.info.kolom && f.elements[e.info.kolom]; if (k) { k.setAttribute('aria-invalid', 'true'); k.focus(); }
}
function kolom(l, nama, nilai, o) {
  o = o || {}; var id = 'k_' + nama, at = ' id="' + id + '" name="' + nama + '"' + (o.wajib ? ' required' : '') + (o.at || '');
  var isi = o.pilih ? '<select' + at + '>' + o.pilih.map(function (p) { var v = Array.isArray(p) ? p : [p, p]; return '<option value="' + h(v[0]) + '"' + (String(v[0]) === String(nilai || '') ? ' selected' : '') + '>' + h(v[1]) + '</option>'; }).join('') + '</select>'
    : o.panjang ? '<textarea rows="' + o.panjang + '"' + at + '>' + h(nilai) + '</textarea>'
      : '<input type="' + (o.tipe || 'text') + '" value="' + h(nilai) + '"' + at + (o.saran ? ' list="' + id + '_s" autocomplete="off"' : '') + '>' + (o.saran ? '<datalist id="' + id + '_s">' + o.saran.map(function (s) { return '<option value="' + h(s) + '">'; }).join('') + '</datalist>' : '');
  return '<div class="kol ' + (o.kelas || '') + '"><label for="' + id + '">' + h(l) + (o.wajib ? ' <i title="wajib diisi">*</i>' : '') + '</label>' + isi + (o.bantu ? '<small>' + h(o.bantu) + '</small>' : '') + '</div>';
}
/* Nilai 'SPV' di data tetap, yang tampil 'Supervisor'. */
function namaPeran(p) { return p === 'SPV' ? 'Supervisor' : p; }
function centang(l, nama, aktif) { return '<label class="cek"><input type="checkbox" name="' + nama + '"' + (aktif ? ' checked' : '') + '><span>' + h(l) + '</span></label>'; }
function kosong(ikon, judul, teks, aksi) { return '<div class="kosong">' + ik(ikon) + '<h2>' + h(judul) + '</h2><p>' + h(teks) + '</p>' + (aksi || '') + '</div>'; }
function b64(byte) { var s = '', n = 32768; for (var i = 0; i < byte.length; i += n) s += String.fromCharCode.apply(null, byte.subarray(i, i + n)); return btoa(s); }
function dariB64(s) { var b = atob(s), o = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; }
function simpanFile(isi, nama, mime) { var u = URL.createObjectURL(new Blob([isi], { type: mime })), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }

/* Excel asli (.xlsx): lembar = [{nama, lebar:[..], baris:[[..]]}]. Baris pertama menjadi judul kolom. */
function buatExcel(lembar) {
  var enc = new TextEncoder(), x = function (s) { return h(String(s === undefined || s === null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, 32000)); };
  var kol = function (n) { var s = ''; for (n++; n; n = (n - 1) / 26 | 0) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }, K = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', R = M + 'officeDocument/2006/relationships';
  var f = {
    '[Content_Types].xml': K + '<Types xmlns="' + M + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + lembar.map(function (l, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>',
    '_rels/.rels': K + '<Relationships xmlns="' + M + 'package/2006/relationships"><Relationship Id="r1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': K + '<workbook xmlns="' + M + 'spreadsheetml/2006/main" xmlns:r="' + R + '"><sheets>' + lembar.map(function (l, i) { return '<sheet name="' + x(l.nama) + '" sheetId="' + (i + 1) + '" r:id="r' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>',
    'xl/_rels/workbook.xml.rels': K + '<Relationships xmlns="' + M + 'package/2006/relationships">' + lembar.map(function (l, i) { return '<Relationship Id="r' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="s1" Type="' + R + '/styles" Target="styles.xml"/></Relationships>',
    'xl/styles.xml': K + '<styleSheet xmlns="' + M + 'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0366B3"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'
  };
  lembar.forEach(function (l, i) {
    f['xl/worksheets/sheet' + (i + 1) + '.xml'] = K + '<worksheet xmlns="' + M + 'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + l.lebar.map(function (w, j) { return '<col min="' + (j + 1) + '" max="' + (j + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' +
      l.baris.map(function (b, r) { return '<row r="' + (r + 1) + '">' + b.map(function (v, c) { return '<c r="' + kol(c) + (r + 1) + '" t="inlineStr" s="' + (r ? 0 : 1) + '"><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; }).join('') + '</row>'; }).join('') + '</sheetData><autoFilter ref="A1:' + kol(l.lebar.length - 1) + l.baris.length + '"/></worksheet>';
  });
  var T = buatExcel.T || (buatExcel.T = Array.from({ length: 256 }, function (_, n) { for (var k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }));
  var bag = [], pusat = [], pos = 0, tulis = function (sig, a) { var v = new DataView(new ArrayBuffer(4 + a.reduce(function (n, y) { return n + y[0]; }, 0))), p = 4; v.setUint32(0, sig, true); a.forEach(function (y) { y[0] === 2 ? v.setUint16(p, y[1], true) : v.setUint32(p, y[1], true); p += y[0]; }); return new Uint8Array(v.buffer); };
  Object.keys(f).forEach(function (n) {
    var d = enc.encode(f[n]), nm = enc.encode(n), c = 0xFFFFFFFF; for (var i = 0; i < d.length; i++) c = T[(c ^ d[i]) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
    var um = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, c], [4, d.length], [4, d.length], [2, nm.length], [2, 0]];
    var kp = tulis(0x04034b50, um); pusat.push(tulis(0x02014b50, [[2, 20]].concat(um, [[2, 0], [2, 0], [2, 0], [4, 0], [4, pos]])), nm); bag.push(kp, nm, d); pos += kp.length + nm.length + d.length;
  });
  var np = pusat.reduce(function (n, y) { return n + y.length; }, 0), jml = Object.keys(f).length;
  return new Blob(bag.concat(pusat, [tulis(0x06054b50, [[2, 0], [2, 0], [2, jml], [2, jml], [4, np], [4, pos], [2, 0]])]));
}
