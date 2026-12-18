'use strict';
// Wires the page together: header, level switch, tabs, keyboard, stats, team notes.

const App = (() => {
  const MODULES = { drum: Drum, melody: Melody, ear: Ear, read: Read, voice: Voice, doc: Archive, organ: Organ };
  let activeTab = 'drum';

  function renderHeader() {
    $('#pointsVal').textContent = ar(Store.s.points);
    const r = Progress.rank();
    $('#rankName').textContent = r.name;
    const bar = $('#rankBar');
    const next = $('#rankNext');
    if (r.next) {
      const pct = ((Store.s.points - r.min) / (r.next[0] - r.min)) * 100;
      bar.style.width = `${Math.max(3, Math.min(100, pct))}%`;
      next.textContent = `${ar(r.next[0] - Store.s.points)} نقطة إلى «${r.next[1]}»`;
    } else {
      bar.style.width = '100%';
      next.textContent = 'وصلتِ إلى أعلى رتبة!';
    }
    $$('[data-level]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.level === Store.s.level)));
  }

  async function renderStats() {
    try {
      $('#statSongs').textContent = ar(await DB.count('archive'));
      $('#statRecs').textContent = ar(await DB.count('recordings'));
    } catch (e) { /* IndexedDB unavailable (e.g. private mode) */ }
  }

  function stopAll() {
    Object.values(MODULES).forEach((m) => { if (m.stop) m.stop(); });
  }

  function showTab(id, focus = false) {
    if (!$(`#panel-${id}`)) return;
    if (id !== activeTab) stopAll();
    activeTab = id;
    $$('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
      if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    $$('.panel').forEach((p) => { p.hidden = p.id !== `panel-${id}`; });
    if (history.replaceState) history.replaceState(null, '', `#${id}`);
  }

  function setLevel(level) {
    if (Store.s.level === level) return;
    stopAll();
    Store.s.level = level;
    Store.save();
    Bus.emit('level', level);
    toast(level === 'young' ? 'مستوى الصغار: إرشاد دائم وسرعة أبطأ' : 'مستوى الكبار: إيقاع كامل وإرشاد عند الخطأ فقط');
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e)) return;
    const mod = MODULES[activeTab];
    if (mod && mod.key && mod.key(e)) e.preventDefault();
  }

  function initTabs() {
    const tabs = $$('[data-tab]');
    tabs.forEach((b, i) => {
      b.setAttribute('aria-controls', `panel-${b.dataset.tab}`);
      b.id = `tab-${b.dataset.tab}`;
      $(`#panel-${b.dataset.tab}`).setAttribute('aria-labelledby', b.id);
      b.addEventListener('click', () => showTab(b.dataset.tab));
      b.addEventListener('keydown', (e) => {
        // RTL: ArrowLeft moves forward.
        let k = null;
        if (e.key === 'ArrowLeft') k = (i + 1) % tabs.length;
        if (e.key === 'ArrowRight') k = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') k = 0;
        if (e.key === 'End') k = tabs.length - 1;
        if (k !== null) { e.preventDefault(); showTab(tabs[k].dataset.tab, true); }
      });
    });
    $$('[data-goto]').forEach((b) => b.addEventListener('click', () => {
      showTab(b.dataset.goto);
      $('#learn').scrollIntoView({ behavior: 'smooth' });
    }));
    const fromHash = location.hash.slice(1);
    showTab(MODULES[fromHash] || fromHash === 'vocab' ? fromHash : 'drum');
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
    initTabs();
    initTeam();

    document.addEventListener('keydown', onKey);
    Store.onChange(renderHeader);
    Bus.on('data', renderStats);
    renderHeader();
    renderStats();

    $('#resetProgress').addEventListener('click', () => {
      if (!confirm('مسح كل النقاط والشارات والتحديات من هذا الجهاز؟ (الأغاني والتسجيلات والأرشيف تبقى)')) return;
      stopAll();
      Store.resetProgress();
      toast('بدأتِ الرحلة من جديد');
    });

    // Persistent storage reduces the chance the browser clears recordings.
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  document.addEventListener('DOMContentLoaded', init);
  return { showTab };
})();
