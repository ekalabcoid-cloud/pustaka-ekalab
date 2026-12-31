/* api.js — klien REST dan lapisan data: tampilkan dari cache dulu, segarkan di latar. */
var BACA = { 'auth.config': 1, 'auth.boot': 1, 'dok.semua': 1, 'berkas.ambil': 1, 'pengguna.list': 1, 'log.list': 1, 'atur.ambil': 1, 'usulan.list': 1, 'laporan.list': 1, 'favorit.list': 1, 'baca.list': 1, batch: 1 };
function ApiError(code, message, info) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.info = info || {}; }
ApiError.prototype = Object.create(Error.prototype);
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function tunda(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

var Simpan = {                                             // penyimpanan browser bisa diblokir, jadi selalu dibungkus
  ambil: function (jenis, k) { try { return window[jenis].getItem('pe_' + k); } catch (e) { return null; } },
  taruh: function (jenis, k, v) { try { window[jenis].setItem('pe_' + k, v); } catch (e) { } },
  hapus: function (jenis, k) { try { window[jenis].removeItem('pe_' + k); } catch (e) { } }
};

var API = {
  token: Simpan.ambil('localStorage', 'token') || '', jumlah: 0, terlihat: 0,
  url: function () { return (window.APP_CONFIG || {}).GAS_URL || ''; },
  siap: function () { return !!window.DEMO || /^https:\/\/script\.google\.com\/.+\/exec$/.test(this.url()); },
  setToken: function (t) { this.token = t || ''; t ? Simpan.taruh('localStorage', 'token', t) : Simpan.hapus('localStorage', 'token'); },
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, token = this.token;
    var req = { action: action, token: token, payload: payload || {} }; if (o.sesudah) req.sesudah = o.sesudah;
    if (!o.diam) this._bilah(1);
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) self._bilah(-1);
      if (res.nq) self.kuras();
      if (!res.ok) {
        if (res.error.code === 'PERLU_MASUK' && self.token === token) Sesi.berakhir(res.error.message);
        throw new ApiError(res.error.code, res.error.message, res.error.info);
      }
      return o.lengkap ? res : res.data;
    }, function (e) { if (!o.diam) self._bilah(-1); throw e; });
  },
  _kirim: function (req, o, coba) {
    var self = this; this.jumlah++;
    if (window.DEMO) return DEMO.kirim(req);
    var c = new AbortController(), batas = setTimeout(function () { c.abort(); }, o.batas || 45000);
    // text/plain: tanpa preflight CORS yang ditolak Apps Script
    return fetch(this.url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: c.signal, credentials: 'omit' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (res) {
        clearTimeout(batas);
        if (!res.ok && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function () {
        clearTimeout(batas);                                // hanya BACA yang diulang. Simpan tidak pernah dikirim dua kali.
        if (BACA[req.action] && coba < 2 && navigator.onLine !== false) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        throw new ApiError('JARINGAN', BACA[req.action] ? 'Tidak dapat terhubung ke server. Periksa koneksi internet.' : 'Koneksi terputus saat menyimpan. Muat ulang untuk memastikan apakah data sudah tersimpan.');
      });
  },
  _bilah: function (n) { this.terlihat += n; document.getElementById('bilah').className = this.terlihat > 0 ? 'jalan' : ''; },
  kuras: tunda(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600),
  hangatkan: function () {
    if (window.DEMO || !this.siap()) return; var t = +Simpan.ambil('sessionStorage', 'hangat') || 0;
    if (Date.now() - t > 240000) { Simpan.taruh('sessionStorage', 'hangat', Date.now()); fetch(this.url() + '?w=1', { mode: 'no-cors', credentials: 'omit' }).catch(function () { }); }
  }
};

var Data = {
  c: {}, jalan: {}, epoch: 0, antre: null, SEGAR: 30000,
  lihat: function (a) { return this.c[a] && this.c[a].d; },
  ambil: function (a) {
    var e = this.c[a];
    if (e && !e.wajib) { if (e.basi || Date.now() - e.t > this.SEGAR) this._jaringan(a, true).catch(function () { }); return Promise.resolve(e.d); }
    return this._jaringan(a, false);
  },
  taruh: function (a, d, basi) { this.c[a] = { d: d, t: Date.now(), s: JSON.stringify(d), basi: !!basi }; this._simpan(); },
  _jaringan: function (a, latar) {
    var self = this, ep = this.epoch; if (this.jalan[a]) return this.jalan[a];
    var p = this._gabung(a, latar).then(function (d) {
      if (self.jalan[a] === p) delete self.jalan[a];
      if (ep !== self.epoch) return self.c[a] && !self.c[a].wajib ? self.c[a].d : self._jaringan(a, latar);      // diambil sebelum ada penyimpanan: buang
      var lama = self.c[a]; self.taruh(a, d);
      if (lama && lama.s !== self.c[a].s) App.berubah(a);
      return d;
    }, function (e) { if (self.jalan[a] === p) delete self.jalan[a]; throw e; });
    return (this.jalan[a] = p);
  },
  _gabung: function (a, diam) {                             // semua permintaan pada saat yang sama menjadi satu panggilan
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { var q = self.antre; self.antre = null; self._kirim(q); }, 0); }
      self.antre.push({ a: a, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirim: function (q) {
    var diam = q.every(function (j) { return j.diam; });
    if (q.length === 1) return API.panggil(q[0].a, {}, { diam: diam }).then(q[0].ok, q[0].gagal);
    API.panggil('batch', { calls: q.map(function (j) { return { action: j.a }; }) }, { diam: diam }).then(function (h) {
      q.forEach(function (j, i) {
        var r = h[i]; if (r.ok) return j.ok(r.data);
        if (r.error.code === 'PERLU_MASUK') Sesi.berakhir(r.error.message);
        j.gagal(new ApiError(r.error.code, r.error.message));
      });
    }, function (e) { q.forEach(function (j) { j.gagal(e); }); });
  },
  /* Simpan lalu terima data terbaru dalam panggilan yang sama. */
  tulis: function (a, payload, perlu, o) {
    var self = this; perlu = perlu || ['dok.semua'];
    return API.panggil(a, payload, Object.assign({ lengkap: true, sesudah: perlu.map(function (x) { return [x, {}]; }), batas: 180000 }, o)).then(function (res) {
      self.epoch++; self.jalan = {};
      if (!o || !o.ringan) Object.keys(self.c).forEach(function (k) { if (k === 'baca.list') self.c[k].basi = true; else if (k !== 'favorit.list') self.c[k].wajib = true; });      // favorit tidak dipengaruhi penyimpanan lain
      (res.sesudah || []).forEach(function (r, i) { if (r.ok) { self.taruh(perlu[i], r.data); App.berubah(perlu[i]); } });
      return res.data;
    });
  },
  /* Perubahan ringan: layar berubah seketika, dikembalikan bila server menolak. */
  optimis: function (a, ubah, action, payload, perlu, o) {
    var lama = this.c[a], self = this;
    if (lama) { var d = JSON.parse(lama.s); ubah(d); this.c[a] = { d: d, t: Date.now(), s: JSON.stringify(d) }; App.berubah(a); }
    return this.tulis(action, payload, perlu || [a], o).catch(function (e) { if (lama) { self.c[a] = lama; lama.basi = true; App.berubah(a); } throw e; });
  },
  dulu: function (daftar) { var self = this; daftar.forEach(function (a) { if (!self.c[a] && !self.jalan[a]) self._jaringan(a, true).catch(function () { }); }); },
  bersih: function () { this.c = {}; this.jalan = {}; this.epoch++; Simpan.hapus('sessionStorage', 'data'); },
  _simpan: tunda(function () { if (!API.token || window.DEMO) return; var o = {}; ['auth.boot', 'dok.semua', 'favorit.list', 'baca.list'].forEach(function (a) { if (Data.c[a] && !Data.c[a].wajib) o[a] = Data.c[a].d; }); Simpan.taruh('sessionStorage', 'data', JSON.stringify(o)); }, 500),
  pulihkan: function () { try { var o = JSON.parse(Simpan.ambil('sessionStorage', 'data') || '{}'); Object.keys(o).forEach(function (a) { Data.c[a] = { d: o[a], t: 0, s: JSON.stringify(o[a]), basi: true }; }); } catch (e) { } }
};
