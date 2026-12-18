'use strict';
// Songs: data, guided reading (karaoke), vocabulary quiz and voice recording.

// DRAFT CONTENT — needs review by the music teacher or a trusted source (reviewed: false).
const DEFAULT_SONGS = [
  {
    id: 'zarif',
    title: 'يا ظريف الطول',
    lyrics: [
      'يا ظريف الطول وقّف تا قلّك',
      'رايح عالغربة وبلادك أحسنلك',
      'خايف يا ظريف تروح وتتملّك',
      'وتعاشر الغير وتنساني أنا',
      'يا ظريف الطول وين رايح تروح',
      'جرّحت قلبي وزدت الجروح',
    ],
    vocab: [
      ['ظريف', 'لطيف المعشر حسن الهيئة'],
      ['الطول', 'القامة؛ و«ظريف الطول» أي جميل القامة'],
      ['تا قلّك', 'حتى أقول لك'],
      ['الغربة', 'العيش بعيدًا عن الوطن والأهل'],
      ['تتملّك', 'تملك بيتًا أو أرضًا هناك فتستقرّ ولا تعود'],
      ['تعاشر', 'تخالط وتصاحب'],
      ['الغير', 'الآخرون'],
      ['وين', 'أين'],
    ],
    info: {
      source: 'أغنية شعبية متداولة (نص تدريبي، يحتاج مراجعة)',
      region: 'فلسطين وبلاد الشام',
      occasion: 'الأعراس والسهرات',
      url: '',
      notes: 'تُروى بصيغ متعددة. راجعي الكلمات مع معلم الموسيقى أو راوٍ موثوق.',
    },
    reviewed: false,
  },
  {
    id: 'dalouna',
    title: 'على دلعونا',
    lyrics: [
      'على دلعونا على دلعونا',
      'راحوا الحبايب ما ودّعونا',
      'على دلعونا على دلعونا',
      'هبّ الهوا الغربي غيّر اللونا',
      'على دلعونا على دلعونا',
      'زيتون بلادي أجمل ما يكونا',
    ],
    vocab: [
      ['دلعونا', 'لازمة غنائية شعبية، ويُقال إنها من «العونة» أي تعاون الناس في الحصاد والبناء (تحتاج مراجعة)'],
      ['الحبايب', 'الأحبّة'],
      ['ما ودّعونا', 'لم يودّعونا عند رحيلهم'],
      ['الهوا الغربي', 'الريح القادمة من جهة الغرب، من البحر'],
      ['اللونا', 'اللون؛ والألف في آخرها لإطالة الغناء'],
      ['زيتون', 'شجر مبارك يرمز إلى الأرض الفلسطينية والتمسّك بها'],
    ],
    info: {
      source: 'أغنية شعبية متداولة (نص تدريبي، يحتاج مراجعة)',
      region: 'فلسطين وبلاد الشام',
      occasion: 'الدبكة والأعراس',
      url: '',
      notes: 'لها مقاطع كثيرة تُرتجل. أضيفي المقاطع التي تعرفها عائلتك بعد التحقق منها.',
    },
    reviewed: false,
  },
  {
    id: 'bahr',
    title: 'هدّي يا بحر هدّي',
    lyrics: [
      'هدّي يا بحر هدّي',
      'طوّلنا في غيبتنا',
      'ودّي سلامي ودّي',
      'للأرض اللي ربّتنا',
    ],
    vocab: [
      ['هدّي', 'اهدأ واسكن'],
      ['غيبتنا', 'غيابنا عن بلادنا'],
      ['ودّي', 'أوصِلْ وخُذْ معك'],
      ['ربّتنا', 'نشّأتنا وكبّرتنا'],
    ],
    info: {
      source: 'أغنية متداولة (نص تدريبي، يحتاج مراجعة)',
      region: 'فلسطين',
      occasion: 'أغاني الحنين إلى الوطن',
      url: '',
      notes: 'أغنية قصيرة مناسبة للصغار. تحقّقي من بقية مقاطعها مع معلم الموسيقى.',
    },
    reviewed: false,
  },
  {
    id: 'yalla',
    title: 'يلّا تنام (تهليلة)',
    lyrics: [
      'يلّا تنام يلّا تنام',
      'لأذبحلها طير الحمام',
      'روح يا حمام لا تصدّق',
      'بضحك ع ريما تتنام',
    ],
    vocab: [
      ['يلّا', 'هيّا'],
      ['لا تصدّق', 'لا تصدّقني؛ فأنا أقول ذلك مزاحًا'],
      ['بضحك', 'أمازح وألاطف'],
      ['تتنام', 'حتى تنام'],
    ],
    info: {
      source: 'تهليلة شعبية متداولة في بلاد الشام (نص تدريبي، يحتاج مراجعة)',
      region: 'فلسطين وبلاد الشام',
      occasion: 'تهليلة لتنويم الأطفال',
      url: '',
      notes: 'التهاليل تغنّيها الأمهات والجدّات، ويتغيّر فيها اسم الطفل. اسألي جدّتك عن تهليلتها!',
    },
    reviewed: false,
  },
  {
    id: 'mawil',
    title: 'يمّا مويل الهوى',
    lyrics: [
      'يمّا مويل الهوى يمّا مويليّا',
      'ضرب الخناجر ولا حكم النذل فيّا',
    ],
    vocab: [
      ['يمّا', 'يا أمّي'],
      ['مويل الهوى', 'نداء غنائي فيه شوق وحنين'],
      ['النذل', 'اللئيم الخسيس'],
      ['حكم', 'تسلّط وتحكّم'],
    ],
    info: {
      source: 'أغنية شعبية متداولة (نص تدريبي، يحتاج مراجعة)',
      region: 'فلسطين وبلاد الشام',
      occasion: 'أغاني العتابا والحنين',
      url: '',
      notes: 'معنى البيت: الألم الشديد أهون من أن يتحكّم بي لئيم، أي التمسّك بالكرامة.',
    },
    reviewed: false,
  },
  {
    id: 'rozana',
    title: 'عالروزانا',
    lyrics: [
      'عالروزانا عالروزانا',
      'كل الحلا فيها',
      'شو عملت الروزانا',
      'الله يجازيها',
      'يا رايحين ع حلب',
      'حبّي معاكم راح',
      'يا محمّلين العنب',
      'تحت العنب تفاح',
    ],
    vocab: [
      ['الروزانا', 'يُروى أنها اسم سفينة ارتبطت بها حكاية شعبية في بلاد الشام (تحتاج مراجعة)'],
      ['الحلا', 'الجمال والحلاوة'],
      ['يجازيها', 'يحاسبها على ما فعلت'],
      ['محمّلين', 'الذين يحملون البضاعة على دوابّهم'],
    ],
    info: {
      source: 'أغنية شعبية متداولة في بلاد الشام (نص تدريبي، يحتاج مراجعة)',
      region: 'بلاد الشام',
      occasion: 'السهرات والأعراس',
      url: '',
      notes: 'تُغنّى في فلسطين ولبنان وسوريا، وهي مثال على التراث المشترك في المنطقة.',
    },
    reviewed: false,
  },
  {
    id: 'jafra',
    title: 'جفرا',
    lyrics: ['جفرا ويا هالربع'],
    vocab: [
      ['جفرا', 'اسم فتاة صار عنوانًا للون من الغناء الشعبي الفلسطيني'],
      ['هالربع', 'هؤلاء الجماعة والأصحاب'],
    ],
    info: {
      source: '',
      region: 'فلسطين',
      occasion: 'الدبكة والأعراس',
      url: '',
      notes: 'هذه اللازمة فقط. مقاطع الجفرا كثيرة وتُرتجل، فأكمليها من راوٍ موثوق أو من مشروع التوثيق.',
    },
    reviewed: false,
  },
];

