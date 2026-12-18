'use strict';
// Darbuka: listen to a rhythm, then play along; accuracy is measured against the beat.

const Drum = (() => {
  // D = dum, T = tak, . = rest. One character = one eighth note.
  const RHYTHMS = {
    maqsum: { name: 'المقسوم', desc: 'إيقاع شائع جدًا في الأغاني الشعبية والدبكة', young: 'D.T.', old: 'DT.TD.T.' },
    baladi: { name: 'البلدي', desc: 'قريب من المقسوم لكنه يبدأ بدُمّين متتاليتين', young: 'DD.T', old: 'DD.TD.T.' },
    malfuf: { name: 'الملفوف', desc: 'إيقاع خفيف سريع الدوران', young: 'D..T..T.', old: 'D..T..T.' },
  };

  const els = {};
  let session = null;
  let raf = 0;

  function pattern() {
    const r = RHYTHMS[els.sel.value];
    return (isYoung() ? r.young : r.old).split('');
  }

  function render() {
    stop();
    const r = RHYTHMS[els.sel.value];
    const p = pattern();
    els.desc.textContent = `${r.name}: ${r.desc}${isYoung() && r.young !== r.old ? ' (للصغار نسخة مبسّطة)' : ''}. (F = دُم ، J = تَك)`;
    els.grid.replaceChildren(...p.map((c, i) => h('div', {
      class: 'cell ' + (c === 'D' ? 'd' : c === 'T' ? 't' : 'r'), dataset: { i },
    }, h('b', null, c === 'D' ? 'F' : c === 'T' ? 'J' : '·'), h('small', null, c === 'D' ? 'دُم' : c === 'T' ? 'تَك' : ''))));
    els.result.replaceChildren();
  }

  function setBpmDefault() {
    els.bpm.value = isYoung() ? 70 : 92;
    els.bpmVal.textContent = ar(els.bpm.value);
  }

  function say(msg, kind = '') {
    els.feedback.textContent = msg;
    els.feedback.className = 'feedback ' + kind;
  }

  function setCursor(i) {
    $$('.cell', els.grid).forEach((c, k) => c.classList.toggle('on', k === i));
  }

  function showNext(e) {
    $$('.cell', els.grid).forEach((c) => c.classList.remove('next'));
    els.padDum.classList.toggle('next', !!e && e.type === 'D');
    els.padTak.classList.toggle('next', !!e && e.type === 'T');
    if (e) { const c = els.grid.children[e.i]; if (c) c.classList.add('next'); }
  }

  function flash(type) {
    const pad = type === 'D' ? els.padDum : els.padTak;
    pad.classList.remove('hit');
    void pad.offsetWidth; // restart the animation
    pad.classList.add('hit');
  }

  function start(mode) {
    stop();
    Sound.ensure();
    const p = pattern();
    const bpm = +els.bpm.value;
    const beat = 60 / bpm;
    const step = beat / 2;
    const young = isYoung();
    const bus = Sound.bus();
    const t0 = Sound.now() + 0.2;
    const countIn = mode === 'play' ? 4 : 0;
    const begin = t0 + countIn * beat;
    const cycles = mode === 'play' ? (p.length <= 4 ? 6 : 4) : 2;
    const expected = [];

    for (let b = 0; b < countIn; b++) Sound.click(t0 + b * beat, bus, b === 0);
    for (let c = 0; c < cycles; c++) {
      p.forEach((s, i) => {
        const n = c * p.length + i;
        const t = begin + n * step;
        if (s === 'D' || s === 'T') {
          if (mode === 'listen') Sound.drum(s, t, bus, 1);
          else {
            expected.push({ t, type: s, i, matched: false, missed: false });
            if (young) Sound.drum(s, t, bus, 0.22); // soft guide track for the young
          }
        }
        if (mode === 'play' && n % 2 === 0) Sound.click(t, bus, i === 0);
      });
    }

    session = {
      mode, p, beat, step, begin, bus, expected, young,
      end: begin + cycles * p.length * step,
      tol: young ? 0.16 : 0.09,
      good: 0, wrong: 0, extra: 0, hintUntil: 0,
    };
    els.result.replaceChildren();
    say(mode === 'play' ? 'استعدّي... اضربي مع الإيقاع' : 'استمعي جيدًا للإيقاع');
    loop();
  }

  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      const s = session;
      if (!s) return;
      const now = Sound.now();
      if (now < s.begin) {
        els.count.textContent = s.mode === 'play' ? ar(Math.ceil((s.begin - now) / s.beat)) : '';
        setCursor(-1);
      } else {
        els.count.textContent = '';
        setCursor(Math.floor((now - s.begin) / s.step) % s.p.length);
        s.expected.forEach((e) => {
          if (!e.matched && !e.missed && now > e.t + s.tol) {
            e.missed = true;
            s.hintUntil = now + 2;
          }
        });
      }
      if (s.mode === 'play') {
        const next = s.expected.find((e) => !e.matched && !e.missed);
        showNext(next && (s.young || now < s.hintUntil) ? next : null);
      }
      if (now >= s.end + 0.3) { finish(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function hit(type) {
    const t = Sound.now();
    Sound.drum(type, t);
    flash(type);
    const s = session;
    if (!s || s.mode !== 'play' || t < s.begin - s.tol) return;

    let best = null;
    let bestD = Infinity;
    for (const e of s.expected) {
      if (e.matched) continue;
      const d = Math.abs(e.t - t);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (!best || bestD > s.tol) {
      s.extra++;
      s.hintUntil = t + 2;
      say('خارج الإيقاع، انتظري الضربة التالية', 'bad');
      return;
    }
    best.matched = true;
    if (best.type !== type) {
      s.wrong++;
      s.hintUntil = t + 2;
      say(best.type === 'D' ? 'هنا دُم (F)' : 'هنا تَك (J)', 'bad');
      return;
    }
    s.good++;
    const d = t - best.t;
    if (Math.abs(d) < s.tol / 2) say('ممتاز!', 'good');
    else say(d < 0 ? 'مبكرة قليلًا' : 'متأخرة قليلًا', 'ok');
  }

  function finish() {
    const s = session;
    cleanup();
    if (!s) return;
    if (s.mode !== 'play') { say('الآن دورك: اضغطي «العبي مع الإيقاع»'); return; }

    const n = s.expected.length;
    const acc = Math.max(0, Math.min(1, (s.good - 0.5 * s.extra) / n));
    const stars = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : acc >= 0.4 ? 1 : 0;
    const parts = [`الدقة ${ar(Math.round(acc * 100))}٪ — صحيحة ${ar(s.good)} من ${ar(n)}`];
    if (s.wrong) parts.push(`مقلوبة ${ar(s.wrong)}`);
    if (s.extra) parts.push(`زائدة ${ar(s.extra)}`);
    els.result.replaceChildren(
      h('div', { class: 'stars', 'aria-label': `${stars} نجوم` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      h('p', null, parts.join('، ')),
    );

    Progress.reward(`drum:${els.sel.value}:${Store.s.level}`, stars, s.young ? 10 : 15);
    Bus.emit('done', 'drum', { stars });
    if (stars > 0) Progress.award('drum');
    if (stars === 3) {
      Progress.award('stars3');
      if (!s.young) Progress.markOldThree('drum');
    }
    if (stars === 3) say('رائع! إيقاع متقن', 'good');
    else if (stars) say('أحسنتِ! أعيدي المحاولة لتجمعي نجومًا أكثر', 'good');
    else say('لا بأس، استمعي مرة أخرى ثم حاولي', 'bad');
  }

  function cleanup() {
    cancelAnimationFrame(raf);
    if (session) { try { session.bus.disconnect(); } catch (e) { /* already gone */ } }
    session = null;
    setCursor(-1);
    showNext(null);
    els.count.textContent = '';
  }

  function stop() {
    if (session) say('');
    cleanup();
  }

  function key(e) {
    if (e.repeat) return false;
    if (e.code === 'KeyF' || e.key === 'ب' || e.key === 'f' || e.key === 'F') { hit('D'); return true; }
    if (e.code === 'KeyJ' || e.key === 'ت' || e.key === 'j' || e.key === 'J') { hit('T'); return true; }
    return false;
  }

  function init() {
    els.sel = $('#drumRhythm');
    els.bpm = $('#drumBpm');
    els.bpmVal = $('#drumBpmVal');
    els.desc = $('#drumDesc');
    els.grid = $('#drumGrid');
    els.count = $('#drumCount');
    els.padDum = $('#padDum');
    els.padTak = $('#padTak');
    els.feedback = $('#drumFeedback');
    els.result = $('#drumResult');

    Object.entries(RHYTHMS).forEach(([id, r]) => els.sel.append(h('option', { value: id }, r.name)));
    els.sel.addEventListener('change', render);
    els.bpm.addEventListener('input', () => { els.bpmVal.textContent = ar(els.bpm.value); });
    els.padDum.addEventListener('pointerdown', (e) => { e.preventDefault(); hit('D'); });
    els.padTak.addEventListener('pointerdown', (e) => { e.preventDefault(); hit('T'); });
    // Keyboard activation of a focused pad (Enter/Space)
    els.padDum.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit('D'); } });
    els.padTak.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit('T'); } });
    $('#drumListen').addEventListener('click', () => start('listen'));
    $('#drumPlay').addEventListener('click', () => start('play'));
    $('#drumStop').addEventListener('click', stop);

    setBpmDefault();
    render();
    Bus.on('level', () => { setBpmDefault(); render(); });
  }

  return { init, key, stop, RHYTHMS };
})();
