(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  // WorkerのURLは、プロフィール側の config.js（hitokoto.api）と共通
  var cfg = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.hitokoto) || {};
  var api = (cfg.api || '').replace(/\/+$/, '');
  var okUrl = function (u) { return /^https?:\/\//i.test(u || ''); };
  var z = function (n) { return String(n).padStart(2, '0'); };

  // 右クリック・文字選択・ドラッグ・コピーの禁止
  ['contextmenu', 'selectstart', 'dragstart', 'copy', 'cut'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { e.preventDefault(); });
  });

  var data = null, current = 'all';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function renderCat(c) {
    var box = el('div', 'cat');
    box.appendChild(el('h2', '', (c.emoji ? c.emoji + ' ' : '') + c.name));
    var ul = el('ol', 'rule-list');
    (c.items || []).forEach(function (t) { ul.appendChild(el('li', '', t)); });
    box.appendChild(ul);
    return box;
  }

  function renderPanel() {
    var panel = $('panel');
    panel.textContent = '';
    var cats = data.categories || [];
    var show = current === 'all' ? cats : [cats[Number(current)]].filter(Boolean);
    if (!show.length) { panel.appendChild(el('div', 'empty', 'まだルールがありません')); return; }
    show.forEach(function (c) { panel.appendChild(renderCat(c)); });
  }

  function renderTabs() {
    var nav = $('tabs');
    nav.textContent = '';
    var cats = data.categories || [];
    if (cats.length < 2) { nav.hidden = true; return; }
    nav.hidden = false;
    var list = [{ key: 'all', label: 'すべて' }].concat(cats.map(function (c, i) {
      return { key: String(i), label: (c.emoji ? c.emoji + ' ' : '') + c.name };
    }));
    list.forEach(function (t) {
      var b = el('button', 'tab', t.label);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', t.key === current ? 'true' : 'false');
      b.addEventListener('click', function () {
        current = t.key;
        Array.prototype.forEach.call(nav.children, function (x) { x.setAttribute('aria-selected', 'false'); });
        b.setAttribute('aria-selected', 'true');
        renderPanel();
      });
      nav.appendChild(b);
    });
  }

  function render() {
    if (data.title) { $('title').textContent = data.title; document.title = data.title + ' | 天舞宙'; }
    $('intro').textContent = data.intro || '';
    $('intro').hidden = !data.intro;
    var box = $('links');
    box.textContent = '';
    (data.links || []).forEach(function (l) {
      if (!l || !l.label || !okUrl(l.url)) return;
      var a = el('a', 'btn', l.label);
      a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      box.appendChild(a);
    });
    var d = data.updatedAt ? new Date(data.updatedAt) : null;
    $('updated').textContent = (d && !isNaN(d)) ? '最終更新: ' + d.getFullYear() + '/' + z(d.getMonth() + 1) + '/' + z(d.getDate()) : '';
    renderTabs();
    renderPanel();
  }

  function getJson(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function fromFile() { return getJson('/rule/rules.json?t=' + Date.now()); }
  function hasContent(d) { return d && typeof d === 'object' && (d.categories || []).length; }

  // 管理ページで保存した内容（API）を優先。無い・失敗したら rules.json を表示
  (api ? getJson(api + '/content/rules').then(function (d) { return hasContent(d) ? d : fromFile(); }).catch(fromFile) : fromFile())
    .then(function (d) { data = d || {}; render(); })
    .catch(function () { data = { title: 'ルール', intro: '読み込めませんでした。時間をおいてもう一度開いてください。', categories: [] }; render(); });
})();
