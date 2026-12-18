'use strict';
// Bethlehem organ: eight pipes, four challenges, timeline, and the pipe-length experiment.

const Organ = (() => {
  // D3..D4 (natural notes). Pipe 1 is the longest.
  const PIPES = [50, 52, 53, 55, 57, 59, 60, 62];
  const SPEED_OF_SOUND = 343; // m/s
  const TUNE_TARGET = 220;    // A3

  const CHALLENGES = [
    { id: 'all', title: 'اسمعي الأنابيب كلها', help: 'اعزفي على الأنابيب الثمانية كلها، كل أنبوب مرة على الأقل.' },
    { id: 'scale', title: 'السلّم الصاعد', help: 'اعزفي الأنابيب بالترتيب من ١ إلى ٨، من الأطول إلى الأقصر، دون خطأ.' },
    { id: 'echo', title: 'ردّدي اللحن', help: 'استمعي إلى لحن الأرغن ثم أعيديه بالترتيب.' },
    { id: 'tune', title: 'الباحث الصغير', help: 'في تجربة «كلما قصر الأنبوب علا الصوت»: اضبطي طول الأنبوب ليعطي نغمة «لا ٣» (٢٢٠ هرتز) ثم اضغطي «اسمعي الأنبوب».' },
  ];

  // Centuries derived from the story text; verify with the museum before citing.
  const TIMELINE = [
    { c: 11, title: 'وُلد في فرنسا', text: 'صُنع الأرغن في فرنسا في القرن الحادي عشر، وعُزف به نحو قرن في كنيسة من الطراز الروماني.' },
    { c: 12, title: 'رحلة إلى بيت لحم', text: 'حمله الصليبيون إلى الأراضي المقدسة، فصدح في هيكل كنيسة المهد قرنًا آخر، وكان أحدث آلة موسيقية في طقوس ذلك الزمن.' },
    { c: 13, title: 'فُكّك ودُفن', text: 'خوفًا من غزو، فُكّك الأرغن لحمايته، ودُفنت أنابيبه النحاسية في أرض الدير الفرنسيسكاني المجاور للكنيسة.' },
    { c: 20, title: 'عثروا عليه بالصدفة', text: 'أثناء بناء نُزل للحجاج قرب الكنيسة ظهرت الأنابيب مع أجراس قديمة، ونُقلت إلى القدس. بقي نحو ٢٢٢ أنبوبًا، وظل أمرها منسيًّا عقودًا.' },
    { c: 21, title: 'عاد صوته', text: 'درس الباحث ديفيد كاتالونيا وفريقه الأنابيب واحدًا واحدًا، وفي ٩ أيلول ٢٠٢٥ عُزف عليها في دير المخلّص بالقدس. سيُعرض الأرغن في متحف تيرا سانتا.' },
  ];

  const els = {};
  let active = null;   // current challenge id
  let state = {};      // per-challenge progress
  let echoBus = null;
  let echoTimers = [];

  const lengthFor = (f) => SPEED_OF_SOUND / (2 * f); // open pipe, metres

  function say(msg, kind = '') {
    els.chFeedback.textContent = msg;
    els.chFeedback.className = 'feedback ' + kind;
  }

  // --- Pipes -------------------------------------------------------------
  function renderPipes() {
    const f0 = midiToHz(PIPES[0]);
    els.pipes.replaceChildren(...PIPES.map((m, i) => {
      const pct = (f0 / midiToHz(m)) * 100;
      return h('button', {
        type: 'button', class: 'pipe', dataset: { i }, 'aria-label': `أنبوب ${i + 1}: ${noteName(m)}`,
        onpointerdown: (e) => { e.preventDefault(); play(i); },
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); play(i); } },
      }, h('span', { class: 'pipe-body', style: `height:${pct.toFixed(1)}%` }, h('span', { class: 'mouth' })), h('kbd', null, String(i + 1)));
    }));
  }

  function flash(i, cls = 'hit') {
    const p = els.pipes.children[i];
    if (!p) return;
    p.classList.remove(cls);
    void p.offsetWidth;
    p.classList.add(cls);
  }

  function play(i) {
    Sound.ensure();
    const m = PIPES[i];
    const f = midiToHz(m);
    Sound.organ(f, Sound.now(), 0.9);
    flash(i);
    els.note.textContent = `أنبوب ${ar(i + 1)}: ${noteName(m)} · ${ar(Math.round(f))} هرتز · طوله نحو ${ar(Math.round(lengthFor(f) * 100))} سم`;

    // Challenge "all" counts at any time.
    if (!Store.s.seenPipes.includes(i)) {
      Store.s.seenPipes.push(i);
      Store.save();
      if (active === 'all') say(`سمعتِ ${ar(Store.s.seenPipes.length)} من ٨ أنابيب`);
      if (Store.s.seenPipes.length >= PIPES.length) complete('all');
    }
    if (active === 'scale') checkScale(i);
    if (active === 'echo') checkEcho(i);
  }

  // --- Challenges --------------------------------------------------------
  function complete(id) {
    if (Store.s.organ[id]) return;
    Store.s.organ[id] = true;
    Store.save();
    const ch = CHALLENGES.find((c) => c.id === id);
    toast(`🏆 أنجزتِ تحدّي «${ch.title}»`, 'gold');
    Progress.addPoints(15);
    if (active === id) { active = null; say(`أحسنتِ! أنجزتِ «${ch.title}».`, 'good'); }
    if (CHALLENGES.every((c) => Store.s.organ[c.id])) Progress.award('organ');
    renderChallenges();
  }

  function checkScale(i) {
    const s = state.scale;
    if (i === s.pos) {
      s.pos++;
      if (s.pos >= PIPES.length) { complete('scale'); return; }
      say(`${ar(s.pos)} من ٨ — التالي: أنبوب ${ar(s.pos + 1)}`, 'good');
    } else {
      s.pos = i === 0 ? 1 : 0;
      say('انكسر السلّم! ابدئي من الأنبوب ١', 'bad');
    }
  }

  function playEcho() {
    echoTimers.forEach(clearTimeout);
    echoTimers = [];
    if (echoBus) { try { echoBus.disconnect(); } catch (e) { /* ignore */ } }
    echoBus = Sound.bus();
    const s = state.echo;
    s.pos = 0;
    s.listening = true;
    const gap = 0.7;
    const t0 = Sound.now() + 0.2;
    s.seq.forEach((p, k) => {
      const t = t0 + k * gap;
      Sound.organ(midiToHz(PIPES[p]), t, 0.55, echoBus);
      echoTimers.push(setTimeout(() => flash(p, 'demo'), (t - Sound.now()) * 1000));
    });
    echoTimers.push(setTimeout(() => { s.listening = false; say('دورك: أعيدي اللحن'); }, (s.seq.length * gap + 0.2) * 1000));
    say('استمعي...');
  }

  function checkEcho(i) {
    const s = state.echo;
    if (s.listening) return;
    if (i === s.seq[s.pos]) {
      s.pos++;
      if (s.pos >= s.seq.length) { complete('echo'); return; }
      say(`${ar(s.pos)} من ${ar(s.seq.length)}`, 'good');
    } else {
      say('ليس هذا الأنبوب. استمعي مرة أخرى...', 'bad');
      s.listening = true; // ignore presses until the phrase replays
      echoTimers.push(setTimeout(playEcho, 900));
    }
  }

  function startChallenge(id) {
    stop();
    active = id;
    const ch = CHALLENGES.find((c) => c.id === id);
    els.chHelp.textContent = `${ch.title}: ${ch.help}`;
    if (id === 'all') say(`سمعتِ ${ar(Store.s.seenPipes.length)} من ٨ أنابيب`);
    if (id === 'scale') { state.scale = { pos: 0 }; say('ابدئي بالأنبوب ١ (الأطول)'); }
    if (id === 'echo') {
      const len = isYoung() ? 4 : 6;
      const seq = [];
      while (seq.length < len) {
        const p = Math.floor(Math.random() * PIPES.length);
        if (p !== seq[seq.length - 1]) seq.push(p);
      }
      state.echo = { seq, pos: 0 };
      playEcho();
    }
    if (id === 'tune') {
      say(`الهدف: لا ٣ (٢٢٠ هرتز)، بهامش ${ar(tuneTolerance())} هرتز`);
      els.pipeLen.focus();
    }
    renderChallenges();
  }

  const tuneTolerance = () => (isYoung() ? 6 : 2);

  function renderChallenges() {
    const done = CHALLENGES.filter((c) => Store.s.organ[c.id]).length;
    els.chCount.textContent = `أنجزتِ ${ar(done)} من ٤ تحديات`;
    els.chList.replaceChildren(...CHALLENGES.map((c, k) => h('button', {
      type: 'button',
      class: 'ch' + (Store.s.organ[c.id] ? ' done' : '') + (active === c.id ? ' active' : ''),
      onclick: () => startChallenge(c.id),
    }, h('span', { class: 'ch-n' }, Store.s.organ[c.id] ? '✔' : ar(k + 1)), c.title)));
  }

  // --- Timeline ----------------------------------------------------------
  function showStop(k) {
    const st = TIMELINE[k];
    els.century.textContent = ar(st.c);
    $$('.tl-stop', els.track).forEach((b, i) => {
      b.classList.toggle('active', i === k);
      b.setAttribute('aria-selected', String(i === k));
    });
    els.card.replaceChildren(h('h3', null, st.title), h('p', null, st.text));
  }

  function renderTimeline() {
    els.track.replaceChildren(...TIMELINE.map((st, k) => h('button', {
      type: 'button', role: 'tab', class: 'tl-stop', onclick: () => showStop(k),
    }, h('span', { class: 'tl-c' }, ar(st.c)), h('span', { class: 'tl-t' }, st.title))));
    showStop(0);
  }

  // --- Pipe-length experiment ---------------------------------------------
  function pipeFreq() { return SPEED_OF_SOUND / (2 * (+els.pipeLen.value / 100)); }

  function updatePipe() {
    const L = +els.pipeLen.value;
    const f = pipeFreq();
    const m = Math.round(hzToMidi(f));
    els.pipeLenVal.textContent = `${ar(L)} سم`;
    els.pipeRead.textContent = `${noteName(m)} ${ar(Math.round(f))} هرتز`;
    els.pipeDemo.style.height = `${(L / 240) * 100}%`;
  }

  function playPipe() {
    Sound.ensure();
    const f = pipeFreq();
    Sound.organ(f, Sound.now(), 1);
    if (active === 'tune') {
      const diff = f - TUNE_TARGET;
      if (Math.abs(diff) <= tuneTolerance()) complete('tune');
      else say(diff > 0 ? 'النغمة أعلى من المطلوب: أطيلي الأنبوب' : 'النغمة أخفض من المطلوب: قصّري الأنبوب', 'bad');
    }
  }

  function key(e) {
    if (e.repeat) return false;
    const m = /^Digit([1-8])$/.exec(e.code) || /^Numpad([1-8])$/.exec(e.code);
    if (m) { play(+m[1] - 1); return true; }
    return false;
  }

  function stop() {
    echoTimers.forEach(clearTimeout);
    echoTimers = [];
    if (echoBus) { try { echoBus.disconnect(); } catch (e) { /* ignore */ } echoBus = null; }
  }

  function init() {
    Object.assign(els, {
      pipes: $('#organPipes'), note: $('#organNote'), chCount: $('#chCount'), chHelp: $('#chHelp'),
      chList: $('#chList'), chFeedback: $('#chFeedback'), century: $('#tlCentury'), track: $('#tlTrack'),
      card: $('#tlCard'), pipeLen: $('#pipeLen'), pipeLenVal: $('#pipeLenVal'), pipeRead: $('#pipeRead'),
      pipeDemo: $('#pipeDemo'),
    });
    renderPipes();
    renderChallenges();
    renderTimeline();
    els.pipeLen.addEventListener('input', updatePipe);
    $('#pipePlay').addEventListener('click', playPipe);
    updatePipe();
    Store.onChange(() => { if (!Object.keys(Store.s.organ).length) renderChallenges(); });
  }

  return { init, key, stop };
})();
