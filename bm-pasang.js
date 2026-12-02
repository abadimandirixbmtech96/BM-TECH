(function () {
  var KEY = 'bm-shop-ok', dp = null, box = null;
  function ok() { try { localStorage.setItem(KEY, '1'); } catch (e) {} }
  function standalone() { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } }
  if (standalone()) ok();
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; if (wanted()) show(); });
  window.addEventListener('appinstalled', function () { ok(); hide(); });
  function wanted() { try { return /(^|[?&])pasang=1(&|$)/.test(location.search) && !standalone(); } catch (e) { return false; } }
  function hide() { if (box) { box.remove(); box = null; } try { history.replaceState(history.state, '', location.pathname + location.hash); } catch (e) {} }
  function show() {
    if (box || !document.body) return;
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(88px + env(safe-area-inset-bottom,0px));z-index:2147483000;padding:14px;border-radius:18px;background:rgba(24,24,28,.97);color:#fff;font:500 13.5px/1.4 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5)';
    var t = document.createElement('div');
    t.style.cssText = 'font-weight:700;font-size:15px;margin-bottom:4px';
    t.textContent = 'Pasang BM Warung';
    var d = document.createElement('div');
    d.style.cssText = 'opacity:.8;margin-bottom:12px';
    d.textContent = dp ? 'Aplikasi akan muncul di layar utama dan terbuka tanpa bilah browser.' : 'Buka menu browser (tiga titik), lalu pilih Instal aplikasi atau Tambahkan ke layar utama.';
    var r = document.createElement('div');
    r.style.cssText = 'display:flex;gap:10px';
    function btn(l, p, f) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = l; b.addEventListener('click', f);
      b.style.cssText = 'flex:1;height:44px;border-radius:12px;border:0;font:700 14px system-ui,sans-serif;' + (p ? 'background:#F0A529;color:#111' : 'background:rgba(255,255,255,.12);color:#fff');
      return b;
    }
    r.appendChild(btn(dp ? 'Nanti' : 'Mengerti', false, hide));
    if (dp) r.appendChild(btn('Pasang', true, function () {
      var p = dp; dp = null;
      try { p.prompt(); p.userChoice.then(function (c) { if (c && c.outcome === 'accepted') ok(); hide(); }, hide); } catch (e) { hide(); }
    }));
    box.appendChild(t); box.appendChild(d); box.appendChild(r);
    document.body.appendChild(box);
  }
  function init() { if (wanted()) setTimeout(function () { if (!box) show(); }, 1500); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
