(function (w, d) {
  'use strict';
  if (w.BMHutang) return;

  function angka(v) { return Number(String(v == null ? '' : v).replace(/\D/g, '')) || 0; }
  function ribu(n) { return Math.round(n).toLocaleString('id-ID'); }
  function rp(n) { return 'Rp ' + ribu(n); }
  function nominal(h) {
    if (typeof h === 'number') return h > 0 ? h : 0;
    var s = String(h == null ? '' : h).trim();
    return /^(rp\.?\s*)?\d[\d.,\s]*$/i.test(s) ? angka(s) : 0;
  }
  function tanggal(iso) {
    var t = new Date(iso);
    if (isNaN(t)) return '';
    var p = function (n) { return String(n).padStart(2, '0'); };
    return p(t.getDate()) + '-' + p(t.getMonth() + 1) + '-' + t.getFullYear();
  }

  function status(r) {
    var h = r && r.hutang;
    if (!h) return null;
    var total = nominal(r.harga) || Number(h.total) || 0;
    var dibayar = Math.min(Number(h.dibayar != null ? h.dibayar : h.awal) || 0, total);
    var lunas = total > 0 && dibayar >= total, tgl = '';
    if (lunas && Array.isArray(h.log)) {
      for (var i = h.log.length - 1; i >= 0; i--) if (Number(h.log[i].ke) >= total) { tgl = tanggal(h.log[i].at); break; }
    }
    return { total: total, dibayar: dibayar, kurang: Math.max(0, total - dibayar), lunas: lunas, tgl: tgl };
  }

  function sel(r, teks) {
    var s = status(r);
    if (!s) return teks;
    return (teks || ribu(s.total)) + (s.lunas ? ' √' : ' · Kurang ' + ribu(s.kurang));
  }

  function gaya() {
    if (d.getElementById('bm-hutang-css')) return;
    var s = d.createElement('style');
    s.id = 'bm-hutang-css';
    s.textContent =
      '.hut-toggle{display:block;width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px dashed var(--line,#ccc);background:transparent;color:inherit;font:inherit;font-weight:700;font-size:13.5px;text-align:left}' +
      '.hut-toggle.on{border-style:solid;border-color:#E04F5F;background:rgba(224,79,95,.1)}' +
      '.hut-box{margin-top:8px}.hut-box[hidden],.hut-toggle[hidden]{display:none}.hut-box .price-input-wrap{display:flex;align-items:center;gap:8px}.hut-info{margin:8px 0 0;font-size:13.5px;font-weight:700;line-height:1.5}' +
      '.hut-info.kurang{color:#E04F5F}.hut-info.lunas{color:#2FA866}' +
      '.hut-lihat{margin-top:8px;padding:10px 14px;border:0;border-radius:11px;background:#E04F5F;color:#fff;font:inherit;font-weight:700;font-size:13px}' +
      '.hut-badge{display:inline-block;margin-right:6px;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:800;background:rgba(224,79,95,.14);color:#E04F5F}' +
      '.hut-badge.lunas{background:rgba(47,168,102,.14);color:#2FA866}';
    d.head.appendChild(s);
  }

  function lencana(r) {
    var s = status(r);
    if (!s) return '';
    gaya();
    return '<span class="hut-badge' + (s.lunas ? ' lunas">√ Lunas' : '">Kurang ' + ribu(s.kurang)) + '</span>';
  }

  function pasang(opt) {
    gaya();
    var el = d.createElement('div');
    el.className = opt.kelas;
    el.innerHTML = (opt.judul ? '<label>' + opt.judul + '</label>' : '') +
      '<div class="hut-view"></div>' +
      '<div class="hut-edit"><button type="button" class="hut-toggle">📒 Belum lunas? Catat hutang / piutang</button>' +
      '<div class="hut-box" hidden><div class="price-input-wrap"><span class="price-prefix">Rp</span>' +
      '<input type="text" class="hut-awal" inputmode="numeric" autocomplete="off" placeholder="Sudah dibayar (0 kalau belum)"></div>' +
      '<p class="hut-info"></p></div></div>';
    opt.sesudah.insertAdjacentElement('afterend', el);
    var view = el.querySelector('.hut-view'), edit = el.querySelector('.hut-edit'), tombol = el.querySelector('.hut-toggle');
    var box = el.querySelector('.hut-box'), inp = el.querySelector('.hut-awal'), info = el.querySelector('.hut-info');
    var aktif = false, lama = null, mengedit = true;

    function hitung() {
      var total = nominal(opt.harga()), bayar = angka(inp.value), s = lama && lama.hutang && lama.hutang.total != null ? status(lama) : null;
      if (s) bayar = s.dibayar;
      info.className = 'hut-info ' + (total && bayar >= total ? 'lunas' : 'kurang');
      info.textContent = !total ? 'Isi Harga dengan total tagihannya.' :
        bayar >= total ? (s ? 'Sudah lunas' : 'Dibayar harus lebih kecil dari Harga.') : 'Total ' + rp(total) + ' · Kurang ' + rp(total - bayar);
    }
    function cat() {
      tombol.classList.toggle('on', aktif);
      tombol.textContent = aktif ? '📒 Dicatat hutang / piutang (ketuk untuk batal)' : '📒 Belum lunas? Catat hutang / piutang';
      var tersimpan = !!(lama && lama.hutang && lama.hutang.total != null);
      box.hidden = !aktif || tersimpan;
      tombol.hidden = tersimpan && (Number(lama.hutang.dibayar) || 0) > (Number(lama.hutang.awal) || 0);
      if (tersimpan) tombol.textContent = aktif ? '📒 Batalkan catatan hutang ini' : '📒 Catat lagi sebagai hutang';
      hitung();
    }
    function lihat() {
      view.textContent = '';
      var s = lama && status(lama);
      view.hidden = !s;
      if (s) {
        var p = d.createElement('p');
        p.className = 'hut-info ' + (s.lunas ? 'lunas' : 'kurang');
        p.textContent = s.lunas ? '√ Lunas ' + (s.tgl ? 'pada ' + s.tgl : '') + ' · ' + rp(s.total)
          : 'Total ' + rp(s.total) + ' · Dibayar ' + rp(s.dibayar) + ' · Kurang ' + rp(s.kurang);
        var b = d.createElement('button');
        b.type = 'button';
        b.className = 'hut-lihat';
        b.textContent = 'Lihat di Hutang Piutang';
        b.onclick = function () { opt.lihat(lama.id); };
        view.appendChild(p);
        view.appendChild(b);
      }
      edit.hidden = !mengedit;
      if (opt.judul) el.hidden = !s && !mengedit;
    }

    tombol.onclick = function () {
      var s = aktif && lama && status(lama);
      if (s && s.dibayar > (Number(lama.hutang.awal) || 0)) { info.textContent = 'Sudah ada pembayaran. Koreksi lewat Buku Hutang Piutang.'; return; }
      aktif = !aktif;
      cat();
      if (aktif) inp.focus();
      if (opt.ubah) opt.ubah();
    };
    inp.addEventListener('input', function () {
      var n = angka(inp.value);
      inp.value = inp.value === '' ? '' : ribu(n);
      hitung();
      if (opt.ubah) opt.ubah();
    });

    var api = {
      reset: function () { lama = null; aktif = false; inp.value = ''; inp.readOnly = false; mengedit = true; cat(); lihat(); },
      tampil: function (r, bolehUbah) {
        lama = r; mengedit = !!bolehUbah; aktif = !!(r && r.hutang);
        var h = (r && r.hutang) || null;
        inp.value = h && h.awal != null ? ribu(Number(h.awal) || 0) : '';
        inp.readOnly = !!(h && h.total != null);
        cat(); lihat();
      },
      aktif: function () { return aktif; },
      awal: function () { return angka(inp.value); },
      nilai: function (harga) { return aktif ? (angka(inp.value) || '') : harga; },
      periksa: function (harga, customer) {
        if (!aktif) return '';
        if (!nominal(harga)) return 'Untuk hutang/piutang, Harga harus berisi total tagihan (angka).';
        if (!String(customer || '').trim()) return 'Untuk hutang/piutang, nama Customer wajib diisi.';
        if (!(lama && lama.hutang && lama.hutang.total != null) && angka(inp.value) >= nominal(harga)) return 'Yang sudah dibayar harus lebih kecil dari Harga. Kalau sudah lunas, batalkan catatan hutangnya.';
        return '';
      },
      terapkan: function (r) {
        if (!aktif) { delete r.hutang; return; }
        if (!(r.hutang && r.hutang.total != null)) r.hutang = { awal: angka(inp.value) };
      },
      ringkas: function (harga) {
        if (!aktif) return '';
        return ' · Dibayar ' + rp(angka(inp.value)) + ' · KURANG ' + rp(Math.max(0, nominal(harga) - angka(inp.value)));
      },
      segarkan: hitung,
      state: function () { return { on: aktif, v: inp.value }; },
      pulihkan: function (s) { if (!s) return; aktif = !!s.on; inp.value = s.v || ''; cat(); }
    };
    api.reset();
    return api;
  }

  w.BMHutang = { pasang: pasang, status: status, sel: sel, lencana: lencana };
})(window, document);
