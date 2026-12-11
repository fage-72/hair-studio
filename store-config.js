/* 매장 레지스트리 로더 — stores.json + URL의 ?store=<매장ID>
 *
 * 쓰는 법
 *   1) HTML에서 매장명을 넣을 곳에 data-store 속성을 단다.
 *        <h1 data-store="name">주노헤어</h1>
 *        <div data-store="brand">JUNO HAIR</div>
 *        <title data-store="client-title">…</title>   (없으면 문서 제목은 아래 규칙으로 만든다)
 *   2) 지점을 늘릴 때는 stores.json의 "stores"에 항목을 추가하고
 *      manifest-<지점ID>.json · icons/<지점ID>-*.png 를 만들면 된다. (README 참고)
 *
 * window.HSStore
 *   .id       지금 매장 ID (예: 'juno')
 *   .explicit 주소에 ?store= 가 직접 붙어 있었는지
 *   .admin    지금 페이지가 디자이너용(color.html)인지
 *   .store    매장 설정 객체
 *   .ready    stores.json 로딩 Promise (매장 설정이 적용된 뒤 resolve)
 */
(function (global) {
  var DEFAULT_ID = 'juno';
  var FALLBACK = {
    id: DEFAULT_ID,
    name: '주노헤어',
    brand: 'JUNO HAIR',
    clientTitle: '주노헤어 스타일',
    adminTitle: '주노헤어 디자이너',
    accent: '#B9925F',
    theme: '#F6F1E7',
    clientIcon: 'icons/client-512.png',
    adminIcon: 'icons/admin-512.png',
    clientManifest: 'manifest-client.json',
    adminManifest: 'manifest-admin.json'
  };

  function param(name) {
    try { return new URLSearchParams(global.location.search).get(name) || ''; }
    catch (e) { return ''; }
  }

  var requested = (param('store') || '').trim();
  var isAdmin = /\/color\.html$/.test(global.location.pathname);
  var api = {
    id: requested || DEFAULT_ID,
    explicit: !!requested,
    admin: isAdmin,
    store: FALLBACK,
    ready: null
  };

  function text(selector, value) {
    if (!value) return;
    var nodes = document.querySelectorAll(selector), i;
    for (i = 0; i < nodes.length; i++) nodes[i].textContent = value;
  }

  function link(selector, href, rels) {
    if (!href) return;
    var nodes = document.querySelectorAll(selector), i;
    for (i = 0; i < nodes.length; i++) {
      if (rels && rels.indexOf(nodes[i].getAttribute('rel')) === -1) continue;
      nodes[i].setAttribute('href', new URL(href, global.location.origin + '/').pathname);
      nodes[i].setAttribute('sizes', 'any');
    }
  }

  function apply(store) {
    api.id = store.id || api.id;
    api.store = store;

    var title = isAdmin ? (store.adminTitle || store.name) : (store.clientTitle || store.name);
    var pageName = isAdmin ? '조색 스튜디오' : '헤어 스튜디오';
    document.title = title + ' · ' + pageName;

    text('[data-store="name"]', store.name);
    text('[data-store="brand"]', store.brand);
    text('[data-store="id"]', store.id);

    if (store.accent) document.documentElement.style.setProperty('--store-accent', store.accent);

    // 홈 화면 아이콘·파비콘은 매장별 파일로 (아이콘만 바꿔도 브랜딩이 따라온다)
    var icon = isAdmin ? store.adminIcon : store.clientIcon;
    link('link[rel="icon"], link[rel="apple-touch-icon"]', icon);

    // 설치될 앱(매니페스트)도 매장별로 바꿔 끼운다
    var manifest = isAdmin ? store.adminManifest : store.clientManifest;
    if (manifest) {
      var m = document.querySelector('link[rel="manifest"]');
      if (m) m.setAttribute('href', manifest);
    }

    // 지점 파라미터가 붙어 있으면 페이지 사이 링크에도 그대로 이어 준다
    if (api.explicit) {
      var anchors = document.querySelectorAll('a[href]'), i;
      for (i = 0; i < anchors.length; i++) {
        var href = anchors[i].getAttribute('href');
        if (!/^(?:\.\/)?(?:index|color)\.html(?:[?#].*)?$/.test(href)) continue;
        var u = new URL(href, global.location.href);
        u.searchParams.set('store', api.id);
        anchors[i].setAttribute('href', u.pathname.replace(/^\//, '') + u.search + u.hash);
      }
    }
  }

  api.ready = fetch('stores.json', { cache: 'no-cache' })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (db) {
      db = db || {};
      var list = db.stores || {};
      var wanted = requested || db.default || DEFAULT_ID;
      var store = list[wanted];
      if (!store) {
        // stores.json에 아직 없는 매장 — 겉모습(색·이름)만 기본 매장 것을 빌리고,
        // 매장 ID는 주소의 ?store= 값을 그대로 쓴다(서버 store_id 분리의 기준).
        store = Object.assign({}, list[db.default || DEFAULT_ID] || FALLBACK);
        store.id = wanted;
        if (wanted !== DEFAULT_ID && global.console && console.warn) {
          console.warn('[store-config] stores.json에 없는 매장입니다: ' + wanted + ' → 기본 매장 색·아이콘을 쓰고, 매장 ID는 ' + wanted + ' 로 둡니다.');
        }
      }
      store = Object.assign({}, FALLBACK, store);
      store.id = store.id || wanted;
      apply(store);
      return store;
    })
    .catch(function () {
      apply(FALLBACK);
      return FALLBACK;
    });

  global.HSStore = api;
})(window);
