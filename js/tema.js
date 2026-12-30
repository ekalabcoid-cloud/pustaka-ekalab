/* tema.js — tampilan terang/gelap. Dimuat paling awal agar halaman tidak berkedip putih. Pilihan tersimpan di perangkat ini saja. */
var Tema = {
  pilihan: ['perangkat', 'terang', 'gelap'],
  media: window.matchMedia('(prefers-color-scheme: dark)'),
  lihat: function () { var t = null; try { t = localStorage.getItem('pe_tema'); } catch (e) { } return this.pilihan.indexOf(t) < 0 ? this._t || 'perangkat' : t; },
  gelap: function () { var t = this.lihat(); return t === 'perangkat' ? this.media.matches : t === 'gelap'; },
  atur: function (t) { this._t = t; try { localStorage.setItem('pe_tema', t); } catch (e) { } this.pasang(); },
  pasang: function () {
    var g = this.gelap(), m = document.querySelector('meta[name=theme-color]'); document.documentElement.dataset.tema = g ? 'gelap' : 'terang'; if (m) m.content = g ? '#131C28' : '#0366B3';
    document.querySelectorAll('[data-tema-tombol]').forEach(function (b) { b.setAttribute('aria-label', g ? 'Ganti ke tampilan terang' : 'Ganti ke tampilan gelap'); b.title = b.getAttribute('aria-label'); });
    document.querySelectorAll('[name=tema]').forEach(function (r) { r.checked = r.value === Tema.lihat(); });
  }
};
Tema.pasang();
Tema.media.addEventListener('change', function () { Tema.pasang(); });
window.addEventListener('storage', function (e) { if (e.key === 'pe_tema') Tema.pasang(); });
document.addEventListener('click', function (e) { if (e.target.closest('[data-tema-tombol]')) Tema.atur(Tema.gelap() ? 'terang' : 'gelap'); });
document.addEventListener('change', function (e) { if (e.target.name === 'tema') Tema.atur(e.target.value); });
