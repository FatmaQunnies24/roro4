'use strict';
// Oud and shababa: eight notes of a maqam, plus short training phrases to repeat.

const Melody = (() => {
  // MIDI numbers; .5 = quarter tone (e.g. 63.5 = E half-flat).
  const MAQAMAT = {
    bayati: { name: 'بياتي', notes: [62, 63.5, 65, 67, 69, 70, 72, 74], desc: 'مقام شائع في الغناء الشعبي، فيه «مي نصف بيمول» بين ري وفا.' },
    rast: { name: 'راست', notes: [60, 62, 63.5, 65, 67, 69, 70.5, 72], desc: 'من أشهر المقامات العربية، فيه ربعا تون على مي وسي.' },
    hijaz: { name: 'حجاز', notes: [62, 63, 66, 67, 69, 70, 72, 74], desc: 'تميّزه المسافة الواسعة بين مي♭ وفا♯.' },
  };

  // Phrases are indexes into the maqam's eight notes (training material, not real songs).
  const PHRASES = {
    young: [
      { name: 'صعود ونزول', seq: [0, 1, 2, 1, 0] },
      { name: 'خطوات الدبكة', seq: [0, 1, 2, 3, 2, 1, 0] },
      { name: 'نداء قصير', seq: [4, 3, 2, 1, 0] },
    ],
    old: [
      { name: 'قفزة الخامسة', seq: [0, 2, 4, 3, 2, 1, 0, 4, 3, 1, 0] },
      { name: 'جواب المقام', seq: [0, 4, 7, 6, 5, 4, 2, 1, 0] },
      { name: 'تموّج', seq: [2, 1, 0, 2, 4, 3, 5, 4, 2, 1, 0, 1, 0] },
    ],
  };

  const els = {};
  let inst = 'oud';
  let session = null;
  let timers = [];
  let bus = null;

  const scale = () => MAQAMAT[els.maqam.value].notes.map((m) => m + (inst === 'oud' ? -12 : 12));
  const phrase = () => PHRASES[Store.s.level][+els.phrase.value] || PHRASES[Store.s.level][0];

  function say(msg, kind = '') {
    els.feedback.textContent = msg;
    els.feedback.className = 'feedback ' + kind;
  }

  function renderKeys() {
    const sc = scale();
    els.keys.replaceChildren(...sc.map((m, i) => h('button', {
      type: 'button', class: 'key', dataset: { i }, 'aria-label': noteName(m, false),
      onpointerdown: (e) => { e.preventDefault(); press(i); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(i); } },
    }, h('span', { class: 'key-name' }, noteName(m, false)), h('kbd', null, String(i + 1)))));
    els.desc.textContent = MAQAMAT[els.maqam.value].desc;
  }

  function renderPhrases() {
    els.phrase.replaceChildren(...PHRASES[Store.s.level].map((p, i) => h('option', { value: i }, `${p.name} (${ar(p.seq.length)} نغمات)`)));
    renderSeq();
  }

  function renderSeq() {
    const seq = phrase().seq;
    const sc = scale();
    els.seq.replaceChildren(...seq.map((n, k) => h('span', {
      class: 'dot' + (session && k < session.pos ? ' done' : '') + (session && k === session.pos ? ' cur' : ''),
    }, noteName(sc[n], false))));
  }

  function flashKey(i, cls = 'hit') {
    const k = els.keys.children[i];
    if (!k) return;
    k.classList.remove(cls);
    void k.offsetWidth;
    k.classList.add(cls);
  }

  function sound(i, t, dest) {
    const f = midiToHz(scale()[i]);
    Sound.instrument(inst, f, t, inst === 'shababa' ? 0.45 : 1, dest);
  }

  function showGuide() {
    $$('.key', els.keys).forEach((k) => k.classList.remove('next'));
    if (!session) return;
    if (isYoung() || session.hint) {
      const k = els.keys.children[session.seq[session.pos]];
      if (k) k.classList.add('next');
    }
  }

  function press(i) {
    Sound.ensure();
    sound(i);
    flashKey(i);
    if (!session) return;
    if (i === session.seq[session.pos]) {
      session.pos++;
      session.hint = false;
      if (session.pos >= session.seq.length) { done(); return; }
      say(`صحيح! ${ar(session.pos)} من ${ar(session.seq.length)}`, 'good');
    } else {
      session.mistakes++;
      session.hint = true;
      say('ليست هذه النغمة، جرّبي مرة أخرى', 'bad');
    }
    renderSeq();
    showGuide();
  }

  function listen() {
    reset();
    Sound.ensure();
    bus = Sound.bus();
    const seq = phrase().seq;
    const gap = isYoung() ? 0.55 : 0.4;
    const t0 = Sound.now() + 0.15;
    seq.forEach((n, k) => {
      const t = t0 + k * gap;
      sound(n, t, bus);
      timers.push(setTimeout(() => flashKey(n, 'demo'), (t - Sound.now()) * 1000));
    });
    timers.push(setTimeout(() => say('الآن دورك: اضغطي «اعزفي المقطع»'), (seq.length * gap + 0.3) * 1000));
    say('استمعي وراقبي الأزرار المضيئة');
  }

  function practice() {
    reset();
    session = { seq: phrase().seq, pos: 0, mistakes: 0, hint: false };
    els.result.replaceChildren();
    say(isYoung() ? 'اعزفي النغمة المضيئة' : 'اعزفي المقطع من الذاكرة. سيظهر الإرشاد إن أخطأتِ.');
    renderSeq();
    showGuide();
  }

  function done() {
    const s = session;
    session = null;
    showGuide();
    renderSeq();
    const stars = s.mistakes === 0 ? 3 : s.mistakes <= 2 ? 2 : 1;
    els.result.replaceChildren(
      h('div', { class: 'stars' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      h('p', null, s.mistakes ? `أخطاء: ${ar(s.mistakes)}` : 'بلا أي خطأ!'),
    );
    say('أكملتِ المقطع!', 'good');
    Progress.reward(`melody:${els.maqam.value}:${els.phrase.value}:${Store.s.level}`, stars, isYoung() ? 8 : 12);
    Progress.award('oud');
    if (stars === 3 && !isYoung()) Progress.markOldThree('oud');
    Bus.emit('done', 'melody', { stars });
  }

  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    if (bus) { try { bus.disconnect(); } catch (e) { /* ignore */ } bus = null; }
    session = null;
    showGuide();
    renderSeq();
  }

  function key(e) {
    if (e.repeat) return false;
    const m = /^Digit([1-8])$/.exec(e.code) || /^Numpad([1-8])$/.exec(e.code);
    if (m) { press(+m[1] - 1); return true; }
    return false;
  }

  function setInst(name) {
    inst = name;
    $$('[data-inst]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.inst === name)));
    reset();
    renderKeys();
  }

  function init() {
    els.maqam = $('#melMaqam');
    els.phrase = $('#melPhrase');
    els.keys = $('#melKeys');
    els.seq = $('#melSeq');
    els.desc = $('#melDesc');
    els.feedback = $('#melFeedback');
    els.result = $('#melResult');

    Object.entries(MAQAMAT).forEach(([id, m]) => els.maqam.append(h('option', { value: id }, m.name)));
    els.maqam.addEventListener('change', () => { reset(); renderKeys(); });
    els.phrase.addEventListener('change', () => { reset(); });
    $$('[data-inst]').forEach((b) => b.addEventListener('click', () => setInst(b.dataset.inst)));
    $('#melListen').addEventListener('click', listen);
    $('#melPlay').addEventListener('click', practice);
    $('#melStop').addEventListener('click', () => { reset(); say(''); });

    setInst('oud');
    renderPhrases();
    Bus.on('level', () => { reset(); renderPhrases(); els.result.replaceChildren(); say(''); });
  }

  // Accompaniment: maqsum loop under free playing.
  let beat = null;
  function startBeat() {
    stopBeat();
    Sound.ensure();
    const b = Sound.bus(0.55);
    const pat = (isYoung() ? Drum.RHYTHMS.maqsum.young : Drum.RHYTHMS.maqsum.old).split('');
    const step = 60 / (isYoung() ? 76 : 96) / 2;
    let next = Sound.now() + 0.1;
    let i = 0;
    const timer = setInterval(() => {
      while (next < Sound.now() + 0.3) {
        const c = pat[i % pat.length];
        if (c !== '.') Sound.drum(c, next, b, 0.6);
        next += step;
        i++;
      }
    }, 60);
    beat = { b, timer };
  }
  function stopBeat() {
    if (!beat) return;
    clearInterval(beat.timer);
    try { beat.b.disconnect(); } catch (e) { /* ignore */ }
    beat = null;
    const cb = $('#melBeat');
    if (cb) cb.checked = false;
  }
  function stop() { reset(); stopBeat(); }
  document.addEventListener('DOMContentLoaded', () => {
    const cb = $('#melBeat');
    if (cb) cb.addEventListener('change', () => (cb.checked ? startBeat() : stopBeat()));
  });

  return { init, key, stop };
})();
