/* if-these-streets.org, static copy (December 2026).
   Replaces Squarespace's own scripts. Every value here was measured on the live site:
   header height, "scale text to fit" headings, news carousel (2 items under 480px, 3 above),
   logo grids (2/3/5/6 columns at 576/768/992px), scroll-in animations (start as soon as an element
   shows; the per-element delays are kept in the page), phone menu, contained images. */
(function () {
  var d = document, html = d.documentElement, body = d.body;
  var each = function (sel, fn, root) { [].slice.call((root || d).querySelectorAll(sel)).forEach(fn); };
  var r3 = function (x) { return Math.round(x * 1000) / 1000; };

  // Opened straight from a folder on a computer (no web server): make page links point at the files.
  if (location.protocol === 'file:') each('a[href]', function (a) {
    var h = a.getAttribute('href');
    if (/^(\.\.\/|\.\/)*([\w-]+\/)*$/.test(h) && h !== '' && !/^https?:/.test(h)) a.setAttribute('href', h + 'index.html');
  });

  // touch / no-touch, as Squarespace's Modernizr build sets it
  var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  html.classList.remove(touch ? 'no-touch' : 'touch'); html.classList.add(touch ? 'touch' : 'no-touch');

  // ---- header height: the first section starts below the header (it overlaps the section on live)
  function headerHeight() {
    var h = d.getElementById('header'); if (!h) return;
    var hh = h.getBoundingClientRect().height;
    html.style.setProperty('--header-height', hh + 'px');
    each('[data-hh=pad]', function (e) { e.style.paddingTop = r3(hh) + 'px'; });
    each('[data-hh=top]', function (e) { e.style.top = r3(hh) + 'px'; });
  }

  // ---- "scale text to fit": font size so the line fills its box exactly (rounded to 0.1px, as live)
  function scaledText() {
    each('.sqsrte-scaled-text-container', function (c) {
      var s = c.querySelector('.sqsrte-scaled-text'); if (!s || !s.firstElementChild) return;
      var cw = c.clientWidth; if (!cw) return;   // whole pixels, as live (checked at 6 widths)
      s.style.fontSize = '100px';
      var r = d.createRange(); r.selectNodeContents(s.firstElementChild);
      var tw = r.getBoundingClientRect().width;
      if (tw) s.style.fontSize = (Math.round(cw / tw * 1000) / 10) + 'px';
      c.classList.add('loaded');
    });
  }

  // ---- images whose size Squarespace picks by script (news thumbnails): smallest version that covers the box
  function pickImages() {
    var dpr = window.devicePixelRatio || 1;
    each('img[data-sizes-list]', function (img) {
      // the thumbnail's full layout size (not shrunk by its scale-in animation), as live
      var par = img.parentNode; if (!par.offsetWidth) return;
      var bw = par.offsetWidth, bh = par.offsetHeight;
      var dims = (img.getAttribute('data-image-dimensions') || '1x1').split('x'), ratio = dims[0] / dims[1];
      var need = Math.max(bw, bh * ratio) * dpr;
      var list = img.getAttribute('data-sizes-list').split(', ').map(function (x) { var p = x.split(' '); return [parseInt(p[1], 10), p[0]]; });
      var pick = list[list.length - 1];
      for (var i = 0; i < list.length; i++) if (list[i][0] >= need) { pick = list[i]; break; }
      if (img.getAttribute('src') !== pick[1]) img.setAttribute('src', pick[1]);
      img.setAttribute('data-image-resolution', pick[0] + 'w');
    });
  }

  // ---- images that carry their own aspect ratio ("fit" or "fill"): the box hugs the picture.
  //      Measured on live: whole-pixel block size, unrounded result. Shrink, measure all, then set
  //      (so the picture's own or earlier size cannot feed back into the measurement).
  function containImages() {
    var list = [];
    each('.fluid-image-component-root', function (e) {
      if (!/--image-component-native-aspect-ratio/.test(e.getAttribute('style') || '')) return;
      var img = e.querySelector('img'); if (!img) return;
      var dims = (img.getAttribute('data-image-dimensions') || '').split('x');
      var ratio = parseFloat(e.style.getPropertyValue('--image-component-native-aspect-ratio')) || (dims[0] / dims[1]);
      // while measuring, the picture takes no room, so only the layout grid decides the box (as on live)
      e.style.setProperty('--image-component-container-width', '0px'); e.style.setProperty('--image-component-container-height', '0px');
      list.push([e, ratio]);
    });
    list.forEach(function (x) { var blk = x[0].closest('.sqs-block') || x[0].parentNode; x.push(blk.offsetWidth, blk.offsetHeight); });
    list.forEach(function (x) {
      var e = x[0], ratio = x[1], bw = x[2], bh = x[3];
      if (!bw || !bh || !ratio) return;
      if (bw / bh > ratio) {
        e.style.setProperty('--image-component-container-height', '100%');
        e.style.setProperty('--image-component-container-width', (bh * ratio) + 'px');
      } else {
        e.style.setProperty('--image-component-container-width', '100%');
        e.style.setProperty('--image-component-container-height', (bw / ratio) + 'px');
      }
    });
  }

  // ---- newsletter boxes narrower than 320px get the compact style (smaller heading), as live
  function newsletters() {
    each('.sqs-block-newsletter', function (b) { b.classList.toggle('newsletter-form-has-small-container', b.getBoundingClientRect().width < 320); });
  }

  // ---- logo grids (gallery sections): columns per screen width
  function galleries() {
    var w = window.innerWidth;
    each('.gallery-grid', function (g) {
      var n = parseInt(g.getAttribute('data-columns'), 10) || 3;
      var cols = w <= 576 ? Math.min(2, n) : w <= 768 ? Math.min(3, n) : w <= 992 ? Math.max(1, n - 1) : n;
      var wr = g.querySelector('.gallery-grid-wrapper');
      if (wr) wr.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
    });
  }

  // ---- news carousel (summary block): pages of 2 (under 480px wide) or 3
  var carousels = [];
  each('.summary-item-list.sqs-gallery-design-carousel', function (list) {
    var block = list.closest('.summary-block-wrapper') || list.parentNode;
    var c = { list: list, page: 0, per: parseInt(block.getAttribute('data-slides-per-row'), 10) || 3,
      prev: block.querySelector('.summary-carousel-pager-prev'), next: block.querySelector('.summary-carousel-pager-next') };
    function go(dir) { return function (ev) { ev.preventDefault(); var p = c.page + dir; if (p < 0 || p > c.max) return; c.page = p; layout(c); }; }
    if (c.prev) { c.prev.addEventListener('click', go(-1)); c.prev.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') go(-1)(e); }); }
    if (c.next) { c.next.addEventListener('click', go(1)); c.next.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') go(1)(e); }); }
    swipe(c);
    carousels.push(c);
  });
  // the news can also be pulled sideways: with a finger, or with two fingers on a trackpad (Barna, Dec 29)
  function swipe(c) {
    var box = c.list.parentNode, x0 = null, y0, t0, dx = 0, on = false, dragged = false;
    box.style.touchAction = 'pan-y pinch-zoom'; box.style.overscrollBehaviorX = 'contain';
    function turn(dir) { var p = c.page + dir; if (p < 0 || p > c.max) return false; c.page = p; layout(c); return true; }
    box.addEventListener('touchstart', function (e) {
      dragged = false; if (e.touches.length !== 1) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dx = 0; on = false;
    }, { passive: true });
    box.addEventListener('touchmove', function (e) {
      if (x0 === null) return;
      dx = e.touches[0].clientX - x0; var dy = e.touches[0].clientY - y0;
      if (!on) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; if (Math.abs(dy) >= Math.abs(dx)) { x0 = null; return; } on = dragged = true; c.list.style.transition = 'none'; }
      var edge = (c.page === 0 && dx > 0) || (c.page >= c.max && dx < 0);
      c.list.style.transform = 'translateX(calc(' + (-101 * c.page) + '% + ' + (edge ? dx / 4 : dx) + 'px))';
    }, { passive: true });
    function end(e) {
      if (x0 === null || !on) { x0 = null; return; }
      x0 = null; on = false; c.list.style.transition = '';
      var far = Math.abs(dx) > box.clientWidth * 0.2 || (Math.abs(dx) > 30 && Date.now() - t0 < 300);
      if (e.type === 'touchcancel' || !far || !turn(dx < 0 ? 1 : -1)) layout(c);
    }
    box.addEventListener('touchend', end); box.addEventListener('touchcancel', end);
    box.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    var sum = 0, busy = false, quiet;
    box.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      var can = e.deltaX > 0 ? c.page < c.max : c.page > 0;
      if (busy || can) e.preventDefault();
      clearTimeout(quiet); quiet = setTimeout(function () { sum = 0; busy = false; }, 160);
      if (busy || !can) return;
      sum += e.deltaX; if (Math.abs(sum) > 40) { busy = true; turn(sum > 0 ? 1 : -1); }
    }, { passive: false });
  }
  function layout(c) {
    var n = window.innerWidth < 480 ? 2 : c.per;
    var items = c.list.querySelectorAll('.summary-item');
    c.max = Math.max(0, Math.ceil(items.length / n) - 1); if (c.page > c.max) c.page = c.max;
    c.list.setAttribute('data-sqs-slides-in-view', n);
    var wd = (100 + 1) / n;
    [].forEach.call(items, function (it) { it.style.width = (Math.round(wd * 10000) / 10000) + '%'; });
    c.list.style.transform = 'translateX(' + (-101 * c.page) + '%)';
    setTimeout(checkAnim, 50); setTimeout(checkAnim, 700);   // items sliding in animate in, as live
    [[c.prev, c.page === 0], [c.next, c.page >= c.max]].forEach(function (x) {
      if (!x[0]) return; x[0].classList.toggle('sqs-disabled', x[1]); x[0].setAttribute('aria-disabled', x[1] ? 'true' : 'false');
    });
  }

  // ---- scroll-in animations: start as soon as any part of an element is on screen
  var anim = [].slice.call(d.querySelectorAll('.preFade, .preScale, .preSlide, .preClip, .preFlex'));
  function reveal(e) {
    var c = e.classList;
    if (c.contains('preFade')) c.add('fadeIn'); if (c.contains('preScale')) c.add('scaleIn');
    if (c.contains('preSlide')) c.add('slideIn'); if (c.contains('preClip')) c.add('clipIn'); if (c.contains('preFlex')) c.add('flexIn');
  }
  // visible part of an element: the screen, cut by a carousel's edges (as the browser's visibility check on live)
  function seen(e) {
    var r = e.getBoundingClientRect(), L = 0, R = window.innerWidth;
    var clip = e.closest('.summary-item-list-container');
    if (clip && clip !== e) { var cr = clip.getBoundingClientRect(); L = Math.max(L, cr.left); R = Math.min(R, cr.right); }
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height, L: L, R: R };
  }
  function checkAnim() {
    var h = window.innerHeight;
    anim = anim.filter(function (e) {
      var r = seen(e);
      if (r.top < h && r.bottom > 0 && r.left < r.R && r.right > r.L && (r.width || r.height)) { reveal(e); return false; }
      if (r.bottom <= 0 && r.left < r.R && r.right > r.L && (r.width || r.height)) { reveal(e); return false; } // already scrolled past (e.g. opened at an anchor)
      return true;
    });
  }

  // ---- phone menu (fades in; folders slide in, as live)
  var header = d.getElementById('header');
  var headerTheme = header ? [].filter.call(header.classList, function (x) { return x === 'bright' || x === 'dark' || x === 'light' || x === 'black' || x === 'white' || /^bright-inverse$|^dark-bold$|^light-bold$|^white-bold$|^black-bold$/.test(x); }) : [];
  var headerThemeAttr = header ? header.getAttribute('data-section-theme') : null;
  function menu(open) {
    body.classList.toggle('header--menu-open', open);
    headerTheme.forEach(function (t) { header.classList.toggle(t, !open); });
    if (header && headerThemeAttr !== null) header.setAttribute('data-section-theme', open ? '' : headerThemeAttr);
    each('.header-burger-btn', function (b) {
      b.classList.toggle('burger--active', open); b.setAttribute('aria-expanded', open ? 'true' : 'false');
      var o = b.querySelector('.js-header-burger-open-title'), cl = b.querySelector('.js-header-burger-close-title');
      if (o) { if (open) o.setAttribute('hidden', ''); else o.removeAttribute('hidden'); }
      if (cl) { if (open) cl.removeAttribute('hidden'); else cl.setAttribute('hidden', ''); }
    });
    if (!open) folder(null);
  }
  // ---- HÍRLEVÉL buttons (top bar and phone menu) lead to the footer sign-up box on the same page:
  //      close the phone menu, scroll smoothly to the box, then put the cursor in its first name field
  each('a[href="#hirlevel"]', function (a) {
    a.addEventListener('click', function (e) {
      var box = d.getElementById('hirlevel'); if (!box) return;
      e.preventDefault();
      var wasOpen = body.classList.contains('header--menu-open');
      if (wasOpen) menu(false);
      var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setTimeout(function () {
        var hh = header ? header.getBoundingClientRect().height : 0;
        var y = box.getBoundingClientRect().top + window.pageYOffset - hh - 24;
        window.scrollTo({ top: Math.max(0, y), behavior: still ? 'auto' : 'smooth' });
        var field = box.querySelector('input[type="text"], input[type="email"]');
        // focus once the page has stopped moving, so the browser does not jump
        var last = -1, tries = 0, wait = setInterval(function () {
          var now = window.pageYOffset;
          if (now === last || ++tries > 40) { clearInterval(wait); if (field) field.focus({ preventScroll: true }); }
          last = now;
        }, 50);
      }, wasOpen ? 250 : 0);
    });
  });
  function folder(id) {
    each('.header-menu-nav-folder', function (f) {
      var k = f.getAttribute('data-folder');
      if (k === 'root') { f.classList.toggle('header-menu-nav-folder--open', !!id); f.classList.add('header-menu-nav-folder--active'); }
      else f.classList.toggle('header-menu-nav-folder--active', k === id);
    });
  }
  each('.header-burger-btn', function (b) { b.addEventListener('click', function (e) { e.preventDefault(); menu(!body.classList.contains('header--menu-open')); }); });
  each('.header-menu a[data-folder-id]', function (a) { a.addEventListener('click', function (e) { e.preventDefault(); folder(a.getAttribute('data-folder-id')); }); });
  each('.header-menu a[data-action=back]', function (a) { a.addEventListener('click', function (e) { e.preventDefault(); folder(null); }); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('header--menu-open')) menu(false); });
  each('.header-menu .header-menu-nav-item a[href]:not([data-folder-id]):not([data-action])', function (a) { a.addEventListener('click', function () { if (a.getAttribute('href').charAt(0) === '#') menu(false); }); });

  // ---- desktop dropdowns ("A projektről"): open on hover by the styles; by keyboard (Enter/Space,
  //      Escape closes) and by a tap on touch screens, as live (a mouse click does not toggle them on live)
  function dropdown(btn, item) {
    var set = function (v) { btn.setAttribute('aria-expanded', v ? 'true' : 'false'); };
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { if (e.target !== btn) return; e.preventDefault(); set(btn.getAttribute('aria-expanded') !== 'true'); }
      if (e.key === 'Escape') { set(false); btn.focus(); }
    });
    (item || btn).addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
    (item || btn).addEventListener('focusout', function (e) { if (!(item || btn).contains(e.relatedTarget)) set(false); });
    btn.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch' && e.target.closest('a') === null) set(btn.getAttribute('aria-expanded') !== 'true'); });
  }
  each('.header-nav-item--folder', function (it) { var b = it.querySelector('.header-nav-folder-title'); if (b) dropdown(b, it); });

  // ---- language switch: remember the visitor's own choice (the main address opens in it next time)
  each('a[data-lang-switch]', function (a) { a.addEventListener('click', function () { try { localStorage.setItem('its-lang', a.getAttribute('data-lang-switch')); } catch (e) {} }); });

  // ---- statistics (Umami): what gets clicked, and successful newsletter sign-ups. Page views are counted by
  //      Umami's own script. Never sends names or e-mail addresses; counts only on the real address.
  function stat(name, data) { try { if (window.umami) window.umami.track(name, data); } catch (e) {} }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href').trim(), text = (a.textContent.trim() || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 60);
    if (a.hasAttribute('data-lang-switch')) stat('Language switch', { to: a.getAttribute('data-lang-switch') });
    else if (/^mailto:/i.test(href)) stat('E-mail click');
    else if (/^https:\/\/(docs\.google\.com\/forms|forms\.gle)/.test(href)) stat('Test sign-up click');
    else if (/^https?:$/.test(a.protocol) && a.host !== location.host) stat('Outgoing link', { to: a.host.replace(/^www\./, '') + a.pathname, text: text });
    else if (a.matches('.sqs-block-button-element, .btn, [class*="button"]')) stat('Button click', { button: text });
  }, true);
  if (window.IntersectionObserver) each('footer .ft', function (f) {   // read down to the sign-up box (once per page view)
    var io = new IntersectionObserver(function (x) { if (x[0].isIntersecting) { io.disconnect(); stat('Reached the footer'); } }, { threshold: 0.3 }); io.observe(f);
  });

  // ---- sign-up forms -> Mailchimp (audience "If These Streets Could Talk").
  //      Every form gets a newsletter-language choice (Magyar / English, at least one, preset to the page's
  //      language); each ticked box adds its Mailchimp tag (hun 18983, eng 18547): newsletters go out by tag.
  //      Sent through the embedded form "Website: if-these-streets.org (new site)" (f_id 00bbd9e1f0, created
  //      Dec 21; Mailchimp refuses sign-ups without a form id) as JSONP, so no server or key is needed.
  var MC = 'https://if-these-streets.us22.list-manage.com/subscribe/post-json?u=c40768c1580ed1312e7a7f402&id=1e82163c95&f_id=00bbd9e1f0';
  var MC_BOT = 'b_c40768c1580ed1312e7a7f402_1e82163c95';
  var LANGS = [['hun', '18983', 'Magyar'], ['eng', '18547', 'English']];
  var canon = d.querySelector('link[rel="canonical"]');
  var EN = /\/en\//.test((canon && canon.getAttribute('href')) || location.pathname);
  var T = EN ? {
    legend: 'Newsletter language', pick: 'Please choose at least one language.',
    mail: 'Please enter a valid email address.', name: 'Please enter your first and last name.',
    fail: 'Something went wrong. Please try again later.', sending: 'Sending…', thanks: 'Thank you! Your subscription has been received.'
  } : {
    legend: 'Hírlevél nyelve', pick: 'Válassz legalább egy nyelvet!',
    mail: 'Adj meg egy érvényes e-mail-címet!', name: 'Add meg a vezeték- és keresztneved!',
    fail: 'Valami hiba történt. Kérjük, próbáld újra később!', sending: 'Küldés…', thanks: 'Köszönjük! Feliratkozásodat rögzítettük.'
  };
  var css = d.createElement('style');
  css.textContent =
    '.its-lang{display:flex;flex-wrap:wrap;align-items:center;gap:.35em 1.1em;margin:.9em 0 0;padding:0;font-size:max(.8em,14px)}' +
    '.its-lang .its-lang-title{opacity:.85}' +
    '.its-lang label{display:flex;align-items:center;gap:.45em;margin:0;cursor:pointer;color:inherit;white-space:nowrap;line-height:1.2}' +
    '.its-lang input.its-cb{-webkit-appearance:none!important;appearance:none!important;display:block!important;flex:none;box-sizing:border-box!important;' +
      'width:1.05em!important;height:1.05em!important;min-width:0!important;margin:0!important;padding:0!important;position:relative;opacity:1!important;' +
      'color:inherit!important;border:1.5px solid currentColor!important;border-radius:3px!important;background:transparent!important;box-shadow:none!important;cursor:pointer}' +
    '.its-lang input.its-cb:checked::after{content:"";position:absolute;left:50%;top:45%;width:.5em;height:.26em;border:solid currentColor;border-width:0 0 2px 2px;transform:translate(-50%,-50%) rotate(-45deg)}' +
    '.its-lang input.its-cb:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.newsletter-form .its-lang{justify-content:center;gap:.4em 1.2em;width:100%;margin:.7em 0 1.1em}' +
    '.newsletter-form .its-lang .its-lang-title{flex-basis:100%;text-align:center}.newsletter-form .its-msg{text-align:center}' +
    '.its-msg{margin:.7em 0 0;font-size:max(.8em,14px)}.its-msg:empty{display:none}' +
    '.its-done{padding:1em 0}' +
    '.newsletter-form .its-fields .newsletter-form-field-element{padding-left:1em!important;padding-right:1em!important;min-width:0!important;width:100%!important}' +
    'form input[aria-invalid="true"]{outline:2px solid #e05a4f!important;outline-offset:1px}' +
    '#kapcsolat{scroll-margin-top:calc(var(--header-height,0px) + 24px)}';
  d.head.appendChild(css);

  var uid = 0;
  function langBox(form, before) {
    uid++;
    var fs = d.createElement('div'); fs.className = 'its-lang'; fs.setAttribute('role', 'group');
    var lg = d.createElement('span'); lg.className = 'its-lang-title'; lg.id = 'its-lang-' + uid; lg.textContent = T.legend;
    fs.setAttribute('aria-labelledby', lg.id); fs.appendChild(lg);
    LANGS.forEach(function (l) {
      var lab = d.createElement('label'), cb = d.createElement('input');
      cb.type = 'checkbox'; cb.className = 'its-cb'; cb.name = 'its-lang'; cb.value = l[1]; cb.id = 'its-lang-' + uid + '-' + l[0];
      cb.checked = EN ? l[0] === 'eng' : l[0] === 'hun';
      lab.appendChild(cb); lab.appendChild(d.createTextNode(l[2])); fs.appendChild(lab);
    });
    before.parentNode.insertBefore(fs, before);
    var msg = d.createElement('p'); msg.className = 'its-msg'; msg.setAttribute('role', 'alert');
    fs.parentNode.insertBefore(msg, fs.nextSibling);
    return msg;
  }
  function jsonp(params, done) {
    var cb = 'itsMc' + Date.now() + Math.floor(Math.random() * 1e6), s = d.createElement('script'), over = false;
    var end = function (r) { if (over) return; over = true; try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); done(r); };
    window[cb] = end;
    s.src = MC + '&' + params + '&c=' + cb; s.onerror = function () { end(null); };
    setTimeout(function () { end(null); }, 15000);
    d.head.appendChild(s);
  }
  function wire(form, kind) {
    var email = form.querySelector('input[type="email"]');
    var fname = form.querySelector('input[name="fname"]'), lname = form.querySelector('input[name="lname"]');
    var trap = form.querySelector('.btIyKrvyA6dTrftg input');   // Squarespace's hidden anti-bot field
    var button = form.querySelector('button[type="submit"]');
    // the choice sits between the address and the button, so the button is the last step
    var anchor = kind === 'newsletter' ? form.querySelector('.newsletter-form-button-wrapper')
                                       : form.querySelector('.form-button-wrapper');
    var msg = langBox(form, anchor);
    form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid'); if (e.target.name !== 'its-lang') msg.textContent = ''; });
    form.addEventListener('change', function (e) { if (e.target.name === 'its-lang') msg.textContent = ''; });
    var thanks = function () {
      if (kind === 'newsletter') {
        each('.newsletter-form-body, .newsletter-form-footnote, .its-lang, .its-msg', function (e) { e.style.display = 'none'; }, form);
        var st = form.querySelector('.form-submission-text');
        if (st) {
          var sp = st.querySelector('p') || st; sp.textContent = T.thanks; st.classList.remove('hidden'); st.style.display = 'block';
          sp.style.transitionDelay = '0s'; reveal(sp);   // it waits, transparent, for the scroll-in fade: start that now
          sp.setAttribute('role', 'status');
          var r = sp.getBoundingClientRect(); if (r.top < 90 || r.bottom > window.innerHeight) sp.scrollIntoView({ block: 'center' });
        } else { msg.style.display = ''; msg.textContent = T.thanks; }
      } else {
        var box = d.createElement('div'); box.className = 'form-submission-text its-done'; box.textContent = T.thanks;
        form.parentNode.replaceChild(box, form);
      }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      msg.textContent = '';
      var tags = [].slice.call(form.querySelectorAll('input[name="its-lang"]:checked')).map(function (c) { return c.value; });
      var em = (email && email.value || '').trim();
      var bad = function (el, text) { msg.textContent = text; el.setAttribute('aria-invalid', 'true'); el.focus(); };
      if (fname && lname) {   // the first empty name field in screen order (family name first in Hungarian)
        var empty = [].slice.call(form.querySelectorAll('input[name="fname"], input[name="lname"]')).filter(function (i) { return !i.value.trim(); })[0];
        if (empty) { bad(empty, T.name); return; }
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { if (email) bad(email, T.mail); return; }
      if (!tags.length) { msg.textContent = T.pick; form.querySelector('input[name="its-lang"]').focus(); return; }
      if (trap && trap.value) { thanks(); return; }
      var p = 'EMAIL=' + encodeURIComponent(em) + '&tags=' + tags.join(',') + '&' + MC_BOT + '=';
      if (fname) p += '&FNAME=' + encodeURIComponent(fname.value.trim()) + '&LNAME=' + encodeURIComponent(lname.value.trim());
      if (button) button.disabled = true;
      msg.textContent = T.sending;
      jsonp(p, function (r) {
        if (button) button.disabled = false;
        // "already subscribed" counts as done: the address is on the list
        if (r && (r.result === 'success' || /already subscribed/i.test(r.msg || ''))) {
          stat('Newsletter sign-up', { newsletter: tags.map(function (g) { return g === '18983' ? 'Hungarian' : 'English'; }).join(' + ') });
          thanks(); return;
        }
        msg.textContent = T.fail; stat('Newsletter sign-up failed');
        if (r && r.msg && window.console) console.warn('Mailchimp:', r.msg);
      });
    });
  }
  each('form.newsletter-form', function (f) { wire(f, 'newsletter'); });
  each('form.react-form-contents', function (f) { wire(f, 'form'); });
  each('form:not(.newsletter-form):not(.react-form-contents)', function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); }); });

  // ---- hero video: play muted and looping
  each('.sqs-native-video video', function (v) { v.muted = true; v.loop = true; v.setAttribute('playsinline', ''); var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); });

  // ---- run
  function all() { headerHeight(); newsletters(); scaledText(); containImages(); galleries(); carousels.forEach(layout); pickImages(); checkAnim(); }
  all();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(all);
  window.addEventListener('load', function () {
    all();
    // arriving at an address with #section (e.g. the old Kapcsolat page): line it up again once the page has settled
    var h = location.hash && d.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (h) setTimeout(function () { h.scrollIntoView({ block: 'start' }); }, 60);
  });
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(all, 50); });
  window.addEventListener('scroll', checkAnim, { passive: true });
})();
