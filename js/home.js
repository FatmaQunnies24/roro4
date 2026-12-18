'use strict';
// Home dashboard, daily challenge, first-visit welcome, and read-aloud (speech synthesis).

const Speak = {
  ok() { return 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window; },
  say(text) {
    if (!this.ok() || !text) return false;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar';
    const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith('ar'));
    if (v) u.voice = v;
    u.rate = isYoung() ? 0.85 : 1;
    speechSynthesis.speak(u);
    return true;
  },
  stop() { if (this.ok()) speechSynthesis.cancel(); },
};

const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const Daily = (() => {
  const TASKS = [
    { ev: 'drum', text: 'احصلي على نجمتين أو أكثر في جولة دربكة', view: 'play/drum', ok: (d) => d.stars >= 2 },
    { ev: 'organNote', text: 'اعزفي ٢٠ نغمة على أرغن المهد', view: 'organ', count: 20 },
    { ev: 'melody', text: 'أكملي مقطعًا لحنيًا على العود أو الشبابة', view: 'play/melody' },
    { ev: 'read', text: 'اقرئي أغنية شعبية حتى نهايتها', view: 'songs/read' },
    { ev: 'ear', text: 'أجيبي ٤ أسئلة صحيحة في تدريب الأذن', view: 'play/ear', ok: (d) => d.correct >= 4 },
    { ev: 'organQuiz', text: 'أجيبي عن أسئلة أرغن المهد بنتيجة ٦٠٪ أو أكثر', view: 'organ', ok: (d) => d.pct >= 60 },
    { ev: 'vocab', text: 'أنهي أسئلة المفردات بنتيجة ٨٠٪ أو أكثر', view: 'songs/vocab', ok: (d) => d.pct >= 80 },
  ];

  function today() {
    const d = new Date();
    const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return TASKS[n % TASKS.length];
  }

  function streak() {
    let s = 0;
    const d = new Date();
    if (!Store.s.daily[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (Store.s.daily[dayKey(d)]) { s++; d.setDate(d.getDate() - 1); }
    return s;
  }

  function progress() {
    const t = today();
    if (!t.count) return null;
    const c = Store.s.dailyCount;
    return c && c.day === dayKey() ? c.n : 0;
  }

  Bus.on('done', (kind, data) => {
    const t = today();
    const k = dayKey();
    if (Store.s.daily[k] || t.ev !== kind) return;
    if (t.count) {
      if (!Store.s.dailyCount || Store.s.dailyCount.day !== k) Store.s.dailyCount = { day: k, n: 0 };
      Store.s.dailyCount.n++;
      if (Store.s.dailyCount.n < t.count) { Store.save(); return; }
    } else if (t.ok && !t.ok(data || {})) return;
    Store.s.daily[k] = true;
    Store.save();
    toast('📅 أنجزتِ تحدّي اليوم!', 'gold');
    Progress.addPoints(20);
    if (streak() >= 3) Progress.award('streak');
  });

  return { today, streak, progress, done: () => !!Store.s.daily[dayKey()] };
})();

const Home = (() => {
  const NEXT = { drum: 'play/drum', oud: 'play/melody', reader: 'songs/read', words: 'songs/vocab', memory: 'doc' };

  function render() {
    const s = Store.s;
    $('#homeGreeting').textContent = s.name ? `أهلًا يا ${s.name} 👋` : 'أهلًا بك 👋';
    const r = Progress.rank();
    $('#homeRank').textContent = r.name;
    $('#homePoints').textContent = ar(s.points);
    $('#homeBadges').textContent = `${ar(Object.keys(s.badges).length)} / ${ar(BADGES.length)}`;
    $('#homeStations').textContent = `${ar(Progress.stationsDone())} / ${ar(STATIONS.length)}`;
    $('#homeOrgan').textContent = `${ar(Object.keys(s.organ).filter((k) => ['dig', 'restore', 'bellows', 'echo', 'tune'].includes(k)).length)} / ٥`;

    const nextId = STATIONS.find((id) => !Progress.has(id));
    const go = $('#homeNext');
    if (nextId) {
      const b = BADGES.find((x) => x.id === nextId);
      go.textContent = `تابعي: ${b.icon} ${b.how} ←`;
      go.dataset.goto = NEXT[nextId];
    } else {
      go.textContent = '🎓 أنجزتِ المحطات الخمس! اطبعي شهادتك ←';
      go.dataset.goto = 'passport';
    }

    const t = Daily.today();
    const done = Daily.done();
    $('#dailyText').textContent = t.text;
    const p = Daily.progress();
    $('#dailyStatus').textContent = done ? '✔ أنجزتِه اليوم، عودي غدًا لتحدٍّ جديد' : p !== null ? `التقدّم: ${ar(p)} من ${ar(t.count)}` : 'المكافأة: ٢٠ نقطة';
    $('#dailyCard').classList.toggle('done', done);
    $('#dailyGo').dataset.goto = t.view;
    $('#dailyGo').hidden = done;
    const st = Daily.streak();
    $('#dailyStreak').textContent = st ? `🔥 ${ar(st)} ${st === 1 ? 'يوم' : 'أيام'} متتالية` : '';
  }

  function init() {
    render();
    Store.onChange(render);
  }

  return { init, render };
})();

const Welcome = (() => {
  function open(force = false) {
    const dlg = $('#welcome');
    if (!dlg || (!force && Store.s.onboarded)) return;
    $('#welName').value = Store.s.name || '';
    $$('.wel-level').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lvl === Store.s.level)));
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function init() {
    const dlg = $('#welcome');
    $$('.wel-level').forEach((b) => b.addEventListener('click', () => {
      $$('.wel-level').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    }));
    $('#welStart').addEventListener('click', (e) => {
      e.preventDefault();
      const chosen = $('.wel-level[aria-pressed="true"]');
      const name = $('#welName').value.trim().slice(0, 40);
      Store.s.name = name;
      if (name && !Store.s.certName) Store.s.certName = name;
      Store.s.onboarded = true;
      Store.save();
      if (chosen) App.setLevel(chosen.dataset.lvl, true);
      if (dlg.close) dlg.close(); else dlg.removeAttribute('open');
      Sound.ensure();
    });
    $('#openWelcome').addEventListener('click', () => open(true));
    open();
  }

  return { init, open };
})();
