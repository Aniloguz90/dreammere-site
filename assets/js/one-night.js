/* Dreammere, "One Night". The only script; every page is complete without it.
   1. The film (homepage hero): The Worlds Within Us plays muted on arrival when motion and the connection allow it,
      with sound, pause, replay and full-screen controls. Otherwise a still and a "Play the film" button.
   2. Scene clips (homepage, desktop): each scene's short muted clip plays once when it comes into view.
   3. Cosmic Card: press and hold to turn the card, as in the app, or reveal it with one press.
   4. "Stills only" (footer): a remembered preference that stops autoplay and scene clips. */
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var wide = window.matchMedia('(min-width: 1024px)');
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData;
  var slowNet = /(^|-)2g$|^3g$/.test(conn.effectiveType || '');
  var KEY = 'dm-stills';

  function stillsChosen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function clipsAllowed() { return wide.matches && !reduce.matches && !saveData && !stillsChosen(); }
  function afterLoad(fn, delay) {
    var go = function () { setTimeout(fn, delay || 0); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }

  var frames = [].slice.call(document.querySelectorAll('[data-film]'));
  var hero = document.querySelector('[data-film-hero]');
  if (frames.length || hero) doc.classList.add('has-motion');
  if (frames.length && wide.matches && !reduce.matches && !saveData) doc.classList.add('can-film');

  /* ---- 1. the film ---- */
  var film = null;
  if (hero) film = (function () {
    var v = hero.querySelector('.film-video');
    var stage = hero.querySelector('.film-stage');
    var ui = hero.querySelector('.film-ui');
    var big = hero.querySelector('.film-play');
    var bigLabel = big.querySelector('.fp-l');
    var bar = hero.querySelector('.film-progress i');
    var tog = ui.querySelector('.f-toggle'), snd = ui.querySelector('.f-sound'),
        full = ui.querySelector('.f-full');
    var playLabel = bigLabel.textContent, againLabel = big.dataset.again || playLabel;
    /* subtitles: ONE track at a time. The browser's own rendering is kept hidden (it follows each computer's system caption
       style, which no page can override); the page draws the chosen track's current line inside the film frame. EN, TR or off. */
    var cc = ui.querySelector('.f-cc'), CCKEY = 'dm-cc2';
    var subs = document.createElement('p'); subs.className = 'film-subs'; subs.setAttribute('aria-hidden', 'true'); stage.appendChild(subs);
    var tracks = [].slice.call(v.textTracks || []);
    var pageLang = (doc.lang || 'en').slice(0, 2);
    var order = [pageLang, pageLang === 'en' ? 'tr' : 'en', 'off'];
    var current = null;
    function ccChoice() { try { var c = localStorage.getItem(CCKEY); return order.indexOf(c) >= 0 ? c : pageLang; } catch (e) { return pageLang; } }
    function draw() {
      var q = current && current.activeCues && current.activeCues.length ? current.activeCues[current.activeCues.length - 1] : null;
      subs.textContent = q ? q.text : '';
      subs.classList.toggle('is-end', !!q && q.startTime >= 84);                    // end card: its own text is at the bottom
      subs.classList.toggle('is-app', !!q && q.startTime >= 42 && q.startTime < 61); // app scenes: left of the phone
    }
    function applyCc() {
      var c = ccChoice(); current = null;
      tracks.forEach(function (tt) {
        if (tt.language === c) { tt.mode = 'hidden'; current = tt; } else tt.mode = 'disabled';
      });
      var full = cc.dataset.lBase + ': ' + (c === 'off' ? cc.dataset.lOff : cc.dataset['l' + c.charAt(0).toUpperCase() + c.slice(1)]);
      cc.textContent = cc.dataset.lBase + ' · ' + (c === 'off' ? cc.dataset.lOff : c.toUpperCase());
      cc.setAttribute('aria-label', full);
      cc.setAttribute('aria-pressed', c === 'off' ? 'false' : 'true');
      draw();
    }
    cc.addEventListener('click', function () {
      var next = order[(order.indexOf(ccChoice()) + 1) % order.length];
      try { localStorage.setItem(CCKEY, next); } catch (e) {}
      applyCc();
    });
    tracks.forEach(function (tt) { tt.addEventListener('cuechange', function () { if (tt === current) draw(); }); });
    if (v.textTracks && v.textTracks.addEventListener) v.textTracks.addEventListener('change', function () {   // never let the browser show a second copy
      tracks.forEach(function (tt) { if (tt.mode === 'showing' && !v.webkitDisplayingFullscreen) tt.mode = (tt === current) ? 'hidden' : 'disabled'; });
    });
    [].forEach.call(v.querySelectorAll('track'), function (el) { el.removeAttribute('default'); el.addEventListener('load', applyCc); });
    v.addEventListener('webkitbeginfullscreen', function () { if (current) current.mode = 'showing'; subs.textContent = ''; });   // iPhone system player
    v.addEventListener('webkitendfullscreen', function () { applyCc(); });
    applyCc();
    var loaded = false, userPaused = false, autoPaused = false;

    v.removeAttribute('controls');
    v.muted = true; v.defaultMuted = true;
    ui.hidden = false;

    function rendition() {
      var vw = window.innerWidth, px = vw * (window.devicePixelRatio || 1);
      if (vw <= 700 || saveData || slowNet) return hero.getAttribute('data-src-540');
      if (vw >= 1024 && px >= 1300) return hero.getAttribute('data-src-1080');
      return hero.getAttribute('data-src-720');
    }
    function load() { if (loaded) return; loaded = true; v.preload = 'auto'; v.src = rendition(); }
    function labelToggle() { tog.textContent = (v.paused || v.ended) ? tog.dataset.lPlay : tog.dataset.lPause; }
    function play() {
      load();
      hero.classList.remove('is-ended');
      var p = v.play();
      if (p && p.catch) p.catch(function () { big.hidden = false; labelToggle(); });
    }
    function pauseAuto() { if (!v.paused) { autoPaused = true; v.pause(); } }

    v.addEventListener('playing', function () { hero.classList.add('has-played'); big.hidden = true; labelToggle(); });
    v.addEventListener('pause', labelToggle);
    v.addEventListener('ended', function () {
      hero.classList.add('is-ended'); hero.classList.remove('is-watching');
      bigLabel.textContent = againLabel; big.hidden = false; labelToggle();
      if (document.fullscreenElement === stage && document.exitFullscreen) document.exitFullscreen();
    });
    v.addEventListener('timeupdate', function () {
      if (v.duration) bar.style.transform = 'scaleX(' + (v.currentTime / v.duration) + ')';
    });

    big.addEventListener('click', function () {
      userPaused = false; bigLabel.textContent = playLabel;
      if (v.ended) v.currentTime = 0;
      play();
    });
    tog.addEventListener('click', function () {
      if (v.paused || v.ended) { userPaused = false; if (v.ended) v.currentTime = 0; play(); }
      else { userPaused = true; v.pause(); }
    });
    snd.addEventListener('click', function () {
      v.muted = !v.muted;
      snd.setAttribute('aria-pressed', v.muted ? 'false' : 'true');
      hero.classList.toggle('is-watching', !v.muted);
      if (!v.muted && (v.paused || v.ended)) { userPaused = false; if (v.ended) v.currentTime = 0; play(); }
    });
    full.addEventListener('click', function () {
      load();
      if (stage.requestFullscreen) {
        stage.requestFullscreen().then(function () { if (v.paused) { userPaused = false; play(); } }).catch(function () {});
      } else if (v.webkitEnterFullscreen) {           // iPhone: the system player
        play(); try { v.webkitEnterFullscreen(); } catch (e) {}
      }
    });
    document.addEventListener('fullscreenchange', function () {
      v.controls = document.fullscreenElement === stage;   // native controls while full screen
    });
    stage.addEventListener('click', function (e) {    // a tap on the picture pauses or resumes, once it has started
      if (e.target !== v || !hero.classList.contains('has-played') || document.fullscreenElement) return;
      tog.click();
    });

    if ('IntersectionObserver' in window) {           // never play to an empty room: pause when the hero leaves the screen
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) pauseAuto();
          else if (autoPaused && !userPaused && !v.ended) { autoPaused = false; play(); }
        });
      }, { threshold: 0.25 }).observe(stage);
    }
    reduce.addEventListener && reduce.addEventListener('change', function () { if (reduce.matches) { userPaused = true; v.pause(); } });

    var auto = !reduce.matches && !saveData && !slowNet && !stillsChosen();
    if (auto) afterLoad(play, 500);                  // the still and the words come first; the film follows
    else big.hidden = false;
    labelToggle();
    return { stop: function () { userPaused = true; v.pause(); } };
  })();

  /* ---- 2. scene clips ---- */
  var toggle = document.querySelector('.film-toggle');
  function useKeyFrame(fig) {
    var img = fig.querySelector('img');
    if (img && fig.dataset.key && img.getAttribute('srcset') !== fig.dataset.key) img.setAttribute('srcset', fig.dataset.key);
  }
  function stopClips() {
    frames.forEach(function (fig) {
      var v = fig.querySelector('video');
      if (v) { v.pause(); fig.classList.remove('is-playing'); }
      useKeyFrame(fig);
    });
  }
  function playClip(fig) {
    if (fig.dataset.played || !clipsAllowed()) return;
    fig.dataset.played = '1';
    var v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
    v.tabIndex = -1; v.disablePictureInPicture = true;
    v.src = fig.dataset.film;
    v.addEventListener('canplaythrough', function once() {
      v.removeEventListener('canplaythrough', once);
      if (!clipsAllowed()) return;
      var p = v.play();
      if (p && p.then) p.then(function () { fig.classList.add('is-playing'); }).catch(function () {});
      else fig.classList.add('is-playing');
    });
    fig.appendChild(v);
  }
  if (frames.length) {
    if (!clipsAllowed()) frames.forEach(useKeyFrame);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          afterLoad(function () { playClip(e.target); }, 900);
        });
      }, { threshold: 0.45 });
      frames.forEach(function (f) { io.observe(f); });
    }
    reduce.addEventListener && reduce.addEventListener('change', function () { if (reduce.matches) stopClips(); });
  }

  /* ---- 4. stills only ---- */
  if (toggle) {
    var sync = function () { toggle.setAttribute('aria-pressed', stillsChosen() ? 'true' : 'false'); };
    sync();
    toggle.addEventListener('click', function () {
      try { localStorage.setItem(KEY, stillsChosen() ? '0' : '1'); } catch (e) {}
      if (stillsChosen()) { stopClips(); if (film) film.stop(); }
      sync();
    });
  }

  /* ---- 3. press and hold, or one press ---- */
  [].forEach.call(document.querySelectorAll('.hold'), function (hold) {
    var btn = hold.querySelector('.hold-card');
    var now = hold.querySelector('.reveal-now');
    var alt = hold.querySelector('.hold-alt');
    var cap = hold.querySelector('.reveal-cap');
    var again = hold.querySelector('.again');
    var live = hold.querySelector('[aria-live]');
    var t = null, HOLD = reduce.matches ? 400 : 900;
    function reveal() {
      hold.classList.remove('is-pressing');
      hold.classList.add('is-revealed');
      btn.setAttribute('aria-label', hold.dataset.labelUp || '');
      if (alt) alt.hidden = true;
      if (cap) cap.hidden = false;
      if (live) live.textContent = hold.dataset.revealed || '';
    }
    function start(e) {
      if (hold.classList.contains('is-revealed') || t) return;
      if (e && e.type === 'pointerdown') { try { btn.setPointerCapture(e.pointerId); } catch (x) {} }
      hold.classList.add('is-pressing');
      t = setTimeout(function () { t = null; reveal(); }, HOLD);
    }
    function cancel() { if (t) { clearTimeout(t); t = null; } hold.classList.remove('is-pressing'); }
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', cancel);
    btn.addEventListener('pointercancel', cancel);
    btn.addEventListener('pointerleave', cancel);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    btn.addEventListener('keydown', function (e) {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(e); }
      else if (e.key === ' ' || e.key === 'Enter') e.preventDefault();
    });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') cancel(); });
    btn.addEventListener('click', function (e) { e.preventDefault(); });
    if (now) now.addEventListener('click', function () { reveal(); if (again) again.focus(); });
    if (again) again.addEventListener('click', function () {
      hold.classList.remove('is-revealed');
      btn.setAttribute('aria-label', hold.dataset.labelDown || '');
      if (alt) alt.hidden = false;
      if (cap) cap.hidden = true;
      if (live) live.textContent = '';
      btn.focus();
    });
  });
})();
