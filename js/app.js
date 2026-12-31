/* app.js — sesi, kerangka tampilan, dan perpindahan halaman. */
var MENU = [['beranda', 'Beranda'], ['pustaka', 'Pustaka'], ['baca', 'Wajib baca'], ['aset', 'Aset'], ['usulan', 'Usulan'], ['legalitas', 'Legalitas'], ['pengguna', 'Pengguna'], ['log', 'Log aktivitas'], ['pengaturan', 'Pengaturan'], ['akun', 'Akun']];
var IK_MENU = { pengaturan: 'atur' }, TUNGGU = { pengguna: 'menunggu', usulan: 'usulan', baca: 'baca' };
var App = {
  el: null, isi: null, kini: {}, urut: 0, langkah: 0, tundaan: false, shell: '',
  boleh: function (h) { return level() >= h.level && (!h.boleh || h.boleh()); },
  baca: function () { var m = location.hash.replace(/^#\/?/, '').split('?'), q = {}; new URLSearchParams(m[1] || '').forEach(function (v, k) { q[k] = v; }); return { id: Object.prototype.hasOwnProperty.call(Halaman, m[0]) ? m[0] : 'beranda', q: q }; },
  pergi: function (id, q, ganti) { var s = Object.keys(q || {}).filter(function (k) { return q[k]; }).map(function (k) { return k + '=' + encodeURIComponent(q[k]); }).join('&'), u = '#/' + id + (s ? '?' + s : ''); if (ganti) { history.replaceState(null, '', u); this.tampil(); } else if (location.hash === u) this.tampil(); else location.hash = u; },
  gantiUrl: function (id) { history.replaceState(null, '', '#/' + id); },
  kerangka: function () {
    var m = me(), b = Data.lihat('auth.boot') || {}, tanda = [m.id, m.peran, m.divisi, m.legalitas, m.nama].join('|');
    if (this.shell !== tanda) {
      this.shell = tanda; var ada = MENU.filter(function (x) { return App.boleh(Halaman[x[0]]); }), hp = ada.filter(function (x) { return ['log', 'pengaturan', 'aset', 'baca'].indexOf(x[0]) < 0 && (x[0] !== 'usulan' || level() < 2); });
      var tl = function (x) { return '<a href="#/' + x[0] + '" data-menu="' + x[0] + '">' + ik(IK_MENU[x[0]] || x[0]) + '<span>' + x[1] + '</span>' + (TUNGGU[x[0]] ? '<em data-tunggu="' + TUNGGU[x[0]] + '" hidden></em>' : '') + '</a>'; };
      this.el.innerHTML = '<a class="loncat" href="#isi">Langsung ke isi</a><div class="rangka"><aside><a class="merek" href="#/beranda"><img class="mk-n" src="img/logo-nama.png" alt="Eka Akurasi Envitama" width="180" height="61"><img class="mk-s" src="img/logo.png" alt="Pustaka Ekalab" width="36" height="36"></a><p class="nm-app">Pustaka</p><nav aria-label="Menu utama">' + ada.filter(function (x) { return x[0] !== 'akun'; }).map(tl).join('') + '</nav><div class="kaki"><a class="saya" href="#/akun" data-menu="akun"><i class="inisial">' + h((m.nama || '?').slice(0, 1).toUpperCase()) + '</i><span><b>' + h(m.nama) + '</b><small>' + h(namaPeran(m.peran)) + '</small></span></a>' + tombolTema() + '</div></aside><header class="atas-hp"><img src="img/logo.png" alt="" width="28" height="28"><b>Pustaka Ekalab</b>' + tombolTema() + '</header><main id="isi" tabindex="-1"></main><nav class="bawah" aria-label="Menu utama">' + hp.map(tl).join('') + '</nav></div>';
      this.isi = this.el.querySelector('#isi'); this.siapkan();
    }
    this.el.querySelectorAll('[data-tunggu]').forEach(function (e) { var n = e.dataset.tunggu === 'baca' ? Baca.tugas().length : e.dataset.tunggu === 'usulan' ? (b.usulan || 0) + (b.laporan || 0) : b[e.dataset.tunggu]; e.hidden = !n; e.textContent = n || ''; });
  },
  tampil: function () {
    if (!API.token) return Sesi.layarMasuk();
    if (!Data.lihat('auth.boot')) return Sesi.muat();
    if (level() === 0) return Sesi.layarTunggu();
    Data.ambil('auth.boot').catch(function () { });          // hak akses diperiksa ulang di latar bila sudah lewat 30 detik
    this.kerangka(); var r = this.baca(), H = Halaman[r.id], n = ++this.urut, diri = this;
    if (this.kini.h && this.kini.h.tutup) this.kini.h.tutup(); document.body.classList.remove('panel');
    this.kini = { h: H, id: r.id, q: r.q, siap: false, induk: typeof H.induk === 'function' ? H.induk(r.q) : H.induk || r.id }; document.title = H.judul + ' · Pustaka Ekalab';
    this.el.querySelectorAll('[data-menu]').forEach(function (a) { a.toggleAttribute('data-aktif', a.dataset.menu === diri.kini.induk); if (a.dataset.menu === diri.kini.induk) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (!this.boleh(H)) { this.isi.innerHTML = kosong('kunci', 'Tanpa izin', 'Anda tidak memiliki izin untuk membuka halaman ini.', '<a class="btn" href="#/beranda">Ke Beranda</a>'); return; }
    var pasang = function () { if (n !== diri.urut) return; clearTimeout(kr); var w = document.createElement('div'); w.className = 'hal'; diri.isi.replaceChildren(w); diri.wadah = w; diri.kini.siap = true; H.gambar(w, r.q); window.scrollTo(0, diri.gulir[location.hash] || 0); };
    var kr = setTimeout(function () { if (n === diri.urut) { diri.isi.innerHTML = '<div class="kerangka" aria-label="Memuat"><i></i><i></i><i></i><i></i><i></i></div>'; } }, 90);
    var perlu = H.data.map(function (a) { return Data.ambil(a); });
    if (H.data.every(function (a) { return Data.c[a] && !Data.c[a].wajib; })) return pasang();      // semua ada di memori: gambar seketika
    Promise.all(perlu).then(pasang, function (e) { if (n !== diri.urut || e.code === 'PERLU_MASUK') return; clearTimeout(kr); diri.isi.innerHTML = kosong('awas', 'Data belum dapat dimuat', e.message, '<button class="btn" data-ulang>' + ik('segar') + 'Coba lagi</button>'); });
  },
  gulir: {},
  /* Setelah layar pertama tampil, siapkan data menu lain dan pembaca PDF diam-diam. */
  siapkan: function () {
    var nanti = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 3000 }); } : function (f) { setTimeout(f, 1500); };
    setTimeout(function () { nanti(function () { if (API.token && level() > 0) { Data.dulu(['usulan.list', 'laporan.list', 'baca.list'].concat(level() >= 2 ? ['pengguna.list'] : [])); Berkas.mesin().catch(function () { }); } }); }, 600);
  },
  /* Dipanggil saat data di latar ternyata berubah: isi diperbarui tanpa kedip dan posisi gulir tetap. */
  berubah: tundaKumpul(function (a) {
    if (a['auth.boot'] && level() === 0 && API.token) return App.tampil();
    if (!App.kini.h || !App.isi || !API.token) return;
    if (a['baca.list'] && !a['auth.boot']) App.kerangka();
    if (document.querySelector('dialog[open]') || (App.wadah && App.wadah.contains(document.activeElement) && /SELECT/.test(document.activeElement.tagName))) { App.tundaan = App.tundaan || {}; Object.assign(App.tundaan, a); if (a['auth.boot']) App.kerangka(); return; }
    if (a['auth.boot']) { var s = App.shell; App.kerangka(); if (s !== App.shell) return App.tampil(); }
    var k = App.kini; if (!k.siap || k.h.tetap || !k.h.segar || !(a['auth.boot'] || k.h.data.some(function (x) { return a[x]; }))) return;
    var y = window.scrollY; k.h.segar(App.wadah, k.q); window.scrollTo(0, y);
  }),
  tertunda: function () { var t = this.tundaan; this.tundaan = null; if (t) Object.keys(t).forEach(function (a) { App.berubah(a); }); }
};
function tundaKumpul(fn) { var a = null; return function (k) { if (!a) { a = {}; Promise.resolve().then(function () { var x = a; a = null; fn(x); }); } a[k] = 1; }; }

var AWAL = [['auth.boot', {}], ['dok.semua', {}], ['favorit.list', {}], ['baca.list', {}], ['laporan.list', {}]], ATURAN_SANDI = 'Minimal 8 karakter, ada huruf dan angka';
var Sesi = {
  muat: function () {
    App.shell = ''; App.el.innerHTML = '<div class="awal"><img src="img/logo.png" alt="" width="56" height="56"><p>Memuat pustaka…</p></div>';
    Data.dulu(['dok.semua', 'favorit.list', 'baca.list', 'laporan.list']);
    Data.ambil('auth.boot').then(function () { App.tampil(); }, function (e) { if (e.code !== 'PERLU_MASUK') App.el.innerHTML = '<div class="awal">' + kosong('awas', 'Tidak dapat terhubung', e.message, '<button class="btn utama" data-ulang>Coba lagi</button>') + '</div>'; });
  },
  buang: function () { API.setToken(''); Data.bersih(); Berkas.bersih(); App.shell = ''; App.urut++; if (App.kini.h && App.kini.h.tutup) App.kini.h.tutup(); App.kini = {}; ['pustaka', 'pengguna', 'log', 'usulan', 'baca'].forEach(function (k) { Halaman[k].ingat = { q: '', urut: 'baru', tab: '', lingkup: '' }; }); document.querySelectorAll('dialog').forEach(function (d) { d.remove(); }); },
  berakhir: function (pesan) { this.buang(); this.layarMasuk(pesan); },
  keluar: function () { API.panggil('auth.keluar', {}, { diam: true }).catch(function () { }); this.buang(); this.pesan = ''; history.replaceState(null, '', '#/beranda'); this.layarMasuk(); },
  diterima: function (res) { API.setToken(res.data.token); (res.sesudah || []).forEach(function (r, i) { if (r.ok) Data.taruh(AWAL[i][0], r.data); }); App.tampil(); },
  sampul: function (isi) { App.shell = ''; App.el.innerHTML = '<div class="masuk"><div class="sampul" aria-hidden="true"><svg viewBox="0 0 945 945"><path d="m367 115 120 120-360 360L7 475zM644 183l120 120-464 464-120-120zM817 356l120 120-361 359-119-119z"/><path class="hj" d="m472 11 120 120-60 59-120-119zM412 761l119 119-59 60-120-120z"/></svg></div><main class="mk-isi"><img src="img/logo-nama.png" alt="Eka Akurasi Envitama" width="236" height="80">' + isi + '</main>' + tombolTema() + '</div>'; return App.el.querySelector('.mk-isi'); },
  layarMasuk: function (pesan, email) {
    var w = this.sampul('<h1>Pustaka Ekalab</h1><p>Regulasi, dokumen eksternal, dan legalitas perusahaan dalam satu tempat.</p>' + (window.DEMO ? '<p class="galat" role="alert" hidden></p>' :
      '<form novalidate>' + kolom('Email', 'email', email, { wajib: 1, tipe: 'email', at: ' autocomplete="username" inputmode="email"' }) + this.kolomSandi('Kata sandi', 'current-password') + '<p class="galat" role="alert"' + (pesan ? '' : ' hidden') + '>' + h(pesan) + '</p><button class="btn utama besar">Masuk</button><button type="button" class="btn polos" data-lupa>Lupa kata sandi?</button></form><p class="atau"><span>atau</span></p>') +
      '<div class="g-tombol"><span class="g-muat">Menyiapkan login Google…</span></div>' + (window.DEMO ? '' : '<div class="daftar-ajak"><p>Belum punya akun?</p><button type="button" class="btn" data-daftar>Daftar dengan email</button></div><p class="kecil"><a href="privasi.html">Kebijakan privasi</a> · <a href="ketentuan.html">Ketentuan penggunaan</a></p>')), diri = this, t = w.querySelector('.g-tombol'), f = w.querySelector('form');
    if (window.DEMO) return DEMO.tombol(t, function (tok) { tok === 'baru' ? diri.layarEmail(true, 'andi@contoh.id') : diri.masuk(tok, w); });
    if (!API.siap()) { t.innerHTML = '<p class="galat">Konfigurasi belum lengkap. Isi alamat server di js/config.js.</p>'; return; }
    this.formulir(w, function (v) { return API.panggil('auth.masuk', v, { lengkap: true, sesudah: AWAL }).then(function (r) { diri.diterima(r); }); });
    w.querySelector('[data-lupa]').addEventListener('click', function () { diri.layarEmail(false, f.elements.email.value.trim()); });
    w.querySelector('[data-daftar]').addEventListener('click', function () { diri.layarEmail(true, f.elements.email.value.trim()); });
    var pasang = function (cid) {
      Simpan.taruh('localStorage', 'cid', cid);
      return diri.google().then(function () {
        if (!t.isConnected) return; google.accounts.id.initialize({ client_id: cid, callback: function (r) { diri.masuk(r.credential, w); }, ux_mode: 'popup' }); t.textContent = '';
        google.accounts.id.renderButton(t, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', width: Math.min(384, t.clientWidth || 320), locale: 'id' });
      });
    };
    // Google hanya pilihan: bila tidak tersedia, masuk dengan email tetap jalan
    var lama = Simpan.ambil('localStorage', 'cid'), galat = function (e) { if (t.isConnected && !t.querySelector('iframe,div')) t.innerHTML = '<p class="redup">' + h(e.message) + ' Anda tetap bisa masuk dengan email.</p>'; };
    if (lama) pasang(lama).catch(galat);                      // tombol muncul tanpa menunggu server
    API.panggil('auth.config', {}, { diam: true }).then(function (c) { if (!c.sandi) w.querySelectorAll('form,.atau,.daftar-ajak').forEach(function (e) { e.hidden = true; });      // server belum diperbarui ke 1.4.0
      if (!c.client_id) throw new ApiError('', 'Login Google belum dipasang.'); if (c.client_id !== lama) return pasang(c.client_id); }).catch(function (e) { if (!lama) galat(e); });
  },
  kolomSandi: function (label, isi, bantu) { return kolom(label, 'sandi', '', { wajib: 1, tipe: 'password', bantu: bantu, at: ' autocomplete="' + isi + '" maxlength="100"' }) + '<label class="cek"><input type="checkbox" data-intip><span>Tampilkan kata sandi</span></label>'; },
  /* Satu perilaku untuk semua formulir masuk: tombol sibuk, pesan salah, dan tampilkan kata sandi. */
  formulir: function (w, kirim) {
    var diri = this, f = w.querySelector('form'), g = w.querySelector('.galat'), i = f.querySelector('[data-intip]');
    if (i) i.addEventListener('change', function () { f.elements.sandi.type = i.checked ? 'text' : 'password'; });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); g.hidden = true; var b = f.querySelector('.utama'), v = isiForm(f); if (b.disabled) return; if (f.elements.sandi) v.sandi = f.elements.sandi.value;
      sibuk(b, kirim(v)).catch(function (x) {
        if (x.code === 'LOGIN_GAGAL' || x.code === 'SUDAH_ADA' || x.code === 'NONAKTIF' && !f.elements.sandi) return diri.layarMasuk(x.message);
        if (x.code === 'TIKET_HABIS') return diri.layarEmail(!!f.elements.nama, '', x.message);
        g.textContent = x.code === 'JARINGAN' ? 'Koneksi terputus. Periksa internet, lalu coba lagi.' : x.message; g.hidden = false; tandai(f, x);
      });
    });
    var p = f.querySelector('input:not([value]),input[value=""]'); if (p && matchMedia('(hover: hover)').matches) p.focus();
  },
  layarEmail: function (baru, email, pesan) {
    var diri = this, w = this.sampul('<h1>' + (baru ? 'Daftar akun' : 'Buat kata sandi baru') + '</h1><p>' + (baru ? 'Pakai email yang bisa Anda buka sekarang. Kami mengirim kode 6 angka untuk memastikan email itu milik Anda.' : 'Kami mengirim kode 6 angka ke email akun Anda. Cara ini juga dipakai bila sebelumnya Anda hanya masuk dengan Google.') + '</p><form novalidate>' + kolom('Email', 'email', email, { wajib: 1, tipe: 'email', at: ' autocomplete="email" inputmode="email"' }) + '<p class="galat" role="alert"' + (pesan ? '' : ' hidden') + '>' + h(pesan) + '</p><button class="btn utama besar">Kirim kode</button><button type="button" class="btn polos" data-balik>Kembali</button></form>');
    w.querySelector('[data-balik]').addEventListener('click', function () { diri.layarMasuk(); });
    this.formulir(w, function (v) { var lanjut = function () { diri.layarKode(baru, v.email); }; return API.panggil('auth.kode', v).then(lanjut, function (x) { if (x.code === 'BARU_DIKIRIM') return lanjut(); throw x; }); });
  },
  layarKode: function (baru, email) {
    var diri = this, w = this.sampul('<h1>Masukkan kode</h1><p>Kode sudah dikirim ke <b>' + h(email) + '</b>. Bila belum terlihat, periksa folder Spam.</p><form novalidate>' + kolom('Kode 6 angka', 'kode', '', { wajib: 1, kelas: 'kode', at: ' inputmode="numeric" autocomplete="one-time-code" maxlength="7"' }) + '<p class="galat" role="alert" hidden></p><button class="btn utama besar">Lanjutkan</button><button type="button" class="btn" data-lagi disabled></button><button type="button" class="btn polos" data-balik>Ganti email</button></form>'), u = w.querySelector('[data-lagi]'), g = w.querySelector('.galat');
    var hitung = function () { var n = 60, d = function () { if (!u.isConnected) return; u.disabled = n > 0; u.textContent = n > 0 ? 'Kirim ulang dalam ' + n + ' detik' : 'Kirim ulang kode'; if (n-- > 0) setTimeout(d, 1000); }; d(); }; hitung();
    w.querySelector('[data-balik]').addEventListener('click', function () { diri.layarEmail(baru, email); });
    u.addEventListener('click', function () { g.hidden = true; sibuk(u, API.panggil('auth.kode', { email: email })).then(function () { toast('Kode baru sudah dikirim.'); hitung(); }, function (x) { g.textContent = x.message; g.hidden = false; }); });
    this.formulir(w, function (v) { return API.panggil('auth.cekkode', { email: email, kode: v.kode }).then(function (r) { r.daftar ? diri.layarDaftar(r, { tiket: r.tiket }) : diri.layarSandi(r); }); });
  },
  layarSandi: function (p) {
    var diri = this, w = this.sampul('<h1>Buat kata sandi baru</h1><p>Untuk akun <b>' + h(p.email) + '</b>. Perangkat lain akan keluar otomatis.</p><form novalidate><input type="text" name="email" value="' + h(p.email) + '" autocomplete="username" hidden>' + this.kolomSandi('Kata sandi baru', 'new-password', ATURAN_SANDI) + '<p class="galat" role="alert" hidden></p><button class="btn utama besar">Simpan dan masuk</button></form>');
    this.formulir(w, function (v) { return API.panggil('auth.sandi', { tiket: p.tiket, sandi: v.sandi }, { lengkap: true, sesudah: AWAL }).then(function (r) { diri.diterima(r); }); });
  },
  google: function () { return this._g || (this._g = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = function () { Sesi._g = null; no(new ApiError('', 'Login Google tidak dapat dimuat. Periksa koneksi internet.')); }; document.head.appendChild(s); })); },
  masuk: function (idToken, w) {
    var diri = this, t = w.querySelector('.g-tombol'), g = w.querySelector('.galat'); g.hidden = true; w.classList.add('proses');
    API.panggil('auth.login', { id_token: idToken }, { lengkap: true, sesudah: AWAL }).then(function (res) { res.data.daftar ? diri.layarDaftar(res.data, { id_token: idToken }) : diri.diterima(res); }, function (e) { w.classList.remove('proses'); g.textContent = e.message; g.hidden = false; });
  },
  layarDaftar: function (p, bukti) {
    var diri = this, w = this.sampul('<h1>Lengkapi data Anda</h1><p>' + (bukti.tiket ? 'Email <b>' + h(p.email) + '</b> sudah terbukti milik Anda.' : 'Anda masuk sebagai <b>' + h(p.email) + '</b>.') + '</p><form novalidate>' + kolom('Nama lengkap', 'nama', p.nama, { wajib: 1, at: ' autocomplete="name"' }) + kolom('Nomor WA', 'nomor_wa', '', { wajib: 1, tipe: 'tel', at: ' placeholder="081234567890" autocomplete="tel"' }) + kolom('Jabatan', 'jabatan', '', p.jabatan && p.jabatan.length ? { wajib: 1, pilih: [['', 'Pilih jabatan']].concat(p.jabatan) } : { wajib: 1 }) + kolom('Divisi', 'divisi', '', p.divisi.length ? { wajib: 1, pilih: [['', 'Pilih divisi']].concat(p.divisi) } : { wajib: 1 }) + (bukti.tiket ? '<input type="text" value="' + h(p.email) + '" autocomplete="username" hidden>' + this.kolomSandi('Kata sandi', 'new-password', ATURAN_SANDI) : '') + centang('Saya setuju data ini dipakai Eka Akurasi Envitama untuk mengelola akun dan mencatat akses dokumen.', 'setuju') + '<p class="galat" role="alert" hidden></p><button class="btn utama besar">Kirim pendaftaran</button><button type="button" class="btn polos" data-ganti>Pakai akun lain</button></form>');
    w.querySelector('[data-ganti]').addEventListener('click', function () { diri.layarMasuk(); });
    this.formulir(w, function (v) { return API.panggil('auth.daftar', Object.assign(v, bukti), { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) { diri.diterima(r); }); });
  },
  layarTunggu: function () {
    var m = me(), tolak = m.status === 'Ditolak', w = this.sampul('<div class="tunggu">' + ik(tolak ? 'larang' : 'jam') + '</div><h1>' + (tolak ? 'Pendaftaran belum disetujui' : 'Menunggu verifikasi') + '</h1><p>' + (tolak ? 'Hubungi Admin bila menurut Anda ini keliru.' : 'Data Anda sudah diterima. Admin akan memeriksanya, dan Anda menerima email setelah disetujui.') + '</p><p class="redup">' + h(m.nama) + ' · ' + h(m.email) + '</p><div class="aksi"><button class="btn utama" data-cek>Periksa status</button><button class="btn" data-keluar>Keluar</button></div>');
    w.querySelector('[data-keluar]').addEventListener('click', function () { Sesi.keluar(); });
    w.querySelector('[data-cek]').addEventListener('click', function (e) { sibuk(e.target, API.panggil('auth.boot')).then(function (b) { Data.taruh('auth.boot', b); if (b.me.status === m.status) toast(tolak ? 'Status belum berubah.' : 'Masih menunggu persetujuan Admin.'); else App.tampil(); }, gagal); });
  }
};