const Songs = {
  list() {
    const s = Store.s;
    const out = DEFAULT_SONGS.filter((d) => !s.deletedSongs.includes(d.id)).map((d) => s.songs[d.id] || d);
    Object.values(s.songs).forEach((song) => {
      if (!DEFAULT_SONGS.some((d) => d.id === song.id)) out.push(song);
    });
    return out;
  },
  get(id) { return this.list().find((x) => x.id === id) || this.list()[0] || null; },
  current() { return this.get(Store.s.currentSong); },
  select(id) { Store.s.currentSong = id; Store.save(); Bus.emit('song'); },
  save(song) { Store.s.songs[song.id] = song; Store.save(); Bus.emit('songs'); },
  remove(id) {
    if (DEFAULT_SONGS.some((d) => d.id === id)) Store.s.deletedSongs.push(id);
    delete Store.s.songs[id];
    const first = this.list()[0];
    Store.s.currentSong = first ? first.id : '';
    Store.save();
    Bus.emit('songs');
  },
  linesFor(song) {
    if (!song) return [];
    return isYoung() ? song.lyrics.slice(0, Math.ceil(song.lyrics.length / 2)) : song.lyrics;
  },
  allVocab() {
    const seen = new Set();
    const out = [];
    this.list().forEach((song) => song.vocab.forEach(([w, m]) => {
      const k = normalizeAr(w);
      if (!k || !m || seen.has(k)) return;
      seen.add(k);
      out.push({ word: w, meaning: m, song: song.title });
    }));
    return out;
  },
};

