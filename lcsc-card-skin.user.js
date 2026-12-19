// ==UserScript==
// @name         立创品牌页 · 商品卡片换肤
// @namespace    loomy.lcsc.card-skin
// @version      2.9.0
// @description  立创品牌页只换商品列表区：紧凑直角卡片（上图下文各半 + 加入购物车在最底）、描述2行、只留最小梯度单价与最小总额，支持排序/范围筛选、滚动到底自动加载下一页、点击数据复制、加入购物车；页面其余部分保持原样。
// @author       Loomy
// @license      MIT
// @homepageURL  https://github.com/ImLaPiGe/lcsc-card-skin
// @supportURL   https://github.com/ImLaPiGe/lcsc-card-skin/issues
// @updateURL    https://raw.githubusercontent.com/ImLaPiGe/lcsc-card-skin/main/lcsc-card-skin.user.js
// @downloadURL  https://raw.githubusercontent.com/ImLaPiGe/lcsc-card-skin/main/lcsc-card-skin.user.js
// @match        https://list.szlcsc.com/brand/*.html*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  var brandMatch = location.pathname.match(/\/brand\/(\d+)\.html/);
  if (!brandMatch) return;
  var BRAND_ID = brandMatch[1];

  /* ============================ 核心 UI ============================ */

/* ==========================================================================
 * 立创品牌页 · 商品卡片换肤 v3 —— 只替换「商品列表区」（内嵌模式，紧凑 · 直角）
 * 入口：window.__lcCardSkinInline({ container, loadPage(page, queryUrl) -> Promise<{list,total,pageSize}> })
 *   -> { setItems(rawItems, total, meta), prefetch(), loadNext(), setMode('card'|'orig'), state, host, destroy() }
 * 同一份代码同时用于：油猴脚本（lcsc-card-skin.user.js）与离线预览（preview.html）
 * 功能：卡片网格 / 描述 2 行 / 单价+总额 / 排序 + 范围筛选 / 滚动到底自动加载下一页 / 点击复制
 * ========================================================================== */
