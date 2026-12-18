/* prices.js — الأسعار بتتقرا من مخزن JSON خارجي (تعديل لايف)، ولو وقع بترجع لـmenu.json */
(function () {
  'use strict';
  var STORE = 'https://jsonstorage.com/yPCDAppuJ1O_oW';
  var AR = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
  function ar(s) { return String(s).replace(/[0-9]/g, function (d) { return AR[+d]; }); }
  function fmt(v, mode) {
    var s = String(v);
    if (mode === 'ar') return ar(s);
    if (mode === 'lat-unit') return s + ' \u062c.\u0645';
    if (mode === 'ar-unit') return ar(s) + ' \u062c.\u0645';
    return s;
  }
  function apply(items) {
    var map = {};
    (items || []).forEach(function (it) { map[it.id] = it; });
    var nodes = document.querySelectorAll('[data-price]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var it = map[el.getAttribute('data-price')];
      if (!it || it.price === null || it.price === undefined || it.price === '') continue;
      el.textContent = fmt(it.price, el.getAttribute('data-fmt'));
      el.setAttribute('data-price-live', '1');
    }
    // bunn: the rail price is drawn by app.js from its own array
    if (typeof window.__setMenuPrices === 'function') {
      var byName = {};
      (items || []).forEach(function (it) { if (it.name) byName[it.name] = it.price; });
      window.__setMenuPrices(byName);
    }
    document.documentElement.setAttribute('data-prices', 'live');
  }
  /* اختياري: لو menu.json فيه "sheet": {"id": "..."} الأسعار بتتقرا من شيت جوجل
     (الشيت لازم يكون متشور: Anyone with the link). عمود A = اسم الصنف، عمود B = السعر. */
  function loadSheet(cfg, done) {
    var cb = '__menuSheet' + Math.floor(Math.random() * 1e9);
    var finished = false;
    window[cb] = function (res) {
      if (finished) return; finished = true;
      try {
        var rows = (res && res.table && res.table.rows) || [];
        var items = (window.MENU_DATA && window.MENU_DATA.items) || [];
        var byKey = {};
        items.forEach(function (it) { byKey[it.id] = it; if (it.name) byKey[it.name] = it; });
        rows.forEach(function (r) {
          var c = r.c || [];
          var k = c[0] && c[0].v;
          var v = c[1] && c[1].v;
          if (k === null || k === undefined || v === null || v === undefined) return;
          var it = byKey[String(k).trim()];
          if (!it) return;
          var num = Number(String(v).replace(/[^0-9.]/g, ''));
          if (!isNaN(num) && num > 0) it.price = num;
        });
        done(items);
      } catch (e) { }
    };
    var s = document.createElement('script');
    s.src = 'https://docs.google.com/spreadsheets/d/' + cfg.id + '/gviz/tq?tqx=out:json;responseHandler=' + cb + (cfg.gid ? '&gid=' + cfg.gid : '');
    s.onerror = function () { };
    document.head.appendChild(s);
    setTimeout(function () { if (!finished) { finished = true; } }, 8000);
  }
  function localFallback() {
    return fetch('menu.json', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        window.MENU_DATA = d;
        document.documentElement.setAttribute('data-prices-source', 'menu.json');
        apply(d.items);
        if (d.sheet && d.sheet.id) loadSheet(d.sheet, apply);
      });
  }
  function fromStore() {
    var sep = STORE.indexOf('?') < 0 ? '?' : '&';
    return fetch(STORE + sep + 't=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (d) {
        if (!d || !d.items || !d.items.length) throw new Error('empty store');
        return d;
      });
  }
  function load() {
    fromStore()
      .catch(function () {
        return new Promise(function (res) { setTimeout(res, 900); }).then(fromStore);
      })
      .then(function (d) {
        window.MENU_DATA = d;
        document.documentElement.setAttribute('data-prices-source', 'store');
        apply(d.items);
      })
      .catch(function () {
        localFallback().catch(function () { document.documentElement.setAttribute('data-prices', 'default'); });
      });
  }
  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || d.type !== 'menu-preview' || !d.items) return;
    apply(d.items);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