// --- Lyrics rendering with vocabulary highlights and karaoke ---------------
const Lyrics = {
  build(container, song, lines, meaningEl) {
    container.replaceChildren();
    if (meaningEl) meaningEl.textContent = '';
    const vocab = song.vocab
      .map(([w, m]) => ({ w, m, toks: w.split(/\s+/).map(normalizeAr).filter(Boolean) }))
      .filter((v) => v.toks.length);
    const tokMatch = (tok, key) => tok === key || ['و', 'ب', 'ل', 'ف', 'ال', 'وال', 'بال', 'لل'].some((p) => tok === p + key);
    const words = [];

    lines.forEach((line) => {
      const p = h('p', { class: 'lyric-line' });
      const toks = line.split(/\s+/).filter(Boolean);
      let i = 0;
      while (i < toks.length) {
        const match = vocab.find((v) => v.toks.every((t, k) => toks[i + k] && tokMatch(normalizeAr(toks[i + k]), t)));
        const n = match ? match.toks.length : 1;
        const spans = [];
        for (let k = 0; k < n; k++) {
          const sp = h('span', { class: 'w' }, toks[i + k]);
          spans.push(sp);
          words.push(sp);
        }
        if (match) {
          const kids = [];
          spans.forEach((sp, k) => { if (k) kids.push(' '); kids.push(sp); });
          p.append(h('button', {
            type: 'button', class: 'vocab', title: match.m,
            onclick: () => { if (meaningEl) meaningEl.replaceChildren(h('strong', null, match.w + ': '), match.m); },
          }, ...kids), ' ');
        } else {
          p.append(spans[0], ' ');
        }
        i += n;
      }
      if (words.length) words[words.length - 1].dataset.eol = '1';
      container.append(p);
    });
    return words;
  },

  // Highlight words one per beat. Returns {stop()}.
  karaoke(words, { bpm, withRhythm, onEnd }) {
    Sound.ensure();
    const beat = 60 / bpm;
    const bus = Sound.bus();
    const lead = withRhythm ? 4 * beat : 0.6;
    const t0 = Sound.now() + 0.15 + lead;
    const times = [];
    let t = t0;
    words.forEach((w) => { times.push(t); t += beat; if (w.dataset.eol) t += beat; });
    const end = t;

    if (withRhythm) {
      for (let k = 0; k < 4; k++) Sound.click(t0 - (4 - k) * beat, bus, k === 0);
      const pat = (isYoung() ? Drum.RHYTHMS.maqsum.young : Drum.RHYTHMS.maqsum.old).split('');
      const step = beat / 2;
      for (let x = t0, i = 0; x < end - 0.01; x += step, i++) {
        const c = pat[i % pat.length];
        if (c !== '.') Sound.drum(c, x, bus, 0.45);
      }
    }

    let raf = 0;
    let last = -2;
    let finished = false;
    const clear = () => words.forEach((w) => w.classList.remove('cur', 'done'));
    const cleanup = () => {
      cancelAnimationFrame(raf);
      try { bus.disconnect(); } catch (e) { /* ignore */ }
    };
    const tick = () => {
      const now = Sound.now();
      let idx = -1;
      for (let i = 0; i < times.length; i++) if (now >= times[i]) idx = i;
      if (idx !== last) {
        words.forEach((w, i) => { w.classList.toggle('cur', i === idx); w.classList.toggle('done', i < idx); });
        if (words[idx]) words[idx].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        last = idx;
      }
      if (now >= end) {
        finished = true;
        cleanup();
        words.forEach((w) => { w.classList.remove('cur'); w.classList.add('done'); });
        if (onEnd) onEnd(true);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return {
      stop() {
        if (finished) return;
        finished = true;
        cleanup();
        clear();
        if (onEnd) onEnd(false);
      },
    };
  },
};

// --- Read tab ---------------------------------------------------------------
const Read = (() => {
  const els = {};
  let run = null;

  function setBpmDefault() {
    els.bpm.value = isYoung() ? 56 : 80;
    els.bpmVal.textContent = ar(els.bpm.value);
  }

  function renderList() {
    const cur = Songs.current();
    els.list.replaceChildren(
      ...Songs.list().map((s) => h('button', {
        type: 'button', class: 'song-chip' + (cur && s.id === cur.id ? ' active' : ''),
        'aria-pressed': String(!!cur && s.id === cur.id),
        onclick: () => { stop(); Songs.select(s.id); },
      },
      h('span', { class: 'song-title' }, s.title),
      h('small', null, (s.info && s.info.occasion) || 'أغنية'),
      s.reviewed ? h('span', { class: 'tag ok' }, '✔ مُراجَعة') : h('span', { class: 'tag' }, 'مسودة'))),
      h('button', { type: 'button', class: 'song-chip add', onclick: addSong }, '+ أغنية جديدة'),
    );
  }

  function renderSong() {
    const song = Songs.current();
    if (!song) {
      els.meta.textContent = 'لا توجد أغانٍ. أضيفي أغنية جديدة.';
      els.lyrics.replaceChildren();
      els.start.disabled = true;
      return;
    }
    // editor
    els.edTitle.value = song.title;
    els.edLyrics.value = song.lyrics.join('\n');
    els.edVocab.value = song.vocab.map(([w, m]) => `${w}: ${m}`).join('\n');
    // card
    const info = song.info || {};
    els.cSource.value = info.source || '';
    els.cRegion.value = info.region || '';
    els.cOccasion.value = info.occasion || '';
    els.cUrl.value = info.url || '';
    els.cNotes.value = info.notes || '';
    els.cReviewed.checked = !!song.reviewed;

    const lines = Songs.linesFor(song);
    const metaParts = [];
    if (song.lyrics.length) {
      metaParts.push(isYoung() && lines.length < song.lyrics.length
        ? `مستوى الصغار: تقرئين ${ar(lines.length)} من ${ar(song.lyrics.length)} أسطر.`
        : `الأغنية كاملة: ${ar(song.lyrics.length)} أسطر.`);
      metaParts.push('الكلمات المسطّرة لها شرح: المسيها.');
    }
    if (!song.reviewed) metaParts.push('⚠ مسودة تحتاج مراجعة مع مختص.');
    els.meta.textContent = metaParts.join(' ');

    if (!lines.length) {
      els.lyrics.replaceChildren(h('p', { class: 'empty' }, 'لا توجد كلمات بعد. أضيفيها من «✏️ إضافة الكلمات وشرح المفردات».'));
      els.start.disabled = true;
    } else {
      Lyrics.build(els.lyrics, song, lines, els.meaning);
      els.start.disabled = false;
    }
  }

  function render() { renderList(); renderSong(); }

  function addSong() {
    stop();
    const song = { id: 's' + Date.now(), title: 'أغنية جديدة', lyrics: [], vocab: [], info: {}, reviewed: false };
    Songs.save(song);
    Songs.select(song.id);
    els.editor.open = true;
    els.edTitle.focus();
    els.edTitle.select();
  }

  function saveEditor() {
    const song = Object.assign({}, Songs.current());
    if (!song.id) return;
    song.title = els.edTitle.value.trim() || 'أغنية بلا عنوان';
    song.lyrics = els.edLyrics.value.split('\n').map((l) => l.trim()).filter(Boolean);
    song.vocab = els.edVocab.value.split('\n').map((l) => {
      const i = l.search(/[:：]/);
      if (i < 1) return null;
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }).filter((v) => v && v[0] && v[1]);
    Songs.save(song);
    toast('حُفظت الأغنية ✔');
  }

  function saveCard() {
    const song = Object.assign({}, Songs.current());
    if (!song.id) return;
    song.info = {
      source: els.cSource.value.trim(),
      region: els.cRegion.value.trim(),
      occasion: els.cOccasion.value.trim(),
      url: els.cUrl.value.trim(),
      notes: els.cNotes.value.trim(),
    };
    song.reviewed = els.cReviewed.checked;
    Songs.save(song);
    toast('حُفظت بطاقة الأغنية ✔');
  }

  function deleteSong() {
    const song = Songs.current();
    if (!song) return;
    if (!confirm(`حذف أغنية «${song.title}» من هذا الجهاز؟`)) return;
    stop();
    Songs.remove(song.id);
  }

  function toggle() {
    if (run) { stop(); return; }
    const song = Songs.current();
    if (!song) return;
    const words = Lyrics.build(els.lyrics, song, Songs.linesFor(song), els.meaning);
    if (!words.length) return;
    els.start.textContent = '■ أوقفي';
    run = Lyrics.karaoke(words, {
      bpm: +els.bpm.value,
      withRhythm: els.rhythm.checked,
      onEnd: (complete) => {
        run = null;
        els.start.textContent = '▶ ابدئي القراءة';
        if (complete) {
          toast('أحسنتِ! قرأتِ الأغنية حتى النهاية 📖');
          Progress.once(`read:${song.id}:${Store.s.level}`, 15, 2);
          Progress.award('reader');
          Bus.emit('done', 'read', {});
        }
      },
    });
  }

  function stop() { if (run) run.stop(); }

  function init() {
    Object.assign(els, {
      list: $('#songList'), meta: $('#readMeta'), lyrics: $('#readLyrics'), meaning: $('#readMeaning'),
      bpm: $('#readBpm'), bpmVal: $('#readBpmVal'), rhythm: $('#readRhythm'), start: $('#readStart'),
      editor: $('#songEditor'), edTitle: $('#edTitle'), edLyrics: $('#edLyrics'), edVocab: $('#edVocab'),
      cSource: $('#cardSource'), cRegion: $('#cardRegion'), cOccasion: $('#cardOccasion'),
      cUrl: $('#cardUrl'), cNotes: $('#cardNotes'), cReviewed: $('#cardReviewed'),
    });
    els.bpm.addEventListener('input', () => { els.bpmVal.textContent = ar(els.bpm.value); });
    els.start.addEventListener('click', toggle);
    $('#edSave').addEventListener('click', saveEditor);
    $('#edDelete').addEventListener('click', deleteSong);
    $('#cardSave').addEventListener('click', saveCard);
    setBpmDefault();
    render();
    Bus.on('song', () => { stop(); render(); });
    Bus.on('songs', () => { stop(); render(); });
    Bus.on('level', () => { stop(); setBpmDefault(); render(); });
  }

  return { init, stop, bpm: () => +els.bpm.value };
})();

// --- Vocabulary quiz -----------------------------------------------------------
const Vocab = (() => {
  const els = {};
  let quiz = null;

  function say(msg, kind = '') {
    els.feedback.textContent = msg;
    els.feedback.className = 'feedback ' + kind;
  }

  function renderGlossary() {
    const all = Songs.allVocab();
    if (!all.length) { els.glossary.replaceChildren(h('p', { class: 'empty' }, 'لا توجد مفردات بعد.')); return; }
    els.glossary.replaceChildren(...all.flatMap((v) => [
      h('dt', null, v.word), h('dd', null, v.meaning, h('small', null, ` — ${v.song}`)),
    ]));
  }

  function start() {
    const all = Songs.allVocab();
    els.result.replaceChildren();
    if (all.length < 3) {
      els.q.textContent = 'نحتاج ٣ كلمات على الأقل مع شرحها. أضيفيها من تبويب «قراءة».';
      return;
    }
    const total = Math.min(5, all.length);
    quiz = { items: shuffle(all).slice(0, total), all, n: 0, correct: 0, total };
    next();
  }

  function next() {
    if (quiz.n >= quiz.total) { finish(); return; }
    const item = quiz.items[quiz.n++];
    const wrong = shuffle(quiz.all.filter((v) => v.word !== item.word)).slice(0, isYoung() ? 2 : 3);
    const options = shuffle([item, ...wrong]);
    quiz.cur = { item, options, answered: false };
    els.q.replaceChildren(`سؤال ${ar(quiz.n)} من ${ar(quiz.total)}: ما معنى `, h('strong', null, `«${item.word}»`), ` في أغنية «${item.song}»؟`);
    els.answers.replaceChildren(...options.map((o, i) => h('button', {
      type: 'button', class: 'btn answer', onclick: () => answer(i),
    }, o.meaning)));
    els.next.disabled = true;
    say('');
  }

  function answer(i) {
    const c = quiz && quiz.cur;
    if (!c || c.answered) return;
    c.answered = true;
    const right = c.options.indexOf(c.item);
    $$('.answer', els.answers).forEach((b, k) => {
      b.disabled = true;
      if (k === right) b.classList.add('right');
      else if (k === i) b.classList.add('wrong');
    });
    if (i === right) { quiz.correct++; Progress.addPoints(2); say('صحيح!', 'good'); }
    else say(`المعنى الصحيح: ${c.item.meaning}`, 'bad');
    els.next.disabled = false;
    els.next.textContent = quiz.n >= quiz.total ? 'النتيجة ←' : 'التالي ←';
    els.next.focus();
  }

  function finish() {
    const pct = Math.round((quiz.correct / quiz.total) * 100);
    els.answers.replaceChildren();
    els.q.textContent = 'انتهت الأسئلة.';
    els.next.disabled = true;
    els.result.replaceChildren(h('p', { class: 'big' }, `${ar(quiz.correct)} من ${ar(quiz.total)} (${ar(pct)}٪)`));
    Bus.emit('done', 'vocab', { pct });
    if (pct >= 80) {
      Progress.award('words');
      Progress.once(`words:${Store.s.level}`, 10);
      say('فهمتِ كلمات أغانينا!', 'good');
    } else say('راجعي القاموس في الأسفل ثم جرّبي مجددًا.');
    quiz = null;
  }

  function init() {
    Object.assign(els, {
      q: $('#vqQ'), answers: $('#vqAnswers'), feedback: $('#vqFeedback'),
      result: $('#vqResult'), next: $('#vqNext'), glossary: $('#glossary'),
    });
    $('#vqStart').addEventListener('click', start);
    els.next.addEventListener('click', () => { if (quiz) next(); });
    renderGlossary();
    Bus.on('songs', renderGlossary);
  }

  return { init };
})();

// --- Voice tab -----------------------------------------------------------------
const Voice = (() => {
  const els = {};
  let rec = null;
  let run = null;
  let urls = [];

  function renderSongs() {
    const cur = Songs.current();
    els.song.replaceChildren(...Songs.list().map((s) => h('option', { value: s.id, selected: cur && s.id === cur.id }, s.title)));
    renderLyrics();
  }

  function renderLyrics() {
    const song = Songs.current();
    if (!song || !song.lyrics.length) {
      els.lyrics.replaceChildren(h('p', { class: 'empty' }, 'يمكنك التسجيل دون كلمات، أو إضافة الكلمات من تبويب «قراءة».'));
      return [];
    }
    return Lyrics.build(els.lyrics, song, Songs.linesFor(song), null);
  }

  async function renderList() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    let items = [];
    try { items = await DB.all('recordings'); } catch (e) { /* storage unavailable */ }
    if (!items.length) {
      els.list.replaceChildren(h('li', { class: 'empty' }, 'لا توجد تسجيلات بعد.'));
      return;
    }
    els.list.replaceChildren(...items.reverse().map((r) => {
      const url = URL.createObjectURL(r.blob);
      urls.push(url);
      const ext = (r.blob.type.split('/')[1] || 'webm').split(';')[0];
      return h('li', null,
        h('div', { class: 'rec-head' },
          h('strong', null, r.title),
          h('small', null, ` — ${fmtDate(r.createdAt)} · ${fmtClock(r.duration || 0)} · ${r.level === 'old' ? 'كبار' : 'صغار'}`)),
        h('audio', { controls: true, preload: 'none', src: url }),
        h('div', { class: 'rec-actions' },
          h('a', { class: 'btn ghost small', href: url, download: `${r.title}.${ext}` }, '⬇ تنزيل'),
          h('button', {
            type: 'button', class: 'btn ghost small danger',
            onclick: async () => {
              if (!confirm('حذف هذا التسجيل نهائيًا؟')) return;
              await DB.del('recordings', r.id);
              Bus.emit('data');
            },
          }, '🗑 حذف')));
    }));
  }

  function init() {
    Object.assign(els, {
      song: $('#voiceSong'), consent: $('#voiceConsent'), btn: $('#voiceRec'),
      time: $('#voiceTime'), lyrics: $('#voiceLyrics'), list: $('#recList'), support: $('#voiceSupport'),
    });
    els.support.textContent = Recorder.whyNot();
    els.song.addEventListener('change', () => Songs.select(els.song.value));

    rec = Recorder.bind({
      button: els.btn, timeEl: els.time,
      labelStart: '● ابدئي التسجيل', labelStop: '■ أوقفي واحفظي',
      canStart: () => els.consent.checked,
      onStart: () => {
        els.song.disabled = true;
        const words = renderLyrics();
        if (words.length) run = Lyrics.karaoke(words, { bpm: Read.bpm(), withRhythm: false, onEnd: () => { run = null; } });
      },
      onStop: () => {
        els.song.disabled = false;
        if (run) run.stop();
      },
      onBlob: async (blob, secs) => {
        const song = Songs.current();
        try {
          await DB.add('recordings', {
            title: song ? song.title : 'تسجيل', songId: song ? song.id : '', level: Store.s.level,
            createdAt: Date.now(), duration: secs, blob,
          });
        } catch (e) {
          toast('تعذّر حفظ التسجيل على هذا الجهاز.', 'bad');
          return;
        }
        toast('حُفظ تسجيلك على هذا الجهاز 🎤');
        Progress.once('voice:first', 15, 3);
        Progress.award('voice');
        Bus.emit('data');
      },
    });
    els.consent.addEventListener('change', rec.refresh);

    renderSongs();
    renderList();
    Bus.on('song', () => { if (!rec.recording) renderSongs(); });
    Bus.on('songs', () => { if (!rec.recording) renderSongs(); });
    Bus.on('level', () => { if (!rec.recording) renderLyrics(); });
    Bus.on('data', renderList);
  }

  function stop() { if (rec && rec.recording) rec.stop(); }

  return { init, stop };
})();
