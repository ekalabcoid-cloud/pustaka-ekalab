/* pratinjau.js — menampilkan PDF dan gambar di layar tanpa mengunduh. Dokumen terbatas diberi tanda air. */
var Berkas = {
  simpan: new Map(), total: 0, BATAS: 60 * 1048576,          // berkas umum disimpan di memori selama tab terbuka
  ambil: function (d) {
    var k = d.id + '|' + d.nama_berkas + '|' + d.ukuran, self = this; if (this.simpan.has(k)) return this.simpan.get(k);
    var batas = d.kategori === 'Legalitas' || d.tingkat_akses !== 'Umum';
    var p = API.panggil('berkas.ambil', { id: d.id, mode: 'lihat', usulan: d.usulan }, { diam: true, batas: 120000 }).then(function (r) { return { byte: dariB64(r.b64), mime: r.mime, nama: r.nama, air: r.tanda_air }; });
    if (!batas) {                                            // dokumen terbatas selalu diambil ulang agar setiap pembukaan tercatat
      this.simpan.set(k, p); p.then(function (b) { self.total += b.byte.length; while (self.total > self.BATAS && self.simpan.size > 1) { var a = self.simpan.keys().next().value; var q = self.simpan.get(a); self.simpan.delete(a); q.then(function (z) { self.total -= z.byte.length; }); if (a === k) break; } }, function () { self.simpan.delete(k); });
    }
    return p;
  },
  bersih: function () { this.simpan.clear(); this.total = 0; },
  pustaka: null,
  mesin: function () {                                       // pdf.js dimuat hanya saat dibutuhkan
    if (!this.pustaka) this.pustaka = import(new URL('vendor/pdf.min.mjs', document.baseURI).href).then(function (m) { m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', document.baseURI).href; return m; });
    this.pustaka.catch(function () { Berkas.pustaka = null; });
    return this.pustaka;
  }
};
function tandaAir(cv, teks) {
  if (!teks) return; var c = cv.getContext('2d'), u = Math.max(13, cv.width / 42); c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.font = '600 ' + u + 'px Inter, sans-serif'; c.fillStyle = 'rgba(3,102,179,.17)'; c.translate(cv.width / 2, cv.height / 2); c.rotate(-Math.PI / 6);
  var w = c.measureText(teks).width + u * 3, r = Math.hypot(cv.width, cv.height) / 2;
  for (var y = -r, n = 0; y < r; y += u * 7, n++) for (var x = -r - (n % 2 ? w / 2 : 0); x < r; x += w) c.fillText(teks, x, y);
  c.restore();
}
/* Mengembalikan fungsi pembersih. */
function pasangPratinjau(el, d) {
  var hidup = true, tugas = null, amati = null, skala = 1, gambar = null;
  if (!d.nama_berkas) { el.innerHTML = kosong('berkas', 'Belum ada berkas', d.kelola ? 'Unggah berkas lewat tombol Ubah.' : 'Dokumen ini baru memiliki keterangan saja.'); return function () { }; }
  if (!/pdf|image\//.test(d.mime)) { el.innerHTML = kosong('berkas', 'Pratinjau tidak tersedia', 'Berkas Word, Excel, dan PowerPoint dibuka dengan mengunduhnya.'); return function () { }; }
  el.innerHTML = '<div class="pv-memuat"><div class="kertas"><i></i><i></i><i></i><i></i><i></i></div><p>Membuka berkas' + (d.ukuran ? ' (' + ukuran(d.ukuran) + ')' : '') + '…</p></div>';
  var pdf = /pdf/.test(d.mime); if (pdf) Berkas.mesin().catch(function () { });
  Berkas.ambil(d).then(function (b) {
    if (!hidup) return;
    el.innerHTML = '<div class="pv-alat"><span class="pv-hal"></span><span class="pv-zum"><button type="button" class="ikb" data-z="-1" aria-label="Perkecil">' + ik('kurang') + '</button><output>100%</output><button type="button" class="ikb" data-z="1" aria-label="Perbesar">' + ik('tambah') + '</button></span></div><div class="pv-isi" tabindex="0" aria-label="Isi berkas"></div>';
    var isi = el.querySelector('.pv-isi'), hal = el.querySelector('.pv-hal'), out = el.querySelector('output');
    if (b.air) isi.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.querySelector('.pv-zum').addEventListener('click', function (e) { var z = e.target.closest('[data-z]'); if (!z) return; skala = Math.min(3, Math.max(.5, skala + .25 * z.dataset.z)); out.textContent = Math.round(skala * 100) + '%'; gambar(); });
    if (!pdf) return bukaGambar(b, isi, hal);
    return Berkas.mesin().then(function (m) {
      if (!hidup) return; tugas = m.getDocument({ data: b.byte.slice(), isEvalSupported: false, standardFontDataUrl: new URL('vendor/fonts/', document.baseURI).href });
      return tugas.promise.then(function (doc) { if (hidup) return bukaPdf(doc, b, isi, hal); });
    });
  }).catch(function (e) { if (hidup && e.code !== 'PERLU_MASUK') el.innerHTML = kosong('awas', 'Berkas tidak dapat dibuka', e.name === 'PasswordException' ? 'PDF ini dikunci kata sandi.' : e.code ? e.message : 'Berkas PDF rusak atau tidak didukung.', '<button type="button" class="btn" data-aksi="ulang-berkas">' + ik('segar') + 'Coba lagi</button>'); });
  function bukaPdf(doc, b, isi, hal) {
    var hlm = []; hal.textContent = 'Halaman 1 dari ' + doc.numPages;
    return doc.getPage(1).then(function (p1) {
      if (!hidup) return; var v1 = p1.getViewport({ scale: 1 });
      for (var i = 1; i <= doc.numPages; i++) { var s = document.createElement('div'); s.className = 'pv-hlm'; s.dataset.n = i; isi.appendChild(s); hlm.push({ el: s, rasio: v1.height / v1.width, versi: 0 }); }
      gambar = function () { var w = Math.min(isi.clientWidth - 24, 980) * skala, atas = isi.scrollTop / (isi.scrollHeight || 1); hlm.forEach(function (x) { x.versi++; x.jadi = 0; x.el.style.width = w + 'px'; x.el.style.height = w * x.rasio + 'px'; }); isi.scrollTop = atas * isi.scrollHeight; if (amati) amati.disconnect(); amati = new IntersectionObserver(lihat, { root: isi, rootMargin: '600px 0px' }); hlm.forEach(function (x) { amati.observe(x.el); }); };
      isi.addEventListener('scroll', function () { var t = isi.scrollTop + isi.clientHeight / 3, n = 1; hlm.forEach(function (x, i) { if (x.el.offsetTop - isi.offsetTop <= t) n = i + 1; }); hal.textContent = 'Halaman ' + n + ' dari ' + hlm.length; }, { passive: true });
      gambar();
    });
    function lihat(a) {
      a.forEach(function (e) {
        var x = hlm[e.target.dataset.n - 1]; if (!e.isIntersecting) { if (x.jadi) { x.el.textContent = ''; x.jadi = 0; x.versi++; } return; } if (x.jadi) return; x.jadi = 1; var v = x.versi;
        doc.getPage(+e.target.dataset.n).then(function (p) {
          if (!hidup || v !== x.versi) return; var w = x.el.clientWidth, a1 = p.getViewport({ scale: 1 }), r = Math.min(2, window.devicePixelRatio || 1), vp = p.getViewport({ scale: Math.min(w * r / a1.width, 4096 / Math.max(a1.width, a1.height)) });
          x.rasio = a1.height / a1.width; x.el.style.height = w * x.rasio + 'px';
          var cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
          return p.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () { if (!hidup || v !== x.versi) return; tandaAir(cv, b.air); x.el.textContent = ''; x.el.appendChild(cv); });
        }).catch(function () { x.jadi = 0; });
      });
    }
  }
  function bukaGambar(b, isi, hal) {
    var muat = b.mime !== 'image/svg+xml' ? createImageBitmap(new Blob([b.byte], { type: b.mime })) : new Promise(function (ok, no) {      // SVG lewat <img>: skrip di dalamnya tidak pernah jalan
      var g = new Image(), u = URL.createObjectURL(new Blob([b.byte], { type: b.mime })); g.onload = function () { var w = g.naturalWidth || 1000, t = g.naturalHeight || w, k = 1600 / Math.max(w, t), c = document.createElement('canvas'); c.width = w * k; c.height = t * k; c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c); }; g.onerror = function () { URL.revokeObjectURL(u); no(new ApiError('', 'Gambar SVG tidak dapat ditampilkan.')); }; g.src = u;
    });
    return muat.then(function (im) {
      if (!hidup) return; var r = Math.min(1, 4096 / Math.max(im.width, im.height)), cv = document.createElement('canvas'), s = document.createElement('div'); cv.width = im.width * r; cv.height = im.height * r; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); tandaAir(cv, b.air);
      s.className = 'pv-hlm'; s.appendChild(cv); isi.appendChild(s); hal.textContent = 'Gambar'; gambar = function () { s.style.width = Math.min(isi.clientWidth - 24, 980) * skala + 'px'; }; gambar();
    });
  }
  var ubahUkuran = tunda(function () { if (hidup && gambar) gambar(); }, 200), lebar = window.innerWidth, on = function () { if (window.innerWidth !== lebar) { lebar = window.innerWidth; ubahUkuran(); } };
  window.addEventListener('resize', on);
  return function () { hidup = false; if (amati) amati.disconnect(); if (tugas) tugas.destroy(); window.removeEventListener('resize', on); };
}
