/* 기기 설치(PWA) — 앱 설치 버튼 + 서비스 워커 등록
 *
 *  · <button id="installBtn"> 이 있으면 상황에 맞게 보이거나 숨는다.
 *  · Chrome·Edge: beforeinstallprompt를 잡아 두었다가 버튼을 누르면 브라우저 기본 설치 창을 띄운다.
 *  · iOS Safari 등 설치 이벤트가 없는 브라우저: "공유 → 홈 화면에 추가" 안내 시트를 띄운다.
 *  · 이미 홈 화면 앱으로 실행 중(standalone)이면 버튼을 숨긴다.
 */
(function (global) {
  var btn = document.getElementById('installBtn');
  var deferredPrompt = null;

  /* ---------- 서비스 워커 ---------- */
  if ('serviceWorker' in navigator) {
    global.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function (reg) {
        if (reg.waiting && reg.waiting.postMessage) reg.waiting.postMessage('skipWaiting');
        reg.addEventListener('updatefound', function () {
          var sw = reg.installing;
          if (!sw) return;
          sw.addEventListener('statechange', function () {
            if (sw.state === 'installed' && navigator.serviceWorker.controller && sw.postMessage) {
              sw.postMessage('skipWaiting');
            }
          });
        });
      }).catch(function (err) {
        if (global.console && console.warn) console.warn('[pwa] 서비스 워커를 등록하지 못했습니다.', err);
      });
    });
  }

  /* ---------- standalone 판별 ---------- */
  var mq = global.matchMedia ? global.matchMedia('(display-mode: standalone)') : null;

  function isStandalone() {
    if (mq && mq.matches) return true;
    if (global.navigator.standalone === true) return true;
    return /^android-app:\/\//.test(document.referrer || '');
  }

  function sync() {
    if (!btn) return;
    btn.hidden = isStandalone();
  }

  if (mq && mq.addEventListener) mq.addEventListener('change', sync);
  else if (mq && mq.addListener) mq.addListener(sync);
  global.addEventListener('appinstalled', function () { deferredPrompt = null; if (btn) btn.hidden = true; });

  if (btn) {
    global.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredPrompt = e;
      btn.hidden = false;
    });

    btn.addEventListener('click', function () {
      if (deferredPrompt) {
        var ev = deferredPrompt;
        deferredPrompt = null;
        try {
          ev.prompt();
          if (ev.userChoice && ev.userChoice.then) {
            ev.userChoice.then(function (res) {
              if (res && res.outcome === 'accepted' && btn) btn.hidden = true;
            }).catch(function () {});
          }
          return;
        } catch (e) { /* 이미 사용한 프롬프트면 안내 시트로 */ }
      }
      openGuide();
    });

    sync();
  }

  /* ---------- 설치 안내 시트 ---------- */
  var STYLE_ID = 'pwa-install-style';
  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var css = '' +
      '.pi-wrap{position:fixed;inset:0;z-index:300;display:flex;align-items:flex-end;justify-content:center;' +
      'background:rgba(16,14,12,.55);animation:pi-fade .18s ease-out}' +
      '.pi-wrap[hidden]{display:none}' +
      '@media (min-width:560px){.pi-wrap{align-items:center;padding:22px}}' +
      '@keyframes pi-fade{from{opacity:0}to{opacity:1}}' +
      '.pi-card{width:100%;max-width:430px;background:var(--paper,#FFFCF7);color:var(--ink,#1E1C1A);' +
      'border-radius:16px 16px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom));' +
      'box-shadow:0 -14px 44px rgba(0,0,0,.3);font:14px/1.55 Pretendard,-apple-system,system-ui,sans-serif;' +
      'animation:pi-up .22s ease-out}' +
      '@media (min-width:560px){.pi-card{border-radius:14px}}' +
      '@keyframes pi-up{from{transform:translateY(14px);opacity:.6}to{transform:none;opacity:1}}' +
      '.pi-head{display:flex;align-items:center;gap:10px;margin-bottom:4px}' +
      '.pi-icon{width:38px;height:38px;border-radius:9px;display:flex;align-items:center;justify-content:center;' +
      'background:rgba(185,146,95,.16);font-size:19px;flex:0 0 auto}' +
      '.pi-card h2{margin:0;font-size:16px;font-weight:700;letter-spacing:-.01em}' +
      '.pi-card p{margin:2px 0 0;font-size:12.5px;color:var(--ink-60,rgba(30,28,26,.62))}' +
      '.pi-steps{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}' +
      '.pi-steps li{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.5}' +
      '.pi-n{flex:0 0 auto;width:20px;height:20px;border-radius:50%;background:var(--brass,#B9925F);color:#FFFCF7;' +
      'font-size:11.5px;font-weight:700;display:flex;align-items:center;justify-content:center;margin-top:1px}' +
      '.pi-steps b{font-weight:700}' +
      '.pi-share{display:inline-block;border:1px solid currentColor;border-radius:4px;padding:0 4px;font-size:12px;line-height:1.35}' +
      '.pi-note{margin-top:13px;padding:9px 11px;border-radius:6px;background:rgba(185,146,95,.10);' +
      'border:1px solid rgba(185,146,95,.28);font-size:12px;line-height:1.5;color:var(--ink-60,rgba(30,28,26,.62))}' +
      '.pi-acts{display:flex;gap:8px;margin-top:16px}' +
      '.pi-acts button{flex:1 1 0;min-height:44px;border-radius:6px;font:inherit;font-weight:600;cursor:pointer}' +
      '.pi-ok{background:var(--ink,#1E1C1A);color:var(--ivory,#F6F1EA);border:1px solid var(--ink,#1E1C1A)}' +
      '.pi-x{background:none;border:1px solid var(--line,rgba(30,28,26,.15));color:inherit}';
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function openGuide() {
    ensureStyle();
    var ua = navigator.userAgent || '';
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var isAndroid = /Android/.test(ua);
    var steps, note = '';

    if (isIOS) {
      steps = [
        'Safari 아래쪽(위쪽)의 <b>공유</b> 버튼 <span class="pi-share">□↑</span>을 누릅니다.',
        '목록에서 <b>홈 화면에 추가</b>를 고릅니다.',
        '오른쪽 위 <b>추가</b>를 누르면 홈 화면에 앱이 생깁니다.'
      ];
      if (!/Safari/.test(ua) || /CriOS|FxiOS|EdgiOS/.test(ua)) {
        note = '아이폰은 <b>Safari</b>에서 열어야 홈 화면에 추가할 수 있어요. 지금 브라우저 주소를 복사해 Safari에 붙여 넣어 주세요.';
      }
    } else if (isAndroid) {
      steps = [
        'Chrome 오른쪽 위 <b>⋮</b> 메뉴를 엽니다.',
        '<b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 고릅니다.',
        '<b>설치</b>를 누르면 홈 화면에 앱이 생깁니다.'
      ];
      note = '메뉴에 항목이 보이지 않으면 페이지를 한 번 새로 고친 뒤 다시 시도해 주세요.';
    } else {
      steps = [
        '주소창 오른쪽의 <b>설치 아이콘</b>(모니터에 ↓ 화살표)을 누릅니다.',
        '<b>설치</b>를 누르면 바탕 화면과 시작 메뉴에 앱이 생깁니다.'
      ];
      note = '설치 아이콘이 보이지 않으면 Chrome·Edge 최신 버전인지 확인해 주세요.';
    }

    var title = document.title.replace(/\s*·.*$/, '') || '헤어 스튜디오';
    var html = '<div class="pi-card" role="dialog" aria-modal="true" aria-labelledby="piTitle">' +
      '<div class="pi-head"><span class="pi-icon">📲</span><div>' +
      '<h2 id="piTitle">' + title + ' 앱 설치</h2>' +
      '<p>홈 화면에 두고 한 번에 열 수 있어요.</p></div></div>' +
      '<ol class="pi-steps">' +
      steps.map(function (s, i) { return '<li><span class="pi-n">' + (i + 1) + '</span><span>' + s + '</span></li>'; }).join('') +
      '</ol>' +
      (note ? '<div class="pi-note">' + note + '</div>' : '') +
      '<div class="pi-acts"><button type="button" class="pi-ok">확인</button>' +
      '<button type="button" class="pi-x">닫기</button></div></div>';

    var wrap = document.createElement('div');
    wrap.className = 'pi-wrap';
    wrap.innerHTML = html;
    document.body.appendChild(wrap);

    function close() {
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.classList.contains('pi-ok') || e.target.classList.contains('pi-x')) close();
    });
    document.addEventListener('keydown', onKey);
    var ok = wrap.querySelector('.pi-ok');
    if (ok) ok.focus();
  }

  global.HSInstall = { isStandalone: isStandalone, showGuide: openGuide };
})(window);
