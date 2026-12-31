/* halaman.js — isi setiap menu. Semua data dokumen sudah ada di memori, jadi cari, saring, dan pindah menu tidak menunggu server. */
var Dok = {
  _s: null, _m: null,
  semua: function () {
    var d = Data.lihat('dok.semua'); if (!d) return []; if (this._s === d) return this._m;
    this._s = d; this._id = {};
    this._m = d.baris.map(function (b) {
      var o = {}; d.kolom.forEach(function (k, i) { o[k] = b[i]; });
      o.cari = (o.judul + ' ' + o.jenis + ' ' + o.nomor + ' ' + o.tahun + ' ' + o.penerbit + ' ' + o.topik).toLowerCase(); o.daftarTopik = o.topik.split(',').map(function (s) { return s.trim(); }).filter(String);
      Dok._id[o.id] = o; return o;
    });
    return this._m;
  },
  get: function (id) { this.semua(); return this._id && this._id[id]; },
  aktif: function () { return this.semua().filter(function (d) { return !d.diarsipkan; }); },
  relasi: function (id) { var d = Data.lihat('dok.semua'); return d ? d.relasi.filter(function (r) { return r.asal === id || r.tujuan === id; }) : []; },
  nama: function (d) { return [d.jenis, d.nomor && 'No. ' + d.nomor, d.tahun && 'Tahun ' + d.tahun].filter(Boolean).join(' '); },
  cari: function (daftar, q) { var k = q.toLowerCase().split(/\s+/).filter(String); return k.length ? daftar.filter(function (d) { return k.every(function (x) { return d.cari.indexOf(x) >= 0; }); }) : daftar; },
  unik: function (f, daftar) { var s = {}; (daftar || this.semua()).forEach(function (d) { (f === 'topik' ? d.daftarTopik : [d[f]]).forEach(function (v) { if (v) s[v] = 1; }); }); return Object.keys(s).sort(function (a, b) { return f === 'tahun' ? b - a : a.localeCompare(b, 'id'); }); }
};
var LEVEL_PERAN = { 'Staf': 1, 'SPV': 1, 'Manajer': 1, 'Admin': 2, 'Super Admin': 3 };
function me() { return (Data.lihat('auth.boot') || {}).me || {}; }
function level() { var m = me(); return m.status !== 'Aktif' ? 0 : LEVEL_PERAN[m.peran] || 0; }
function indukDok(d) { return { Legalitas: 'legalitas', 'Aset Perusahaan': 'aset' }[d.kategori] || 'pustaka'; }
function tautanDok(d) { return '#/dokumen?id=' + encodeURIComponent(d.id); }
function lencanaBatas(d) { return d.kategori === 'Legalitas' || d.tingkat_akses !== 'Umum' ? '<span class="lbt">' + ik('kunci') + 'Terbatas</span>' : ''; }
function sisa(t) { var n = sisaHari(t); return n < 0 ? '<b class="s-lewat">Berakhir ' + angka(-n) + ' hari lalu</b>' : n === 0 ? '<b class="s-lewat">Berakhir hari ini</b>' : '<b class="' + (n <= 30 ? 's-lewat' : n <= 90 ? 's-dekat' : 's-aman') + '">' + angka(n) + ' hari lagi</b>'; }
function barisRingkas(d, kanan) { return '<li><a href="' + tautanDok(d) + '"><span class="rg-t"><small>' + h(Dok.nama(d)) + '</small><strong>' + h(d.judul) + '</strong></span><span class="rg-k">' + (kanan || status(d.status)) + '</span></a></li>'; }

/* Favorit tersimpan di akun, jadi sama di laptop dan HP. Layar berubah seketika, dikembalikan bila server menolak. */
var Fav = {
  punya: function (id) { return (Data.lihat('favorit.list') || []).indexOf(id) >= 0; },
  dok: function () { return (Data.lihat('favorit.list') || []).map(function (i) { return Dok.get(i); }).filter(function (d) { return d && !d.diarsipkan; }); },
  ganti: function (id) {
    var lama = Data.lihat('favorit.list') || [], aktif = lama.indexOf(id) < 0, pasang = function (x) { Data.taruh('favorit.list', x); App.berubah('favorit.list'); };
    pasang(aktif ? [id].concat(lama) : lama.filter(function (i) { return i !== id; }));
    API.panggil('favorit.atur', { id: id, aktif: aktif }, { diam: true }).then(pasang, function (e) { pasang(lama); gagal(e); });
  }
};

/* Laporan: kesalahan atau saran untuk dokumen yang sudah ada. Ditangani Admin yang boleh mengubah dokumennya. */
var Lapor = {
  JENIS: ['Berkas salah atau kurang', 'Keterangan dokumen keliru', 'Sudah ada peraturan baru', 'Saran lain'], PERLU: ['laporan.list', 'auth.boot', 'dok.semua'],
  semua: function () { return (Data.lihat('laporan.list') || []).filter(function (l) { return Dok.get(l.dokumen_id); }); },
  cari: function (id) { return this.semua().filter(function (l) { return l.id === id; })[0]; },
  kirim: function (d) {
    dialog({
      judul: 'Laporkan kesalahan atau beri saran', tombol: 'Kirim laporan',
      isi: '<p class="redup">' + h(Dok.nama(d)) + '</p>' + kolom('Apa yang perlu diperiksa?', 'jenis', '', { pilih: this.JENIS }) + kolom('Penjelasan', 'isi', '', { panjang: 4, wajib: 1, at: ' maxlength="1000" placeholder="Misalnya: halaman 12 buram, angka pH di tabel tidak terbaca"' }) + kolom('Halaman atau pasal', 'halaman', '', { at: ' maxlength="60" placeholder="Opsional"' }) + kolom('Tautan yang benar', 'url_sumber', '', { tipe: 'url', at: ' placeholder="Opsional, https://"' }),
      kirim: function (v) { v.dokumen_id = d.id; return Data.tulis('laporan.kirim', v, Lapor.PERLU).then(function () { toast('Laporan terkirim. Terima kasih.'); }); }
    });
  },
  kotak: function (id) {
    var x = this.semua().filter(function (l) { return l.dokumen_id === id && l.status !== 'Dibatalkan'; }); if (!x.length) return '';
    return '<section class="lapor" aria-label="Laporan"><h2>Laporan dan saran</h2>' + x.map(function (l) {
      var antre = l.status === 'Menunggu';
      return '<article><header>' + status(l.status) + '<b>' + h(l.jenis) + '</b></header><p>' + (l.halaman ? '<b>' + h(l.halaman) + ':</b> ' : '') + h(l.isi).replace(/\n/g, '<br>') + '</p>' + (/^https?:/i.test(l.url_sumber) ? '<p><a href="' + h(l.url_sumber) + '" target="_blank" rel="noopener noreferrer">Tautan dari pelapor</a></p>' : '') + '<small>' + (l.milik ? 'Anda' : h(l.pelapor) + (l.divisi ? ', ' + h(l.divisi) : '')) + ' · ' + waktu(l.dilaporkan_pada) + '</small>' +
        (l.tanggapan || l.penangan ? '<p class="jawab"><b>' + h(l.penangan) + '</b>' + (l.tanggapan ? ': ' + h(l.tanggapan).replace(/\n/g, '<br>') : ' sudah memperbaikinya.') + '</p>' : '') +
        (antre && (l.kelola || l.milik) ? '<div class="aksi">' + (l.kelola ? '<button class="btn utama" data-aksi="lapor-beres" data-id="' + h(l.id) + '">Sudah diperbaiki</button><button class="btn" data-aksi="lapor-tutup" data-id="' + h(l.id) + '">Tidak perlu diubah</button>' : '') + (l.milik ? '<button class="btn" data-aksi="lapor-batal" data-id="' + h(l.id) + '">Batalkan laporan</button>' : '') + '</div>' : '') + '</article>';
    }).join('') + '</section>';
  },
  tanggapi: function (id, beres) {
    dialog({
      judul: beres ? 'Tandai sudah diperbaiki?' : 'Tutup tanpa perubahan?', tombol: beres ? 'Tandai diperbaiki' : 'Tutup laporan',
      isi: kolom('Tanggapan untuk pelapor', 'tanggapan', '', { panjang: 3, wajib: !beres, bantu: 'Dikirim ke pelapor lewat email', at: ' maxlength="500" placeholder="' + (beres ? 'Opsional, misalnya: berkas sudah diganti' : 'Misalnya: angka itu sesuai dengan naskah resminya') + '"' }),
      kirim: function (v) { return Data.tulis('laporan.tanggapi', { id: id, diperbaiki: beres, tanggapan: v.tanggapan }, Lapor.PERLU).then(function () { toast(beres ? 'Laporan selesai.' : 'Laporan ditutup.'); }); }
    });
  }
};

/* Wajib baca: tugas milik sendiri, dan rekap untuk Admin, Manajer, serta SPV. */
var Baca = {
  data: function () { return Data.lihat('baca.list') || { tugas: [], rekap: [], orang: {} }; },
  tugas: function () { return this.data().tugas.filter(function (t) { return !t.dibaca_pada && Dok.get(t.dokumen); }).sort(function (a, b) { return (a.batas || '9') < (b.batas || '9') ? -1 : 1; }); },
  untuk: function (id) { return this.data().tugas.filter(function (t) { return t.dokumen === id; })[0]; },
  aturan: function (id) { return this.data().rekap.filter(function (r) { return r.aktif && r.dokumen === id; })[0]; },
  bisa: function (d) { return level() >= 2 && ['Regulasi', 'Dokumen Eksternal'].indexOf(d.kategori) >= 0 && d.tingkat_akses === 'Umum' && !d.diarsipkan && d.status !== 'Dicabut'; },
  tenggat: function (t, selesai) { if (!t) return '<span class="redup">Tanpa batas waktu</span>'; var n = sisaHari(t); return selesai ? tanggal(t) : '<b class="' + (n < 0 ? 's-lewat' : n <= 3 ? 's-dekat' : 's-aman') + '">' + (n < 0 ? 'Terlambat ' + angka(-n) + ' hari' : n === 0 ? 'Hari ini' : angka(n) + ' hari lagi') + '</b>'; },
  divisi: function (r) { return r.divisi === 'SEMUA' ? 'Semua divisi' : r.divisi.split(',').join(', '); },
  sudah: function (id) {
    var kini = new Date().toISOString(); toast('Tercatat sudah dibaca.');
    Data.optimis('baca.list', function (x) { x.tugas.forEach(function (t) { if (t.id === id) t.dibaca_pada = kini; }); }, 'baca.konfirmasi', { id: id }, ['baca.list'], { ringan: true, diam: true }).catch(gagal);
  },
  atur: function (d) {
    var r = this.aturan(d.id), pilih = r && r.divisi !== 'SEMUA' ? r.divisi.split(',') : [], dv = gabung((Data.lihat('auth.boot') || {}).divisi || [], pilih);
    dialog({
      judul: r ? 'Ubah wajib baca' : 'Jadikan wajib dibaca', tombol: r ? 'Simpan' : 'Tetapkan dan kirim email',
      isi: '<p class="redup">' + h(Dok.nama(d)) + '</p><fieldset class="pil-div"><legend>Siapa yang wajib membaca?</legend>' + centang('Semua divisi', 'semua', r && r.divisi === 'SEMUA') + '<div data-div>' + dv.map(function (v, i) { return centang(v, 'dv' + i, pilih.indexOf(v) >= 0); }).join('') + '</div></fieldset>' + kolom('Batas waktu', 'batas', r ? r.batas : tambahHari(14), { tipe: 'date', wajib: 1, at: r ? '' : ' min="' + hariIni() + '"' }) + kolom('Catatan untuk pembaca', 'catatan', r ? r.catatan : '', { panjang: 2, at: ' maxlength="300" placeholder="Opsional, misalnya: perhatikan Lampiran I"' }) + (r ? centang('Minta semua orang membaca ulang dari awal', 'ulang') : ''),
      siap: function (dl) { var f = dl.querySelector('form'), g = function () { dl.querySelector('[data-div]').hidden = f.semua.checked; }; f.semua.addEventListener('change', g); g(); },
      kirim: function (v) {
        return Data.tulis('baca.atur', { dokumen: d.id, divisi: v.semua ? 'SEMUA' : dv.filter(function (x, i) { return v['dv' + i]; }), batas: v.batas, catatan: v.catatan, ulang: !!v.ulang }, ['baca.list'], { ringan: true }).then(function (x) { toast(r ? 'Perubahan disimpan.' : 'Dokumen ditetapkan wajib dibaca.'); if (App.kini.id === 'rekap' && App.kini.q.id !== x.id) App.pergi('rekap', { id: x.id }, true); });
      }
    });
  }
};
function tambahHari(n) { return new Date(Date.parse(hariIni()) + n * 864e5).toISOString().slice(0, 10); }

var Halaman = {};

