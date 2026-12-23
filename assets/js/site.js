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
  var drawer = $('#drawer'), mask = $('#drawerMask'), burger = $('#burger'), dx = $('#drawerX');
  var lastFocus = null;
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('open', open); if (mask) mask.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (burger) burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      lastFocus = document.activeElement;
      if (dx) dx.focus();
    } else {
      var back = (lastFocus && lastFocus !== document.body && lastFocus.focus) ? lastFocus : burger;
      lastFocus = null;
      if (back && back.focus) back.focus();
    }
  }
  if (burger) burger.addEventListener('click', function () { setDrawer(!drawer.classList.contains('open')); });
  if (dx) dx.addEventListener('click', function () { setDrawer(false); });
  if (mask) mask.addEventListener('click', function () { setDrawer(false); });
  document.addEventListener('keydown', function (e) {
    if (!drawer || !drawer.classList.contains('open')) return;
    if (e.key === 'Escape' || e.keyCode === 27) { setDrawer(false); return; }
    if (e.key === 'Tab' || e.keyCode === 9) {
      var f = $$('a[href],button:not([disabled]),input,select,textarea', drawer).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  $$('.drawer-toggle').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var sub = a.nextElementSibling; if (!sub) return;
      sub.classList.toggle('open');
      var openNow = sub.classList.contains('open');
      a.setAttribute('aria-expanded', openNow ? 'true' : 'false');
      var s = a.querySelector('span'); if (s) s.textContent = openNow ? '−' : '+';
    });
  });

  /* ---------- hero slider + brand film ---------- */
  var hero = $('#hero');
  if (hero) {
    var track = $('.hero-track', hero), slides = $$('.hero-slide', hero), dots = $$('.hero-dots button', hero);
    var idx = 0, n = slides.length, timer = null;
    var reduceHero = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var film = $('#heroFilm'), filmBox = $('#heroFilmBox'), filmCover = $('#filmCover'), filmPlay = $('#filmPlay'), filmSound = $('#filmSound');
    var filmAuto = false, filmUserPaused = false, filmInView = true;
    var filmInHeroSlide = !!(film && film.closest && film.closest('.hero-slide'));
    var filmAllowed = function () { return !filmInHeroSlide || idx === 0; };

    var filmPickSrc = function () {
      if (!film) return;
      var small = window.matchMedia && window.matchMedia('(max-width: 900px)').matches;
      var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn && (conn.saveData || /^(slow-2g|2g|3g)$/.test(conn.effectiveType || ''))) small = true;
      var src = small ? film.getAttribute('data-src-720') : film.getAttribute('data-src-1080');
      if (src && film.getAttribute('data-current') !== src) { film.setAttribute('data-current', src); film.src = src; }
    };
    var filmLabel = function (playing) {
      if (filmPlay) filmPlay.setAttribute('aria-label', playing ? '暂停品牌片' : '播放品牌片');
      if (filmBox) filmBox.classList.toggle('is-playing', !!playing);
    };
    var filmTryPlay = function () {
      if (!film) return;
      filmPickSrc();
      try {
        var pr = film.play();
        if (pr && pr.catch) pr.catch(function () { filmAuto = false; filmLabel(false); });
      } catch (e) { filmAuto = false; filmLabel(false); }
    };
    if (film) {
      film.addEventListener('play', function () { filmLabel(true); });
      film.addEventListener('pause', function () { filmLabel(false); });
      film.addEventListener('error', function () { if (filmBox) filmBox.classList.add('is-failed'); }, true);
      var fb = $('.film-fallback', filmBox || hero);
      if (fb) fb.src = fb.getAttribute('data-src');
      if (filmCover) filmCover.addEventListener('click', function () { filmUserPaused = false; filmTryPlay(); });
      if (filmPlay) filmPlay.addEventListener('click', function () {
        if (film.paused) { filmUserPaused = false; filmTryPlay(); }
        else { filmUserPaused = true; film.pause(); }
      });
      if (filmSound) filmSound.addEventListener('click', function () {
        film.muted = !film.muted;
        filmSound.setAttribute('aria-pressed', film.muted ? 'false' : 'true');
        filmSound.setAttribute('aria-label', film.muted ? '开启品牌片声音' : '关闭品牌片声音');
        if (!film.muted && film.paused) { filmUserPaused = false; filmTryPlay(); }
      });
      // 仅在桌面端、非“减少动态”偏好、未开启省流量时自动播放；移动端保留封面 + 播放按钮回退
      var connA = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      var isDesktop = window.matchMedia && window.matchMedia('(min-width: 901px)').matches;
      if (!reduceHero && isDesktop && !(connA && connA.saveData)) filmAuto = true;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          filmInView = es[0].isIntersecting;
          if (!filmInView) film.pause();
          else if (filmAuto && !filmUserPaused && filmAllowed() && !document.hidden && film.paused) filmTryPlay();
        }, { threshold: 0.08 }).observe(filmBox || hero);
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) film.pause();
        else if (filmAuto && !filmUserPaused && filmAllowed() && filmInView && film.paused) filmTryPlay();
      });
    }

    var go = function (i, initial) {
      idx = (i + n) % n;
      track.style.transform = 'translateX(' + (-idx * 100) + '%)';
      dots.forEach(function (d, k) { d.classList.toggle('on', k === idx); if (k === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      slides.forEach(function (sl, k) { sl.classList.toggle('on', k === idx); if ('inert' in sl) sl.inert = (k !== idx); });
      if (filmInHeroSlide && idx !== 0 && film && !film.paused) film.pause();
      if (!initial && filmAllowed() && film && filmAuto && !filmUserPaused && filmInView && !document.hidden && film.paused) filmTryPlay();
    };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    var play = function () { stop(); if (reduceHero) return; timer = setInterval(function () { if (!document.hidden) go(idx + 1); }, 6500); };
    dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); play(); }); });
    var prev = $('.hero-arrow.prev', hero), next = $('.hero-arrow.next', hero);
    if (prev) prev.addEventListener('click', function () { go(idx - 1); play(); });
    if (next) next.addEventListener('click', function () { go(idx + 1); play(); });
    hero.addEventListener('mouseenter', stop); hero.addEventListener('mouseleave', play);
    hero.addEventListener('focusin', stop); hero.addEventListener('focusout', play);
    var sx = null;
    hero.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (sx === null) return; var dx2 = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx2) > 40) { go(idx + (dx2 < 0 ? 1 : -1)); play(); } sx = null;
    }, { passive: true });
    go(0, true); play();
    if (film && filmAuto) {
      var kick = function () { if (filmAuto && !filmUserPaused && filmAllowed() && !document.hidden) filmTryPlay(); };
      if ('requestIdleCallback' in window) requestIdleCallback(kick, { timeout: 1800 }); else setTimeout(kick, 900);
    }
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
      var r = max > 0 ? tr.scrollLeft / max : 0;
      var total = tr.children.length;
      var card = tr.querySelector('.series-card,.case-card');
      var gap = parseFloat(getComputedStyle(tr).columnGap || getComputedStyle(tr).gap || '22') || 22;
      var cw = card ? card.offsetWidth + gap : tr.clientWidth;
      var per = Math.max(1, Math.round(tr.clientWidth / cw));
      var w = Math.max(22, Math.round((tr.clientWidth / Math.max(1, tr.scrollWidth)) * 100));
      if (bar) { bar.style.width = w + '%'; bar.style.left = (r * (100 - w)) + '%'; }
      if (cnt) {
        var end = Math.min(total, Math.max(per, Math.round(tr.scrollLeft / cw) + per));
        cnt.textContent = ('0' + end).slice(-2) + ' / ' + ('0' + total).slice(-2);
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
        $$('button', newsTabs).forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
        var c = b.getAttribute('data-cat');
        var list = items.filter(function (el) { return c === 'all' || el.getAttribute('data-news-cat') === c; });
        // 重排：第一项进大图，其余进侧栏
        if (list.length && feat) {
          var a = list[0], img = a.getAttribute('data-img'), cat = a.getAttribute('data-cat-name'), title = a.getAttribute('data-title'), sum = a.getAttribute('data-summary'), href = a.getAttribute('data-href') || a.getAttribute('href'), date = a.getAttribute('data-date');
          feat.setAttribute('href', href);
          $('.txt', feat).innerHTML = '<span class="cat">' + cat + '</span><h3>' + title + '</h3><p>' + sum + '</p>';
          $('img', feat).src = img; $('img', feat).alt = title;
          var side = $('#newsSide'); if (side) {
            side.innerHTML = '';
            list.slice(1, 4).forEach(function (el) {
              var d = document.createElement('a'); d.href = el.getAttribute('data-href') || el.getAttribute('href'); d.className = 'news-item';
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
        $$('button', bar).forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); }); b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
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
      // 必填 + 邮箱/电话格式校验
      var bad = null, badmsg = '';
      $$('[required]', f).forEach(function (el) { if (!bad && !(el.value || '').trim()) bad = el; });
      if (bad) { bad.focus(); window.nvToast('请填写必填项：' + (bad.getAttribute('data-label') || bad.name)); return; }
      $$('[name]', f).forEach(function (el) {
        if (bad) return;
        var v = (el.value || '').trim(); if (!v) return;
        var nm = (el.name || '').toLowerCase(), tp = (el.type || '').toLowerCase();
        if (tp === 'email' || nm.indexOf('email') > -1) { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { bad = el; badmsg = '请填写正确的邮箱地址'; } }
        else if (nm.indexOf('tel') > -1 || nm.indexOf('phone') > -1 || nm.indexOf('mobile') > -1 || nm.indexOf('电话') > -1 || nm.indexOf('手机') > -1) { if (!/^[0-9+\-\s()]{7,20}$/.test(v)) { bad = el; badmsg = '请填写正确的电话号码'; } }
      });
      if (bad) { bad.focus(); window.nvToast(badmsg || '请检查填写内容'); return; }
      var body = '通过能辉官网提交：\n\n' + lines.join('\n') + '\n\n（提交页面：' + location.href + '）';
      var href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(body).catch(function () {}); } catch (e) {}
      window.location.href = href;
      var ok = $('.form-ok', f);
      if (ok) {
        ok.classList.add('show');
        if (!ok.getAttribute('data-copy-tip')) {
          ok.setAttribute('data-copy-tip', '1');
          ok.insertAdjacentHTML('beforeend', '<span class="form-copy-tip">留言内容已自动复制；如邮件客户端未弹出，可直接粘贴到邮件或微信发送，或致电 0512-68711500。</span>');
        }
      }
      window.nvToast('已复制留言内容并打开邮件客户端，点击发送即可；如未弹出请直接粘贴发送');
    });
  });

  /* ---------- search page ---------- */
  var sForm = $('#searchForm');
  if (sForm) {
    var input = $('#searchInput'), out = $('#searchResults'), stat = $('#searchStat');
    var data = window.SEARCH_DATA || [];
    var loaded = data.length > 0;
    var run = function () {
      if (!loaded) { stat.textContent = '正在加载搜索索引，请稍候…'; return; }
      var empty = $('#searchEmpty');
      var q = (input.value || '').trim().toLowerCase();
      if (!q) { out.innerHTML = ''; if (empty) empty.style.display = ''; stat.textContent = '输入关键词，例如：无尘布、无尘服、防静电鞋、粘尘垫、离子风机'; return; }
      if (empty) empty.style.display = 'none';
      var terms = q.split(/\s+/).filter(Boolean);
      var hits = data.filter(function (it) {
        var hay = (it.t + ' ' + it.k + ' ' + it.d).toLowerCase();
        return terms.every(function (t) { return hay.indexOf(t) > -1; });
      });
      var groups = {};
      hits.slice(0, 120).forEach(function (h) { (groups[h.g] = groups[h.g] || []).push(h); });
      var order = ['产品', '产品分类', '产品线', '行业解决方案', '服务', '常见问题', '资讯文章', '新闻分类', '工程案例', '关键词专题', '关于能辉', '页面'];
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
      out.innerHTML = html || '<p style="color:#7a8088">没有找到与“' + q.replace(/</g, '&lt;') + '”相关的内容，请换个关键词，或从下方推荐入口继续浏览，也可直接致电 0512-68711500。</p>';
      if (empty) { empty.style.display = ''; var eh = empty.querySelector('h2'); if (eh) eh.textContent = hits.length ? '其他推荐入口' : '没有找到相关结果，试试这些热门入口'; }
      stat.textContent = '共找到 ' + hits.length + ' 条与“' + q + '”相关的结果';
    };
    sForm.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    var m = location.search.match(/[?&]q=([^&]+)/);
    if (m) { input.value = decodeURIComponent(m[1].replace(/\+/g, ' ')); }
    var idxUrl = sForm.getAttribute('data-search-index');
    if (!loaded && idxUrl) {
      fetch(idxUrl).then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(function (d) {
        data = Array.isArray(d) ? d : []; loaded = true;
        if ((input.value || '').trim().length >= 1) run();
      }).catch(function () {
        stat.textContent = '搜索索引加载失败，请刷新页面重试，或直接致电 0512-68711500。';
      });
    } else if (m) { run(); }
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
  /* ---------- v3: 阅读进度 / 悬浮咨询栏 / 数字滚动 / 滚动显现 ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var prog = document.createElement('div'); prog.className = 'scroll-progress'; document.body.appendChild(prog);
  var dockEl = $('#floatDock');
  var v3OnScroll = function () {
    var de = document.documentElement;
    var max = de.scrollHeight - window.innerHeight;
    var p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    prog.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (dockEl) dockEl.classList.toggle('show', window.scrollY > 300);
  };
  window.addEventListener('scroll', v3OnScroll, { passive: true });
  window.addEventListener('resize', v3OnScroll);
  v3OnScroll();

  var wcWrap = $('.dock-wechat');
  if (wcWrap) {
    var wcBtn = $('.dock-btn', wcWrap);
    if (wcBtn) wcBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); wcWrap.classList.toggle('open'); });
    document.addEventListener('click', function (e) { if (!wcWrap.contains(e.target)) wcWrap.classList.remove('open'); });
  }

  if (!reduceMotion && 'IntersectionObserver' in window) {
    /* 数字滚动 */
    $$('.stat b').forEach(function (b) {
      var tn = null;
      for (var k = 0; k < b.childNodes.length; k++) { if (b.childNodes[k].nodeType === 3 && /\d/.test(b.childNodes[k].textContent)) { tn = b.childNodes[k]; break; } }
      if (!tn) return;
      var orig = tn.textContent, mm = orig.match(/(\D*)([\d,]+)(.*)/);
      if (!mm) return;
      var pre = mm[1], numTxt = mm[2], suf = mm[3], target = parseInt(numTxt.replace(/,/g, ''), 10);
      if (!isFinite(target) || target < 2) return;
      var hasComma = numTxt.indexOf(',') > -1;
      var fmt = function (v) { var s = String(v); if (hasComma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ','); return pre + s + suf; };
      var started = false;
      var runCount = function () {
        if (started) return; started = true;
        var t0 = null, dur = 1300;
        var step = function (ts) {
          if (!t0) t0 = ts;
          var pp = Math.min(1, (ts - t0) / dur), ee = 1 - Math.pow(1 - pp, 3);
          tn.textContent = pp < 1 ? fmt(Math.round(target * ee)) : orig;
          if (pp < 1) requestAnimationFrame(step);
        };
        tn.textContent = fmt(0);
        requestAnimationFrame(step);
      };
      var ioN = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { ioN.disconnect(); runCount(); } }); }, { threshold: 0.35 });
      ioN.observe(b);
    });

    /* 滚动显现 */
    var rvSels = [
      '.sec-head', '.about-home .eyebrow', '.about-home h2', '.about-home h3', '.about-home .lead', '.about-home .more', '.about-home .stats', '.about-home .about-imgs',
      '.series-wrap', '.ind-grid', '.ind-more', '.svc-wheel', '.svc-hint', '.case-row', '.cert-in', '.inq-band', '.news-tabs', '.news-home', '.home-extra',
      '.partners-home .logo-marquee',
      '.page-wrap .article > *:not(.gallery):not(.photo-wall):not(.step-grid):not(.sol-cards):not(.partner-wall)',
      '.page-wrap .side > *',
      '.gallery > figure', '.photo-wall > figure', '.step-grid > *', '.sol-cards > *', '.cat-grid > *', '.p-grid > *', '.case-grid > *', '.news-list-page > *',
      '.dl-list > .dl-item', '.contact-grid > .ct-card', '.svc-grid > .svc-card', '.hl-grid > .hl', '.faq-list > details', '.tag-cloud > *', '.search-item'
    ];
    var rvEls = [];
    rvSels.forEach(function (sel) {
      try {
        $$(sel).forEach(function (el) { if (rvEls.indexOf(el) < 0 && el.offsetParent !== null) rvEls.push(el); });
      } catch (e) {}
    });
    rvEls.forEach(function (el) {
      var sibs = el.parentNode ? el.parentNode.children : null;
      var i = sibs ? Array.prototype.indexOf.call(sibs, el) : 0;
      el.style.setProperty('--rv-delay', Math.min(Math.max(i, 0), 5) * 65 + 'ms');
      el.classList.add('reveal');
    });
    var showEl = function (el) {
      if (!el.classList.contains('reveal') || el.classList.contains('in')) return;
      el.classList.add('in');
      var clean = function () {
        if (el._rvClean) return; el._rvClean = true;
        el.removeEventListener('animationend', clean);
        el.classList.remove('reveal', 'in');
        el.style.removeProperty('--rv-delay');
      };
      el.addEventListener('animationend', clean);
      setTimeout(clean, 1500);
    };
    var ioR = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { showEl(en.target); ioR.unobserve(en.target); } });
    }, { threshold: 0.06, rootMargin: '0px 0px -5% 0px' });
    rvEls.forEach(function (el) { ioR.observe(el); });
    setTimeout(function () {
      rvEls.forEach(function (el) {
        if (el.classList.contains('reveal') && !el.classList.contains('in')) {
          el.classList.add('in');
          setTimeout(function () { el.classList.remove('reveal', 'in'); el.style.removeProperty('--rv-delay'); }, 900);
        }
      });
    }, 2600);
  }

  /* ---------- R4: 复制要点 / 分享 / 打印 / 复制表单 ---------- */
  function nvCopy(text, okMsg) {
    var done = function () { window.nvToast(okMsg || '已复制到剪贴板'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { nvCopyFallback(text); done(); });
        return;
      }
    } catch (e) {}
    nvCopyFallback(text); done();
  }
  function nvCopyFallback(text) {
    var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta);
  }
  $$('.js-copy-facts').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = $(btn.getAttribute('data-target') || '#key-facts');
      if (!t) return;
      var title = t.querySelector('strong') ? t.querySelector('strong').textContent : '页面要点';
      nvCopy(title + '：\n' + t.innerText.replace(/\s+\n/g, '\n').trim() + '\n\n来源：苏州能辉电子科技有限公司 ' + location.href, '已复制要点，可直接粘贴引用');
    });
  });
  $$('.js-share').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var t = $(btn.getAttribute('data-target') || '#key-facts');
      var txt = t ? t.innerText.trim().slice(0, 120) : document.title;
      if (navigator.share) {
        navigator.share({ title: document.title, text: txt, url: location.href }).catch(function () {});
      } else {
        nvCopy(document.title + '\n' + location.href, '当前环境不支持系统分享，已复制页面链接');
      }
    });
  });
  $$('.js-print').forEach(function (btn) { btn.addEventListener('click', function () { window.print(); }); });
  $$('.js-copy-form').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = document.getElementById(btn.getAttribute('data-form'));
      if (!f) return;
      var lines = [];
      $$('[name]', f).forEach(function (el) {
        var v = (el.value || '').trim(); if (!v) return;
        lines.push((el.getAttribute('data-label') || el.name) + '：' + v);
      });
      if (!lines.length) { window.nvToast('请先填写表单内容再复制'); return; }
      nvCopy('【官网留言】\n' + lines.join('\n') + '\n页面：' + location.href, '已复制留言内容，可粘贴到微信/短信或邮件发送');
    });
  });
})();
