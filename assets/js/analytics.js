/* Dreammere website analytics (GA4-20261209, PO-approved): privacy-first, consent-only.
 * - Nothing is loaded, stored or sent before the visitor clicks "Accept". No Google script, no cookie, no request.
 * - One Google tag only (gtag.js, G-DEV2YN80GE); Google Tag Manager is not loaded (no duplicate tracking).
 * - Advertising off: ad_storage / ad_user_data / ad_personalization denied, Google signals and ad personalisation disabled.
 * - Page addresses are reduced to path + campaign parameters (utm_*, ct, pt); no other query string, no fragment.
 * - Events: app_store_click (placement, language, campaign token) and film_start / film_25 / film_50 / film_75 / film_complete
 *   (named per milestone so the Data API reads them without custom dimensions). A film that was already playing when the visitor
 *   accepted is reported from that moment (start and milestones already reached); nothing is ever sent before consent.
 * - The choice is kept in this browser only (localStorage "dm-analytics-consent"); "Analytics settings" in the footer of
 *   every page reopens it. Withdrawing stops collection at once and deletes the _ga cookies.
 * The website never has access to anyone's dreams or journal: the app keeps them on the device. */
(function () {
  'use strict';
  var ID = 'G-DEV2YN80GE', KEY = 'dm-analytics-consent', VERSION = 1, HOST = 'dreammere.lingoshop.app';
  var tr = (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('tr') === 0;
  var T = tr ? {
    title: 'Analiz çerezleri',
    text: 'Sitemizi geliştirmek için Google Analytics ile kullanım istatistikleri toplamak istiyoruz: hangi sayfaların okunduğu, ziyaretçilerin nereden geldiği, filmin izlenip izlenmediği ve App Store bağlantılarına tıklanıp tıklanmadığı. Reklam yok, rüyalarınız ya da günlüğünüz hiçbir zaman toplanmaz. İzin verirseniz analiz çerezleri kullanılır.',
    accept: 'Kabul et', reject: 'Reddet', more: 'Gizlilik politikası', settings: 'Analiz ayarları',
    now: 'Şu anki seçiminiz: ', on: 'kabul edildi', off: 'reddedildi', privacy: '/tr/gizlilik/#s-2-9'
  } : {
    title: 'Analytics cookies',
    text: 'We would like to use Google Analytics to collect usage statistics that help us improve this site: which pages are read, how visitors arrive, whether the film is watched and whether App Store links are clicked. No ads, and never your dreams or journal. Analytics cookies are used only if you agree.',
    accept: 'Accept', reject: 'Reject', more: 'Privacy policy', settings: 'Analytics settings',
    now: 'Your current choice: ', on: 'accepted', off: 'rejected', privacy: '/privacy/#s-2-9'
  };

  function read() {
    try { var v = JSON.parse(window.localStorage.getItem(KEY) || 'null'); return v && v.v === VERSION && (v.c === 'granted' || v.c === 'denied') ? v.c : null; }
    catch (e) { return null; }
  }
  function store(c) { try { window.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, c: c, t: new Date().toISOString().slice(0, 10) })); } catch (e) {} }

  var ALLOWED = /^(utm_(source|medium|campaign|content|term)|ct|pt)$/;
  function clean(href) {
    try {
      var u = new URL(href, location.href), out = new URL(u.origin + u.pathname), keep = [];
      u.searchParams.forEach(function (v, k) { if (ALLOWED.test(k)) keep.push([k, v.slice(0, 100)]); });
      keep.forEach(function (kv) { out.searchParams.append(kv[0], kv[1]); });
      return out.toString();
    } catch (e) { return location.origin + location.pathname; }
  }
  function cleanRef(ref) { try { var u = new URL(ref); return u.origin + '/'; } catch (e) { return undefined; } }   // referring site only

  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      functionality_storage: 'denied', personalization_storage: 'denied' });
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('js', new Date());
    window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false, cookie_domain: HOST,
      cookie_expires: 15552000, page_location: clean(location.href), page_referrer: document.referrer ? cleanRef(document.referrer) : undefined });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(s);
  }
  function event(name, params) { if (loaded && read() === 'granted' && window.gtag) { window.gtag('event', name, params); return true; } return false; }
  var afterGrant = [];

  function dropCookies() {
    var names = document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); }).filter(function (n) { return n === '_ga' || n.indexOf('_ga_') === 0; });
    var exp = '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    names.forEach(function (n) {
      document.cookie = n + exp; document.cookie = n + exp + '; domain=' + HOST; document.cookie = n + exp + '; domain=.' + HOST;
      document.cookie = n + exp + '; domain=.lingoshop.app';
    });
  }
  function grant() { store('granted'); load(); afterGrant.forEach(function (f) { f(); }); }
  function deny() {
    var was = read() === 'granted'; store('denied');
    window['ga-disable-' + ID] = true;
    if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'denied' });
    dropCookies();
    if (was) location.reload();                    // a clean page without the Google script
  }

  // ---- banner (same weight for both buttons; no pre-ticked choice; dismissible only by a choice)
  var css = '.dm-consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:1000;max-width:560px;margin:0 auto;background:var(--indigo,#100e34);color:var(--text,#e6e1ee);border:1px solid var(--hair,rgba(246,238,222,.14));border-radius:14px;padding:18px 18px 14px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:15px/1.5 Inter,system-ui,sans-serif}' +
    '.dm-consent h2{font:600 17px/1.3 Inter,system-ui,sans-serif;margin:0 0 6px;color:var(--ivory,#f6eede)}.dm-consent p{margin:0 0 12px}.dm-consent .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.dm-consent button{flex:1 1 120px;min-height:44px;border-radius:10px;border:1px solid var(--gold,#e3c58b);background:transparent;color:var(--ivory,#f6eede);font:600 15px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.dm-consent button:focus-visible{outline:2px solid var(--violet,#9d8cff);outline-offset:2px}.dm-consent a{color:var(--gold,#e3c58b)}.dm-consent .cur{font-size:13px;color:var(--muted,#aaa4c2);margin:10px 0 0}' +
    '.dm-settings{background:none;border:0;padding:0;color:inherit;font:inherit;text-decoration:underline;cursor:pointer}';
  var box = null;
  function show() {
    if (box) { box.querySelector('button').focus(); return; }
    if (!document.getElementById('dm-consent-css')) { var st = document.createElement('style'); st.id = 'dm-consent-css'; st.textContent = css; document.head.appendChild(st); }
    box = document.createElement('section'); box.className = 'dm-consent'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'dm-consent-h');
    var cur = read();
    box.innerHTML = '<h2 id="dm-consent-h"></h2><p></p><div class="row"><button type="button" data-c="granted"></button><button type="button" data-c="denied"></button></div>' +
      '<p class="cur"><a></a>' + (cur ? ' · <span></span>' : '') + '</p>';
    box.querySelector('h2').textContent = T.title; box.querySelector('p').textContent = T.text;
    var b = box.querySelectorAll('button'); b[0].textContent = T.accept; b[1].textContent = T.reject;
    var a = box.querySelector('.cur a'); a.textContent = T.more; a.href = T.privacy;
    if (cur) box.querySelector('.cur span').textContent = T.now + (cur === 'granted' ? T.on : T.off);
    box.addEventListener('click', function (e) {
      var c = e.target && e.target.getAttribute && e.target.getAttribute('data-c'); if (!c) return;
      box.parentNode.removeChild(box); box = null;
      if (c === 'granted') grant(); else deny();
    });
    document.body.appendChild(box);
  }
  function settingsLink() {
    var host = document.querySelector('footer .slate-bottom span') || document.querySelector('footer');
    if (!host || document.querySelector('.dm-settings')) return;
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'dm-settings'; btn.textContent = T.settings;
    btn.addEventListener('click', show);
    host.appendChild(document.createTextNode(' · ')); host.appendChild(btn);
  }

  // ---- events (only ever sent after consent; event() checks it every time)
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="apps.apple.com"]') : null;
    if (!a) return;
    var ct = null; try { ct = new URL(a.href).searchParams.get('ct'); } catch (x) {}
    event('app_store_click', { link_placement: (a.className || 'link').toString().slice(0, 40), page_language: tr ? 'tr' : 'en', campaign_token: ct || '(none)' });
  }, true);
  function watchFilm() {
    var v = document.querySelector('video.film-video'); if (!v) return;
    var played = false, startSent = false, marks = {}, P = { film: 'the-worlds-within-us', page_language: tr ? 'tr' : 'en' };
    function sendStart() { if (played && !startSent) startSent = event('film_start', P); }
    function sendMarks() {
      if (!startSent || !v.duration || !isFinite(v.duration)) return;
      var p = v.currentTime / v.duration * 100;
      [25, 50, 75].forEach(function (m) { if (p >= m && !marks[m]) marks[m] = event('film_' + m, P); });
    }
    v.addEventListener('play', function () { played = true; sendStart(); });
    v.addEventListener('timeupdate', function () { if (!v.paused) played = true; sendStart(); sendMarks(); });
    v.addEventListener('ended', function () { sendStart(); sendMarks(); event('film_complete', P); });
    afterGrant.push(function () { if (!v.paused || v.currentTime > 0) played = true; sendStart(); sendMarks(); });
  }

  function start() {
    settingsLink(); watchFilm();
    var c = read();
    if (c === 'granted') load(); else if (c === null) show();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})();
