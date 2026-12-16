/* 能辉中文站交互脚本（无依赖） */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- toast ---------- */
  var toastEl = null, toastT = null;
  window.nvToast = function (msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 3600);
  };

  /* ---------- header shrink ---------- */
  var hdr = $('.site-header');
  var onScroll = function () {
    if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 20);
    var bt = $('.back-top'); if (bt) bt.classList.toggle('show', window.scrollY > 480);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile drawer ---------- */
  var drawer = $('#drawer'), mask = $('#drawerMask');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open); if (mask) mask.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  var burger = $('#burger'); if (burger) burger.addEventListener('click', function () { setDrawer(true); });
  var dx = $('#drawerX'); if (dx) dx.addEventListener('click', function () { setDrawer(false); });
  if (mask) mask.addEventListener('click', function () { setDrawer(false); });
  $$('.drawer-toggle').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var sub = a.nextElementSibling; if (!sub) return;
      sub.classList.toggle('open');
      var s = a.querySelector('span'); if (s) s.textContent = sub.classList.contains('open') ? '−' : '+';
    });
  });

  /* ---------- hero slider ---------- */
  var hero = $('#hero');
  if (hero) {
    var track = $('.hero-track', hero), slides = $$('.hero-slide', hero), dots = $$('.hero-dots button', hero);
    var idx = 0, n = slides.length, timer = null;
    var go = function (i) {
      idx = (i + n) % n;
      track.style.transform = 'translateX(' + (-idx * 100) + '%)';
      dots.forEach(function (d, k) { d.classList.toggle('on', k === idx); });
    };
    var play = function () { stop(); timer = setInterval(function () { go(idx + 1); }, 6000); };
    var stop = function () { if (timer) clearInterval(timer); };
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); play(); }); });
    var prev = $('.hero-arrow.prev', hero), next = $('.hero-arrow.next', hero);
    if (prev) prev.addEventListener('click', function () { go(idx - 1); play(); });
    if (next) next.addEventListener('click', function () { go(idx + 1); play(); });
    hero.addEventListener('mouseenter', stop); hero.addEventListener('mouseleave', play);
    var sx = null;
    hero.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) { go(idx + (dx < 0 ? 1 : -1)); play(); } sx = null;
    }, { passive: true });
    play();
  }

  /* ---------- carousels (scroll-snap tracks) ---------- */
  $$('[data-carousel]').forEach(function (box) {
    var tr = $('.series-track,.case-row', box); if (!tr) return;
    var steps = Math.max(1, Math.round(tr.clientWidth / (tr.querySelector('.series-card,.case-card').offsetWidth + 22)));
    var move = function (dir) { tr.scrollBy({ left: dir * tr.clientWidth * 0.9, behavior: 'smooth' }); };
    var p = $('.car-prev', box), nx = $('.car-next', box);
    if (p) p.addEventListener('click', function () { move(-1); });
    if (nx) nx.addEventListener('click', function () { move(1); });
    var bar = $('.car-bar i', box), cnt = $('.car-count', box);
    var upd = function () {
      var max = tr.scrollWidth - tr.clientWidth;
      var r = max > 0 ? tr.scrollLeft / max : 1;
      var total = tr.children.length;
      if (bar) bar.style.width = Math.max(22, Math.round((tr.clientWidth / tr.scrollWidth) * 100)) + '%', bar.style.left = (r * (100 - Math.max(22, Math.round((tr.clientWidth / tr.scrollWidth) * 100)))) + '%';
      if (cnt) {
        var per = 4, cur = Math.min(total, Math.round(tr.scrollLeft / (tr.querySelector('.series-card,.case-card').offsetWidth + 22)) + per);
        cnt.textContent = ('0' + Math.min(total, per)).slice(-2) + ' / ' + ('0' + total).slice(-2);
      }
    };
    tr.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  });

  /* ---------- news tabs (首页资讯) ---------- */
  var newsTabs = $('#newsTabs');
  if (newsTabs) {
    var items = $$('[data-news-cat]', $('#newsHome') || document);
    var feat = $('#newsFeature');
    $$('button', newsTabs).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button', newsTabs).forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        var c = b.getAttribute('data-cat');
        var list = items.filter(function (el) { return c === 'all' || el.getAttribute('data-news-cat') === c; });
        // 重排：第一项进大图，其余进侧栏
        if (list.length && feat) {
          var a = list[0], img = a.getAttribute('data-img'), cat = a.getAttribute('data-cat-name'), title = a.getAttribute('data-title'), sum = a.getAttribute('data-summary'), href = a.getAttribute('href'), date = a.getAttribute('data-date');
          feat.setAttribute('href', href);
          $('.txt', feat).innerHTML = '<span class="cat">' + cat + '</span><h3>' + title + '</h3><p>' + sum + '</p>';
          $('img', feat).src = img; $('img', feat).alt = title;
          var side = $('#newsSide'); if (side) {
            side.innerHTML = '';
            list.slice(1, 4).forEach(function (el) {
              var d = document.createElement('a'); d.href = el.getAttribute('href'); d.className = 'news-item';
              d.innerHTML = '<div class="pic"><img src="' + el.getAttribute('data-thumb') + '" alt="' + el.getAttribute('data-title') + '" loading="lazy"></div><div class="txt"><span class="cat">' + el.getAttribute('data-cat-name') + '</span><h4>' + el.getAttribute('data-title') + '</h4><time>' + el.getAttribute('data-date') + '</time></div>';
              side.appendChild(d);
            });
          }
        }
      });
    });
  }

  /* ---------- generic filter (案例/资讯列表) ---------- */
  $$('[data-filter-bar]').forEach(function (bar) {
    var target = $(bar.getAttribute('data-filter-bar'));
    if (!target) return;
    $$('button', bar).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('button', bar).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
        var v = b.getAttribute('data-val');
        $$('[data-filter-val]', target).forEach(function (el) {
          el.style.display = (v === 'all' || el.getAttribute('data-filter-val').split(' ').indexOf(v) > -1) ? '' : 'none';
        });
      });
    });
  });

  /* ---------- forms -> mailto ---------- */
  $$('form[data-mailto]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var to = f.getAttribute('data-mailto') || 'Lily@nenghuiclean.com';
      var subject = f.getAttribute('data-subject') || '官网咨询';
      var lines = [];
      $$('[name]', f).forEach(function (el) {
        if (!el.name) return;
        var v = (el.value || '').trim();
        if (!v) return;
        var lab = el.getAttribute('data-label') || el.name;
        lines.push(lab + '：' + v);
      });
      // 简单校验必填
      var bad = null;
      $$('[required]', f).forEach(function (el) { if (!bad && !(el.value || '').trim()) bad = el; });
      if (bad) { bad.focus(); window.nvToast('请填写必填项：' + (bad.getAttribute('data-label') || bad.name)); return; }
      var body = '通过能辉官网提交：\n\n' + lines.join('\n') + '\n\n（提交页面：' + location.href + '）';
      var href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      window.location.href = href;
      var ok = $('.form-ok', f); if (ok) ok.classList.add('show');
      window.nvToast('已为您打开邮件客户端，点击发送即可；如未弹出，请直接致电 0512-68711500');
    });
  });

  /* ---------- search page ---------- */
  var sForm = $('#searchForm');
  if (sForm) {
    var input = $('#searchInput'), out = $('#searchResults'), stat = $('#searchStat');
    var data = window.SEARCH_DATA || [];
    var run = function () {
      var q = (input.value || '').trim().toLowerCase();
      if (!q) { out.innerHTML = ''; stat.textContent = '输入关键词，例如：无尘布、无尘服、防静电鞋、粘尘垫、离子风机'; return; }
      var terms = q.split(/\s+/).filter(Boolean);
      var hits = data.filter(function (it) {
        var hay = (it.t + ' ' + it.k + ' ' + it.d).toLowerCase();
        return terms.every(function (t) { return hay.indexOf(t) > -1; });
      });
      var groups = {};
      hits.slice(0, 120).forEach(function (h) { (groups[h.g] = groups[h.g] || []).push(h); });
      var order = ['产品', '产品分类', '行业解决方案', '常见问题', '资讯文章', '工程案例', '关键词专题', '页面'];
      var html = '';
      order.forEach(function (g) {
        if (!groups[g]) return;
        html += '<div class="search-group"><h3>' + g + '（' + groups[g].length + '）</h3>';
        groups[g].forEach(function (h) {
          var t = h.t.replace(/</g, '&lt;');
          html += '<a class="search-item" href="' + h.u + '"><b>' + t + '</b><span>' + (h.d || '') + '</span></a>';
        });
        html += '</div>';
      });
      out.innerHTML = html || '<p style="color:#7a8088">没有找到与“' + q.replace(/</g, '&lt;') + '”相关的内容，请换个关键词，或直接致电 0512-68711500。</p>';
      stat.textContent = '共找到 ' + hits.length + ' 条与“' + q + '”相关的结果';
    };
    sForm.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    var m = location.search.match(/[?&]q=([^&]+)/);
    if (m) { input.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); run(); }
    input.addEventListener('input', function () { if (input.value.length >= 2) run(); });
  }

  /* ---------- URL 参数预填（?topic= / ?product=） ---------- */
  try {
    var qp = new URLSearchParams(location.search);
    var pre = qp.get('topic') || qp.get('product') || '';
    if (pre) $$('[data-prefill]').forEach(function (el) { if (!el.value) el.value = pre; });
    var ind = qp.get('ind');
    if (ind) {
      $$('[data-filter-bar]').forEach(function (bar) {
        var b = bar.querySelector('button[data-val="' + ind.replace(/"/g, '') + '"]');
        if (b) b.click();
      });
    }
  } catch (e) { /* ignore */ }

  /* ---------- footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();