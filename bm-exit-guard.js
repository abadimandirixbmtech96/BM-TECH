(function () {
  if (window.top !== window.self || window.__bmExitGuard) return;
  window.__bmExitGuard = true;
  var armed = false, timer = 0, tEl = null, tTimer = 0;
  function toast() {
    if (!tEl) {
      tEl = document.createElement('div');
      tEl.setAttribute('role', 'status');
      tEl.style.cssText = 'position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:86vw;padding:10px 16px;border-radius:999px;background:rgba(20,22,28,.94);color:#fff;font:600 13px/1.3 system-ui,sans-serif;z-index:2147483000;opacity:0;transition:opacity .2s;pointer-events:none;text-align:center';
      document.body.appendChild(tEl);
    }
    tEl.textContent = 'Tekan back atau geser sekali lagi untuk keluar';
    tEl.style.opacity = '1';
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { tEl.style.opacity = '0'; }, 2000);
  }
  function mark() { try { history.pushState({ bmExit: 1 }, ''); } catch (e) {} }
  function start() {
    try { if (history.state && history.state.bmExit) return; } catch (e) {}
    mark();
  }
  window.addEventListener('popstate', function () {
    var s = null;
    try { s = history.state; } catch (e) {}
    if (s && (s.bmExit || s.t || s.bmHub || s.bmRecap || s.bmJv || s.bmLb || s.bmLayer)) return;
    if (window.bmLayer && typeof bmLayer.count === 'function' && bmLayer.count() > 0) return;
    if (armed) {
      clearTimeout(timer);
      armed = false;
      history.back();
      return;
    }
    armed = true;
    toast();
    clearTimeout(timer);
    timer = setTimeout(function () { armed = false; }, 2000);
    mark();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