/* ---------- Beranda ---------- */
Halaman.beranda = {
  judul: 'Beranda', level: 1, data: ['dok.semua', 'favorit.list', 'baca.list'],
  gambar: function (el) {
    var jam = new Date(Date.now() + 7 * 36e5).getUTCHours(), sapa = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';
    el.innerHTML = '<section class="buka"><h1>' + sapa + ', ' + h((me().nama || '').split(' ')[0]) + '</h1><form class="cari besar" role="search">' + ik('cari') + '<input type="search" name="q" placeholder="Cari judul, nomor, tahun, penerbit, atau topik" aria-label="Cari dokumen" autocomplete="off" enterkeyhint="search"><button class="btn utama">Cari</button></form><ul class="saran ringkas" hidden></ul></section><div data-isi></div>';
    var f = el.querySelector('form'), s = el.querySelector('.saran');
    f.addEventListener('submit', function (e) { e.preventDefault(); App.pergi('pustaka', { q: f.q.value.trim() }); });
    f.q.addEventListener('input', function () {
      var q = f.q.value.trim(), x = q ? Dok.cari(Dok.aktif(), q) : []; s.hidden = !q;
      s.innerHTML = x.slice(0, 5).map(function (d) { return barisRingkas(d); }).join('') + (x.length > 5 ? '<li><a class="semua" href="#/pustaka?q=' + encodeURIComponent(q) + '">Lihat semua ' + angka(x.length) + ' hasil</a></li>' : !x.length ? '<li class="nihil">Tidak ada dokumen yang cocok.</li>' : '');
    });
    this.segar(el);
  },
  segar: function (el) {
    var semua = Dok.aktif(), umum = semua.filter(function (d) { return d.kategori !== 'Legalitas'; }), n = {}, w = el.querySelector('[data-isi]'), b = Data.lihat('auth.boot') || {};
    var urut = ['Berlaku', 'Diubah', 'Dicabut', 'Belum Diverifikasi']; urut.forEach(function (s) { n[s] = umum.filter(function (d) { return d.status === s; }).length; });
    var kartu = function (l, v, s, k) { return '<a class="angka ' + k + '" href="#/pustaka' + (s ? '?status=' + encodeURIComponent(s) : '') + '"><span>' + (s ? ik(STATUS[s][0]) : ik('pustaka')) + h(l) + '</span><b>' + angka(v) + '</b></a>'; };
    var maks = Math.max.apply(null, [1].concat(urut.map(function (s) { return n[s]; })));
    var legal = semua.filter(function (d) { return d.kategori === 'Legalitas' && d.tanggal_berakhir && d.status !== 'Dicabut' && sisaHari(d.tanggal_berakhir) <= 90; }).sort(function (a, z) { return a.tanggal_berakhir < z.tanggal_berakhir ? -1 : 1; });
    var baru = umum.slice().sort(function (a, z) { return a.diperbarui_pada < z.diperbarui_pada ? 1 : -1; }).slice(0, 6);
    var fav = Fav.dok(), tb = Baca.tugas(), t1 = tb[0];
    w.innerHTML = (t1 ? '<a class="tugas" href="' + (tb.length > 1 ? '#/baca?tab=saya' : tautanDok(Dok.get(t1.dokumen))) + '">' + ik('baca') + '<span><b>' + angka(tb.length) + ' dokumen</b> wajib Anda baca' + (t1.batas ? (sisaHari(t1.batas) < 0 ? ', sudah lewat batas waktu' : ', paling lambat ' + tanggal(t1.batas)) : '') + '</span><em>Baca</em></a>' : '') + (b.menunggu ? '<a class="tugas" href="#/pengguna?tab=Menunggu">' + ik('pengguna') + '<span><b>' + angka(b.menunggu) + ' pendaftaran</b> menunggu persetujuan Anda</span><em>Tinjau</em></a>' : '') + (b.usulan ? '<a class="tugas" href="#/usulan?tab=tinjau">' + ik('usulan') + '<span><b>' + angka(b.usulan) + ' usulan dokumen</b> menunggu keputusan Anda</span><em>Tinjau</em></a>' : '') + (b.laporan ? '<a class="tugas" href="#/usulan?tab=lapor">' + ik('lapor') + '<span><b>' + angka(b.laporan) + ' laporan dokumen</b> perlu diperiksa</span><em>Periksa</em></a>' : '') +
      '<div class="angka2">' + kartu('Total dokumen', umum.length, '', '') + kartu('Berlaku', n.Berlaku, 'Berlaku', 'st-berlaku') + kartu('Dicabut', n.Dicabut, 'Dicabut', 'st-dicabut') + kartu('Belum diverifikasi', n['Belum Diverifikasi'], 'Belum Diverifikasi', 'st-belum') + '</div>' +
      '<div class="dua"><section class="kartu"><header><h2>Dokumen terbaru</h2><a href="#/pustaka">Lihat semua</a></header>' + (baru.length ? '<ul class="ringkas">' + baru.map(function (d) { return barisRingkas(d); }).join('') + '</ul>' : kosong('pustaka', 'Pustaka masih kosong', level() >= 2 ? 'Tambahkan regulasi atau dokumen pertama.' : 'Dokumen akan muncul di sini setelah ditambahkan Admin.', level() >= 2 ? '<a class="btn utama" href="#/form">' + ik('tambah') + 'Tambah dokumen</a>' : '')) + '</section><div class="tumpuk">' +
      (fav.length ? '<section class="kartu"><header><h2>Favorit saya</h2><a href="#/pustaka?fav=1">Lihat semua</a></header><ul class="ringkas">' + fav.slice(0, 5).map(function (d) { return barisRingkas(d); }).join('') + '</ul></section>' : '') +
      (me().legalitas ? '<section class="kartu"><header><h2>Legalitas akan berakhir</h2><a href="#/legalitas">Lihat semua</a></header>' + (legal.length ? '<ul class="ringkas">' + legal.slice(0, 5).map(function (d) { return barisRingkas(d, sisa(d.tanggal_berakhir)); }).join('') + '</ul>' : '<p class="tenang">Tidak ada legalitas yang berakhir dalam 90 hari ke depan.</p>') + '</section>' : '') +
      '<section class="kartu"><header><h2>Dokumen per status</h2></header><div class="batang">' + urut.map(function (s) { return '<a href="#/pustaka?status=' + encodeURIComponent(s) + '" class="' + STATUS[s][1] + '"><span>' + h(s) + '</span><i><b style="width:' + (n[s] / maks * 100) + '%"></b></i><em>' + angka(n[s]) + '</em></a>'; }).join('') + '</div></section></div></div>';
  }
};

