'use strict';
// Wires the page together: views (#/view/tab), level switch, keyboard, stats, team notes.

const App = (() => {
  const MODULES = { drum: Drum, melody: Melody, ear: Ear, read: Read, voice: Voice, doc: Archive, organ: Organ };
  const VIEWS = ['home', 'play', 'songs', 'doc', 'organ', 'passport', 'about'];
  const tabOf = { play: 'drum', songs: 'read' };
  let view = 'home';

  function activeModule() {
    const key = tabOf[view] !== undefined ? tabOf[view] : view;
    return MODULES[key] || null;
  }

  function stopAll() {
    Object.values(MODULES).forEach((m) => { if (m.stop) m.stop(); });
    Speak.stop();
  }

  function showTab(v, id, focus = false) {
    const root = $(`#view-${v}`);
    if (!root || !$(`#panel-${id}`, root)) return;
    if (tabOf[v] !== id) stopAll();
    tabOf[v] = id;
    $$('[data-tab]', root).forEach((b) => {
      const on = b.dataset.tab === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    $$('.panel', root).forEach((p) => { p.hidden = p.id !== `panel-${id}`; });
    const hash = `#/${v}/${id}`;
    if (location.hash !== hash) history.replaceState(null, '', hash);
    const mod = activeModule();
    if (mod && mod.onShow) mod.onShow();
  }

  function go(route) {
    let [v, t] = String(route || '').replace(/^#\/?/, '').split('/');
    // Old links such as #organ or #drum
    if (['drum', 'melody', 'ear'].includes(v)) { t = v; v = 'play'; }
    if (['read', 'vocab', 'voice'].includes(v)) { t = v; v = 'songs'; }
    if (!VIEWS.includes(v)) v = 'home';
    stopAll();
    view = v;
    document.body.dataset.view = v;
    $$('.view').forEach((s) => { s.hidden = s.id !== `view-${v}`; });
    $$('.mainnav a').forEach((a) => {
      if (a.dataset.view === v) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const cur = $('.mainnav a[aria-current="page"]');
    if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (tabOf[v] !== undefined) showTab(v, t || tabOf[v]);
    else {
      const hash = `#/${v}`;
      if (location.hash !== hash) history.replaceState(null, '', hash);
      const mod = activeModule();
      if (mod && mod.onShow) mod.onShow();
    }
    window.scrollTo(0, 0);
  }

  function navigate(route) {
    const hash = `#/${route}`;
    if (location.hash === hash) go(hash);
    else location.hash = hash;
  }

  function applyLevelClass() {
    document.body.classList.toggle('lvl-young', Store.s.level === 'young');
    document.body.classList.toggle('lvl-old', Store.s.level === 'old');
    $$('[data-level]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === Store.s.level)));
  }

  function setLevel(level, silent = false) {
    if (Store.s.level === level) { applyLevelClass(); return; }
    stopAll();
    Store.s.level = level;
    Store.save();
    applyLevelClass();
    Bus.emit('level', level);
    if (!silent) toast(level === 'young' ? '🧒 مستوى الصغار: إرشاد دائم وسرعة أبطأ' : '🧑‍🎓 مستوى الكبار: تحدٍّ أصعب وإرشاد عند الخطأ فقط');
  }

  function renderHeader() {
    $('#pointsVal').textContent = ar(Store.s.points);
    $('#pointsRank').textContent = Progress.rank().name;
  }

  async function renderStats() {
    try {
      const songs = ar(await DB.count('archive'));
      const recs = ar(await DB.count('recordings'));
      $$('.statSongs').forEach((e) => { e.textContent = songs; });
      $$('.statRecs').forEach((e) => { e.textContent = recs; });
    } catch (e) { /* IndexedDB unavailable (e.g. private mode) */ }
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
    if ($('#welcome[open]')) return;
    const mod = activeModule();
    if (mod && mod.key && mod.key(e)) e.preventDefault();
  }

  function initTabs() {
    $$('.tabs').forEach((list) => {
      const v = list.closest('.view').id.replace('view-', '');
      const tabs = $$('[data-tab]', list);
      tabs.forEach((b, i) => {
        b.setAttribute('aria-controls', `panel-${b.dataset.tab}`);
        b.id = `tab-${b.dataset.tab}`;
        $(`#panel-${b.dataset.tab}`).setAttribute('aria-labelledby', b.id);
        b.addEventListener('click', () => showTab(v, b.dataset.tab));
        b.addEventListener('keydown', (e) => {
          let k = null;
          if (e.key === 'ArrowLeft') k = (i + 1) % tabs.length; // RTL: left = next
          if (e.key === 'ArrowRight') k = (i - 1 + tabs.length) % tabs.length;
          if (e.key === 'Home') k = 0;
          if (e.key === 'End') k = tabs.length - 1;
          if (k !== null) { e.preventDefault(); showTab(v, tabs[k].dataset.tab, true); }
        });
      });
    });
  }

  function initTeam() {
    let t = null;
    $$('[data-team]').forEach((ta) => {
      ta.value = Store.s.team[ta.dataset.team] || '';
      ta.addEventListener('input', () => {
        Store.s.team[ta.dataset.team] = ta.value;
        clearTimeout(t);
        t = setTimeout(() => { Store.save(); $('#teamSaved').textContent = 'حُفظ على هذا الجهاز ✔'; }, 500);
      });
    });
  }

  function init() {
    applyLevelClass();
    $$('[data-level]').forEach((b) => b.addEventListener('click', () => setLevel(b.dataset.level)));
    Drum.init();
    Melody.init();
    Ear.init();
    Read.init();
    Vocab.init();
    Voice.init();
    Archive.init();
    Organ.init();
    Passport.init();
    Home.init();
    initTabs();
    initTeam();

    // Any element with data-goto="view/tab" navigates.
    document.addEventListener('click', (e) => {
      const g = e.target.closest('[data-goto]');
      if (g) { e.preventDefault(); navigate(g.dataset.goto); return; }
      const sp = e.target.closest('[data-speak]');
      if (sp) {
        const src = $(sp.dataset.speak);
        if (!Speak.say(src ? src.textContent : '')) toast('القراءة الصوتية غير متاحة في هذا المتصفح.');
      }
    });
    window.addEventListener('hashchange', () => go(location.hash));
    document.addEventListener('keydown', onKey);
    Store.onChange(renderHeader);
    Bus.on('data', renderStats);
    renderHeader();
    renderStats();
    go(location.hash);
    Welcome.init();

    $('#resetProgress').addEventListener('click', () => {
      if (!confirm('مسح كل النقاط والشارات والتحديات من هذا الجهاز؟ (الأغاني والتسجيلات والأرشيف تبقى)')) return;
      stopAll();
      Store.resetProgress();
      toast('بدأتِ الرحلة من جديد');
    });

    if (!Speak.ok()) document.body.classList.add('no-speech');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
  return { go, navigate, setLevel };
})();
