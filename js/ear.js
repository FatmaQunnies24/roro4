'use strict';
// Ear training: higher/lower, dum or tak, which instrument.

const Ear = (() => {
  const TOTAL = 5;
  const els = {};
  let round = null;
  let q = null;
  let bus = null;

  function intro() {
    els.intro.textContent = isYoung()
      ? 'خمسة أسئلة: هل النغمة الثانية أعلى أم أخفض؟ وهل الضربة دُم أم تَك؟'
      : 'خمسة أسئلة أصعب: فروق صغيرة بين النغمات (حتى ربع التون)، وتمييز صوت العود والشبابة والأرغن.';
  }

  function say(msg, kind = '') {
    els.feedback.textContent = msg;
    els.feedback.className = 'feedback ' + kind;
  }

  function makeQuestion() {
    const young = isYoung();
    const type = pick(young ? ['pitch', 'pitch', 'drum'] : ['pitch', 'pitch', 'inst']);
    if (type === 'pitch') {
      const base = 60 + Math.floor(Math.random() * 10);
      const iv = young ? pick([3, 4, 5, 7]) * pick([1, -1]) : pick([0, 0.5, -0.5, 1, -1, 2, -2]);
      const answers = young ? ['أعلى ⬆', 'أخفض ⬇'] : ['أعلى ⬆', 'أخفض ⬇', 'نفس النغمة ='];
      const correct = iv > 0 ? 0 : iv < 0 ? 1 : 2;
      const explain = iv === 0 ? 'النغمتان متطابقتان.'
        : Math.abs(iv) === 0.5 ? 'الفرق ربع تون فقط، وهو ما يميّز المقامات العربية!'
          : `الفرق ${Math.abs(iv) >= 3 ? 'كبير' : 'صغير'}.`;
      return {
        text: young ? 'استمعي إلى النغمتين: هل الثانية أعلى أم أخفض؟' : 'هل النغمة الثانية أعلى أم أخفض أم نفسها؟',
        answers, correct, explain,
        play(t, d) {
          Sound.shababa(midiToHz(base), t, 0.6, d);
          Sound.shababa(midiToHz(base + iv), t + 0.9, 0.6, d);
        },
      };
    }
    if (type === 'drum') {
      const isDum = Math.random() < 0.5;
      return {
        text: 'هل هذه الضربة دُم أم تَك؟',
        answers: ['دُم (غليظة)', 'تَك (حادّة)'], correct: isDum ? 0 : 1,
        explain: isDum ? 'الدُم تُضرب في وسط الدربكة فيخرج صوت عميق.' : 'التَك تُضرب على الحافة فيخرج صوت حادّ.',
        play(t, d) { Sound.drum(isDum ? 'D' : 'T', t, d); Sound.drum(isDum ? 'D' : 'T', t + 0.6, d); },
      };
    }
    const insts = [['oud', 'عود'], ['shababa', 'شبابة'], ['organ', 'أرغن']];
    const k = Math.floor(Math.random() * 3);
    const m = 60 + Math.floor(Math.random() * 7);
    return {
      text: 'أي آلة تعزف الآن؟',
      answers: insts.map((x) => x[1]), correct: k,
      explain: ['العود وتري: صوته يُنقر ثم يخفت.', 'الشبابة نفخية: صوتها ممتد وفيه نَفَس.', 'الأرغن أنابيب: صوته ثابت ممتلئ.'][k],
      play(t, d) {
        const name = insts[k][0];
        const shift = name === 'oud' ? -12 : 0;
        [0, 2, 4].forEach((s, j) => Sound.instrument(name, midiToHz(m + s + shift), t + j * 0.55, 0.45, d));
      },
    };
  }

  function playQ() {
    if (!q) return;
    if (bus) { try { bus.disconnect(); } catch (e) { /* ignore */ } }
    bus = Sound.bus();
    q.play(Sound.now() + 0.1, bus);
  }

  function next() {
    if (round.n >= TOTAL) { finish(); return; }
    round.n++;
    q = makeQuestion();
    q.answered = false;
    els.q.textContent = `سؤال ${ar(round.n)} من ${ar(TOTAL)}: ${q.text}`;
    els.answers.replaceChildren(...q.answers.map((a, i) => h('button', {
      type: 'button', class: 'btn answer', onclick: () => answer(i),
    }, a)));
    els.next.disabled = true;
    els.replay.disabled = false;
    say('');
    playQ();
  }

  function answer(i) {
    if (!q || q.answered) return;
    q.answered = true;
    const btns = $$('.answer', els.answers);
    btns.forEach((b, k) => {
      b.disabled = true;
      if (k === q.correct) b.classList.add('right');
      else if (k === i) b.classList.add('wrong');
    });
    if (i === q.correct) {
      round.correct++;
      Progress.addPoints(3);
      say('صحيح! ' + q.explain, 'good');
    } else {
      say('ليس تمامًا. ' + q.explain, 'bad');
    }
    els.next.disabled = false;
    els.next.textContent = round.n >= TOTAL ? 'النتيجة ←' : 'التالي ←';
    els.next.focus();
  }

  function finish() {
    q = null;
    els.answers.replaceChildren();
    els.replay.disabled = true;
    els.next.disabled = true;
    els.q.textContent = 'انتهت الجولة.';
    const c = round.correct;
    els.result.replaceChildren(h('p', { class: 'big' }, `أجبتِ ${ar(c)} من ${ar(TOTAL)} إجابات صحيحة`));
    Bus.emit('done', 'ear', { correct: c });
    if (c >= 4) {
      Progress.award('ear');
      Progress.once(`ear:${Store.s.level}`, 10);
      say('أذن موسيقية حقيقية!', 'good');
    } else {
      say('جرّبي جولة جديدة، الأذن تتدرّب بالتكرار.');
    }
    round = null;
  }

  function startRound() {
    Sound.ensure();
    round = { n: 0, correct: 0 };
    els.result.replaceChildren();
    next();
  }

  function stop() {
    if (bus) { try { bus.disconnect(); } catch (e) { /* ignore */ } bus = null; }
  }

  function init() {
    els.intro = $('#earIntro');
    els.q = $('#earQ');
    els.answers = $('#earAnswers');
    els.feedback = $('#earFeedback');
    els.result = $('#earResult');
    els.replay = $('#earReplay');
    els.next = $('#earNext');
    $('#earStart').addEventListener('click', startRound);
    els.replay.addEventListener('click', playQ);
    els.next.addEventListener('click', () => { if (round) next(); });
    intro();
    Bus.on('level', () => {
      intro();
      stop();
      round = null; q = null;
      els.answers.replaceChildren();
      els.q.textContent = 'اضغطي «ابدئي» لتسمعي السؤال الأول.';
      els.replay.disabled = true; els.next.disabled = true;
      say('');
    });
  }

  return { init, stop };
})();
