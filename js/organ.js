'use strict';
// Bethlehem organ: a playable organ with bellows, a five-station journey that follows
// the real story (dig, restore, pump, concert, measure), timeline, map, physics lab and quiz.

const Organ = (() => {
  // D3..D4 (natural notes). Pipe 1 is the longest. Teaching tuning, not the original pipes.
  const PIPES = [50, 52, 53, 55, 57, 59, 60, 62];
  const V = 343; // speed of sound, m/s
  const DIG_BUDGET = 24;

  const tuneTarget = () => (isYoung() ? { name: 'لا ٣', f: 220, tol: 8 } : { name: 'دو ٤', f: 262, tol: 3 });

  const STEPS = [
    {
      id: 'dig', icon: '⛏️', title: 'اكتشفي',
      story: 'أثناء بناء نُزل للحجاج قرب الكنيسة ظهرت الأنابيب مع أجراس قديمة.',
      help: () => (isYoung()
        ? 'احفري في أرض الدير: المسي المربعات حتى تجدي الأنابيب الثمانية. قد تجدين جرسًا قديمًا أيضًا!'
        : `احفري بحكمة: معك ${ar(DIG_BUDGET)} ضربة معول فقط. الرقم في التراب يخبرك كم أنبوبًا مدفونًا في المربعات الملاصقة.`),
    },
    {
      id: 'restore', icon: '🔧', title: 'رمّمي',
      story: 'درس الباحث ديفيد كاتالونيا وفريقه الأنابيب واحدًا واحدًا.',
      help: () => (isYoung()
        ? 'رتّبي الأنابيب من الأطول (يسار) إلى الأقصر (يمين). المسي أنبوبين لتبدّلي مكانهما.'
        : 'الأنابيب في صناديق متشابهة! استمعي إلى كل صندوق ورتّبيها من الأغلظ (يسار) إلى الأحدّ (يمين). المسي صندوقين لتبدّلي مكانهما.'),
    },
    {
      id: 'bellows', icon: '💨', title: 'انفخي',
      story: 'لم تكن في العصور الوسطى كهرباء، فكان الهواء يُدفع إلى الأرغن بمنافيخ يحرّكها أشخاص.',
      help: () => 'أطفئي «زميلك ينفخ عنك»، ثم اعزفي الأنابيب من ١ إلى ٨ بالترتيب دون أن ينفد الهواء. انفخي بالزر أو بمسطرة المسافة.',
    },
    {
      id: 'echo', icon: '🎼', title: 'اعزفي',
      story: 'في ٩ أيلول ٢٠٢٥ عُزف على الأنابيب في دير المخلّص بالقدس.',
      help: () => 'الحفل بدأ! استمعي إلى اللحن ثم أعيديه على الأنابيب.',
    },
    {
      id: 'tune', icon: '📏', title: 'احسبي',
      story: 'حسب الباحث نغمة كل أنبوب أصلي اعتمادًا على قياساته ونصوص العصر الوسيط.',
      help: () => `في «مختبر الأنابيب» بالأسفل: اضبطي طول الأنبوب ليعطي نغمة ${tuneTarget().name} (${ar(tuneTarget().f)} هرتز)، ثم اضغطي «اسمعي الأنبوب».`,
    },
  ];

  // Centuries are derived from the story text; verify with the museum before citing.
  const TIMELINE = [
    { c: 11, scene: 'france', title: 'وُلد في فرنسا', text: 'صُنع الأرغن في فرنسا في القرن الحادي عشر، وعُزف به نحو قرن في كنيسة من الطراز الروماني.' },
    { c: 12, scene: 'journey', title: 'رحلة إلى بيت لحم', text: 'حمله الصليبيون إلى الأراضي المقدسة، فصدح في هيكل كنيسة المهد قرنًا آخر، وكان أحدث آلة موسيقية في طقوس ذلك الزمن.' },
    { c: 13, scene: 'buried', title: 'فُكّك ودُفن', text: 'خوفًا من غزو، فُكّك الأرغن لحمايته، ودُفنت أنابيبه النحاسية في أرض الدير الفرنسيسكاني المجاور للكنيسة.' },
    { c: 20, scene: 'found', title: 'عثروا عليه بالصدفة', text: 'أثناء بناء نُزل للحجاج قرب الكنيسة ظهرت الأنابيب مع أجراس قديمة، ونُقلت إلى القدس. بقي نحو ٢٢٢ أنبوبًا، وظل أمرها منسيًّا عقودًا.' },
    { c: 21, scene: 'concert', title: 'عاد صوته', text: 'درس الباحث ديفيد كاتالونيا وفريقه الأنابيب واحدًا واحدًا، وفي ٩ أيلول ٢٠٢٥ عُزف عليها في دير المخلّص بالقدس. سيُعرض الأرغن في متحف تيرا سانتا.' },
  ];

  // Simple illustrations (decorative).
  const PIPE_ROW = (x, y, n, h0) => Array.from({ length: n }, (_, k) => {
    const hh = h0 - k * (h0 / (n + 2));
    return `<rect x="${x + k * 9}" y="${y - hh}" width="6" height="${hh}" rx="3" fill="url(#brass)"/>`;
  }).join('');
  const DEFS = '<defs><linearGradient id="brass" x1="0" x2="1"><stop offset="0" stop-color="#7a5222"/><stop offset=".45" stop-color="#fbe2a8"/><stop offset="1" stop-color="#8a5d24"/></linearGradient></defs>';
  const SCENES = {
    france: `${DEFS}<rect width="200" height="120" fill="#e8f0f7"/><rect y="98" width="200" height="22" fill="#9bb67a"/>
      <rect x="50" y="45" width="100" height="55" fill="#e9dcc0" stroke="#8a7350"/><polygon points="45,47 100,20 155,47" fill="#a3201f"/>
      <rect x="128" y="18" width="20" height="40" fill="#e9dcc0" stroke="#8a7350"/><polygon points="126,20 138,4 150,20" fill="#a3201f"/>
      <path d="M88 100 v-22 a12 12 0 0 1 24 0 v22z" fill="#5b3b1d"/>${PIPE_ROW(60, 92, 3, 30)}${PIPE_ROW(118, 92, 3, 30)}`,
    journey: `<rect width="200" height="120" fill="#cfe6f3"/><path d="M0 80 Q25 72 50 80 T100 80 T150 80 T200 80 V120 H0z" fill="#3c7ea8"/>
      <path d="M0 92 Q25 86 50 92 T100 92 T150 92 T200 92 V120 H0z" fill="#2c6a90"/>
      <path d="M70 78 h60 l-10 14 h-40z" fill="#6b4a24"/><rect x="98" y="38" width="3" height="40" fill="#5b3b1d"/>
      <path d="M101 40 q22 14 0 34z" fill="#fff8e6" stroke="#c9b68e"/><path d="M98 42 q-18 12 0 28z" fill="#fff8e6" stroke="#c9b68e"/>
      <circle cx="170" cy="25" r="10" fill="#f5c542"/>`,
    buried: `${DEFS}<rect width="200" height="120" fill="#dfeef6"/><rect y="40" width="200" height="80" fill="#8b6a46"/>
      <rect y="40" width="200" height="8" fill="#6f8f4e"/><rect y="70" width="200" height="50" fill="#74563a"/>
      <g transform="rotate(-90 100 95)">${PIPE_ROW(75, 120, 6, 50)}</g>
      <rect x="150" y="10" width="4" height="40" fill="#6b4a24" transform="rotate(20 152 30)"/><path d="M158 44 l12 6 l-8 10 l-12 -6z" fill="#9aa3ab"/>`,
    found: `${DEFS}<rect width="200" height="120" fill="#e3f0f8"/><rect y="88" width="200" height="32" fill="#8b6a46"/>
      <rect x="20" y="40" width="60" height="48" fill="#e9dcc0" stroke="#8a7350"/><rect x="30" y="52" width="12" height="12" fill="#9cc2db"/><rect x="56" y="52" width="12" height="12" fill="#9cc2db"/>
      <rect x="120" y="10" width="4" height="78" fill="#d39b2a"/><rect x="100" y="10" width="70" height="4" fill="#d39b2a"/><line x1="160" y1="14" x2="160" y2="50" stroke="#555"/>
      ${PIPE_ROW(135, 100, 4, 26)}<path d="M100 98 a10 10 0 0 1 20 0 v4 h-20z" fill="#b8862b"/><circle cx="110" cy="104" r="2" fill="#6b4a24"/>`,
    concert: `${DEFS}<rect width="200" height="120" fill="#2d2116"/><path d="M40 120 V40 a60 50 0 0 1 120 0 V120z" fill="#3e2c1b"/>
      ${PIPE_ROW(62, 100, 8, 60)}<rect x="55" y="100" width="90" height="12" fill="#6b4a24"/>
      <text x="30" y="40" font-size="18" fill="#ffd98a">♪</text><text x="160" y="30" font-size="22" fill="#ffd98a">♫</text><text x="150" y="70" font-size="16" fill="#ffd98a">♪</text>`,
  };

  const QUESTIONS = [
    { q: 'أين صُنع الأرغن؟', a: ['في فرنسا', 'في بيت لحم', 'في القدس', 'في روما'], young: true },
    { q: 'في أي قرن صُنع الأرغن؟', a: ['القرن الحادي عشر', 'القرن الخامس عشر', 'القرن التاسع عشر', 'القرن الثامن'], young: true },
    { q: 'لماذا فُكّك الأرغن ودُفنت أنابيبه؟', a: ['لحمايته خوفًا من غزو', 'لأنه انكسر', 'لأنهم صنعوا أرغنًا أحدث', 'لأنه صار قديمًا'], young: true },
    { q: 'أين دُفنت الأنابيب؟', a: ['في أرض الدير الفرنسيسكاني المجاور للكنيسة', 'في البحر', 'في صحراء النقب', 'تحت سور القدس'] },
    { q: 'ماذا وُجد مع الأنابيب حين ظهرت؟', a: ['أجراس قديمة', 'سيوف', 'كتب', 'نقود ذهبية'], young: true },
    { q: 'كم أنبوبًا بقي تقريبًا؟', a: ['نحو ٢٢٢', 'نحو ١٢', 'نحو ٥٠٠٠', 'أنبوب واحد'] },
    { q: 'متى عُزف على الأنابيب من جديد؟', a: ['٩ أيلول ٢٠٢٥', '١ كانون الثاني ٢٠٠٠', '٢٥ كانون الأول ١٩٠٠', 'لم يُعزف عليها بعد'] },
    { q: 'من الباحث الذي درس الأنابيب؟', a: ['ديفيد كاتالونيا', 'إسحاق نيوتن', 'ابن سينا', 'موتسارت'] },
    { q: 'إذا قصّرنا الأنبوب، ماذا يحدث لنغمته؟', a: ['تعلو وتصير أحدّ', 'تنخفض وتصير أغلظ', 'لا تتغير', 'يختفي الصوت'], young: true },
    { q: 'أين سيُعرض الأرغن؟', a: ['متحف تيرا سانتا', 'متحف اللوفر', 'المتحف البريطاني', 'لن يُعرض'] },
    { q: 'كيف كان الهواء يصل إلى الأرغن في العصور الوسطى؟', a: ['بمنافيخ يحرّكها أشخاص', 'بمروحة كهربائية', 'بالريح وحدها', 'بالبخار'], young: true },
    { q: 'بماذا يشبه أنبوب الأرغن من آلاتنا الشعبية؟', a: ['الشبابة', 'الدربكة', 'الدفّ', 'العود'], young: true },
  ];

  const els = {};
  let active = null;
  let state = {};
  let echoBus = null;
  let echoTimers = [];
  let drone = null;
  let raf = 0;
  let phase = 0;
  const air = { v: 100, auto: true };

  const airCost = () => (isYoung() ? 6 : 14);
  const airLeak = () => (isYoung() ? 1.5 : 4);
  const pumpAmt = () => (isYoung() ? 25 : 16);
  const lengthCm = (f) => Math.round((V / (2 * f)) * 100);

  function say(msg, kind = '') {
    els.stageFb.textContent = msg;
    els.stageFb.className = 'feedback ' + kind;
  }

  // --- Instrument --------------------------------------------------------
  function renderPipes() {
    const f0 = midiToHz(PIPES[0]);
    els.pipes.replaceChildren(...PIPES.map((m, i) => h('button', {
      type: 'button', class: 'pipe', dataset: { i }, 'aria-label': `أنبوب ${i + 1}: ${noteName(m)}`,
      onpointerdown: (e) => { e.preventDefault(); play(i); },
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); play(i); } },
    }, h('span', { class: 'pipe-body', style: `height:${((f0 / midiToHz(m)) * 100).toFixed(1)}%` }, h('span', { class: 'mouth' })), h('kbd', null, String(i + 1)))));
  }

  function flash(i, cls = 'hit') {
    const p = els.pipes.children[i];
    if (!p) return;
    p.classList.remove('hit', 'demo', 'weak');
    void p.offsetWidth;
    p.classList.add(cls);
  }

  function setNote(i) {
    const m = PIPES[i];
    const f = midiToHz(m);
    els.note.textContent = isYoung()
      ? `أنبوب ${ar(i + 1)}: ${noteName(m, false)}`
      : `أنبوب ${ar(i + 1)}: ${noteName(m)} · ${ar(Math.round(f))} هرتز · طوله نحو ${ar(lengthCm(f))} سم`;
  }

  function play(i) {
    Sound.ensure();
    const f = midiToHz(PIPES[i]);
    if (!air.auto && air.v < airCost()) {
      Sound.organ(f, Sound.now(), 0.15, undefined, 0.12);
      flash(i, 'weak');
      els.note.textContent = '💨 نفد الهواء! انفخي أولًا';
      if (active === 'bellows' && state.bellows && state.bellows.pos > 0) {
        state.bellows.pos = 0;
        say('انقطع الهواء فانقطع اللحن. انفخي وابدئي من الأنبوب ١', 'bad');
        renderStage();
      }
      return;
    }
    if (!air.auto) air.v -= airCost();
    Sound.organ(f, Sound.now(), 0.9);
    flash(i);
    setNote(i);
    Bus.emit('done', 'organNote', {});
    if (active === 'bellows') checkBellows(i);
    if (active === 'echo') checkEcho(i);
  }

  function pump() {
    air.v = Math.min(100, air.v + pumpAmt());
    els.bellowsIcon.classList.remove('pumping');
    void els.bellowsIcon.offsetWidth;
    els.bellowsIcon.classList.add('pumping');
    drawAir();
  }

  function drawAir() {
    const v = Math.max(0, Math.min(100, air.v));
    els.airFill.style.width = `${v}%`;
    els.airFill.classList.toggle('low', v < airCost() * 1.5);
    els.airVal.textContent = `${ar(Math.round(v))}٪`;
  }

  function toggleDrone() {
    if (drone) { drone.stop(); drone = null; }
    else drone = Sound.sustain(midiToHz(PIPES[0]));
    els.droneBtn.setAttribute('aria-pressed', String(!!drone));
  }

  setInterval(() => {
    if (!els.airFill) return;
    if (air.auto) air.v = 100;
    else {
      air.v -= airLeak() * 0.1 + (drone ? (isYoung() ? 0.3 : 0.7) : 0);
      if (air.v <= 0) {
        air.v = 0;
        if (drone) { toggleDrone(); els.note.textContent = '💨 توقّف الدرون: نفد الهواء'; }
      }
    }
    drawAir();
  }, 100);

  // --- Journey stations --------------------------------------------------
  function renderPath() {
    const done = STEPS.filter((s) => Store.s.organ[s.id]).length;
    els.pathCount.textContent = `أنجزتِ ${ar(done)} من ٥ محطات`;
    els.path.replaceChildren(...STEPS.map((s, k) => h('button', {
      type: 'button', class: 'step' + (Store.s.organ[s.id] ? ' done' : '') + (active === s.id ? ' active' : ''),
      onclick: () => startStep(s.id),
    }, h('span', { class: 'step-icon' }, Store.s.organ[s.id] ? '✔' : s.icon), h('span', { class: 'step-n' }, ar(k + 1)), h('span', null, s.title))));
  }

  function complete(id) {
    const first = !Store.s.organ[id];
    Store.s.organ[id] = true;
    Store.save();
    const k = STEPS.findIndex((s) => s.id === id);
    if (first) {
      toast(`🏆 أنجزتِ محطة «${STEPS[k].title}»`, 'gold');
      Progress.addPoints(20);
    }
    if (STEPS.every((s) => Store.s.organ[s.id])) Progress.award('organ');
    const next = STEPS.slice(k + 1).find((s) => !Store.s.organ[s.id]) || STEPS.find((s) => !Store.s.organ[s.id]);
    active = null;
    renderPath();
    els.stage.replaceChildren(
      h('p', { class: 'big' }, `أحسنتِ! أنجزتِ «${STEPS[k].title}» ${STEPS[k].icon}`),
      next
        ? h('button', { type: 'button', class: 'btn primary', onclick: () => startStep(next.id) }, `المحطة التالية: ${next.title} ←`)
        : h('p', null, '🎉 أكملتِ رحلة الأرغن كلها! أنتِ الآن من حرّاس أرغن المهد.'),
    );
    say('');
  }

  function startStep(id) {
    stopEcho();
    active = id;
    if (id === 'dig') newDig();
    if (id === 'restore') newRestore();
    if (id === 'bellows') state.bellows = { pos: 0 };
    if (id === 'echo') newEcho();
    renderPath();
    renderStage();
    say('');
    if (id === 'echo') playEcho();
  }

  function stageHead(step) {
    return [
      h('h4', null, `${step.icon} ${step.title}`),
      h('blockquote', { class: 'story' }, step.story),
      h('p', { class: 'stage-help' }, step.help()),
    ];
  }

  function renderStage() {
    const step = STEPS.find((s) => s.id === active);
    if (!step) return;
    const parts = stageHead(step);
    if (active === 'dig') parts.push(...digUI());
    if (active === 'restore') parts.push(...restoreUI());
    if (active === 'bellows') {
      const s = state.bellows;
      parts.push(
        h('div', { class: 'seq' }, ...PIPES.map((_, k) => h('span', { class: 'dot' + (k < s.pos ? ' done' : '') + (k === s.pos ? ' cur' : '') }, ar(k + 1)))),
        air.auto ? h('p', { class: 'warn' }, '⚠ «زميلك ينفخ عنك» يعمل الآن. أطفئيه لتبدئي التحدي.') : null,
      );
    }
    if (active === 'echo') {
      const s = state.echo;
      parts.push(
        h('div', { class: 'seq' }, ...s.seq.map((_, k) => h('span', { class: 'dot' + (k < s.pos ? ' done' : '') + (k === s.pos ? ' cur' : '') }, ar(k + 1)))),
        h('button', { type: 'button', class: 'btn', onclick: playEcho }, '🔁 أعيدي سماع اللحن'),
      );
    }
    if (active === 'tune') {
      parts.push(h('button', { type: 'button', class: 'btn', onclick: () => { els.lab.scrollIntoView({ behavior: 'smooth' }); els.pipeLen.focus({ preventScroll: true }); } }, '📏 انتقلي إلى المختبر'));
    }
    els.stage.replaceChildren(...parts);
  }

  // Station 1: dig
  function newDig() {
    const young = isYoung();
    const size = young ? 4 : 6;
    const n = size * size;
    const cells = Array.from({ length: n }, () => ({ type: 'soil', open: false }));
    const idx = shuffle([...Array(n).keys()]);
    for (let k = 0; k < 8; k++) cells[idx[k]] = { type: 'pipe', pipe: k, open: false };
    for (let k = 0; k < (young ? 1 : 2); k++) cells[idx[8 + k]] = { type: 'bell', open: false };
    state.dig = { size, cells, found: 0, digs: 0, budget: young ? Infinity : DIG_BUDGET, over: false };
  }

  function clue(d, i) {
    const r = Math.floor(i / d.size);
    const c = i % d.size;
    let n = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= d.size || cc >= d.size) continue;
        const cell = d.cells[rr * d.size + cc];
        if (cell.type === 'pipe' && !cell.open) n++;
      }
    }
    return n;
  }

  function dig(i) {
    const d = state.dig;
    const cell = d.cells[i];
    if (d.over || cell.open) return;
    Sound.ensure();
    cell.open = true;
    d.digs++;
    if (cell.type === 'pipe') {
      d.found++;
      Sound.organ(midiToHz(PIPES[cell.pipe]), Sound.now(), 0.6);
      say(`وجدتِ أنبوبًا! (${ar(d.found)} من ٨)`, 'good');
    } else if (cell.type === 'bell') {
      Sound.bell(392);
      say('🔔 جرس قديم! ظهرت الأنابيب مع أجراس قديمة كهذا.', 'ok');
    } else {
      cell.clue = isYoung() ? null : clue(d, i);
      Sound.drum('T', Sound.now(), undefined, 0.35);
      say(isYoung() ? 'تراب فقط... جرّبي مكانًا آخر' : `تراب. المجسّ يشير إلى ${ar(cell.clue)} حولك.`);
    }
    if (d.found >= 8) {
      d.over = true;
      Progress.award('digger');
      renderStage();
      setTimeout(() => complete('dig'), 900);
      return;
    }
    if (d.digs >= d.budget) {
      d.over = true;
      say('انتهت ضربات المعول! أعيدي التنقيب وفكّري في الأرقام.', 'bad');
    }
    renderStage();
  }

  function digUI() {
    const d = state.dig;
    return [
      h('p', { class: 'dig-status' }, `الأنابيب: ${ar(d.found)} من ٨`, d.budget !== Infinity ? ` · ضربات المعول: ${ar(d.budget - d.digs)}` : ''),
      h('div', { class: 'dig-grid', style: `grid-template-columns:repeat(${d.size},1fr)`, dir: 'ltr' },
        ...d.cells.map((c, i) => h('button', {
          type: 'button', class: 'soil' + (c.open ? ' open ' + c.type : ''), 'aria-label': c.open ? c.type : 'تراب',
          disabled: c.open || d.over, onclick: () => dig(i),
        }, c.open ? (c.type === 'pipe' ? h('span', { class: 'mini-pipe' }) : c.type === 'bell' ? '🔔' : (c.clue ? ar(c.clue) : '')) : ''))),
      d.over && d.found < 8 ? h('button', { type: 'button', class: 'btn', onclick: () => { newDig(); renderStage(); say(''); } }, '↺ أعيدي التنقيب') : null,
    ];
  }

  // Station 2: restore (sort pipes by pitch)
  function newRestore() {
    const pool = isYoung() ? [0, 2, 4, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
    let order;
    do { order = shuffle(pool); } while (order.every((v, k) => v === pool[k]));
    state.restore = { pool, order, sel: null };
  }

  function restoreUI() {
    const s = state.restore;
    const young = isYoung();
    const f0 = midiToHz(PIPES[0]);
    return [
      h('div', { class: 'restore-row', dir: 'ltr' }, ...s.order.map((p, k) => h('button', {
        type: 'button', class: 'rpipe' + (young ? '' : ' crate') + (s.sel === k ? ' sel' : ''),
        'aria-label': young ? `أنبوب ${k + 1}` : `صندوق ${k + 1}`,
        onclick: () => {
          Sound.organ(midiToHz(PIPES[p]), Sound.now(), 0.5);
          if (s.sel === null) s.sel = k;
          else if (s.sel === k) s.sel = null;
          else { [s.order[s.sel], s.order[k]] = [s.order[k], s.order[s.sel]]; s.sel = null; }
          renderStage();
        },
      }, young ? h('span', { class: 'pipe-body', style: `height:${((f0 / midiToHz(PIPES[p])) * 100).toFixed(0)}%` }) : h('span', { class: 'crate-label' }, '?')))),
      h('div', { class: 'controls' },
        h('button', {
          type: 'button', class: 'btn',
          onclick: () => {
            const b = Sound.bus();
            s.order.forEach((p, k) => Sound.organ(midiToHz(PIPES[p]), Sound.now() + 0.1 + k * 0.45, 0.4, b));
          },
        }, '▶ اسمعي الترتيب الحالي'),
        h('button', {
          type: 'button', class: 'btn primary',
          onclick: () => {
            const wrong = s.order.filter((v, k) => v !== s.pool[k]).length;
            if (!wrong) complete('restore');
            else say(`${ar(wrong)} ليست في مكانها بعد. استمعي جيدًا!`, 'bad');
          },
        }, '✔ تحقّقي'),
      ),
    ];
  }

  // Station 3: bellows
  function checkBellows(i) {
    const s = state.bellows;
    if (air.auto) { say('أطفئي «زميلك ينفخ عنك» أولًا لتبدئي التحدي.', 'bad'); return; }
    if (i === s.pos) {
      s.pos++;
      if (s.pos >= PIPES.length) { complete('bellows'); return; }
      say(`${ar(s.pos)} من ٨`, 'good');
    } else {
      s.pos = i === 0 ? 1 : 0;
      say('انكسر السلّم! ابدئي من الأنبوب ١', 'bad');
    }
    renderStage();
  }

  // Station 4: echo (concert)
  function newEcho() {
    const len = isYoung() ? 4 : 6;
    const seq = [];
    while (seq.length < len) {
      const p = Math.floor(Math.random() * PIPES.length);
      if (p !== seq[seq.length - 1]) seq.push(p);
    }
    state.echo = { seq, pos: 0, listening: true };
  }

  function stopEcho() {
    echoTimers.forEach(clearTimeout);
    echoTimers = [];
    if (echoBus) { try { echoBus.disconnect(); } catch (e) { /* ignore */ } echoBus = null; }
  }

  function playEcho() {
    stopEcho();
    Sound.ensure();
    echoBus = Sound.bus();
    const s = state.echo;
    s.pos = 0;
    s.listening = true;
    renderStage();
    const gap = isYoung() ? 0.8 : 0.65;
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
      renderStage();
    } else {
      say('ليس هذا الأنبوب. استمعي مرة أخرى...', 'bad');
      s.listening = true;
      echoTimers.push(setTimeout(playEcho, 900));
    }
  }

  // --- Timeline & map -----------------------------------------------------
  function showStop(k) {
    const st = TIMELINE[k];
    els.century.textContent = ar(st.c);
    $$('.tl-stop', els.track).forEach((b, i) => {
      b.classList.toggle('active', i === k);
      b.setAttribute('aria-selected', String(i === k));
    });
    els.scene.innerHTML = `<svg viewBox="0 0 200 120" role="img" aria-label="${st.title}">${SCENES[st.scene]}</svg>`;
    els.card.replaceChildren(
      h('h3', null, st.title),
      h('p', { id: 'tlText' }, st.text),
      h('div', { class: 'controls' },
        k > 0 ? h('button', { type: 'button', class: 'btn ghost small', onclick: () => showStop(k - 1) }, '→ السابق') : null,
        k < TIMELINE.length - 1 ? h('button', { type: 'button', class: 'btn ghost small', onclick: () => showStop(k + 1) }, 'التالي ←') : null,
        h('button', { type: 'button', class: 'btn ghost small speak-btn', 'data-speak': '#tlText' }, '🔊 اسمعي')),
    );
    els.map.dataset.stop = String(k);
  }

  function renderTimeline() {
    els.track.replaceChildren(...TIMELINE.map((st, k) => h('button', {
      type: 'button', role: 'tab', class: 'tl-stop', onclick: () => showStop(k),
    }, h('span', { class: 'tl-c' }, ar(st.c)), h('span', { class: 'tl-t' }, st.title))));
    showStop(0);
  }

  // --- Pipe lab -------------------------------------------------------------
  const closed = () => !isYoung() && els.closed.checked;
  function pipeFreq() {
    const L = +els.pipeLen.value / 100;
    return closed() ? V / (4 * L) : V / (2 * L);
  }

  function updatePipe() {
    const L = +els.pipeLen.value;
    const f = pipeFreq();
    const m = Math.round(hzToMidi(f));
    els.pipeLenVal.textContent = `${ar(L)} سم`;
    els.pipeRead.textContent = isYoung()
      ? `${noteName(m, false)} ${f > 300 ? '— صوت حادّ 🐦' : f < 150 ? '— صوت غليظ 🐻' : '— صوت متوسط 🙂'}`
      : `${noteName(m)} ${ar(Math.round(f))} هرتز`;
    els.formula.textContent = closed()
      ? `f = v ÷ 4L = 343 ÷ (4 × ${(L / 100).toFixed(2)}) ≈ ${Math.round(f)} Hz`
      : `f = v ÷ 2L = 343 ÷ (2 × ${(L / 100).toFixed(2)}) ≈ ${Math.round(f)} Hz`;
  }

  function playPipe() {
    Sound.ensure();
    const f = pipeFreq();
    Sound.organ(f, Sound.now(), 1);
    if (active === 'tune') {
      const t = tuneTarget();
      const diff = f - t.f;
      if (Math.abs(diff) <= t.tol) complete('tune');
      else say(diff > 0 ? 'النغمة أعلى من المطلوب: أطيلي الأنبوب' : 'النغمة أخفض من المطلوب: قصّري الأنبوب', 'bad');
    }
  }

  function compare() {
    Sound.ensure();
    const f = pipeFreq();
    const t = Sound.now() + 0.05;
    Sound.shababa(f * 2, t, 0.9);
    Sound.organ(f, t + 1.3, 0.9);
    els.pipeRead.textContent += ' — الشبابة ثم الأنبوب';
  }

  function drawWave() {
    const cv = els.canvas;
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth * dpr;
    const H = cv.clientHeight * dpr;
    if (!W || !H) return;
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, W, H);
    const pad = 12 * dpr;
    const len = ((+els.pipeLen.value) / 240) * (W - 2 * pad);
    const x0 = W - pad - len; // RTL: pipe grows from the right
    const mid = H / 2;
    const th = Math.min(H * 0.7, 60 * dpr);
    const grad = c.createLinearGradient(0, mid - th / 2, 0, mid + th / 2);
    grad.addColorStop(0, '#8a5d24'); grad.addColorStop(0.45, '#fbe2a8'); grad.addColorStop(1, '#7a5222');
    c.fillStyle = grad;
    c.globalAlpha = 0.35;
    c.fillRect(x0, mid - th / 2, len, th);
    c.globalAlpha = 1;
    c.strokeStyle = '#7a5222';
    c.lineWidth = 2 * dpr;
    c.strokeRect(x0, mid - th / 2, len, th);
    if (closed()) { c.fillStyle = '#4a3420'; c.fillRect(x0 - 4 * dpr, mid - th / 2, 6 * dpr, th); }
    phase += 0.03 + 0.12 * (pipeFreq() / 600);
    const amp = (th / 2 - 4 * dpr) * Math.sin(phase);
    c.strokeStyle = '#8f1d1c';
    [1, -1].forEach((sgn) => {
      c.beginPath();
      for (let k = 0; k <= 60; k++) {
        const x = k / 60; // 0 = open mouth (right), 1 = far end (left)
        const env = closed() ? Math.cos((Math.PI / 2) * x) : Math.cos(Math.PI * x);
        const px = W - pad - x * len;
        const py = mid + sgn * env * amp;
        if (k) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.stroke();
    });
  }

  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (document.body.dataset.view !== 'organ') return;
      drawWave();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // --- Quiz -----------------------------------------------------------------
  let quiz = null;
  function quizSay(msg, kind = '') { els.oqFb.textContent = msg; els.oqFb.className = 'feedback ' + kind; }

  function startQuiz() {
    const young = isYoung();
    const pool = young ? QUESTIONS.filter((q) => q.young) : QUESTIONS;
    quiz = { items: shuffle(pool).slice(0, young ? 5 : 8), n: 0, correct: 0 };
    els.oqResult.replaceChildren();
    nextQ();
  }

  function nextQ() {
    if (quiz.n >= quiz.items.length) { finishQuiz(); return; }
    const item = quiz.items[quiz.n++];
    const opts = shuffle([item.a[0], ...shuffle(item.a.slice(1)).slice(0, isYoung() ? 2 : 3)]);
    quiz.cur = { item, opts, answered: false };
    els.oqQ.textContent = `سؤال ${ar(quiz.n)} من ${ar(quiz.items.length)}: ${item.q}`;
    els.oqAnswers.replaceChildren(...opts.map((o, i) => h('button', { type: 'button', class: 'btn answer', onclick: () => answerQ(i) }, o)));
    els.oqNext.disabled = true;
    quizSay('');
  }

  function answerQ(i) {
    const c = quiz && quiz.cur;
    if (!c || c.answered) return;
    c.answered = true;
    const right = c.opts.indexOf(c.item.a[0]);
    $$('.answer', els.oqAnswers).forEach((b, k) => {
      b.disabled = true;
      if (k === right) b.classList.add('right');
      else if (k === i) b.classList.add('wrong');
    });
    if (i === right) { quiz.correct++; Progress.addPoints(2); quizSay('صحيح!', 'good'); }
    else quizSay(`الإجابة: ${c.item.a[0]}`, 'bad');
    els.oqNext.disabled = false;
    els.oqNext.textContent = quiz.n >= quiz.items.length ? 'النتيجة ←' : 'التالي ←';
    els.oqNext.focus();
  }

  function finishQuiz() {
    const total = quiz.items.length;
    const pct = Math.round((quiz.correct / total) * 100);
    els.oqAnswers.replaceChildren();
    els.oqQ.textContent = 'انتهت الأسئلة.';
    els.oqNext.disabled = true;
    els.oqResult.replaceChildren(h('p', { class: 'big' }, `${ar(quiz.correct)} من ${ar(total)} (${ar(pct)}٪)`));
    if (pct >= 80) { Progress.award('organExpert'); quizSay('أنتِ خبيرة في أرغن المهد!', 'good'); }
    else quizSay('اقرئي القصة في الخط الزمني ثم جرّبي مجددًا.');
    Bus.emit('done', 'organQuiz', { pct });
    quiz = null;
  }

  // --- Lifecycle -------------------------------------------------------------
  function key(e) {
    if (e.repeat) return false;
    const m = /^Digit([1-8])$/.exec(e.code) || /^Numpad([1-8])$/.exec(e.code);
    if (m) { play(+m[1] - 1); return true; }
    if (e.code === 'Space' && !(e.target && e.target.tagName === 'BUTTON')) { pump(); return true; }
    return false;
  }

  function stop() {
    stopEcho();
    if (drone) toggleDrone();
    cancelAnimationFrame(raf);
  }

  function onShow() { loop(); }

  function onLevel() {
    stop();
    els.autoPump.checked = isYoung();
    air.auto = els.autoPump.checked;
    active = null;
    els.stage.replaceChildren(h('p', { class: 'desc' }, 'اختاري محطة من الرحلة للبدء.'));
    renderPath();
    updatePipe();
    if (document.body.dataset.view === 'organ') loop();
  }

  function init() {
    Object.assign(els, {
      pipes: $('#organPipes'), note: $('#organNote'), airFill: $('#airFill'), airVal: $('#airVal'),
      pumpBtn: $('#pumpBtn'), autoPump: $('#autoPump'), droneBtn: $('#droneBtn'), bellowsIcon: $('#bellowsIcon'),
      path: $('#orgPath'), pathCount: $('#orgPathCount'), stage: $('#orgStage'), stageFb: $('#orgStageFb'),
      century: $('#tlCentury'), track: $('#tlTrack'), card: $('#tlCard'), scene: $('#tlScene'), map: $('#orgMap'),
      lab: $('#orgLab'), pipeLen: $('#pipeLen'), pipeLenVal: $('#pipeLenVal'), pipeRead: $('#pipeRead'),
      closed: $('#pipeClosed'), formula: $('#pipeFormula'), canvas: $('#waveCanvas'),
      oqQ: $('#oqQ'), oqAnswers: $('#oqAnswers'), oqFb: $('#oqFb'), oqNext: $('#oqNext'), oqResult: $('#oqResult'),
    });
    renderPipes();
    renderTimeline();
    els.pumpBtn.addEventListener('click', pump);
    els.autoPump.addEventListener('change', () => {
      air.auto = els.autoPump.checked;
      if (active === 'bellows') renderStage();
    });
    els.droneBtn.addEventListener('click', toggleDrone);
    els.pipeLen.addEventListener('input', updatePipe);
    els.closed.addEventListener('change', updatePipe);
    $('#pipePlay').addEventListener('click', playPipe);
    $('#pipeCompare').addEventListener('click', compare);
    $('#oqStart').addEventListener('click', startQuiz);
    els.oqNext.addEventListener('click', () => { if (quiz) nextQ(); });
    onLevel();
    drawAir();
    Bus.on('level', onLevel);
    Store.onChange(() => renderPath());
  }

  return { init, key, stop, onShow };
})();