(function () {
  'use strict';

  var STYLE = `
:host{all:initial;display:block}
.lc-wrap,.lc-wrap *{box-sizing:border-box}
.lc-wrap{
  color:#1d2939;background:#fff;
  font:12px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  -webkit-font-smoothing:antialiased;text-align:left;
}
.lc-wrap a{color:inherit;text-decoration:none}
.lc-wrap button{font:inherit}
.lc-wrap input,.lc-wrap select{font:inherit;color:#1d2939}
.lc-wrap [data-copy]{cursor:pointer}
.lc-wrap [data-copy]:hover{text-decoration:underline;text-decoration-style:dotted;text-decoration-color:#199fe9;text-underline-offset:2px}
.lc-bar{display:flex;align-items:center;flex-wrap:wrap;gap:5px 8px;padding:6px 8px;border:1px solid #e3e9f0;background:#f7fafd}
.lc-f{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:#475467;white-space:nowrap}
.lc-bar input[type=text],.lc-bar input[type=number],.lc-bar select{height:24px;border:1px solid #cfd8e3;background:#fff;padding:0 5px;font-size:11.5px;outline:none;border-radius:0}
.lc-bar input[type=text]:focus,.lc-bar input[type=number]:focus,.lc-bar select:focus{border-color:#199fe9}
#lc-q{width:180px}
#lc-min,#lc-max{width:56px}
.lc-bar input[type=checkbox]{accent-color:#199fe9;width:13px;height:13px;margin:0}
.lc-chips{display:inline-flex;flex-wrap:wrap;gap:3px}
.lc-chip{border:1px solid #cfd8e3;background:#fff;border-radius:0;padding:1px 6px;font-size:11px;line-height:1.5;cursor:pointer;color:#475467}
.lc-chip:hover{border-color:#199fe9;color:#0b74b8}
.lc-chip.on{background:#e8f5fe;border-color:#199fe9;color:#0b74b8;font-weight:600}
.lc-sum{margin-left:auto;font-size:11.5px;color:#475467;white-space:nowrap}
.lc-sum b{color:#1d2939}
.lc-btn{appearance:none;border:1px solid #cfd8e3;background:#fff;color:#1d2939;border-radius:0;padding:2px 8px;font-size:11.5px;line-height:1.5;cursor:pointer}
.lc-btn:hover{border-color:#199fe9;color:#0b74b8}
.lc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:5px;padding:5px 0 8px;background:#fff}
.lc-card{border:1px solid #e3e9f0;border-radius:0;background:#fff;padding:0;display:flex;flex-direction:column}
.lc-card:hover{border-color:#9ed3f5}
.lc-imgbox{display:block;width:100%;aspect-ratio:1/1;flex:none;background:#fff;overflow:hidden;border-bottom:1px solid #eef2f7}
.lc-imgbox img{width:100%;height:100%;object-fit:contain;display:block}
.lc-body{padding:4px 6px 5px;display:flex;flex-direction:column;gap:2px;flex:1 1 auto;width:100%;min-width:0;aspect-ratio:1/1}
.lc-name{display:block;font-size:12px;font-weight:700;line-height:1.25;color:#101828;word-break:break-word}
.lc-name:hover{color:#0b74b8}
.lc-model{font:10.5px/1.25 ui-monospace,SFMono-Regular,Consolas,monospace;color:#475467;word-break:break-all}
.lc-tags{display:flex;flex-wrap:wrap;gap:2px}
.lc-tag{font-size:10px;line-height:1.45;background:#f2f6fa;border:1px solid #e4ebf2;border-radius:0;padding:0 3px;color:#475467}
.lc-tag.code{color:#0b74b8;background:#eaf6fe;border-color:#cfe9fb;font-family:ui-monospace,Consolas,monospace}
.lc-stockline{font-size:11px;color:#067647;font-weight:600;white-space:nowrap}
.lc-stockline.out{color:#b42318}
.lc-desc{font-size:11px;line-height:1.4;color:#344054;background:#f7fafd;border:1px solid #e6eef6;border-left:2px solid #9ccdf0;border-radius:0;padding:1px 4px;white-space:pre-wrap;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lc-desc-k{font-size:10px;color:#0b74b8;font-weight:700;margin-right:3px}
.lc-params{display:flex;flex-wrap:wrap;gap:0 8px}
.lc-p{font-size:10.5px;color:#475467;white-space:nowrap}
.lc-p em{font-style:normal;color:#7a8699;margin-right:2px}
.lc-p b{font-weight:600;color:#1d2939}
.lc-priceline{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 6px;margin-top:auto;padding-top:2px;border-top:1px solid #eef2f7}
.lc-unitprice{font-size:13px;font-weight:700;color:#0b74b8;line-height:1.2}
.lc-unitprice small{font-size:10.5px;font-weight:400;color:#667085;margin-left:1px}
.lc-totalrow{display:flex;align-items:baseline;justify-content:flex-start;gap:2px;padding-top:2px}
.lc-buy{border-top:1px solid #eef2f7;padding:3px 6px 4px;display:flex;background:#fff}
.lc-totalsum{display:inline-flex;align-items:baseline;gap:2px;white-space:nowrap}
.lc-totalsum em{font-style:normal;font-size:10px;color:#7a8699}
.lc-totalsum b{font-size:20px;font-weight:800;color:#d92d20;line-height:1.05}
.lc-add{display:block;width:100%;height:25px;border:0;border-radius:0;background:#1fa0e8;color:#fff;font-size:12px;font-weight:700;line-height:25px;cursor:pointer;padding:0;white-space:nowrap}
.lc-add:hover{background:#0093e6}
.lc-add:disabled{background:#b9c2cc;cursor:not-allowed}
.lc-empty{grid-column:1/-1;text-align:center;color:#667085;padding:22px 8px;border:1px dashed #cfd8e3;font-size:12px}
.lc-more{display:flex;justify-content:center;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 0 16px;font-size:12px;color:#475467;min-height:18px}
.lc-more .lc-btn{border:1px solid #199fe9;color:#0b74b8;background:#fff;padding:3px 12px;font-size:12px}
.lc-more .lc-btn:hover{background:#e8f5fe}
.lc-end{color:#667085}
.lc-toast{position:fixed;left:50%;bottom:26px;transform:translateX(-50%);z-index:2147483647;background:#101828;color:#fff;font-size:12px;line-height:1.5;padding:5px 12px;border-radius:0;opacity:0;pointer-events:none;transition:opacity .15s;max-width:72vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lc-toast.on{opacity:.94}
@media (max-width:720px){ .lc-grid{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))} #lc-q{width:120px} }
`;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtInt(n) { n = Number(n) || 0; return n.toLocaleString('en-US'); }
  function fmtPrice(v) {
    v = Number(v);
    if (!isFinite(v)) return '—';
    var s = v.toFixed(6);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s;
  }
  function debounce(fn, ms) {
    var t = null;
    return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); };
  }

  var CHIPS = [
    { label: '全部', min: '', max: '' },
    { label: '≤ ¥2', min: '', max: '2' },
    { label: '¥2 – 5', min: '2', max: '5' },
    { label: '¥5 – 10', min: '5', max: '10' },
    { label: '¥10 – 20', min: '10', max: '20' },
    { label: '≥ ¥20', min: '20', max: '' }
  ];

  /* ---------------- 数据 → 卡片模型 ---------------- */
  function normalize(it) {
    it = it || {};
    if (it._normalized) return it;
    var p = it.productVO || {};
    var tiers = Array.isArray(p.productPriceList) ? p.productPriceList : [];
    var t0 = tiers[0] || {};
    /* 起订数量：立创列表页数量框里默认填的那个数（convesionRatio）就是「多少个起订」 */
    var start = Number(p.convesionRatio) || 0;
    if (!(start > 0)) {
      start = Math.max(1, Number(p.minBuyNumber) || 0, Number(t0.startPurchasedNumber) || 0, Number(t0.spNumber) || 0);
    }
    /* 首档单价：有折扣活动就用列表页「价格梯度」里显示的折后价，否则用原价 */
    var unit = Number(t0.productPrice != null ? t0.productPrice : (t0.thePrice != null ? t0.thePrice : 0)) || 0;
    var pd = it.priceDiscount || p.priceDiscount;
    if (pd && Array.isArray(pd.priceList) && pd.priceList.length) {
      var p0 = Number(pd.priceList[0].price);
      if (p0 > 0) unit = p0;
    }
    /* 各档价格（含折扣价）：[[起始数量, 结束数量, 单价], ...]，用来按购物车里的数量算总额 */
    var discMap = {};
    if (pd && Array.isArray(pd.priceList)) {
      for (var di = 0; di < pd.priceList.length; di++) {
        var dd = pd.priceList[di];
        if (dd && dd.spNumber != null) discMap[String(dd.spNumber)] = Number(dd.price);
      }
    }
    var tl = [];
    for (var ti = 0; ti < tiers.length; ti++) {
      var tr = tiers[ti] || {};
      var spn = tr.spNumber != null ? tr.spNumber : tr.startPurchasedNumber;
      var dpx = discMap[String(spn)];
      var tprice = (dpx > 0 ? dpx : Number(tr.productPrice != null ? tr.productPrice : tr.thePrice)) || 0;
      tl.push([Number(tr.startPurchasedNumber || spn || 0) || 0, Number(tr.endPurchasedNumber) || -1, tprice]);
    }
    tl.sort(function (a, b) { return a[0] - b[0]; });
    var params = (it.paramLinkedMap && typeof it.paramLinkedMap === 'object') ? it.paramLinkedMap : {};
    var stock = Number(it.totalStockNumber != null ? it.totalStockNumber : (p.stockNumber || 0)) || 0;
    var o = {
      id: String(p.productId || ''),
      code: p.productCode || '',
      name: p.productName || '',
      model: p.productModel || '',
      brand: p.productGradePlateName || '',
      pkg: p.encapsulationModel || '',
      cat: it.lightCatalogName || p.productType || '',
      img: p.breviaryImageUrl || '',
      stock: stock,
      remark: p.remark || '',
      params: params,
      unitName: p.productUnit || '个',
      start: start,
      unit: unit,
      /* 最小总额 = 列表页那个「总额」：默认数量 × 首档单价，按页面口径保留 2 位 */
      total: Math.round(start * unit * 100) / 100,
      /* 数量递增量（立创 theRatio，和起订量一样）与各档价格 */
      step: Number(p.theRatio) || start,
      tiers: tl,
      _normalized: true
    };
    var hay = [o.name, o.model, o.code, o.cat, o.pkg, o.remark];
    for (var k in params) { if (Object.prototype.hasOwnProperty.call(params, k)) hay.push(k + ' ' + params[k]); }
    o._hay = hay.join(' ').toLowerCase();
    return o;
  }

  /* ---------------- 卡片 HTML（[data-copy] 点击即复制） ---------------- */
  function cardHTML(it) {
    var href = 'https://item.szlcsc.com/' + encodeURIComponent(it.id) + '.html';
    var ps = [];
    for (var k in it.params) { if (Object.prototype.hasOwnProperty.call(it.params, k)) ps.push([k, it.params[k]]); }
    var pHTML = ps.length
      ? '<div class="lc-params">' + ps.map(function (kv) {
          return '<span class="lc-p lc-copy" data-copy="' + esc(kv[1]) + '" title="点击复制：' + esc(kv[0]) + '"><em>' + esc(kv[0]) + '</em><b>' + esc(kv[1]) + '</b></span>';
        }).join('') + '</div>'
      : '';
    var dHTML = it.remark
      ? '<div class="lc-desc" data-copy="' + esc(it.remark) + '" title="' + esc(it.remark) + '（点击复制）"><span class="lc-desc-k">描述</span>' + esc(it.remark) + '</div>'
      : '';
    var stockHTML = it.stock > 0
      ? '<span class="lc-stockline" data-copy="' + it.stock + '" title="点击复制库存">库存 ' + fmtInt(it.stock) + '</span>'
      : '<span class="lc-stockline out">暂时无货</span>';
    var unitTxt = fmtPrice(it.unit);
    var totalTxt = fmtPrice(it.total);
    return '<article class="lc-card">' +
      '<a class="lc-imgbox" href="' + href + '" target="_blank" rel="noopener"><img loading="lazy" src="' + esc(it.img) + '" alt=""></a>' +
      '<div class="lc-body">' +
        '<a class="lc-name" href="' + href + '" target="_blank" rel="noopener">' + esc(it.name) + '</a>' +
        '<div class="lc-model" data-copy="' + esc(it.model) + '" title="点击复制型号">' + esc(it.model) + '</div>' +
        '<div class="lc-tags">' +
          '<span class="lc-tag code" data-copy="' + esc(it.code) + '" title="点击复制编号">' + esc(it.code) + '</span>' +
          (it.pkg ? '<span class="lc-tag" data-copy="' + esc(it.pkg) + '" title="点击复制封装">' + esc(it.pkg) + '</span>' : '') +
          (it.cat ? '<span class="lc-tag" data-copy="' + esc(it.cat) + '" title="点击复制类目">' + esc(it.cat) + '</span>' : '') +
        '</div>' +
        dHTML +
        pHTML +
        '<div class="lc-priceline">' +
          '<span class="lc-unitprice" data-copy="' + unitTxt + '" title="价格梯度第一档单价（有折扣活动时为折后价），点击复制">¥' + unitTxt +
            '<small>/' + esc(it.unitName) + '</small></span>' +
          stockHTML +
        '</div>' +
        '<div class="lc-totalrow">' +
          '<span class="lc-totalsum" data-copy="' + totalTxt + '" title="起订量时的总额，点击复制"><em>总额</em><b>¥' + totalTxt + '</b></span>' +
        '</div>' +
      '</div>' +
      '<div class="lc-buy">' +
        '<button type="button" class="lc-add" data-add="' + esc(it.id) + '">加入购物车</button>' +
      '</div>' +
    '</article>';
  }

  /* ================================ 入口 ================================ */
  window.__lcCardSkinInline = function (opts) {
    opts = opts || {};
    var container = opts.container;
    if (!container) throw new Error('container required');
    var loadPage = typeof opts.loadPage === 'function' ? opts.loadPage : null;

    var host = document.createElement('div');
    host.id = 'lc-card-skin-host';
    host.setAttribute('data-lc-skin-host', '1');
    host.style.display = 'block';
    var shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<style>' + STYLE + '</style>' +
      '<div class="lc-wrap" id="lc-wrap">' +
        '<div class="lc-bar">' +
          '<input id="lc-q" type="text" placeholder="搜索 型号/编号/名称/参数/描述" autocomplete="off" spellcheck="false">' +
          '<label class="lc-f">排序 <select id="lc-sort">' +
            '<option value="default">默认（页面顺序）</option>' +
            '<option value="total-asc">总额 ↑</option>' +
            '<option value="total-desc">总额 ↓</option>' +
            '<option value="stock-desc">库存 ↓</option>' +
          '</select></label>' +
          '<span class="lc-f">总额 ' +
            '<input id="lc-min" type="number" step="0.01" min="0" placeholder="最低" inputmode="decimal">' +
            '<span>–</span>' +
            '<input id="lc-max" type="number" step="0.01" min="0" placeholder="最高" inputmode="decimal">' +
            '<span>元</span>' +
          '</span>' +
          '<span class="lc-chips" id="lc-chips"></span>' +
          '<label class="lc-f"><input id="lc-instock" type="checkbox"> 仅看有货</label>' +
          '<span class="lc-sum" id="lc-sum"></span>' +
          '<button class="lc-btn" id="lc-orig" type="button" title="隐藏卡片，恢复立创原列表">看原列表</button>' +
        '</div>' +
        '<div class="lc-grid" id="lc-grid"></div>' +
        '<div class="lc-more" id="lc-more"></div>' +
      '</div>' +
      '<div class="lc-toast" id="lc-toast"></div>';

    function $(id) { return shadow.getElementById(id); }

    /* all: 已加载的全部商品（首屏页 + 自动加载的后续页都拼进来） */
    var state = {
      all: [], seen: {}, total: 0, pageSize: 30,
      basePage: 1, nextPage: 2, totalPages: 1,
      loading: false, error: '', loadSeq: 0, queryUrl: '',
      sort: 'default', q: '', min: '', max: '', inStock: false,
      _key: '', _count: 0, _ids: []
    };
    var skinOn = true;

    /* ---------- 原列表隐藏 / 恢复 ---------- */
    function isPager(el) {
      return /(^|\s)justify-center(\s|$)|pagination/i.test(el.className || '');
    }
    function applyHide() {
      var kids = container.children;
      for (var i = 0; i < kids.length; i++) {
        var el = kids[i];
        if (el === host) continue;
        if (isPager(el)) { if (el.style.display === 'none') el.style.display = ''; continue; }
        if (el.style.display !== 'none') el.style.display = 'none';
      }
      if (container.firstElementChild !== host) container.insertBefore(host, container.firstElementChild);
    }
    function restoreAll() {
      var kids = container.children;
      for (var i = 0; i < kids.length; i++) if (kids[i] !== host && kids[i].style.display === 'none') kids[i].style.display = '';
    }
    function setMode(on) {
      skinOn = !!on;
      host.style.display = skinOn ? 'block' : 'none';
      fab.style.display = skinOn ? 'none' : '';
      if (skinOn) applyHide(); else restoreAll();
    }

    /* ---------- 悬浮「卡片视图」按钮（仅原列表模式下出现） ---------- */
    var fab = document.createElement('button');
    fab.id = 'lc-card-fab';
    fab.type = 'button';
    fab.textContent = '卡片视图';
    fab.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483000;display:none;padding:5px 10px;' +
      'border:1px solid #199fe9;background:#fff;color:#0b74b8;font:12px/1.4 sans-serif;cursor:pointer;';
    fab.addEventListener('click', function () { setMode(true); });
    (document.body || document.documentElement).appendChild(fab);

    /* ---------- 点击复制 ---------- */
    var toastT = null;
    function toast(msg) {
      var t = $('lc-toast');
      if (!t) return;
      t.textContent = msg;
      t.classList.add('on');
      clearTimeout(toastT);
      toastT = setTimeout(function () { t.classList.remove('on'); }, 1400);
    }
    function fallbackCopy(text) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        (document.body || document.documentElement).appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        var p = ta.parentNode;
        if (p) p.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    function copyText(text) {
      text = String(text == null ? '' : text);
      if (!text) return;
      var done = function () { toast('已复制：' + (text.length > 48 ? text.slice(0, 48) + '…' : text)); };
      var fail = function () { toast('复制失败，请手动选中复制'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, function () { if (fallbackCopy(text)) done(); else fail(); });
          return;
        }
      } catch (e) { /* ignore */ }
      if (fallbackCopy(text)) done(); else fail();
    }

    /* ---------- 渲染 ---------- */
    function filtered() {
      var tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var minV = state.min === '' ? -Infinity : Number(state.min);
      var maxV = state.max === '' ? Infinity : Number(state.max);
      if (!isFinite(minV)) minV = -Infinity;
      if (!isFinite(maxV)) maxV = Infinity;
      var list = state.all.filter(function (it) {
        if (state.inStock && !(it.stock > 0)) return false;
        if (it.total < minV || it.total > maxV) return false;
        for (var i = 0; i < tokens.length; i++) { if (it._hay.indexOf(tokens[i]) < 0) return false; }
        return true;
      });
      var s = state.sort;
      if (s === 'total-asc') list.sort(function (a, b) { return a.total - b.total || a.code.localeCompare(b.code); });
      else if (s === 'total-desc') list.sort(function (a, b) { return b.total - a.total || a.code.localeCompare(b.code); });
      else if (s === 'stock-desc') list.sort(function (a, b) { return b.stock - a.stock || a.total - b.total; });
      return list;
    }

    function renderChips() {
      $('lc-chips').innerHTML = CHIPS.map(function (c, i) {
        var on = state.min === c.min && state.max === c.max;
        return '<button type="button" class="lc-chip' + (on ? ' on' : '') + '" data-i="' + i + '">' + esc(c.label) + '</button>';
      }).join('');
    }

    function hasMore() {
      return !!loadPage && state.all.length < state.total && state.nextPage <= state.totalPages;
    }

    function renderMore() {
      var el = $('lc-more');
      if (!el) return;
      if (!loadPage) { el.innerHTML = ''; return; }
      if (state.loading) { el.innerHTML = '<span>正在加载第 ' + state.nextPage + ' 页…</span>'; return; }
      if (hasMore()) {
        el.innerHTML = (state.error
            ? '<button type="button" class="lc-btn" id="lc-more-btn">第 ' + state.nextPage + ' 页加载失败，点击重试</button>'
            : '<button type="button" class="lc-btn" id="lc-more-btn">加载下一页（第 ' + state.nextPage + ' 页）</button>') +
          '<span class="lc-end">已加载 ' + fmtInt(state.all.length) + ' / ' + fmtInt(state.total) + ' · 滑到底自动加载</span>';
        return;
      }
      el.innerHTML = '<span class="lc-end">已加载全部 ' + fmtInt(state.all.length) + ' 个商品</span>';
    }

    /* 描述尽量向下扩：按文字区实际剩下的空间算能放几行（原来最多 2 行，空白会浪费）。
       同行卡片会被 grid 拉到等高（个别长名字卡撑高），所以要按「当前实际高度」迭代算稳。*/
    function fitDescs() {
      var grid = $('lc-grid');
      if (!grid) return;
      var cards = grid.querySelectorAll('.lc-card');
      for (var pass = 0; pass < 4; pass++) {
        var changed = false;
        for (var i = 0; i < cards.length; i++) {
          var body = cards[i].querySelector('.lc-body');
          var desc = cards[i].querySelector('.lc-desc');
          if (!body || !desc) continue;
          var bh = body.clientHeight;                 /* 当前实际高度（可能被同行撑高） */
          if (!bh) continue;
          var gap = parseFloat(getComputedStyle(body).rowGap) || 0;
          var kids = body.children, sum = 0, cnt = 0;
          for (var j = 0; j < kids.length; j++) {
            cnt++;
            if (kids[j] === desc) continue;
            sum += kids[j].offsetHeight;
          }
          sum += gap * Math.max(0, cnt - 1);
          var ds = getComputedStyle(desc);
          var pad = (parseFloat(ds.paddingTop) || 0) + (parseFloat(ds.paddingBottom) || 0) +
                    (parseFloat(ds.borderTopWidth) || 0) + (parseFloat(ds.borderBottomWidth) || 0);
          var lh = parseFloat(ds.lineHeight) || 16;
          var lines = Math.floor((bh - sum - pad) / lh + 0.05);
          if (lines < 1) lines = 1;
          if (desc.style.webkitLineClamp !== String(lines)) {
            desc.style.webkitLineClamp = String(lines);
            changed = true;
          }
        }
        if (!changed) break;
      }
    }

    function render() {
      var list = filtered();
      var grid = $('lc-grid');
      var key = state.sort + '|' + state.q.trim() + '|' + state.min + '|' + state.max + '|' + (state.inStock ? '1' : '0');
      var append = false;
      if (key === state._key && state._count <= list.length) {
        append = true;
        for (var i = 0; i < state._count; i++) {
          if (state._ids[i] !== (list[i].id || list[i].code)) { append = false; break; }
        }
      }
      if (append) {
        if (list.length !== state._count) {
          if (!state._count) grid.innerHTML = '';
          grid.insertAdjacentHTML('beforeend', list.slice(state._count).map(cardHTML).join(''));
        }
      } else {
        grid.innerHTML = list.length
          ? list.map(cardHTML).join('')
          : '<div class="lc-empty">没有符合条件的商品～试试放宽「总额」范围、清空搜索词，或用页面上的筛选换一页看看</div>';
      }
      state._key = key;
      state._count = list.length;
      state._ids = list.map(function (x) { return x.id || x.code; });

      $('lc-sum').innerHTML = '共 <b>' + fmtInt(state.total) + '</b> 个 · 已加载 <b>' + fmtInt(state.all.length) + '</b> 个 · 命中 <b>' + list.length + '</b> 个';
      renderChips();
      renderMore();
      fitDescs();
    }

    /* ---------- 数据入口：重置（首屏 / 立创原页筛选翻页后的新一页） ---------- */
    function setItems(rawItems, total, meta) {
      meta = meta || {};
      state.loadSeq++;                 /* 作废进行中的加载 */
      state.loading = false; state.error = '';
      state.all = (rawItems || []).map(normalize);
      state.seen = {};
      state.all.forEach(function (x) { state.seen[x.id || x.code] = 1; });
      state.total = Number(total) || state.all.length;
      state.pageSize = Math.max(1, Number(meta.pageSize) || state.all.length || 30);
      state.totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
      state.basePage = Math.max(1, Number(meta.page) || 1);
      if (meta.queryUrl) state.queryUrl = String(meta.queryUrl);
      state.nextPage = state.basePage + 1;
      render();
    }

    function appendItems(rawItems) {
      var items = (rawItems || []).map(normalize);
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var k = it.id || it.code;
        if (!k || state.seen[k]) continue;
        state.seen[k] = 1;
        state.all.push(it);
      }
    }

    /* ---------- 自动加载下一页（每次只发 1 个请求，滑到底才触发） ---------- */
    function loadNext() {
      if (state.loading || !loadPage || !hasMore()) return;
      var page = state.nextPage;
      var seq = state.loadSeq;
      state.loading = true; state.error = '';
      renderMore();
      var p;
      try { p = loadPage(page, state.queryUrl); } catch (e) { p = Promise.reject(e); }
      Promise.resolve(p).then(function (res) {
        if (seq !== state.loadSeq) return;
        state.loading = false; state.error = '';
        var list = (res && res.list) || [];
        if (res && res.total) {
          state.total = Number(res.total) || state.total;
          state.totalPages = Math.max(1, Math.ceil(state.total / state.pageSize));
        }
        appendItems(list);
        state.nextPage = list.length ? page + 1 : state.totalPages + 1;
        render();
      }, function (err) {
        if (seq !== state.loadSeq) return;
        state.loading = false;
        state.error = (err && err.message) || '网络异常';
        renderMore();
      });
    }

    function prefetch() {
      if (skinOn && !state.loading && hasMore()) loadNext();
    }

    /* ---------- 滚动到底自动加载 ----------
       用 IntersectionObserver 盯住底部那条「加载下一页」：它进入视野（含 600px 提前量）才取下一页。
       不用 scroll 距离判断 —— 页面底部有页脚时，追加卡片会触发滚动锚定，scroll 距离判断会连锁狂刷。
       每次只取 1 页；取完这条被新卡片顶下去，要再滑到它才取下一页。
       本地筛选（搜索 / 总额范围 / 仅看有货）生效时不自动续页，用「加载下一页」按钮手动取。 */
    function canAutoLoad() {
      return skinOn && !state.loading && hasMore() && !state.q.trim() && state.min === '' && state.max === '' && !state.inStock;
    }
    var io = null;
    if (typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (entries[i].isIntersecting && canAutoLoad()) { loadNext(); break; }
        }
      }, { root: null, rootMargin: '600px 0px', threshold: 0 });
      io.observe($('lc-more'));
    }

    /* ---------- 加入购物车（数量校验 + 下单按钮） ---------- */
    function findItem(id) {
      for (var i = 0; i < state.all.length; i++) if (state.all[i].id === id) return state.all[i];
      return null;
    }
    function priceFor(it, qty) {
      var ts = it.tiers || [], pr = it.unit;
      for (var i = 0; i < ts.length; i++) { if (qty >= ts[i][0]) pr = ts[i][2]; }
      return pr;
    }
    var addBusy = {};
    function addClick(btn) {
      var id = btn.getAttribute('data-add');
      var it = findItem(id);
      if (!it) return;
      /* 不显示数量控件：直接按起订量（最小梯度那一档）加购 */
      var q = it.start;
      if (it.stock <= 0) { toast('暂时无货，不能加入购物车'); return; }
      if (q > it.stock) { toast('超过库存 ' + fmtInt(it.stock) + ' ' + it.unitName); return; }
      if (typeof opts.addToCart !== 'function') { toast('未配置购物车接口'); return; }
      if (addBusy[id]) return;
      addBusy[id] = 1;
      var oldTxt = btn.textContent;
      btn.disabled = true; btn.textContent = '加入中…';
      Promise.resolve().then(function () { return opts.addToCart(it, q); }).then(function () {
        addBusy[id] = 0; btn.disabled = false; btn.textContent = '已加入 ✓';
        toast('已加入购物车：' + (it.model || it.code) + ' × ' + fmtInt(q) + ' ' + it.unitName);
        setTimeout(function () { if (btn.isConnected) btn.textContent = oldTxt; }, 1300);
      }, function (err) {
        addBusy[id] = 0; btn.disabled = false; btn.textContent = oldTxt;
        toast('加入购物车失败：' + ((err && err.message) || '请稍后重试'));
      });
    }

    /* ---------- 事件 ---------- */
    var reQ = debounce(render, 120);
    var reR = debounce(render, 150);

    $('lc-q').addEventListener('input', function (e) { state.q = e.target.value; reQ(); });
    $('lc-min').addEventListener('input', function (e) { state.min = e.target.value.trim(); reR(); });
    $('lc-max').addEventListener('input', function (e) { state.max = e.target.value.trim(); reR(); });
    $('lc-sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
    $('lc-instock').addEventListener('change', function (e) { state.inStock = !!e.target.checked; render(); });
    $('lc-chips').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button[data-i]') : null;
      if (!b) return;
      var c = CHIPS[Number(b.getAttribute('data-i'))];
      if (!c) return;
      state.min = c.min; state.max = c.max;
      $('lc-min').value = c.min; $('lc-max').value = c.max;
      render();
    });
    $('lc-orig').addEventListener('click', function () { setMode(false); });
    $('lc-grid').addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('[data-add]') : null;
      if (a) { e.preventDefault(); addClick(a); return; }
      var t = e.target && e.target.closest ? e.target.closest('[data-copy]') : null;
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      copyText(t.getAttribute('data-copy'));
    });
    $('lc-more').addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#lc-more-btn')) loadNext();
    });

    var onResize = debounce(function () { fitDescs(); }, 150);
    window.addEventListener('resize', onResize);

    /* ---------- 挂载 ---------- */
    container.insertBefore(host, container.firstElementChild);
    applyHide();

    var mo = new MutationObserver(function () { if (skinOn) applyHide(); });
    mo.observe(container, { childList: true });

    renderChips();
    render();

    return {
      setItems: setItems,
      prefetch: prefetch,
      loadNext: loadNext,
      setMode: setMode,
      state: state,
      host: host,
      destroy: function () {
        mo.disconnect();
        window.removeEventListener('resize', onResize);
        if (io) io.disconnect();
        if (toastT) clearTimeout(toastT);
        if (fab.parentNode) fab.parentNode.removeChild(fab);
        if (host.parentNode) host.parentNode.removeChild(host);
        restoreAll();
      }
    };
  };
})();
  /* ============================ 数据接入 ============================ */
  /* 只替换商品列表区（#lcxh 表头所在容器）。数据来源：
     · 首屏：直接读页面自带的 __NEXT_DATA__（0 请求），随后自动补第 2 页（1 请求）
     · 立创自己的筛选/排序/翻页：拦页面发的 /brand/product 请求，立刻重画卡片
     · 滚动到底自动加载：沿用页面最后一次的筛选条件（queryUrl），只改 currentPage，每次 1 页 30 条 */
  var container = null, ui = null;

  function findContainer() {
    var h = document.getElementById('lcxh');
    if (h && h.parentElement) return h.parentElement;
    var rows = document.querySelectorAll('div[data-index]');
    if (rows.length) return rows[0].parentElement;
    return null;
  }

  function readNextData() {
    try {
      var el = document.getElementById('__NEXT_DATA__');
      if (!el) return null;
      var j = JSON.parse(el.textContent || '{}');
      var br = j && j.props && j.props.pageProps && j.props.pageProps.brandResult;
      var sr = br && br.searchResult;
      if (!sr || !sr.productRecordList) return null;
      if (sr.track_zone) siteTrackZone = sr.track_zone;
      return { list: sr.productRecordList, total: Number(sr.totalCount) || 0, pageSize: Number(sr.pageSize) || 30 };
    } catch (e) { return null; }
  }

  function defaultQueryUrl(page) {
    return 'https://list.szlcsc.com/brand/product?currentPage=' + page + '&pageSize=30&catalogIdFilter=&brandIdFilter=' +
      encodeURIComponent(BRAND_ID) + '&standardFilter=&arrangeFilter=&labelFilter=&keyword=&sortNumber=0' +
      '&satisfyStockType=&startPrice=&endPrice=&demandNumber=&spotFilter=1&discountFilter=1' +
      '&hasDataFile=false&brandPlaceFilter=&secondKeyword=&queryParameterValue=&lastParamName=';
  }
  function pageFromUrl(u) {
    var m = String(u || '').match(/[?&]currentPage=(\d+)/);
    return m ? Number(m[1]) : 1;
  }
  function urlWithPage(u, page) {
    try {
      var x = new URL(u, location.href);
      x.searchParams.set('currentPage', String(page));
      return x.toString();
    } catch (e) {
      return String(u).replace(/([?&]currentPage=)\d+/, '$1' + page);
    }
  }

  function searchResultOf(j) {
    if (!j || typeof j !== 'object') return null;
    if (j.result && j.result.searchResult) return j.result.searchResult;
    if (j.props && j.props.pageProps && j.props.pageProps.brandResult) return j.props.pageProps.brandResult.searchResult;
    return null;
  }

  function handleJson(j, url) {
    if (!j || typeof j !== 'object' || !ui) return;
    var sr = searchResultOf(j);
    if (!sr || !sr.productRecordList) return;
    var u = String(url || '');
    if (sr.track_zone) siteTrackZone = sr.track_zone;
    ui.setItems(sr.productRecordList, sr.totalCount, {
      page: pageFromUrl(u),
      queryUrl: /\/brand\/product/.test(u) ? u : '',
      pageSize: Number(sr.pageSize) || 30
    });
  }

  function hookNetwork() {
    if (window.__lcCardSkinNetHooked) return;
    window.__lcCardSkinNetHooked = true;
    try {
      var of = window.fetch;
      if (of) {
        window.fetch = function (input, init) {
          var url = typeof input === 'string' ? input : ((input && input.url) || '');
          var p = of.apply(this, arguments);
          /* init.__lcInternal 是我们自己发的「加载下一页」请求，不能被当成原页筛选去重置列表 */
          if (!(init && init.__lcInternal) && String(url).indexOf('/brand/product') >= 0) {
            try {
              p.then(function (res) {
                try { res.clone().json().then(function (j) { handleJson(j, url); }, function () {}); } catch (e) {}
              }, function () {});
            } catch (e) {}
          }
          return p;
        };
      }
    } catch (e) {}

    try {
      var XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, url) {
        try { this.__lcUrl = String(url || ''); } catch (e) {}
        return XO.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        try {
          if (String(this.__lcUrl || '').indexOf('/brand/product') >= 0) {
            var self = this;
            this.addEventListener('load', function () {
              try { handleJson(JSON.parse(this.responseText), self.__lcUrl); } catch (e) {}
            });
          }
        } catch (e) {}
        return XS.apply(this, arguments);
      };
    } catch (e) {}
  }

  /* 加入购物车：和立创列表页「加入购物车」按钮同一个接口（cart-api /cart/add/normal）
     cartKeyStr 格式 "0~商品ID~RMB~CN~份数"，份数 = 数量 / 起订量（和网站代码一致）；带 cookie 走当前账号购物车 */
  var CART_API = 'https://cart-api.szlcsc.com/cart/add/normal';
  var siteTrackZone = '';
  var lcscVid = '';
  try { lcscVid = new URLSearchParams(location.search).get('jlc_vid') || ''; } catch (e) {}

  function addToCart(item, qty) {
    var base = item.start > 0 ? item.start : 1;
    var payload = {
      cartKeyStr: '0~' + item.id + '~RMB~CN~' + (qty / base),
      entryType: 'product_choose_buy',
      spm: 'iad',
      trackZone: siteTrackZone || '',
      lcscVid: lcscVid || ''
    };
    return fetch(CART_API, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.text(); }).then(function (txt) {
      var j;
      try { j = JSON.parse(txt); } catch (e) { throw new Error('购物车接口返回异常（可能触发了安全检测）'); }
      if (j && (j.needLogin === true || j.msg === 'needLogin')) throw new Error('请先登录立创账号');
      if (j && j.code === 200) return j;
      throw new Error((j && j.msg) || '接口返回错误');
    });
  }

  /* 我们自己的「加载下一页」：沿用原页最后一次的筛选 URL，只把 currentPage 换成目标页，每次 1 个请求 */
  function loadPage(page, queryUrl) {
    var url = queryUrl ? urlWithPage(queryUrl, page) : defaultQueryUrl(page);
    return fetch(url, {
      credentials: 'same-origin',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      __lcInternal: true
    }).then(function (r) { return r.text(); }).then(function (txt) {
      var j;
      try { j = JSON.parse(txt); } catch (e) { throw new Error('接口返回异常（可能触发了安全检测，刷新页面后再试）'); }
      if (!j || j.code !== 200) throw new Error((j && j.msg) || '接口返回错误');
      var sr = searchResultOf(j);
      if (!sr || !sr.productRecordList) throw new Error('接口返回为空');
      return { list: sr.productRecordList, total: Number(sr.totalCount) || 0, pageSize: Number(sr.pageSize) || 30 };
    });
  }

  /* __NEXT_DATA__ 拿不到时的兜底：只取第 1 页 30 条（1 次请求） */
  function fetchFirstPage() {
    loadPage(1, '').then(function (res) {
      if (!ui) return;
      ui.setItems(res.list, res.total, { page: 1, queryUrl: '', pageSize: res.pageSize });
      ui.prefetch();   /* 首屏自动补第 2 页 */
    }).catch(function () {});
  }

  function boot() {
    if (ui) return true;
    container = findContainer();
    if (!container) return false;
    hookNetwork();
    ui = window.__lcCardSkinInline({ container: container, loadPage: loadPage, addToCart: addToCart });
    var nd = readNextData();
    if (nd) {
      ui.setItems(nd.list, nd.total, { page: 1, queryUrl: '', pageSize: nd.pageSize });
      ui.prefetch();   /* 一开始加载 2 页：第 1 页来自 __NEXT_DATA__，第 2 页 1 个请求 */
    } else {
      fetchFirstPage();
    }
    return true;
  }

  if (!boot()) {
    var tries = 0;
    var timer = setInterval(function () {
      if (boot() || ++tries > 100) clearInterval(timer);
    }, 200);
  }
})();