document.addEventListener('click', function (e) {
  if (e.target.closest('[data-ulang]')) return App.tampil();
  var b = e.target.closest('[data-aksi]'), k = App.kini; if (b && k.h && k.h.aksi && k.h.aksi[b.dataset.aksi]) return k.h.aksi[b.dataset.aksi](App.wadah, b, e, k.q);
  var tr = e.target.closest('.tabel tbody tr'), a = tr && tr.querySelector('td a'); if (a && !e.target.closest('a,button') && !String(getSelection())) location.hash = a.getAttribute('href');
  if (document.body.classList.contains('panel') && !e.target.closest('.saring') && k.id === 'pustaka') k.h.aksi['tutup-saring'](App.wadah);
});
/* Data menu diambil begitu kursor atau jari mendekat, sebelum diklik. Berkas umum juga disiapkan. */
['pointerover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !API.token || level() === 0) return;
    var m = a.getAttribute('href').slice(2).split('?'), H = Halaman[m[0]]; if (!H || !App.boleh(H)) return; Data.dulu(H.data);
    if (m[0] === 'dokumen' && !a.dataset.siap) { a.dataset.siap = 1; clearTimeout(App._niat); App._niat = setTimeout(function () { var d = Dok.get(decodeURIComponent(m[1].slice(3))); if (d && d.nama_berkas && a.matches(':hover,:active,:focus') && d.kategori !== 'Legalitas' && d.tingkat_akses === 'Umum' && +d.ukuran < 3e6 && /pdf|image\//.test(d.mime)) Berkas.ambil(d).catch(function () { }); }, 160); }
  }, { passive: true });
});
window.addEventListener('scroll', function () { if (App.kini.siap) App.gulir[location.hash] = window.scrollY; }, { passive: true });
window.addEventListener('hashchange', function () { if (location.hash === '#isi') { history.replaceState(null, '', '#/' + (App.kini.id || 'beranda')); return App.isi && App.isi.focus(); } App.langkah++; App.tampil(); });
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && API.token && Data.lihat('auth.boot') && level() > 0) { Data.ambil('auth.boot').catch(function () { }); Data.ambil('dok.semua').catch(function () { }); Data.ambil('baca.list').catch(function () { }); } });
setInterval(function () { if (document.visibilityState === 'visible' && API.token && Data.lihat('auth.boot')) Data.ambil('auth.boot').catch(function () { }); }, 120000);      // akun yang dinonaktifkan keluar sendiri
window.addEventListener('afterprint', function () { document.getElementById('cetak').innerHTML = ''; });

App.el = document.getElementById('app');
if (API.token) Data.pulihkan();
API.hangatkan(); App.langkah = 1; App.tampil();
if ('serviceWorker' in navigator && !window.DEMO && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
