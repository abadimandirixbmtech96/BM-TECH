(function (w, d) {
  'use strict';
  if (w.BMPeran) return;

  var KEY = 'bm-peran';
  var BOLEH = ['', 'index.html', 'admin-login.html', 'dashboard-admin.html', 'editor-data-administrator.html',
    'editor-data-hutang-piutang.html', 'editor-data-operasional.html', 'panduan.html', 'panduan-karyawan.html', 'panduan-pasang.html'];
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
      '.bmp-tambah{display:block;margin-top:8px;border:1.5px dashed #F5A524;background:transparent;color:inherit;font:inherit;font-size:13.5px;font-weight:700;border-radius:12px;padding:9px 14px}' +
      '.suggest-wrap:has(#detPJedit[style*="none"])+.bmp-tambah{display:none}' +
      'html.bm-kar #inputPJ~.clr-btn,html.bm-kar #detPJedit~.clr-btn{display:none!important}' +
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

  function galatKar(e) {
    return { code: (e && e.code) || '', message: (e && e.message) || 'gagal' };
  }
  function ambilKolom(r, cols) {
    if (!cols || cols.indexOf('*') >= 0) return r;
    var o = {};
    cols.split(',').forEach(function (c) {
      c = c.trim(); if (!c) return;
      var m = c.match(/^(?:(\w+):)?(\w+)(?:(->>?)(\w+))?$/);
      if (!m) return;
      var v = r[m[2]];
      if (m[3]) v = v == null ? null : v[m[4]];
      o[m[1] || m[4] || m[2]] = v === undefined ? null : v;
    });
    return o;
  }
  function cocok(r, f) {
    var v = r[f[0]];
    if (f[1] === 'eq') return v != null && String(v) === String(f[2]);
    if (f[1] === 'is') return f[2] === null ? v == null : v === f[2];
    return (f[2] || []).map(String).indexOf(String(v)) >= 0;
  }
  function pembangun(client) {
    var q = { op: 'select', cols: '*', f: [], o: [], n: null, satu: 0, isi: null };
    var b = {
      select: function (c) { if (q.op === 'select') q.cols = c || '*'; else q.cols = c || '*'; return b; },
      insert: function (v) { q.op = 'insert'; q.isi = Array.isArray(v) ? v[0] : v; return b; },
      update: function (v) { q.op = 'update'; q.isi = v; return b; },
      upsert: function () { q.op = 'tolak'; return b; },
      delete: function () { q.op = 'tolak'; return b; },
      eq: function (c, v) { q.f.push([c, 'eq', v]); return b; },
      in: function (c, v) { q.f.push([c, 'in', v]); return b; },
      is: function (c, v) { q.f.push([c, 'is', v]); return b; },
      order: function (c, o) { q.o.push([c, !o || o.ascending !== false]); return b; },
      limit: function (n) { q.n = n; return b; },
      abortSignal: function () { return b; },
      single: function () { q.satu = 1; return b; },
      maybeSingle: function () { q.satu = 2; return b; },
      then: function (ya, tidak) { return jalan(client, q).then(ya, tidak); }
    };
    return b;
  }
  async function jalan(client, q) {
    try {
      var rows;
      if (q.op === 'tolak') return { data: null, error: { code: '42501', message: 'BM_KAR: karyawan tidak boleh menghapus data' } };
      if (q.op === 'select') {
        var r = await client.rpc('kar_notes');
        if (r.error) return { data: null, error: galatKar(r.error) };
        rows = (r.data || []).filter(function (x) { return q.f.every(function (f) { return cocok(x, f); }); });
        q.o.slice().reverse().forEach(function (o) {
          rows.sort(function (a, c) { var x = String(a[o[0]] == null ? '' : a[o[0]]), y = String(c[o[0]] == null ? '' : c[o[0]]); return (x < y ? -1 : x > y ? 1 : 0) * (o[1] ? 1 : -1); });
        });
        if (q.n != null) rows = rows.slice(0, q.n);
      } else {
        var id = null, lama = null;
        q.f.forEach(function (f) { if (f[0] === 'id') id = f[2]; if (f[0] === 'updated_at') lama = f[2]; });
        var w = await client.rpc('kar_note_simpan', { p_baru: q.op === 'insert', p_id: q.op === 'insert' ? (q.isi.id || null) : id, p_isi: q.isi, p_lama: lama });
        if (w.error) return { data: null, error: galatKar(w.error) };
        rows = w.data ? [w.data] : [];
      }
      rows = rows.map(function (x) { return ambilKolom(x, q.cols); });
      if (q.satu) {
        if (!rows.length) return { data: null, error: q.satu === 2 ? null : { code: 'PGRST116', message: '0 rows' } };
        return { data: rows[0], error: null };
      }
      return { data: rows, error: null };
    } catch (e) {
      return { data: null, error: galatKar(e) };
    }
  }
  function bungkus(client) {
    if (!client || client.__bmKar) return client;
    var asli = client.from.bind(client);
    client.from = function (tabel) { return tabel === 'notes' && isKar() ? pembangun(client) : asli(tabel); };
    client.__bmKar = true;
    return client;
  }
  function akhiran() { return isKar() ? '_k_' + uid() : ''; }

  function terimaBayar(client) {
    var el = bingkai('<h3>Terima pembayaran pelanggan</h3><p>Ketik nama pelanggan lengkap seperti yang dicatat.</p>' +
      '<input data-n autocomplete="off" placeholder="Nama pelanggan"><p class="galat"></p><div data-h></div>' +
      '<button class="utama" data-c>Cari hutang</button><button data-x>Tutup</button>');
    var galat = el.querySelector('.galat'), hasil = el.querySelector('[data-h]'), nm = el.querySelector('[data-n]'), berubah = false;
    el.querySelector('.bmp-card').style.cssText = 'max-height:88vh;overflow:auto';
    function rp(n) { return 'Rp ' + Number(n).toLocaleString('id-ID'); }
    el.querySelector('[data-x]').onclick = function () { el.remove(); if (berubah) location.reload(); };
    async function cari() {
      galat.textContent = 'Mencari…'; hasil.innerHTML = '';
      var r = await client.rpc('kar_cari_hutang', { p_nama: nm.value });
      if (r.error) { galat.textContent = pesan(r.error) || 'Gagal. Periksa internet.'; return; }
      var daftar = r.data || [];
      galat.textContent = daftar.length ? '' : 'Tidak ada piutang belum lunas dengan nama itu.';
      daftar.forEach(function (h) {
        var div = d.createElement('div');
        div.innerHTML = '<p style="margin:12px 0 0;opacity:1"><b>' + esc(h.nama) + '</b><br>' + esc(h.keterangan) + '<br>Sisa ' + esc(rp(h.sisa)) + '</p>' +
          '<input inputmode="numeric" placeholder="Uang yang diterima"><button>Catat pembayaran</button>';
        var inp = div.querySelector('input'), tbl = div.querySelector('button'), yakin = 0;
        inp.oninput = function () { var v = inp.value.replace(/\D/g, ''); inp.value = v ? Number(v).toLocaleString('id-ID') : ''; yakin = 0; tbl.textContent = 'Catat pembayaran'; };
        tbl.onclick = async function () {
          var j = Number(inp.value.replace(/\D/g, ''));
          if (!j || j > h.sisa) { galat.textContent = 'Isi jumlah antara 1 dan ' + rp(h.sisa) + '.'; return; }
          if (yakin !== j) { yakin = j; galat.textContent = ''; tbl.textContent = 'Ketuk lagi: terima ' + rp(j); return; }
          tbl.disabled = true;
          var s = await client.rpc('kar_bayar_hutang', { p_rec: h.id, p_jumlah: j });
          if (s.error) { tbl.disabled = false; galat.textContent = pesan(s.error) || 'Gagal menyimpan.'; return; }
          berubah = true;
          div.innerHTML = '<p style="margin:12px 0 0;opacity:1"><b>' + esc(h.nama) + '</b><br>Diterima ' + esc(rp(j)) + ' · ' + (s.data.sisa > 0 ? 'sisa ' + esc(rp(s.data.sisa)) : 'lunas') + '</p>';
          galat.textContent = '';
        };
        hasil.appendChild(div);
      });
    }
    el.querySelector('[data-c]').onclick = cari;
    nm.onkeydown = function (e) { if (e.key === 'Enter') cari(); };
  }

  function pecah(v) { return String(v || '').split(/\s+x\s+|\s*[,&\/+]\s*|\s+dan\s+/i).map(function (s) { return s.trim(); }).filter(Boolean); }
  function kecil(s) { return String(s).trim().toLowerCase(); }
  function adaNama(v) { return pecah(v).map(kecil).indexOf(kecil(nama())) >= 0; }

  async function pilihRekan(client, input) {
    if (d.querySelector('.bmp-rekan')) return;
    var el = bingkai('<h3>Teman kerja</h3><p>Pilih rekan yang ikut mengerjakan. Data ini juga tampil di akunnya.</p>' +
      '<div data-h></div><p class="galat">Memuat…</p><button class="utama" data-ok>Pakai</button><button data-x>Batal</button>');
    el.classList.add('bmp-rekan');
    el.querySelector('.bmp-card').style.cssText = 'max-height:85vh;overflow:auto';
    var hasil = el.querySelector('[data-h]'), galat = el.querySelector('.galat'), ok = el.querySelector('[data-ok]');
    el.querySelector('[data-x]').onclick = function () { el.remove(); };
    ok.disabled = true;
    var r = await client.rpc('kar_rekan');
    if (r.error) { galat.textContent = pesan(r.error) || 'Gagal memuat. Periksa internet.'; return; }
    var daftar = r.data || [], pilih = pecah(input.value).map(kecil).filter(function (n) { return n !== kecil(nama()); });
    galat.textContent = daftar.length ? '' : 'Belum ada nama rekan.';
    daftar.forEach(function (n) {
      var b = d.createElement('button');
      b.type = 'button';
      function cat() { var on = pilih.indexOf(kecil(n)) >= 0; b.className = on ? 'utama' : ''; b.textContent = (on ? '✓ ' : '') + n; }
      b.onclick = function () { var i = pilih.indexOf(kecil(n)); if (i < 0) pilih.push(kecil(n)); else pilih.splice(i, 1); cat(); };
      cat(); hasil.appendChild(b);
    });
    ok.disabled = false;
    ok.onclick = function () {
      var dipilih = daftar.filter(function (n) { return pilih.indexOf(kecil(n)) >= 0; });
      input.value = [nama()].concat(dipilih).join(' x ');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('blur'));
      el.remove();
    };
  }

  function tombolRekan(client, input) {
    if (!input || input.__bmRekan) return;
    var wadah = input.closest('.suggest-wrap');
    if (!wadah) return;
    input.__bmRekan = true;
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'bmp-tambah';
    b.textContent = '+ Teman kerja';
    b.onclick = function () { pilihRekan(client, input); };
    wadah.parentNode.insertBefore(b, wadah.nextSibling);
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
    serap: serap, pesan: pesan, hariWib: hariWib, bungkus: bungkus, akhiran: akhiran, terimaBayar: terimaBayar,
    adaNama: adaNama, tombolRekan: tombolRekan,
    tandaiBaru: function (id) { baru[id] = true; }
  };
  terapkan();
})(window, document);
