(function (w, d) {
  'use strict';
  if (w.BMPeran) return;

  var KEY = 'bm-peran';
  var BOLEH = ['', 'index.html', 'admin-login.html', 'dashboard-admin.html', 'editor-data-administrator.html',
    'editor-data-hutang-piutang.html', 'editor-data-operasional.html', 'panduan.html'];
  var baru = {};

  function baca(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function uid() { var s = baca('bmtech-auth'); return (s && s.user && s.user.id) || ''; }
  function data() { var s = baca(KEY); var u = uid(); return s && u && s.u === u ? s : null; }
  function isKar() { var s = data(); return !!s && s.p === 'karyawan'; }
  function nama() { var s = data(); return (s && s.nama) || ''; }
  function halaman() { return (location.pathname.split('/').pop() || '').toLowerCase(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function hariWib(v) {
    var t = v ? new Date(v).getTime() : Date.now();
    return isNaN(t) ? '' : new Date(t + 7 * 3600000).toISOString().slice(0, 10);
  }
  function milik(r) {
    if (!isKar()) return true;
    if (!r) return false;
    if (baru[r.id] && !r.by) return true;
    return r.by === uid() && hariWib(r.by_at) === hariWib();
  }

  function gaya() {
    if (d.getElementById('bm-peran-css')) return;
    var s = d.createElement('style');
    s.id = 'bm-peran-css';
    s.textContent =
      'html.bm-kar #btnAnalyticsOpen,html.bm-kar #btnCreateCategory,html.bm-kar #tabTasks,html.bm-kar #btnTasksFilter,' +
      'html.bm-kar #selectionHeader,html.bm-kar #selectionBottomBar,html.bm-kar #btnNoteDetailShare,' +
      'html.bm-kar #btnDetailDelete,html.bm-kar #btnOpenTrash,html.bm-kar #btnDedupe,html.bm-kar #btnEmptyTrash,' +
      'html.bm-kar #optCustomTime,html.bm-kar .bm-adm,html.bm-kar.bm-baca #btnDetailEdit{display:none!important}' +
      '.bmp-wrap{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;font-family:inherit}' +
      '.bmp-card{width:100%;max-width:420px;background:#fffdf7;color:#1c1a15;border-radius:22px 22px 0 0;padding:22px 18px calc(env(safe-area-inset-bottom,0px) + 18px);box-sizing:border-box}' +
      '.bmp-card h3{margin:0 0 4px;font-size:18px}.bmp-card p{margin:0 0 14px;font-size:13px;opacity:.7;line-height:1.5}' +
      '.bmp-card button,.bmp-card input{display:block;width:100%;box-sizing:border-box;font:inherit;font-size:15px;border-radius:13px;padding:13px 14px;margin-top:9px}' +
      '.bmp-card input{border:1.5px solid #ddd5c0;background:#fff;color:#1c1a15}' +
      '.bmp-card button{border:0;background:#efe9da;color:#1c1a15;font-weight:700}' +
      '.bmp-card button.utama{background:#F5A524;color:#000}.bmp-card button.bahaya{color:#c62828}' +
      '.bmp-card .galat{color:#c62828;opacity:1;margin:8px 0 0;min-height:1em}';
    (d.head || d.documentElement).appendChild(s);
  }

  function terapkan() {
    var k = isKar();
    d.documentElement.classList.toggle('bm-kar', k);
    if (!k) return;
    gaya();
    if (BOLEH.indexOf(halaman()) < 0) { try { w.stop(); } catch (e) {} location.replace('dashboard-admin.html'); }
  }

  function bingkai(html) {
    gaya();
    var el = d.createElement('div');
    el.className = 'bmp-wrap';
    el.innerHTML = '<div class="bmp-card">' + html + '</div>';
    d.body.appendChild(el);
    return el;
  }

  async function keluar(client) {
    try { await client.auth.signOut({ scope: 'local' }); } catch (e) {}
    try { localStorage.removeItem(KEY); localStorage.removeItem('bm-admin-ok'); } catch (e) {}
    try { if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ type: 'bm-clear-data' }); } catch (e) {}
    (w.top || w).location.replace('admin-login.html');
  }

  function ganti(client, wajib) {
    if (d.querySelector('.bmp-ganti')) return;
    var el = bingkai('<h3>' + (wajib ? 'Buat password sendiri' : 'Ganti password') + '</h3><p>' +
      (wajib ? 'Password dari Owner hanya sementara. Ganti dulu sebelum mulai mencatat.' : 'Minimal 8 karakter.') + '</p>' +
      '<input type="password" data-a autocomplete="new-password" placeholder="Password baru (minimal 8)">' +
      '<input type="password" data-b autocomplete="new-password" placeholder="Ulangi password baru">' +
      '<p class="galat"></p><button class="utama" data-ok>Simpan password</button>' +
      '<button data-x>' + (wajib ? 'Keluar' : 'Batal') + '</button>');
    el.classList.add('bmp-ganti');
    var galat = el.querySelector('.galat'), ok = el.querySelector('[data-ok]');
    el.querySelector('[data-x]').onclick = function () { if (wajib) keluar(client); else el.remove(); };
    ok.onclick = async function () {
      var a = el.querySelector('[data-a]').value, b = el.querySelector('[data-b]').value;
      if (a.length < 8) { galat.textContent = 'Minimal 8 karakter.'; return; }
      if (a !== b) { galat.textContent = 'Ulangan password belum sama.'; return; }
      ok.disabled = true; galat.textContent = 'Menyimpan…';
      try {
        var r = await client.auth.updateUser({ password: a });
        if (r.error) throw r.error;
        var s = await client.rpc('kar_selesai_ganti');
        if (s.error) throw s.error;
        var x = data();
        if (x) { x.wajib = false; localStorage.setItem(KEY, JSON.stringify(x)); }
        el.remove();
      } catch (e) {
        ok.disabled = false;
        galat.textContent = /different from the old/i.test(e.message || '') ? 'Password baru harus beda dari yang lama.' : 'Gagal menyimpan. Periksa internet lalu coba lagi.';
      }
    };
  }

  function menu(client, bukaPanduan) {
    var el = bingkai('<h3>' + esc(nama()) + '</h3><p>Akun karyawan</p>' +
      '<button data-p>Panduan</button><button data-g>Ganti password</button>' +
      '<button class="bahaya" data-k>Keluar</button><button data-x>Tutup</button>');
    el.onclick = function (e) { if (e.target === el) el.remove(); };
    el.querySelector('[data-x]').onclick = function () { el.remove(); };
    el.querySelector('[data-p]').onclick = function () { el.remove(); if (bukaPanduan) bukaPanduan(); else location.href = 'panduan.html'; };
    el.querySelector('[data-g]').onclick = function () { el.remove(); ganti(client, false); };
    el.querySelector('[data-k]').onclick = function () { keluar(client); };
  }

  async function cek(client) {
    var r = await client.rpc('bm_peran');
    if (r.error) return { data: null, error: r.error };
    var p = r.data || '', u = uid();
    if (p === 'karyawan') {
      var i = await client.rpc('kar_info');
      if (i.error || !i.data) return { data: null, error: i.error || new Error('akun') };
      try { localStorage.setItem(KEY, JSON.stringify({ u: u, p: p, nama: i.data.nama, wajib: !!i.data.wajib_ganti })); } catch (e) {}
    } else {
      try { localStorage.setItem(KEY, JSON.stringify({ u: u, p: p })); } catch (e) {}
    }
    terapkan();
    var s = data();
    if (s && s.wajib && w.top === w && halaman() === 'dashboard-admin.html') ganti(client, true);
    return { data: p !== '', error: null };
  }

  var KOLOM = ['by', 'by_at', 'byNama', 'bayar_log', 'hutang', 'bb', 'awal'];
  function serap(daftar, isi, potret) {
    if (!isi || !Array.isArray(isi.records)) return false;
    var server = {}, terkirim = {}, berubah = false;
    isi.records.forEach(function (r) { if (r && r.id) server[r.id] = r; });
    var lama = (potret && potret.content && potret.content.records) || [];
    lama.forEach(function (r) { if (r && r.id) terkirim[r.id] = r; });
    (daftar || []).forEach(function (r) {
      var s = r && server[r.id], p = r && terkirim[r.id];
      if (!s || !p) return;
      KOLOM.forEach(function (k) {
        var sv = JSON.stringify(s[k]), pv = JSON.stringify(p[k]);
        if (sv === pv || JSON.stringify(r[k]) !== pv) return;
        if (sv === undefined) { delete r[k]; delete p[k]; }
        else { r[k] = JSON.parse(sv); p[k] = JSON.parse(sv); }
        berubah = true;
      });
    });
    return berubah;
  }

  function pesan(err) {
    var m = String((err && err.message) || '');
    var i = m.indexOf('BM_KAR:');
    return i < 0 ? '' : m.slice(i + 7).trim();
  }

  w.BMPeran = {
    cek: cek, isKar: isKar, nama: nama, milik: milik, menu: menu, ganti: ganti, keluar: keluar,
    serap: serap, pesan: pesan, hariWib: hariWib,
    tandaiBaru: function (id) { baru[id] = true; }
  };
  terapkan();
})(window, document);