/* ---------- Pustaka: pencarian, saringan, dan laporan ---------- */
var SARING = [['kategori', 'Kategori'], ['jenis', 'Jenis'], ['tahun', 'Tahun'], ['penerbit', 'Penerbit'], ['topik', 'Topik'], ['status', 'Status']];
Halaman.pustaka = {
  judul: 'Pustaka', level: 1, data: ['dok.semua', 'favorit.list'], ingat: { q: '', urut: 'baru' },
  gambar: function (el, q) {
    var s = this.ingat, diri = this;
    if (Object.keys(q).length) { SARING.forEach(function (f) { s[f[0]] = q[f[0]] || ''; }); s.q = q.q || ''; s.arsip = ''; s.fav = q.fav || ''; App.gantiUrl('pustaka'); }
    el.innerHTML = '<div class="kepala"><h1>Pustaka</h1><div class="aksi"><button class="btn" data-aksi="excel">' + ik('unduh') + 'Excel</button><button class="btn" data-aksi="cetak">' + ik('cetak') + 'Cetak / PDF</button>' + (level() >= 2 ? '<a class="btn utama" href="#/form">' + ik('tambah') + 'Tambah dokumen</a>' : '') + '</div></div>' +
      '<div class="alat"><div class="cari">' + ik('cari') + '<input type="search" name="q" value="' + h(s.q) + '" placeholder="Cari judul, nomor, tahun, penerbit, topik" aria-label="Cari dokumen" autocomplete="off"></div><button class="btn hanya-hp" data-aksi="buka-saring">' + ik('saring') + 'Saring<span class="jml" hidden></span></button></div><div class="saring" data-saring></div><p class="hasil" aria-live="polite"></p><div data-daftar></div>';
    el.querySelector('[name=q]').addEventListener('input', function (e) { s.q = e.target.value.trim(); diri.daftar(el); });
    el.querySelector('[data-saring]').addEventListener('change', function (e) { s[e.target.name] = e.target.type === 'checkbox' ? (e.target.checked ? '1' : '') : e.target.value; diri.daftar(el); });
    this.segar(el);
  },
  segar: function (el) {
    var s = this.ingat, w = el.querySelector('[data-saring]'), dasar = Dok.semua();
    w.innerHTML = '<header class="hanya-hp"><h2>Saring dokumen</h2><button class="ikb" data-aksi="tutup-saring" aria-label="Tutup">' + ik('tutup') + '</button></header>' + SARING.map(function (f) {
      var o = f[0] === 'status' ? ['Berlaku', 'Diubah', 'Dicabut', 'Belum Diverifikasi'] : Dok.unik(f[0], dasar); if (s[f[0]] && o.indexOf(s[f[0]]) < 0) o.unshift(s[f[0]]);
      return '<label><span>' + f[1] + '</span><select name="' + f[0] + '"><option value="">Semua</option>' + o.map(function (v) { return '<option' + (v === s[f[0]] ? ' selected' : '') + '>' + h(v) + '</option>'; }).join('') + '</select></label>';
    }).join('') + '<label><span>Urutkan</span><select name="urut">' + [['baru', 'Terakhir diperbarui'], ['tahun', 'Tahun terbaru'], ['judul', 'Judul A–Z']].map(function (u) { return '<option value="' + u[0] + '"' + (s.urut === u[0] ? ' selected' : '') + '>' + u[1] + '</option>'; }).join('') + '</select></label>' +
      centang('Hanya favorit', 'fav', s.fav) + (level() >= 2 ? centang('Tampilkan arsip', 'arsip', s.arsip) : '') + '<button class="btn polos" data-aksi="reset-saring">Hapus saringan</button><button class="btn utama hanya-hp" data-aksi="tutup-saring">Tampilkan hasil</button>';
    this.daftar(el);
  },
  hasil: function () {
    var s = this.ingat, x = Dok.semua().filter(function (d) { return !!d.diarsipkan === !!s.arsip && (!s.fav || Fav.punya(d.id)) && SARING.every(function (f) { return !s[f[0]] || (f[0] === 'topik' ? d.daftarTopik.indexOf(s.topik) >= 0 : d[f[0]] === s[f[0]]); }); });
    x = Dok.cari(x, s.q);
    return x.slice().sort(s.urut === 'judul' ? function (a, b) { return a.judul.localeCompare(b.judul, 'id'); } : s.urut === 'tahun' ? function (a, b) { return (b.tahun || 0) - (a.tahun || 0) || a.judul.localeCompare(b.judul, 'id'); } : function (a, b) { return a.diperbarui_pada < b.diperbarui_pada ? 1 : -1; });
  },
  daftar: function (el) {
    var x = this.hasil(), s = this.ingat, n = SARING.filter(function (f) { return s[f[0]]; }).length + (s.arsip ? 1 : 0) + (s.fav ? 1 : 0), w = el.querySelector('[data-daftar]'), j = el.querySelector('.jml');
    j.hidden = !n; j.textContent = n; el.querySelector('[data-aksi=reset-saring]').hidden = !n && !s.q;
    el.querySelector('.hasil').textContent = angka(x.length) + ' dokumen' + (s.arsip ? ' di arsip' : '');
    if (!x.length) { w.innerHTML = Dok.semua().length ? kosong('cari', 'Tidak ada yang cocok', 'Coba kata lain atau hapus saringan.', '<button class="btn" data-aksi="reset-saring">Hapus saringan</button>') : kosong('pustaka', 'Pustaka masih kosong', level() >= 2 ? 'Tambahkan regulasi atau dokumen pertama.' : 'Dokumen akan muncul di sini setelah ditambahkan Admin.'); return; }
    w.innerHTML = '<table class="tabel"><thead><tr><th>Dokumen</th><th>Status</th><th class="t-lebar">Penerbit</th><th class="t-lebar">Topik</th><th class="t-lebar">Diverifikasi</th></tr></thead><tbody></tbody></table><div class="ujung"></div>';
    bertahap(w.querySelector('tbody'), w.querySelector('.ujung'), x, function (d) {
      return '<tr><td><a href="' + tautanDok(d) + '"><small>' + h(Dok.nama(d)) + '</small><strong>' + h(d.judul) + '</strong></a><span class="t-hp">' + h(d.penerbit) + '</span>' + lencanaBatas(d) + '</td><td>' + status(d.status) + '</td><td class="t-lebar">' + h(d.penerbit) + '</td><td class="t-lebar">' + h(d.topik) + '</td><td class="t-lebar">' + (tanggal(d.tanggal_verifikasi) || '<span class="redup">Belum</span>') + '</td></tr>';
    });
  },
  aksi: {
    'buka-saring': function (el) { el.querySelector('.saring').classList.add('buka'); document.body.classList.add('panel'); },
    'tutup-saring': function (el) { el.querySelector('.saring').classList.remove('buka'); document.body.classList.remove('panel'); },
    'reset-saring': function (el) { var s = Halaman.pustaka.ingat; SARING.forEach(function (f) { s[f[0]] = ''; }); s.q = s.arsip = s.fav = ''; el.querySelector('[name=q]').value = ''; Halaman.pustaka.segar(el); },
    excel: function () {
      var x = Halaman.pustaka.hasil(); if (!x.length) return toast('Tidak ada dokumen untuk diunduh.', 'galat');
      simpanFile(buatExcel([{ nama: 'Dokumen', lebar: [18, 22, 18, 8, 60, 26, 24, 14, 14, 14, 18, 14, 40], baris: [['Kategori', 'Jenis', 'Nomor', 'Tahun', 'Judul', 'Penerbit', 'Topik', 'Tanggal terbit', 'Tanggal berlaku', 'Tanggal berakhir', 'Status', 'Diverifikasi', 'Sumber']].concat(x.map(function (d) { return [d.kategori, d.jenis, d.nomor, d.tahun, d.judul, d.penerbit, d.topik, d.tanggal_terbit, d.tanggal_berlaku, d.tanggal_berakhir, d.status, d.tanggal_verifikasi, d.url_sumber]; })) }]), 'Laporan Dokumen ' + hariIni() + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    },
    cetak: function () {
      var x = Halaman.pustaka.hasil(), s = Halaman.pustaka.ingat, f = SARING.filter(function (k) { return s[k[0]]; }).map(function (k) { return k[1] + ': ' + s[k[0]]; }); if (s.q) f.unshift('Pencarian: ' + s.q);
      document.getElementById('cetak').innerHTML = '<header><img src="img/logo-nama.png" alt="Eka Akurasi Envitama"><div><h1>Laporan Dokumen</h1><p>' + h(f.join(' · ') || 'Semua dokumen') + '<br>' + angka(x.length) + ' dokumen · dicetak ' + tanggal(hariIni()) + ' oleh ' + h(me().nama) + '</p></div></header><table><thead><tr><th>No</th><th>Dokumen</th><th>Penerbit</th><th>Status</th><th>Diverifikasi</th></tr></thead><tbody>' + x.map(function (d, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + h(Dok.nama(d)) + '</b><br>' + h(d.judul) + '</td><td>' + h(d.penerbit) + '</td><td>' + h(d.status) + '</td><td>' + tanggal(d.tanggal_verifikasi) + '</td></tr>'; }).join('') + '</tbody></table>';
      setTimeout(function () { window.print(); }, 60);
    }
  }
};
/* Daftar panjang digambar 40 baris demi 40 baris saat digulir, supaya tetap ringan. */
var _amati = null;
function bertahap(w, ujung, x, baris) {
  var n = 0, lagi = function () { w.insertAdjacentHTML('beforeend', x.slice(n, n + 40).map(baris).join('')); n += 40; if (n >= x.length) { if (_amati) _amati.disconnect(); ujung.remove(); } };
  if (_amati) _amati.disconnect(); lagi(); if (n < x.length) { _amati = new IntersectionObserver(function (e) { if (e.some(function (i) { return i.isIntersecting; })) { lagi(); if (n < x.length) { _amati.unobserve(ujung); _amati.observe(ujung); } } }, { rootMargin: '800px' }); _amati.observe(ujung); }
}

/* ---------- Detail dokumen ---------- */
Halaman.dokumen = {
  judul: 'Dokumen', induk: function (q) { var d = Dok.get(q.id); return d ? indukDok(d) : 'pustaka'; }, level: 1, data: ['dok.semua', 'favorit.list', 'baca.list', 'laporan.list'],
  gambar: function (el, q) {
    var d = Dok.get(q.id); if (this.bersih) this.tutup();
    if (!d) { el.innerHTML = kosong('kunci', 'Dokumen tidak ditemukan', 'Dokumen ini tidak ada atau Anda tidak memiliki izin untuk melihatnya.', '<a class="btn" href="#/pustaka">Ke Pustaka</a>'); return; }
    el.innerHTML = '<a class="balik" href="#/' + indukDok(d) + '" data-aksi="balik">' + ik('kembali') + 'Kembali</a><div class="rinci"><div data-info></div><section class="pv" aria-label="Pratinjau"></section></div>';
    this.info(el, d); this.bersih = pasangPratinjau(el.querySelector('.pv'), d); this.kini = d.id + d.nama_berkas + d.ukuran;
  },
  segar: function (el, q) { var d = Dok.get(q.id); if (!d || !el.querySelector('[data-info]') || this.kini !== d.id + d.nama_berkas + d.ukuran) return this.gambar(el, q); this.info(el, d); },
  tutup: function () { if (this.bersih) { this.bersih(); this.bersih = null; } },
  info: function (el, d) {
    var tg = Baca.untuk(d.id), atur = Baca.aturan(d.id), rel = Dok.relasi(d.id), masuk = rel.filter(function (r) { return r.tujuan === d.id; }), pas = { Mencabut: 'Dicabut oleh', Mengubah: 'Diubah oleh', Melengkapi: 'Dilengkapi oleh' }, akt = { Mencabut: 'Mencabut', Mengubah: 'Mengubah', Melengkapi: 'Melengkapi' };
    var ganti = masuk.filter(function (r) { return r.jenis === (d.status === 'Dicabut' ? 'Mencabut' : 'Mengubah'); }).map(function (r) { return Dok.get(r.asal); }).filter(Boolean), awas = '';
    if (d.status === 'Dicabut' || d.status === 'Diubah') awas = '<div class="awas ' + STATUS[d.status][1] + '" role="note">' + ik('awas') + '<div><b>' + (d.status === 'Dicabut' ? 'Dokumen ini sudah dicabut dan tidak berlaku lagi.' : 'Sebagian isi dokumen ini sudah diubah.') + '</b>' + (ganti.length ? '<p>Lihat ' + ganti.map(function (g) { return '<a href="' + tautanDok(g) + '">' + h(Dok.nama(g)) + '</a>'; }).join(', ') + '</p>' : '') + '</div></div>';
    var b = function (l, v) { return v ? '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>' : ''; };
    el.querySelector('[data-info]').innerHTML = '<div class="judul-dok"><p>' + h(Dok.nama(d)) + '</p><h1>' + h(d.judul) + '</h1><div class="lencana">' + status(d.status) + lencanaBatas(d) + (d.diarsipkan ? '<span class="lbt">' + ik('arsip') + 'Diarsipkan</span>' : '') + '</div></div>' + awas +
      (!tg ? '' : tg.dibaca_pada ? '<p class="terbaca">' + ik('cek') + 'Anda sudah membaca pada ' + waktu(tg.dibaca_pada) + '</p>' : '<div class="wajib" role="note">' + ik('baca') + '<div><b>Dokumen ini wajib Anda baca</b><p>' + (tg.batas ? 'Paling lambat ' + tanggal(tg.batas) + '. ' : '') + h(tg.catatan) + '</p><button class="btn utama" data-aksi="sudah-baca">' + ik('cek') + 'Sudah dibaca</button></div></div>') +
      '<div class="aksi">' + (d.nama_berkas && d.unduh ? '<button class="btn utama" data-aksi="unduh">' + ik('unduh') + 'Unduh</button>' : '') + '<button class="btn" data-aksi="favorit" aria-pressed="' + Fav.punya(d.id) + '">' + ik('bintang') + 'Favorit</button>' + (d.url_sumber ? '<a class="btn" href="' + h(/^https?:/i.test(d.url_sumber) ? d.url_sumber : '#') + '" target="_blank" rel="noopener noreferrer">' + ik('luar') + 'Sumber resmi</a>' : '') +
      (d.kelola ? '<a class="btn" href="#/form?id=' + encodeURIComponent(d.id) + '">' + ik('edit') + 'Ubah</a><button class="btn" data-aksi="relasi">' + ik('relasi') + 'Tambah relasi</button>' + (atur ? '<a class="btn" href="#/rekap?id=' + encodeURIComponent(atur.id) + '">' + ik('baca') + 'Rekap baca</a>' : Baca.bisa(d) ? '<button class="btn" data-aksi="wajib">' + ik('baca') + 'Wajibkan baca</button>' : '') + '<button class="btn" data-aksi="arsip">' + ik('arsip') + (d.diarsipkan ? 'Pulihkan' : 'Arsipkan') + '</button>' : '') + '<button class="btn" data-aksi="lapor">' + ik('lapor') + 'Laporkan kesalahan</button></div>' + Lapor.kotak(d.id) +
      '<dl class="data">' + b('Kategori', h(d.kategori)) + b('Penerbit', h(d.penerbit)) + b('Topik', h(d.topik)) + b('Tanggal terbit', tanggal(d.tanggal_terbit)) + b('Mulai berlaku', tanggal(d.tanggal_berlaku)) + b('Berakhir', d.tanggal_berakhir && tanggal(d.tanggal_berakhir) + ' ' + sisa(d.tanggal_berakhir)) + b('Terakhir diverifikasi', d.tanggal_verifikasi ? tanggal(d.tanggal_verifikasi) + (d.verifikator ? ' oleh ' + h(d.verifikator) : '') : 'Belum pernah') + b('Berkas', d.nama_berkas && h(d.nama_berkas) + ' <span class="redup">' + ukuran(d.ukuran) + '</span>') + b('Catatan', h(d.catatan).replace(/\n/g, '<br>')) + '</dl>' +
      (rel.length ? '<section class="rel"><h2>Dokumen terkait</h2><ul class="ringkas">' + rel.map(function (r) { var ke = r.asal === d.id, o = Dok.get(ke ? r.tujuan : r.asal); return o ? '<li><a href="' + tautanDok(o) + '"><span class="rg-t"><small>' + (ke ? akt : pas)[r.jenis] + '</small><strong>' + h(Dok.nama(o)) + '</strong><em>' + h(o.judul) + (r.catatan ? ' · ' + h(r.catatan) : '') + '</em></span></a>' + (d.kelola && o.kelola ? '<button class="ikb" data-aksi="hapus-relasi" data-id="' + h(r.id) + '" aria-label="Hapus relasi">' + ik('tutup') + '</button>' : '') + '</li>' : ''; }).join('') + '</ul></section>' : '');
  },
  aksi: {
    balik: function (el, b, e) { if (App.langkah > 1) { e.preventDefault(); history.back(); } },
    favorit: function (el, b, e, q) { Fav.ganti(q.id); },
    lapor: function (el, b, e, q) { Lapor.kirim(Dok.get(q.id)); },
    'lapor-beres': function (el, b) { Lapor.tanggapi(b.dataset.id, true); },
    'lapor-tutup': function (el, b) { Lapor.tanggapi(b.dataset.id, false); },
    'lapor-batal': function (el, b) { sibuk(b, Data.tulis('laporan.batal', { id: b.dataset.id }, Lapor.PERLU)).then(function () { toast('Laporan dibatalkan.'); }, gagal); },
    'sudah-baca': function (el, b, e, q) { Baca.sudah(Baca.untuk(q.id).id); },
    wajib: function (el, b, e, q) { Baca.atur(Dok.get(q.id)); },
    'ulang-berkas': function (el, b, e, q) { Halaman.dokumen.gambar(el, q); },
    unduh: function (el, b, e, q) { unduhBerkas(b, q.id); },
    arsip: function (el, b, e, q) {
      var d = Dok.get(q.id), jadi = !d.diarsipkan;
      dialog({ judul: jadi ? 'Arsipkan dokumen?' : 'Pulihkan dokumen?', isi: '<p>' + (jadi ? 'Dokumen tidak lagi terlihat oleh staf. Berkasnya tetap tersimpan dan bisa dipulihkan.' : 'Dokumen akan terlihat lagi di Pustaka.') + '</p>', tombol: jadi ? 'Arsipkan' : 'Pulihkan', kirim: function () {
        Data.optimis('dok.semua', function (x) { var i = x.kolom.indexOf('diarsipkan'); x.baris.forEach(function (r) { if (r[0] === d.id) r[i] = jadi ? 1 : 0; }); }, 'dok.arsip', { id: d.id, arsip: jadi }).then(function () { toast(jadi ? 'Dokumen diarsipkan.' : 'Dokumen dipulihkan.'); }, gagal);
      } });
    },
    'hapus-relasi': function (el, b) { dialog({ judul: 'Hapus relasi?', isi: '<p>Status kedua dokumen tidak ikut berubah.</p>', tombol: 'Hapus', bahaya: true, kirim: function () { return Data.tulis('relasi.hapus', { id: b.dataset.id }).then(function () { toast('Relasi dihapus.'); }); } }); },
    relasi: function (el, b, e, q) {
      var d = Dok.get(q.id), pilih = null;
      dialog({
        judul: 'Tambah relasi', tombol: 'Simpan relasi',
        isi: '<p class="redup">' + h(Dok.nama(d)) + '</p>' + kolom('Dokumen ini', 'jenis', 'Mencabut', { pilih: [['Mencabut', 'mencabut'], ['Mengubah', 'mengubah'], ['Melengkapi', 'melengkapi']] }) + kolom('Dokumen lain', 'cari', '', { at: ' placeholder="Ketik nomor atau judul" autocomplete="off"' }) + '<ul class="pilihan"></ul><div data-ubah>' + centang('', 'ubah_status', true) + kolom('Tanggal verifikasi', 'tanggal_verifikasi', hariIni(), { tipe: 'date' }) + '</div>' + kolom('Catatan', 'catatan', '', { at: ' maxlength="300" placeholder="Opsional, misalnya: hanya Pasal 5"' }),
        siap: function (dl) {
          var f = dl.querySelector('form'), u = dl.querySelector('.pilihan'), g = function () { var s = { Mencabut: 'Dicabut', Mengubah: 'Diubah' }[f.jenis.value]; dl.querySelector('[data-ubah]').hidden = !s; dl.querySelector('.cek span').textContent = 'Ubah status dokumen lain itu menjadi ' + s; };
          f.jenis.addEventListener('change', g); g();
          f.cari.addEventListener('input', function () { pilih = null; var v = f.cari.value.trim(); u.innerHTML = !v ? '' : Dok.cari(Dok.aktif().filter(function (x) { return x.id !== d.id && x.kelola; }), v).slice(0, 6).map(function (x) { return '<li><button type="button" data-id="' + h(x.id) + '"><small>' + h(Dok.nama(x)) + '</small>' + h(x.judul) + '</button></li>'; }).join('') || '<li class="nihil">Tidak ditemukan.</li>'; });
          u.addEventListener('click', function (ev) { var x = ev.target.closest('[data-id]'); if (x) { pilih = x.dataset.id; f.cari.value = Dok.nama(Dok.get(pilih)); u.innerHTML = ''; } });
        },
        kirim: function (v) { if (!pilih) throw new ApiError('VALIDASI', 'Pilih dokumen lain dari daftar.', { kolom: 'cari' }); return Data.tulis('relasi.tambah', { asal: d.id, tujuan: pilih, jenis: v.jenis, catatan: v.catatan, ubah_status: v.jenis !== 'Melengkapi' && v.ubah_status, tanggal_verifikasi: v.tanggal_verifikasi }).then(function () { toast('Relasi disimpan.'); }); }
      });
    }
  }
};

function unduhBerkas(b, id, usulan) { sibuk(b, API.panggil('berkas.ambil', { id: id, mode: 'unduh', usulan: usulan }, { batas: 120000 })).then(function (r) { simpanFile(dariB64(r.b64), r.nama, r.mime); toast('Berkas diunduh.'); }, gagal); }
function tombolUsul(kat) { return level() >= 2 ? '<a class="btn utama" href="#/form?kategori=' + encodeURIComponent(kat || 'Regulasi') + '">' + ik('tambah') + (kat ? 'Tambah aset' : 'Tambah dokumen') + '</a>' : '<a class="btn utama" href="#/usulkan' + (kat ? '?kategori=' + encodeURIComponent(kat) : '') + '">' + ik('tambah') + (kat ? 'Usulkan aset' : 'Usulkan dokumen') + '</a>'; }

/* ---------- Aset perusahaan: logo, kop surat, dan template resmi ---------- */
Halaman.aset = {
  judul: 'Aset perusahaan', level: 1, data: ['dok.semua'],
  gambar: function (el) { this.segar(el); },
  segar: function (el) {
    var x = Dok.aktif().filter(function (d) { return d.kategori === 'Aset Perusahaan'; }).sort(function (a, b) { return (a.status === 'Dicabut') - (b.status === 'Dicabut') || a.jenis.localeCompare(b.jenis, 'id') || a.judul.localeCompare(b.judul, 'id'); });
    el.innerHTML = '<div class="kepala"><div><h1>Aset perusahaan</h1><p class="redup">Logo, kop surat, dan template resmi. Pakai yang berstatus Berlaku.</p></div><div class="aksi">' + tombolUsul('Aset Perusahaan') + '</div></div>' + (x.length ? '<table class="tabel"><thead><tr><th>Aset</th><th>Status</th><th class="t-lebar">Format</th><th class="t-lebar">Diperbarui</th><th><span class="sr">Unduh</span></th></tr></thead><tbody>' + x.map(function (d) {
      return '<tr><td><a href="' + tautanDok(d) + '"><small>' + h(d.jenis) + '</small><strong>' + h(d.judul) + '</strong></a>' + lencanaBatas(d) + '</td><td>' + status(d.status) + '</td><td class="t-lebar">' + h((d.nama_berkas.split('.').pop() || '').toUpperCase()) + ' <span class="redup">' + ukuran(d.ukuran) + '</span></td><td class="t-lebar">' + tanggal(d.diperbarui_pada) + '</td><td>' + (d.nama_berkas && d.unduh && d.status !== 'Dicabut' ? '<button class="btn" data-aksi="unduh" data-id="' + h(d.id) + '">' + ik('unduh') + 'Unduh</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>' : kosong('aset', 'Belum ada aset', level() >= 2 ? 'Tambahkan logo resmi atau template kop surat.' : 'Punya logo atau template resmi? Usulkan agar bisa dipakai semua orang.'));
  },
  aksi: { unduh: function (el, b) { unduhBerkas(b, b.dataset.id); } }
};

/* ---------- Wajib baca ---------- */
Halaman.baca = {
  judul: 'Wajib baca', level: 1, data: ['dok.semua', 'baca.list'], ingat: { tab: '' },
  gambar: function (el, q) { if (q.tab) { this.ingat.tab = q.tab; App.gantiUrl('baca'); } this.segar(el); },
  segar: function (el) {
    var x = Baca.data(), s = this.ingat, belum = Baca.tugas(), sudah = x.tugas.filter(function (t) { return t.dibaca_pada && Dok.get(t.dokumen); }).sort(function (a, b) { return a.dibaca_pada < b.dibaca_pada ? 1 : -1; }), rekap = x.rekap.filter(function (r) { return Dok.get(r.dokumen); });
    var tab = [['saya', 'Tugas saya', belum.length]].concat(me().peninjau ? [['rekap', 'Rekap', rekap.length]] : []); if (!tab.some(function (t) { return t[0] === s.tab; })) s.tab = me().peninjau && !belum.length ? 'rekap' : 'saya';
    var isi, dokSel = function (d, u) { return '<a href="' + u + '"><small>' + h(Dok.nama(d)) + '</small><strong>' + h(d.judul) + '</strong></a>'; };
    if (s.tab === 'saya') isi = belum.length + sudah.length ? '<table class="tabel"><thead><tr><th>Dokumen</th><th>Batas waktu</th><th>Status</th></tr></thead><tbody>' + belum.concat(sudah).map(function (t) { return '<tr><td>' + dokSel(Dok.get(t.dokumen), tautanDok(Dok.get(t.dokumen))) + '</td><td>' + Baca.tenggat(t.batas, t.dibaca_pada) + '</td><td>' + (t.dibaca_pada ? '<span class="st st-berlaku">' + ik('cek') + 'Dibaca ' + tanggal(waktuWib(t.dibaca_pada)) + '</span>' : '<span class="st st-diubah">' + ik('jam') + 'Belum dibaca</span>') + '</td></tr>'; }).join('') + '</tbody></table>' : kosong('baca', 'Tidak ada bacaan wajib', 'Dokumen yang wajib Anda baca akan muncul di sini.');
    else isi = rekap.length ? '<table class="tabel"><thead><tr><th>Dokumen</th><th>Sudah membaca</th><th>Batas waktu</th><th class="t-lebar">Untuk</th></tr></thead><tbody>' + rekap.sort(function (a, b) { return b.aktif - a.aktif; }).map(function (r) { var n = r.sudah.length, t = n + r.belum.length; return '<tr><td>' + dokSel(Dok.get(r.dokumen), '#/rekap?id=' + encodeURIComponent(r.id)) + '<span class="t-hp">' + h(Baca.divisi(r)) + '</span></td><td>' + (r.aktif ? '<span class="maju"><i><b style="width:' + (t ? n / t * 100 : 0) + '%"></b></i>' + angka(n) + ' dari ' + angka(t) + '</span>' : angka(n) + ' orang') + '</td><td>' + (r.aktif ? Baca.tenggat(r.batas, !r.belum.length) : '<span class="redup">Selesai</span>') + '</td><td class="t-lebar">' + h(Baca.divisi(r)) + '</td></tr>'; }).join('') + '</tbody></table>' : kosong('baca', 'Belum ada dokumen wajib baca', level() >= 2 ? 'Buka sebuah regulasi atau dokumen eksternal, lalu pilih Wajibkan baca.' : 'Dokumen yang diwajibkan Admin untuk divisi Anda akan muncul di sini.', level() >= 2 ? '<a class="btn" href="#/pustaka">Ke Pustaka</a>' : '');
    el.innerHTML = '<div class="kepala"><div><h1>Wajib baca</h1><p class="redup">Buka dokumennya, lalu tekan Sudah dibaca.</p></div></div>' + (tab.length > 1 ? '<div class="tab" role="tablist">' + tab.map(function (t) { return '<button role="tab" aria-selected="' + (t[0] === s.tab) + '" data-aksi="tab" data-tab="' + t[0] + '">' + t[1] + ' <span>' + angka(t[2]) + '</span></button>'; }).join('') + '</div>' : '') + isi;
  },
  aksi: { tab: function (el, b) { Halaman.baca.ingat.tab = b.dataset.tab; Halaman.baca.segar(el); } }
};
function waktuWib(s) { return new Date(Date.parse(s) + 7 * 36e5).toISOString(); }
Halaman.rekap = {
  judul: 'Rekap baca', induk: 'baca', level: 1, boleh: function () { return !!me().peninjau; }, data: ['dok.semua', 'baca.list'],
  cari: function (id) { return Baca.data().rekap.filter(function (r) { return r.id === id && Dok.get(r.dokumen); })[0]; },
  gambar: function (el, q) { this.segar(el, q); },
  baris: function (r) {
    var o = Baca.data().orang, u = function (a, b) { return o[a[0]][1].localeCompare(o[b[0]][1], 'id') || o[a[0]][0].localeCompare(o[b[0]][0], 'id'); };
    return { belum: r.belum.slice().sort(u), sudah: r.sudah.slice().sort(function (a, b) { return a[1] < b[1] ? 1 : -1; }), o: o };
  },
  segar: function (el, q) {
    var r = this.cari(q.id); if (!r) { el.innerHTML = kosong('kunci', 'Rekap tidak ditemukan', 'Rekap ini tidak ada atau Anda tidak memiliki izin untuk melihatnya.', '<a class="btn" href="#/baca">Ke Wajib baca</a>'); return; }
    var d = Dok.get(r.dokumen), x = this.baris(r), n = r.sudah.length, t = n + r.belum.length, org = function (i) { return '<span class="rg-t"><strong>' + h(x.o[i][0]) + '</strong><small>' + h(x.o[i][1]) + '</small></span>'; };
    el.innerHTML = '<a class="balik" href="#/baca" data-aksi="balik">' + ik('kembali') + 'Kembali</a><div class="kepala"><div class="judul-dok"><p>' + h(Dok.nama(d)) + '</p><h1>' + h(d.judul) + '</h1><p class="redup">' + h(Baca.divisi(r)) + ' · batas ' + tanggal(r.batas) + (r.oleh ? ' · ditetapkan ' + h(r.oleh) + ', ' + tanggal(waktuWib(r.dibuat_pada)) : '') + '</p>' + (r.catatan ? '<p class="redup">Catatan: ' + h(r.catatan) + '</p>' : '') + '</div><div class="aksi"><a class="btn" href="' + tautanDok(d) + '">Buka dokumen</a><button class="btn" data-aksi="excel">' + ik('unduh') + 'Excel</button>' + (level() >= 2 && r.aktif ? '<button class="btn" data-aksi="ubah">' + ik('edit') + 'Ubah</button><button class="btn" data-aksi="henti">Hentikan</button>' : '') + '</div></div>' +
      (r.aktif ? '<p class="maju besar"><i><b style="width:' + (t ? n / t * 100 : 0) + '%"></b></i><span><b>' + angka(n) + ' dari ' + angka(t) + ' orang</b> sudah membaca</span></p>' : '<p class="tenang">Penugasan ini sudah tidak aktif. Catatan di bawah tetap disimpan sebagai bukti.</p>') +
      '<div class="dua rk">' + (r.aktif ? '<section class="kartu"><header><h2>Belum membaca (' + angka(r.belum.length) + ')</h2></header>' + (x.belum.length ? '<ul class="ringkas nm-baca">' + x.belum.map(function (i) { return '<li>' + org(i[0]) + '<span class="rg-k">' + Baca.tenggat(i[1]) + '</span></li>'; }).join('') + '</ul>' : '<p class="tenang">Semua orang sudah membaca.</p>') + '</section>' : '') +
      '<section class="kartu"><header><h2>Sudah membaca (' + angka(n) + ')</h2></header>' + (n ? '<ul class="ringkas nm-baca">' + x.sudah.map(function (i) { return '<li>' + org(i[0]) + '<span class="rg-k wkt">' + waktu(i[1]) + '</span></li>'; }).join('') + '</ul>' : '<p class="tenang">Belum ada yang menandai sudah dibaca.</p>') + '</section></div>';
  },
  aksi: {
    balik: function (el, b, e) { if (App.langkah > 1) { e.preventDefault(); history.back(); } },
    ubah: function (el, b, e, q) { Baca.atur(Dok.get(Halaman.rekap.cari(q.id).dokumen)); },
    henti: function (el, b, e, q) { dialog({ judul: 'Hentikan wajib baca?', isi: '<p>Dokumen ini hilang dari daftar tugas semua orang. Catatan siapa yang sudah membaca tetap disimpan.</p>', tombol: 'Hentikan', bahaya: true, kirim: function () { return Data.tulis('baca.henti', { id: q.id }, ['baca.list'], { ringan: true }).then(function () { toast('Penugasan dihentikan.'); }); } }); },
    excel: function (el, b, e, q) {
      var r = Halaman.rekap.cari(q.id), d = Dok.get(r.dokumen), x = Halaman.rekap.baris(r);
      simpanFile(buatExcel([{ nama: 'Rekap baca', lebar: [28, 20, 16, 20, 16, 60], baris: [['Nama', 'Divisi', 'Status', 'Dibaca pada (WIB)', 'Batas waktu', 'Dokumen']].concat(x.belum.map(function (i) { return [x.o[i[0]][0], x.o[i[0]][1], 'Belum dibaca', '', i[1], Dok.nama(d) + ': ' + d.judul]; }), x.sudah.map(function (i) { return [x.o[i[0]][0], x.o[i[0]][1], 'Sudah dibaca', waktu(i[1]), r.batas, Dok.nama(d) + ': ' + d.judul]; })) }]), 'Rekap Baca ' + Dok.nama(d).replace(/[\/\\:*?"<>|]/g, ' ') + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }
  }
};

/* ---------- Usulan ---------- */
Halaman.usulan = {
  judul: 'Usulan dan laporan', level: 1, data: ['usulan.list', 'laporan.list', 'dok.semua'], ingat: { tab: '' },
  gambar: function (el, q) { if (q.tab) { this.ingat.tab = q.tab; App.gantiUrl('usulan'); } this.segar(el); },
  segar: function (el) {
    var d = Data.lihat('usulan.list'), s = this.ingat, isi = { tinjau: d.filter(function (u) { return u.tinjau && u.status === 'Menunggu'; }), saya: d.filter(function (u) { return u.milik; }), riwayat: d.filter(function (u) { return u.tinjau && u.status !== 'Menunggu'; }), lapor: Lapor.semua() };
    var tab = [['tinjau', 'Perlu ditinjau'], ['saya', 'Usulan saya'], ['riwayat', 'Riwayat'], ['lapor', level() >= 2 ? 'Laporan' : 'Laporan saya']].filter(function (t) { return t[0] === 'lapor' ? true : t[0] === 'saya' ? level() < 2 || isi.saya.length : me().peninjau; }); if (!tab.some(function (t) { return t[0] === s.tab; })) s.tab = tab[0][0];
    var x0 = isi.lapor.filter(function (l) { return l.status === 'Menunggu'; }).length, x = isi[s.tab], K = { tinjau: ['Tidak ada yang perlu ditinjau', 'Usulan baru akan muncul di sini.'], saya: ['Belum ada usulan', 'Ada regulasi, logo, atau template yang belum tersedia? Usulkan di sini.'], riwayat: ['Belum ada riwayat', 'Usulan yang sudah diputuskan akan muncul di sini.'], lapor: ['Belum ada laporan', 'Menemukan kesalahan? Buka dokumennya, lalu tekan Laporkan kesalahan.'] }[s.tab];
    el.innerHTML = '<div class="kepala"><div><h1>Usulan dan laporan</h1><p class="redup">' + (me().peninjau ? (level() >= 2 ? 'Usulan dari semua divisi.' : 'Usulan dari divisi ' + h(me().divisi) + '.') : 'Usulan Anda diperiksa atasan divisi atau Admin sebelum tampil di Pustaka.') + '</p></div><div class="aksi">' + tombolUsul() + '</div></div>' +
      (tab.length > 1 ? '<div class="tab" role="tablist">' + tab.map(function (t) { return '<button role="tab" aria-selected="' + (t[0] === s.tab) + '" data-aksi="tab" data-tab="' + t[0] + '">' + t[1] + ' <span>' + angka(t[0] === 'lapor' && level() >= 2 ? x0 : isi[t[0]].length) + '</span></button>'; }).join('') + '</div>' : '') +
      (x.length && s.tab === 'lapor' ? '<table class="tabel"><thead><tr><th>Dokumen</th><th>Status</th><th class="t-lebar">Pelapor</th><th class="t-lebar">Dilaporkan</th></tr></thead><tbody>' + x.map(function (l) { var d = Dok.get(l.dokumen_id); return '<tr><td><a href="' + tautanDok(d) + '"><small>' + h(l.jenis) + '</small><strong>' + h(Dok.nama(d) + ': ' + d.judul) + '</strong></a><span class="t-hp">' + h(l.pelapor) + ' · ' + tanggal(waktuWib(l.dilaporkan_pada)) + '</span></td><td>' + status(l.status) + '</td><td class="t-lebar">' + h(l.pelapor) + '<br><small>' + h(l.divisi) + '</small></td><td class="t-lebar">' + tanggal(waktuWib(l.dilaporkan_pada)) + '</td></tr>'; }).join('') + '</tbody></table>' : x.length ? '<table class="tabel"><thead><tr><th>Usulan</th><th>Status</th><th class="t-lebar">Pengusul</th><th class="t-lebar">Diusulkan</th></tr></thead><tbody>' + x.map(function (u) { return '<tr><td><a href="#/usul?id=' + encodeURIComponent(u.id) + '"><small>' + h(Dok.nama(u)) + '</small><strong>' + h(u.judul) + '</strong></a><span class="t-hp">' + h(u.pengusul) + ' · ' + tanggal(u.diusulkan_pada) + '</span></td><td>' + status(u.status) + '</td><td class="t-lebar">' + h(u.pengusul) + '<br><small>' + h(u.divisi) + '</small></td><td class="t-lebar">' + tanggal(u.diusulkan_pada) + '</td></tr>'; }).join('') + '</tbody></table>' : kosong('usulan', K[0], K[1]));
  },
  aksi: { tab: function (el, b) { Halaman.usulan.ingat.tab = b.dataset.tab; Halaman.usulan.segar(el); } }
};
Halaman.usul = {
  judul: 'Usulan', induk: 'usulan', level: 1, data: ['usulan.list'],
  cari: function (id) { return Data.lihat('usulan.list').filter(function (u) { return u.id === id; })[0]; },
  gambar: function (el, q) {
    var u = this.cari(q.id); this.tutup();
    if (!u) { el.innerHTML = kosong('kunci', 'Usulan tidak ditemukan', 'Usulan ini tidak ada atau Anda tidak memiliki izin untuk melihatnya.', '<a class="btn" href="#/usulan">Ke Usulan</a>'); return; }
    el.innerHTML = '<a class="balik" href="#/usulan" data-aksi="balik">' + ik('kembali') + 'Kembali</a><div class="rinci"><div data-info></div><section class="pv" aria-label="Pratinjau"></section></div>'; this.info(el, u);
    this.bersih = pasangPratinjau(el.querySelector('.pv'), { id: u.id, usulan: 1, tingkat_akses: 'Umum', nama_berkas: u.nama_berkas, mime: u.mime, ukuran: u.ukuran });
  },
  segar: function (el, q) { var u = this.cari(q.id); if (!u || !el.querySelector('[data-info]')) return this.gambar(el, q); this.info(el, u); },
  tutup: function () { if (this.bersih) { this.bersih(); this.bersih = null; } },
  info: function (el, u) {
    var b = function (l, v) { return v ? '<div><dt>' + l + '</dt><dd>' + v + '</dd></div>' : ''; }, antre = u.status === 'Menunggu';
    el.querySelector('[data-info]').innerHTML = '<div class="judul-dok"><p>' + h(Dok.nama(u)) + '</p><h1>' + h(u.judul) + '</h1><div class="lencana">' + status(u.status) + '</div></div>' + (u.alasan ? '<div class="awas ' + (STATUS[u.status] || [])[1] + '" role="note">' + ik('awas') + '<div><b>Catatan ' + h(u.pemutus) + '</b><p>' + h(u.alasan) + '</p></div></div>' : '') +
      '<div class="aksi">' + (antre && u.tinjau ? '<button class="btn utama" data-aksi="setujui">' + ik('cek') + 'Setujui</button><button class="btn" data-aksi="tolak">Tolak</button>' : '') + (u.dokumen_id ? '<a class="btn utama" href="#/dokumen?id=' + encodeURIComponent(u.dokumen_id) + '">Lihat di Pustaka</a>' : '') + (u.nama_berkas ? '<button class="btn" data-aksi="unduh">' + ik('unduh') + 'Unduh</button>' : '') + (u.url_sumber ? '<a class="btn" href="' + h(/^https?:/i.test(u.url_sumber) ? u.url_sumber : '#') + '" target="_blank" rel="noopener noreferrer">' + ik('luar') + 'Sumber</a>' : '') + (antre && u.milik ? '<button class="btn" data-aksi="batal">Batalkan usulan</button>' : '') + '</div>' +
      '<dl class="data">' + b('Pengusul', h(u.pengusul) + (u.divisi ? ', ' + h(u.divisi) : '')) + b('Diusulkan', waktu(u.diusulkan_pada)) + b('Kategori', h(u.kategori)) + b('Penerbit', h(u.penerbit)) + b('Topik', h(u.topik)) + b('Berkas', u.nama_berkas && h(u.nama_berkas) + ' <span class="redup">' + ukuran(u.ukuran) + '</span>') + b('Alasan usulan', h(u.catatan).replace(/\n/g, '<br>')) + b('Diputuskan', u.pemutus && h(u.pemutus) + ', ' + waktu(u.diputuskan_pada)) + '</dl>';
  },
  aksi: {
    balik: function (el, b, e) { if (App.langkah > 1) { e.preventDefault(); history.back(); } },
    'ulang-berkas': function (el, b, e, q) { Halaman.usul.gambar(el, q); },
    unduh: function (el, b, e, q) { unduhBerkas(b, q.id, 1); },
    setujui: function (el, b, e, q) { sibuk(b, Data.tulis('usulan.putuskan', { id: q.id, setuju: true }, ['usulan.list', 'auth.boot', 'dok.semua'])).then(function () { toast('Usulan disetujui dan tampil di Pustaka.'); }, gagal); },
    tolak: function (el, b, e, q) { dialog({ judul: 'Tolak usulan?', isi: kolom('Alasan', 'alasan', '', { panjang: 3, wajib: 1, bantu: 'Pengusul akan membaca alasan ini', at: ' maxlength="500"' }), tombol: 'Tolak usulan', bahaya: true, kirim: function (v) { return Data.tulis('usulan.putuskan', { id: q.id, setuju: false, alasan: v.alasan }, ['usulan.list', 'auth.boot', 'dok.semua']).then(function () { toast('Usulan ditolak.'); }); } }); },
    batal: function (el, b, e, q) { dialog({ judul: 'Batalkan usulan?', isi: '<p>Usulan ini tidak akan ditinjau lagi.</p>', tombol: 'Batalkan usulan', bahaya: true, kirim: function () { return Data.tulis('usulan.batal', { id: q.id }, ['usulan.list', 'auth.boot', 'dok.semua']).then(function () { toast('Usulan dibatalkan.'); }); } }); }
  }
};
Halaman.usulkan = {
  judul: 'Usulkan dokumen', induk: 'usulan', level: 1, data: ['dok.semua'], tetap: true,
  gambar: function (el, q) {
    if (level() >= 2) return App.pergi('form', q, true);
    var diri = this, kat = q.kategori === 'Aset Perusahaan' ? q.kategori : 'Regulasi';
    el.innerHTML = '<div class="kepala"><div><h1>Usulkan dokumen</h1><p class="redup">Diperiksa atasan divisi atau Admin sebelum tampil di Pustaka.</p></div></div><form class="kartu formulir" novalidate><fieldset>' + kolom('Kategori', 'kategori', kat, { wajib: 1, pilih: [['Regulasi', 'Regulasi'], ['Dokumen Eksternal', 'Dokumen eksternal'], ['Aset Perusahaan', 'Aset perusahaan: logo, kop surat, template']] }) + kolom('Jenis', 'jenis', '', { wajib: 1, saran: [] }) + kolom('Judul', 'judul', '', { wajib: 1, panjang: 2, kelas: 'penuh' }) + kolom('Nomor', 'nomor', '') + kolom('Tahun', 'tahun', '', { at: ' inputmode="numeric" maxlength="4"' }) + kolom('Penerbit', 'penerbit', '', { saran: Dok.unik('penerbit') }) + kolom('Topik', 'topik', '', { saran: Dok.unik('topik') }) + kotakBerkas('') + kolom('Tautan sumber', 'url_sumber', '', { tipe: 'url', kelas: 'penuh', at: ' placeholder="https://"', bantu: 'Boleh diisi sebagai pengganti berkas' }) + kolom('Alasan usulan', 'catatan', '', { panjang: 2, kelas: 'penuh', at: ' placeholder="Opsional, misalnya: dipakai untuk pengujian air limbah"' }) + '</fieldset><p class="galat" role="alert" hidden></p><footer><button type="button" class="btn" data-aksi="batal">Batal</button><button class="btn utama">Kirim usulan</button></footer></form>';
    var f = el.querySelector('form'), g = f.querySelector('.galat'), kb = pasangBerkas(f, function () { return f.kategori.value === 'Aset Perusahaan' ? 'aset' : ''; });
    var atur = function () { var A = f.kategori.value === 'Aset Perusahaan'; ['nomor', 'tahun', 'penerbit', 'topik', 'url_sumber'].forEach(function (k) { f[k].closest('.kol').hidden = A; }); wajibRegulasi(f); f.querySelector('#k_jenis_s').innerHTML = jenisSaran(f.kategori.value).map(function (s) { return '<option value="' + h(s) + '">'; }).join(''); f.judul.placeholder = A ? 'Misalnya: Logo Eka Akurasi Envitama, warna penuh' : ''; kb.segar(); };
    f.addEventListener('change', function (e) { if (e.target === f.kategori) atur(); }); atur();
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var b = f.querySelector('footer .utama'); if (b.disabled) return; g.hidden = true; var v = isiForm(f); if (v.kategori === 'Aset Perusahaan') v.nomor = v.tahun = v.penerbit = v.topik = v.url_sumber = '';
      sibuk(b, kb.ambil().then(function (x) { var p = { data: v }; if (x) p.berkas = x; return Data.tulis('usulan.kirim', p, ['usulan.list', 'auth.boot', 'dok.semua']); })).then(function (r) { toast('Usulan terkirim.'); if (el.isConnected && App.kini.h === diri) App.pergi('usul', { id: r.id }, true); }, function (x) {
        if (x.code === 'PERLU_MASUK') return; g.innerHTML = h(x.message) + (x.code === 'GANDA' ? ' <a href="#/dokumen?id=' + encodeURIComponent(x.info.id) + '">Buka dokumennya</a>' : ''); g.hidden = false; tandai(f, x); g.scrollIntoView({ block: 'nearest' });
      });
    });
  },
  aksi: { batal: function () { history.length > 1 ? history.back() : App.pergi('usulan'); } }
};

/* ---------- Kotak berkas, dipakai formulir dokumen dan usulan ---------- */
var MIME = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', svg: 'image/svg+xml' };
function kotakBerkas(ada) { return '<div class="kol penuh"><label for="k_file">Berkas</label><label class="lepas" for="k_file">' + ik('berkas') + '<span data-nama>' + (ada ? h(ada) + '<small>Pilih berkas baru untuk mengganti</small>' : 'Pilih atau seret berkas ke sini<small></small>') + '</span></label><input type="file" id="k_file" class="sr"></div>'; }
/* jenis() → 'batas' untuk dokumen terbatas, 'aset' untuk aset perusahaan, '' untuk lainnya */
function pasangBerkas(f, jenis, ada) {
  var file = null, inp = f.querySelector('#k_file'), lp = f.querySelector('.lepas'), maks = (Data.lihat('auth.boot') || {}).maks_mb || 10;
  var boleh = function () { return ['pdf', 'jpg', 'png'].concat(jenis() === 'batas' ? [] : ['docx', 'xlsx', 'pptx'], jenis() === 'aset' ? ['svg'] : []); }, sebut = function () { return boleh().map(function (x) { return x.toUpperCase(); }).join(', '); };
  var pilih = function (x) {
    if (!x) return; var e = x.name.split('.').pop().toLowerCase();
    if (boleh().indexOf(e === 'jpeg' ? 'jpg' : e) < 0) return toast('Jenis berkas yang diterima: ' + sebut() + '.', 'galat'); if (x.size > maks * 1048576) return toast('Ukuran berkas ' + ukuran(x.size) + ', maksimal ' + maks + ' MB.', 'galat');
    file = { isi: x, mime: MIME[e] }; lp.classList.add('ada'); lp.querySelector('[data-nama]').innerHTML = h(x.name) + '<small>' + ukuran(x.size) + '</small>';
  };
  inp.addEventListener('change', function () { pilih(inp.files[0]); });
  ['dragover', 'dragleave', 'drop'].forEach(function (n) { lp.addEventListener(n, function (e) { e.preventDefault(); lp.classList.toggle('atas', n === 'dragover'); if (n === 'drop') pilih(e.dataTransfer.files[0]); }); });
  return {
    inp: inp,
    segar: function () { inp.accept = '.jpeg,' + boleh().map(function (x) { return '.' + x; }).join(','); if (!file && !ada) lp.querySelector('small').textContent = sebut() + ', maksimal ' + maks + ' MB'; },
    ambil: function () { return file ? file.isi.arrayBuffer().then(function (x) { return { mime: file.mime, b64: b64(new Uint8Array(x)) }; }) : Promise.resolve(null); }
  };
}
function wajibRegulasi(f) { ['nomor', 'tahun', 'penerbit'].forEach(function (k) { var l = f[k].closest('.kol').querySelector('label'); l.innerHTML = l.textContent.replace(' *', '') + (f.kategori.value === 'Regulasi' ? ' <i title="wajib diisi">*</i>' : ''); }); }
function jenisSaran(kat) {
  var dasar = { Regulasi: ['Undang-Undang', 'Peraturan Pemerintah', 'Peraturan Menteri', 'Keputusan Menteri', 'Peraturan Daerah'], 'Dokumen Eksternal': ['SNI', 'Pedoman', 'Manual Alat'], 'Aset Perusahaan': ['Logo', 'Template Kop Surat', 'Template Presentasi', 'Template Penawaran', 'Kartu Nama', 'Company Profile'], Legalitas: ['NIB', 'Akta', 'Izin Usaha', 'Sertifikat Akreditasi'] }[kat] || [];
  return gabung(dasar, Dok.unik('jenis', Dok.semua().filter(function (d) { return d.kategori === kat; })));
}

/* ---------- Legalitas ---------- */
Halaman.legalitas = {
  judul: 'Legalitas', level: 1, data: ['dok.semua'], boleh: function () { return !!me().legalitas; },
  gambar: function (el) { this.segar(el); },
  segar: function (el) {
    var x = Dok.aktif().filter(function (d) { return d.kategori === 'Legalitas'; }).sort(function (a, b) { return (a.tanggal_berakhir || '9') < (b.tanggal_berakhir || '9') ? -1 : 1; });
    el.innerHTML = '<div class="kepala"><div><h1>Legalitas perusahaan</h1><p class="redup">Setiap pembukaan dan unduhan dicatat.</p></div><div class="aksi">' + (level() === 3 ? '<a class="btn utama" href="#/form?kategori=Legalitas">' + ik('tambah') + 'Tambah legalitas</a>' : '') + '</div></div>' + (x.length ? '<table class="tabel"><thead><tr><th>Dokumen</th><th>Masa berlaku</th><th class="t-lebar">Berakhir</th><th class="t-lebar">Penerbit</th><th class="t-lebar">Status</th></tr></thead><tbody>' + x.map(function (d) {
      return '<tr><td><a href="' + tautanDok(d) + '"><small>' + h(Dok.nama(d)) + '</small><strong>' + h(d.judul) + '</strong></a><span class="t-hp">' + (d.tanggal_berakhir ? 'Berakhir ' + tanggal(d.tanggal_berakhir) : '') + '</span></td><td>' + (d.tanggal_berakhir ? sisa(d.tanggal_berakhir) : '<span class="redup">Tanpa batas</span>') + '</td><td class="t-lebar">' + tanggal(d.tanggal_berakhir) + '</td><td class="t-lebar">' + h(d.penerbit) + '</td><td class="t-lebar">' + status(d.status) + '</td></tr>';
    }).join('') + '</tbody></table>' : kosong('legalitas', 'Belum ada legalitas', level() === 3 ? 'Tambahkan NIB, akta, izin, atau sertifikat perusahaan.' : 'Belum ada dokumen legalitas yang dapat Anda lihat.'));
  }
};

/* ---------- Formulir dokumen ---------- */
Halaman.form = {
  judul: 'Dokumen', induk: 'pustaka', level: 2, data: ['dok.semua'], tetap: true,
  gambar: function (el, q) {
    var d = q.id ? Dok.get(q.id) : { kategori: q.kategori || 'Regulasi', status: q.kategori === 'Aset Perusahaan' ? 'Berlaku' : 'Belum Diverifikasi', tingkat_akses: 'Umum' }, sup = level() === 3, diri = this;
    if (!d || (q.id && !d.kelola)) { el.innerHTML = kosong('kunci', 'Tidak dapat diubah', 'Dokumen ini tidak ada atau hanya dapat diubah Super Admin.', '<a class="btn" href="#/pustaka">Ke Pustaka</a>'); return; }
    el.innerHTML = '<div class="kepala"><h1>' + (q.id ? 'Ubah dokumen' : 'Tambah dokumen') + '</h1></div><form class="kartu formulir" novalidate>' +
      '<fieldset><legend>Identitas</legend>' + kolom('Kategori', 'kategori', d.kategori, { wajib: 1, pilih: ['Regulasi', 'Dokumen Eksternal', 'Aset Perusahaan'].concat(sup ? ['Legalitas'] : []) }) + kolom('Jenis', 'jenis', d.jenis, { wajib: 1, saran: jenisSaran(d.kategori) }) +
      kolom('Nomor', 'nomor', d.nomor, {}) + kolom('Tahun', 'tahun', d.tahun, { at: ' inputmode="numeric" maxlength="4"' }) + kolom('Judul', 'judul', d.judul, { wajib: 1, panjang: 2, kelas: 'penuh' }) + kolom('Penerbit', 'penerbit', d.penerbit, { saran: Dok.unik('penerbit') }) + kolom('Topik', 'topik', d.topik, { saran: Dok.unik('topik'), bantu: 'Pisahkan dengan koma bila lebih dari satu' }) + '</fieldset>' +
      '<fieldset><legend>Masa berlaku dan status</legend>' + kolom('Tanggal terbit', 'tanggal_terbit', d.tanggal_terbit, { tipe: 'date' }) + kolom('Mulai berlaku', 'tanggal_berlaku', d.tanggal_berlaku, { tipe: 'date' }) + kolom('Berakhir', 'tanggal_berakhir', d.tanggal_berakhir, { tipe: 'date', bantu: 'Kosongkan bila tanpa batas waktu' }) + kolom('Status', 'status', d.status, { wajib: 1, pilih: ['Berlaku', 'Diubah', 'Dicabut', 'Belum Diverifikasi'] }) + kolom('Tanggal verifikasi', 'tanggal_verifikasi', d.tanggal_verifikasi, { tipe: 'date', bantu: 'Kapan status terakhir dicek ke sumber resmi' }) + kolom('Tautan sumber resmi', 'url_sumber', d.url_sumber, { tipe: 'url', at: ' placeholder="https://"' }) + '</fieldset>' +
      '<fieldset><legend>Berkas dan akses</legend>' + kotakBerkas(d.nama_berkas) + (sup ? kolom('Tingkat akses', 'tingkat_akses', d.tingkat_akses, { wajib: 1, pilih: [['Umum', 'Umum: semua staf aktif'], ['Terbatas', 'Terbatas: hanya yang diberi izin']] }) : '') + kolom('Catatan', 'catatan', d.catatan, { panjang: 2, kelas: 'penuh' }) + '</fieldset>' +
      '<p class="galat" role="alert" hidden></p><footer><button type="button" class="btn" data-aksi="batal">Batal</button><button class="btn utama">Simpan dokumen</button></footer></form>';
    var f = el.querySelector('form'), g = f.querySelector('.galat');
    var batas = function () { return f.kategori.value === 'Legalitas' || (f.tingkat_akses && f.tingkat_akses.value !== 'Umum'); }, kb = pasangBerkas(f, function () { return batas() ? 'batas' : f.kategori.value === 'Aset Perusahaan' ? 'aset' : ''; }, d.nama_berkas);
    var atur = function () {
      var L = f.kategori.value === 'Legalitas'; if (f.tingkat_akses) { if (L) f.tingkat_akses.value = 'Terbatas'; f.tingkat_akses.disabled = L; }
      wajibRegulasi(f); f.querySelector('#k_jenis_s').innerHTML = jenisSaran(f.kategori.value).map(function (s) { return '<option value="' + h(s) + '">'; }).join('');
      f.tanggal_verifikasi.closest('.kol').hidden = f.status.value === 'Belum Diverifikasi'; if (f.status.value !== 'Belum Diverifikasi' && !f.tanggal_verifikasi.value) f.tanggal_verifikasi.value = hariIni();
      kb.segar();
    };
    f.addEventListener('change', function (e) { if (e.target !== kb.inp) atur(); }); atur();
    f.addEventListener('submit', function (e) { e.preventDefault(); kirim(false); });
    function kirim(tetap) {
      var v = isiForm(f), b = f.querySelector('footer .utama'); if (b.disabled) return; v.tingkat_akses = f.tingkat_akses ? f.tingkat_akses.value : 'Umum'; g.hidden = true;
      sibuk(b, kb.ambil().then(function (x) {
        var p = { data: v, tetap_simpan: tetap }; if (q.id) { p.id = q.id; p.versi = d.diperbarui_pada; } if (x) p.berkas = x; return Data.tulis('dok.simpan', p);
      })).then(function (r) { toast('Dokumen disimpan.'); if (el.isConnected && App.kini.h === diri) App.pergi('dokumen', { id: r.id }, true); }, function (x) {
        if (x.code === 'GANDA') return dialog({ judul: 'Sudah terdaftar', isi: '<p>Dokumen dengan jenis, nomor, tahun, dan penerbit yang sama sudah ada:</p><p><a href="#/dokumen?id=' + encodeURIComponent(x.info.id) + '" data-tutup>' + h(x.info.judul) + '</a></p>', tombol: 'Tetap simpan', kirim: function () { kirim(true); } });
        if (x.code === 'PERLU_MASUK') return; g.textContent = x.message; g.hidden = false; tandai(f, x); g.scrollIntoView({ block: 'nearest' });
      });
    }
  },
  aksi: { batal: function () { history.length > 1 ? history.back() : App.pergi('pustaka'); } }
};
function gabung(a, b) { return a.concat(b.filter(function (x) { return a.indexOf(x) < 0; })); }

/* ---------- Pengguna ---------- */
Halaman.pengguna = {
  judul: 'Pengguna', level: 2, data: ['pengguna.list', 'dok.semua'], ingat: { tab: '', q: '' },
  gambar: function (el, q) {
    var s = this.ingat, diri = this; if (q.tab) s.tab = q.tab;
    if (!s.tab) s.tab = Data.lihat('pengguna.list').pengguna.some(function (u) { return u.status === 'Menunggu'; }) ? 'Menunggu' : 'Aktif';
    el.innerHTML = '<div class="kepala"><h1>Pengguna</h1><div class="aksi"><button class="btn" data-aksi="laporan">' + ik('unduh') + 'Laporan akses (Excel)</button></div></div><div class="tab" role="tablist"></div><div class="alat"><div class="cari">' + ik('cari') + '<input type="search" value="' + h(s.q) + '" placeholder="Cari nama, email, atau divisi" aria-label="Cari pengguna"></div></div><div data-daftar></div>';
    el.querySelector('input').addEventListener('input', function (e) { s.q = e.target.value; diri.segar(el); }); this.segar(el);
  },
  segar: function (el) {
    var d = Data.lihat('pengguna.list'), s = this.ingat, k = s.q.trim().toLowerCase(), hitung = function (t) { return d.pengguna.filter(function (u) { return u.status === t; }).length; };
    el.querySelector('.tab').innerHTML = ['Menunggu', 'Aktif', 'Nonaktif', 'Ditolak'].map(function (t) { return '<button role="tab" aria-selected="' + (t === s.tab) + '" data-aksi="tab" data-tab="' + t + '">' + t + ' <span>' + hitung(t) + '</span></button>'; }).join('');
    var x = d.pengguna.filter(function (u) { return u.status === s.tab && (u.nama + ' ' + u.email + ' ' + u.divisi).toLowerCase().indexOf(k) >= 0; }).sort(function (a, b) { return s.tab === 'Menunggu' ? (a.tanggal_daftar < b.tanggal_daftar ? -1 : 1) : a.nama.localeCompare(b.nama, 'id'); });
    el.querySelector('[data-daftar]').innerHTML = !x.length ? kosong('pengguna', s.tab === 'Menunggu' ? 'Tidak ada yang menunggu' : 'Tidak ada pengguna', s.tab === 'Menunggu' ? 'Pendaftaran baru akan muncul di sini.' : 'Tidak ada akun ' + s.tab.toLowerCase() + ' yang cocok.') : '<ul class="orang">' + x.map(function (u) {
      var izin = d.izin.filter(function (z) { return z.pengguna_id === u.id; }).length;
      return '<li><div class="inisial" aria-hidden="true">' + h(u.nama.slice(0, 1).toUpperCase()) + '</div><div class="or-i"><strong>' + h(u.nama) + '</strong><span>' + h(u.email) + '</span><span>' + h([u.jabatan, u.divisi].filter(String).join(', ')) + (u.nomor_wa ? ' · ' + h(u.nomor_wa) : '') + '</span>' + (u.status === 'Nonaktif' ? '<span>Keluar ' + tanggal(u.tanggal_keluar) + '</span>' : '') + '</div><div class="or-l">' + (u.peran !== 'Staf' ? '<span class="lbt biru">' + h(namaPeran(u.peran)) + '</span>' : '') + (izin ? '<span class="lbt">' + ik('kunci') + 'Izin legalitas</span>' : '') + '</div><div class="aksi">' +
        (u.status === 'Menunggu' ? '<button class="btn" data-aksi="putus" data-id="' + h(u.id) + '" data-ok="0">Tolak</button><button class="btn utama" data-aksi="putus" data-id="' + h(u.id) + '" data-ok="1">Setujui</button>' : u.status === 'Ditolak' ? '<button class="btn" data-aksi="putus" data-id="' + h(u.id) + '" data-ok="1">Setujui</button>' : level() === 3 || LEVEL_PERAN[u.peran] === 1 ? '<button class="btn" data-aksi="kelola" data-id="' + h(u.id) + '">Kelola</button>' : '') + '</div></li>';
    }).join('') + '</ul>';
  },
  orang: function (id) { return Data.lihat('pengguna.list').pengguna.filter(function (u) { return u.id === id; })[0]; },
  aksi: {
    tab: function (el, b) { Halaman.pengguna.ingat.tab = b.dataset.tab; Halaman.pengguna.segar(el); },
    putus: function (el, b) {
      var u = Halaman.pengguna.orang(b.dataset.id), ok = b.dataset.ok === '1', jalan = function (v) {
        var isi = ok ? { jabatan: v.jabatan, divisi: v.divisi, peran: v.peran || 'Staf' } : {};
        Data.optimis('pengguna.list', function (d) { d.pengguna.forEach(function (x) { if (x.id === u.id) Object.assign(x, isi, { status: ok ? 'Aktif' : 'Ditolak' }); }); }, 'pengguna.putuskan', Object.assign({ id: u.id, setuju: ok }, isi), ['pengguna.list', 'auth.boot']).then(function () { toast(ok ? u.nama + ' sudah bisa membuka pustaka.' : 'Pendaftaran ' + u.nama + ' ditolak.'); }, gagal);
      };
      ok ? setujuiPengguna(u, jalan) : dialog({ judul: 'Tolak pendaftaran?', isi: '<p>' + h(u.nama) + ' (' + h(u.email) + ') tidak akan bisa membuka dokumen. Anda masih bisa menyetujuinya nanti.</p>', tombol: 'Tolak', bahaya: true, kirim: jalan });
    },
    kelola: function (el, b) { kelolaPengguna(b.dataset.id); },
    laporan: function (el, b) {
      sibuk(b, API.panggil('log.list')).then(function (l) {
        var p = Data.lihat('pengguna.list').pengguna;
        simpanFile(buatExcel([{ nama: 'Pengguna', lebar: [28, 32, 18, 22, 20, 14, 12, 16, 16], baris: [['Nama', 'Email', 'Nomor WA', 'Jabatan', 'Divisi', 'Peran', 'Status', 'Bergabung', 'Keluar']].concat(p.map(function (u) { return [u.nama, u.email, u.nomor_wa, u.jabatan, u.divisi, namaPeran(u.peran), u.status, u.tanggal_bergabung, u.tanggal_keluar]; })) }, { nama: 'Riwayat akses', lebar: [20, 28, 26, 14, 12, 60], baris: [['Waktu (WIB)', 'Pengguna', 'Tindakan', 'Lingkup', 'Hasil', 'Keterangan']].concat(l.map(function (x) { return [waktu(x.waktu), x.nama, x.tindakan, x.lingkup, x.hasil, x.keterangan]; })) }]), 'Laporan Pengguna dan Akses ' + hariIni() + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      }).catch(gagal);
    }
  }
};
/* Pilihan select yang tetap memuat nilai lama walau sudah tidak ada di daftar pengaturan. */
function pilihan(daftar, kini) { var x = (daftar || []).slice(); if (kini && x.indexOf(kini) < 0) x.unshift(kini); return x; }
function peranUsulan(jabatan) { var j = String(jabatan || '').trim().toLowerCase(); return /^(spv|supervisor)\b/.test(j) ? 'SPV' : /^(manajer|manager)\b/.test(j) ? 'Manajer' : /^(kepala lab|direktur)/.test(j) ? 'Manajer' : 'Staf'; }
var ARTI_PERAN = { Staf: 'Mencari, membaca, dan mengusulkan dokumen.', SPV: 'Seperti Staf, ditambah meninjau usulan dan rekap baca divisinya.', Manajer: 'Seperti Staf, ditambah meninjau usulan dan rekap baca divisinya.', Admin: 'Mengelola dokumen, aset, dan staf, serta menyetujui pendaftaran.' };
function setujuiPengguna(u, jalan) {
  var b = Data.lihat('auth.boot') || {}, sup = level() === 3, awal = sup ? peranUsulan(u.jabatan) : 'Staf';
  dialog({
    judul: 'Setujui pendaftaran?', tombol: 'Setujui',
    isi: '<p><b>' + h(u.nama) + '</b><br><span class="redup">' + h(u.email) + (u.nomor_wa ? ' · ' + h(u.nomor_wa) : '') + '</span></p>' + kolom('Jabatan yang dipilih', 'jabatan', u.jabatan, { pilih: pilihan(b.jabatan, u.jabatan), bantu: 'Ganti bila tidak sesuai' }) + kolom('Divisi', 'divisi', u.divisi, { pilih: pilihan(b.divisi, u.divisi) }) +
      (sup ? kolom('Hak akses', 'peran', awal, { pilih: ['Staf', ['SPV', 'Supervisor'], 'Manajer', 'Admin'], bantu: ARTI_PERAN[awal] }) : '<p class="redup">Akun ini mendapat hak akses Staf. Hak akses Supervisor, Manajer, atau Admin ditetapkan oleh Super Admin.</p>'),
    siap: function (d) {
      var j = d.querySelector('[name=jabatan]'), p = d.querySelector('[name=peran]'); if (!p) return;
      var arti = function () { p.parentNode.querySelector('small').textContent = ARTI_PERAN[p.value]; };
      j.addEventListener('change', function () { p.value = peranUsulan(j.value); arti(); }); p.addEventListener('change', arti);
    },
    kirim: jalan
  });
}
function kelolaPengguna(id) {
  var u = Halaman.pengguna.orang(id), sup = level() === 3, P = ['pengguna.list', 'auth.boot'];
  var izin = function () { var z = Data.lihat('pengguna.list').izin.filter(function (x) { return x.pengguna_id === id; }); return z.length ? z.map(function (x) { var d = x.dokumen_id === 'SEMUA' ? null : Dok.get(x.dokumen_id); return '<li><span><b>' + h(x.dokumen_id === 'SEMUA' ? 'Semua legalitas' : d ? d.judul : 'Dokumen') + '</b><small>' + (x.boleh_unduh ? 'Lihat dan unduh' : 'Hanya lihat') + (x.berlaku_sampai ? ', sampai ' + tanggal(x.berlaku_sampai) : '') + '</small></span><button type="button" class="btn kecil" data-cabut="' + h(x.id) + '">Cabut</button></li>'; }).join('') : '<li class="nihil">Belum memiliki izin legalitas.</li>'; };
  dialog({
    judul: u.nama, kelas: 'lebar', tombol: 'Simpan data',
    isi: '<p class="redup">' + h(u.email) + ' · ' + status(u.status) + '</p><div class="g2">' + kolom('Nama', 'nama', u.nama, { wajib: 1 }) + kolom('Nomor WA', 'nomor_wa', u.nomor_wa, { tipe: 'tel' }) + kolom('Jabatan', 'jabatan', u.jabatan, { pilih: pilihan((Data.lihat('auth.boot') || {}).jabatan, u.jabatan) }) + kolom('Divisi', 'divisi', u.divisi, { saran: (Data.lihat('auth.boot') || {}).divisi || [] }) + kolom('Tanggal bergabung', 'tanggal_bergabung', u.tanggal_bergabung, { tipe: 'date' }) + '</div>' +
      (sup && u.status === 'Aktif' ? '<section class="bagian"><h3>Peran</h3><div class="sebaris"><select data-peran aria-label="Peran">' + ['Staf', 'SPV', 'Manajer', 'Admin', 'Super Admin'].map(function (p) { return '<option value="' + p + '"' + (p === u.peran ? ' selected' : '') + '>' + namaPeran(p) + '</option>'; }).join('') + '</select><button type="button" class="btn" data-ubah-peran>Ubah peran</button></div><p class="redup">Supervisor dan Manajer meninjau usulan dari divisinya. Admin mengelola dokumen dan staf. Super Admin juga mengatur legalitas dan peran.</p></section>' + (u.peran !== 'Super Admin' ? '<section class="bagian"><h3>Izin dokumen terbatas</h3><ul class="izin">' + izin() + '</ul><button type="button" class="btn" data-beri>' + ik('tambah') + 'Beri izin</button></section>' : '') : '') +
      (u.id !== me().id ? '<section class="bagian"><h3>' + (u.status === 'Aktif' ? 'Staf keluar' : 'Akun nonaktif') + '</h3><p class="redup">' + (u.status === 'Aktif' ? 'Semua sesi dan izin legalitas langsung dicabut. Riwayatnya tetap tersimpan.' : 'Keluar ' + tanggal(u.tanggal_keluar) + '. Bila diaktifkan lagi, izin legalitas harus diberikan ulang.') + '</p><button type="button" class="btn ' + (u.status === 'Aktif' ? 'bahaya' : '') + '" data-aktif>' + (u.status === 'Aktif' ? 'Nonaktifkan akun' : 'Aktifkan lagi') + '</button></section>' : ''),
    siap: function (d, tutup) {
      d.addEventListener('click', function (e) {
        var t = e.target.closest('button'); if (!t) return;
        if (t.dataset.cabut) sibuk(t, Data.tulis('izin.cabut', { id: t.dataset.cabut }, P)).then(function () { d.querySelector('.izin').innerHTML = izin(); toast('Izin dicabut.'); }, gagal);
        else if ('ubahPeran' in t.dataset) sibuk(t, Data.tulis('pengguna.peran', { id: id, peran: d.querySelector('[data-peran]').value }, P)).then(function () { tutup(); toast('Peran ' + u.nama + ' diubah.'); }, gagal);
        else if ('beri' in t.dataset) beriIzin(u, function () { var w = d.querySelector('.izin'); if (w) w.innerHTML = izin(); });
        else if ('aktif' in t.dataset) {
          if (u.status !== 'Aktif') sibuk(t, Data.tulis('pengguna.aktifkan', { id: id }, P)).then(function () { tutup(); toast('Akun ' + u.nama + ' aktif lagi.'); }, gagal);
          else dialog({ judul: 'Nonaktifkan ' + u.nama + '?', isi: kolom('Tanggal keluar', 'tanggal_keluar', hariIni(), { tipe: 'date', wajib: 1 }) + '<p class="redup">Akun ini langsung tidak bisa membuka aplikasi. Berkas yang sudah telanjur diunduh tidak bisa ditarik kembali.</p>', tombol: 'Nonaktifkan', bahaya: true, kirim: function (v) { return Data.tulis('pengguna.nonaktif', { id: id, tanggal_keluar: v.tanggal_keluar }, P).then(function () { tutup(); toast('Akun ' + u.nama + ' dinonaktifkan.'); }); } });
        }
      });
    },
    kirim: function (v) { return Data.tulis('pengguna.ubah', { id: id, versi: u.diperbarui_pada, data: v }, P).then(function () { toast('Data disimpan.'); }); }
  });
}
function beriIzin(u, selesai) {
  var x = Dok.aktif().filter(function (d) { return d.kategori === 'Legalitas' || d.tingkat_akses !== 'Umum'; });
  dialog({ judul: 'Beri izin untuk ' + u.nama, tombol: 'Beri izin', isi: kolom('Dokumen', 'dokumen_id', '', { pilih: [['', 'Pilih dokumen'], ['SEMUA', 'Semua legalitas']].concat(x.map(function (d) { return [d.id, Dok.nama(d) + ': ' + d.judul]; })) }) + kolom('Berlaku sampai', 'berlaku_sampai', '', { tipe: 'date', bantu: 'Kosongkan bila tanpa batas waktu' }) + centang('Boleh mengunduh', 'boleh_unduh', false), kirim: function (v) { if (!v.dokumen_id) throw new ApiError('VALIDASI', 'Pilih dokumen.', { kolom: 'dokumen_id' }); return Data.tulis('izin.beri', Object.assign({ pengguna_id: u.id }, v), ['pengguna.list', 'auth.boot']).then(function () { selesai(); toast('Izin diberikan.'); }); } });
}

/* ---------- Log ---------- */
Halaman.log = {
  judul: 'Log aktivitas', level: 2, data: ['log.list'], ingat: { q: '', lingkup: '' },
  gambar: function (el) {
    var s = this.ingat, diri = this; el.innerHTML = '<div class="kepala"><div><h1>Log aktivitas</h1><p class="redup">1.000 catatan terakhir, waktu dalam WIB.</p></div></div><div class="alat"><div class="cari">' + ik('cari') + '<input type="search" name="q" value="' + h(s.q) + '" placeholder="Cari nama, tindakan, atau dokumen" aria-label="Cari log"></div><select name="lingkup" aria-label="Lingkup">' + ['', 'Dokumen', 'Pengguna'].concat(level() === 3 ? ['Legalitas', 'Sistem'] : []).map(function (v) { return '<option value="' + v + '"' + (v === s.lingkup ? ' selected' : '') + '>' + (v || 'Semua lingkup') + '</option>'; }).join('') + '</select></div><div data-daftar></div>';
    el.querySelector('.alat').addEventListener('input', function (e) { s[e.target.name] = e.target.value; diri.segar(el); }); this.segar(el);
  },
  segar: function (el) {
    var s = this.ingat, k = s.q.trim().toLowerCase(), w = el.querySelector('[data-daftar]'), x = Data.lihat('log.list').filter(function (l) { return (!s.lingkup || l.lingkup === s.lingkup) && (l.nama + ' ' + l.tindakan + ' ' + l.keterangan).toLowerCase().indexOf(k) >= 0; });
    if (!x.length) { w.innerHTML = kosong('log', 'Tidak ada catatan', 'Belum ada aktivitas yang cocok.'); return; }
    w.innerHTML = '<table class="tabel log"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Tindakan</th><th class="t-lebar">Keterangan</th></tr></thead><tbody></tbody></table><div class="ujung"></div>';
    bertahap(w.querySelector('tbody'), w.querySelector('.ujung'), x, function (l) { return '<tr><td class="wkt">' + waktu(l.waktu) + '</td><td>' + h(l.nama) + '</td><td>' + h(l.tindakan) + (l.hasil === 'Ditolak' ? ' <span class="st st-dicabut">' + ik('larang') + 'Ditolak</span>' : '') + '<span class="t-hp">' + h(l.keterangan) + '</span></td><td class="t-lebar">' + h(l.keterangan) + '</td></tr>'; });
  }
};

/* ---------- Pengaturan ---------- */
Halaman.pengaturan = {
  judul: 'Pengaturan', level: 3, data: ['atur.ambil'], tetap: true,
  gambar: function (el) {
    var v = {}; Data.lihat('atur.ambil').forEach(function (r) { v[r.id] = r.nilai; });
    el.innerHTML = '<div class="kepala"><h1>Pengaturan</h1></div><form class="kartu formulir" novalidate><fieldset><legend>Umum</legend>' + kolom('Daftar divisi', 'DAFTAR_DIVISI', v.DAFTAR_DIVISI, { panjang: 2, kelas: 'penuh', bantu: 'Pilihan saat pendaftaran, pisahkan dengan koma' }) + kolom('Daftar jabatan', 'DAFTAR_JABATAN', v.DAFTAR_JABATAN || ((Data.lihat('auth.boot') || {}).jabatan || []).join(', '), { panjang: 2, kelas: 'penuh', bantu: 'Pilihan saat pendaftaran, pisahkan dengan koma. Hak akses tetap Anda tetapkan saat menyetujui.' }) + kolom('Ukuran berkas maksimal (MB)', 'MAKS_BERKAS_MB', v.MAKS_BERKAS_MB, { tipe: 'number', at: ' min="1" max="20"' }) + kolom('Pengingat legalitas (hari sebelum berakhir)', 'HARI_PENGINGAT', v.HARI_PENGINGAT) + kolom('Email pemberitahuan', 'NOTIF_EMAIL', v.NOTIF_EMAIL, { pilih: [['Ya', 'Aktif'], ['Tidak', 'Nonaktif']] }) + '</fieldset><p class="galat" role="alert" hidden></p><footer><button class="btn utama">Simpan pengaturan</button></footer></form>' +
      '<section class="kartu formulir"><h2>Impor daftar dokumen</h2><p>Pindahkan daftar dokumen dari Google Spreadsheet lain. Baris pertama harus berisi nama kolom, minimal <b>Jenis</b> dan <b>Judul</b>. Kolom lain yang dikenali: Nomor, Tahun, Penerbit, Topik, Tanggal Terbit, Status, Sumber, dan Link Berkas. Spreadsheet asal tidak diubah, dan impor aman diulang.</p><form data-impor class="sebaris"><input type="url" name="sumber" placeholder="Tautan Google Spreadsheet" aria-label="Tautan Google Spreadsheet"><button class="btn">Periksa dulu</button></form><div data-hasil></div></section>' +
      '<section class="kartu formulir"><h2>Segarkan data server</h2><p>Gunakan bila spreadsheet diedit langsung dan perubahannya belum terlihat.</p><button class="btn" data-aksi="segarkan">' + ik('segar') + 'Segarkan data</button></section>';
    var f = el.querySelector('form'), g = f.querySelector('.galat'), im = el.querySelector('[data-impor]'), hs = el.querySelector('[data-hasil]');
    f.addEventListener('submit', function (e) { e.preventDefault(); g.hidden = true; sibuk(f.querySelector('.utama'), Data.tulis('atur.simpan', { data: isiForm(f) }, ['atur.ambil', 'auth.boot'])).then(function () { toast('Pengaturan disimpan.'); }, function (x) { g.textContent = x.message; g.hidden = false; }); });
    var tampil = function (r, uji) { hs.innerHTML = '<div class="impor"><p><b>' + angka(r.tambah) + '</b> dokumen ' + (uji ? 'akan ditambahkan' : 'ditambahkan') + ', <b>' + angka(r.ubah) + '</b> dilengkapi, <b>' + angka(r.sama) + '</b> sudah ada, <b>' + angka(r.berkas) + '</b> berkas ' + (uji ? 'akan disalin' : 'disalin') + '.</p>' + (r.sisa_berkas ? '<p>Masih ada ' + angka(r.sisa_berkas) + ' berkas. Tekan Impor lagi untuk melanjutkan.</p>' : '') + (r.masalah.length ? '<details open><summary>' + r.masalah.length + ' baris perlu diperiksa</summary><ul>' + r.masalah.map(function (m) { return '<li>' + h(m) + '</li>'; }).join('') + '</ul></details>' : '') + ((uji && r.tambah + r.ubah + r.berkas) || r.sisa_berkas ? '<button type="button" class="btn utama" data-jalan>Impor sekarang</button>' : '') + '</div>'; };
    im.addEventListener('submit', function (e) { e.preventDefault(); hs.innerHTML = ''; sibuk(im.querySelector('button'), API.panggil('impor.pindai', { sumber: im.sumber.value.trim() }, { batas: 120000 })).then(function (r) { tampil(r, true); }, gagal); });
    hs.addEventListener('click', function (e) { var b = e.target.closest('[data-jalan]'); if (b) sibuk(b, Data.tulis('impor.jalankan', { sumber: im.sumber.value.trim() }, ['dok.semua'], { batas: 360000 })).then(function (r) { tampil(r, false); toast('Impor selesai.'); }, gagal); });
  },
  aksi: { segarkan: function (el, b) { sibuk(b, Data.tulis('sistem.segarkan', {}, ['auth.boot', 'dok.semua'])).then(function () { toast('Data sudah disegarkan.'); }, gagal); } }
};

/* ---------- Akun ---------- */
Halaman.akun = {
  judul: 'Akun', level: 1, data: [], tetap: true,
  gambar: function (el) {
    var m = me(), l = level(); el.innerHTML = '<div class="kepala"><h1>Akun saya</h1></div>' + '<nav class="kartu lainnya hanya-hp"><a href="#/baca">' + ik('baca') + 'Wajib baca</a><a href="#/aset">' + ik('aset') + 'Aset perusahaan</a>' + (l >= 2 ? '<a href="#/usulan">' + ik('usulan') + 'Usulan dan laporan</a><a href="#/log">' + ik('log') + 'Log aktivitas</a>' : '') + (l === 3 ? '<a href="#/pengaturan">' + ik('atur') + 'Pengaturan</a>' : '') + '</nav>' + '<section class="kartu tema"><div><h2 id="jt">Tampilan</h2><p>Otomatis mengikuti pengaturan perangkat Anda.</p></div><div class="segmen" role="radiogroup" aria-labelledby="jt">' + [['perangkat', 'Otomatis'], ['terang', 'Terang'], ['gelap', 'Gelap']].map(function (t) { return '<label><input type="radio" name="tema" value="' + t[0] + '"' + (Tema.lihat() === t[0] ? ' checked' : '') + '><span>' + t[1] + '</span></label>'; }).join('') + '</div></section><form class="kartu formulir" novalidate><dl class="data"><div><dt>Nama</dt><dd>' + h(m.nama) + '</dd></div><div><dt>Email</dt><dd>' + h(m.email) + '</dd></div><div><dt>Peran</dt><dd>' + h(namaPeran(m.peran)) + '</dd></div><div><dt>Jabatan</dt><dd>' + h(m.jabatan) + '</dd></div><div><dt>Divisi</dt><dd>' + h(m.divisi) + '</dd></div><div><dt>Kata sandi</dt><dd><button type="button" class="btn kecil" data-aksi="sandi">Buat atau ganti</button></dd></div></dl><fieldset>' + kolom('Nomor WA', 'nomor_wa', m.nomor_wa, { tipe: 'tel', wajib: 1 }) + '</fieldset><p class="galat" role="alert" hidden></p><footer><button type="button" class="btn" data-aksi="keluar">' + ik('keluar') + 'Keluar</button><button class="btn utama">Simpan</button></footer></form>';
    var f = el.querySelector('form'), g = f.querySelector('.galat'); f.addEventListener('submit', function (e) { e.preventDefault(); g.hidden = true; sibuk(f.querySelector('.utama'), Data.tulis('akun.simpan', isiForm(f), ['auth.boot'])).then(function () { toast('Profil disimpan.'); }, function (x) { g.textContent = x.message; g.hidden = false; tandai(f, x); }); });
  },
  aksi: {
    keluar: function () { Sesi.keluar(); },
    sandi: function () { var em = me().email; dialog({ judul: 'Buat atau ganti kata sandi?', isi: '<p>Kami mengirim kode ke <b>' + h(em) + '</b>, lalu Anda membuat kata sandi baru. Anda keluar dulu dari perangkat ini.</p>', tombol: 'Lanjutkan', kirim: function () { Sesi.keluar(); Sesi.layarEmail(false, em); return Promise.resolve(false); } }); }
  }
};
