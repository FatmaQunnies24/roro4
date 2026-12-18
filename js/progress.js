'use strict';
// Points, badges, ranks and the certificate stations.

const BADGES = [
  { id: 'drum', icon: '🥁', name: 'عازف مبتدئ', how: 'أكملي جولة دربكة بنجمة واحدة على الأقل' },
  { id: 'stars3', icon: '🌟', name: 'ثلاث نجوم', how: 'احصلي على ثلاث نجوم في جولة دربكة' },
  { id: 'guardian', icon: '🛡️', name: 'حارس التراث (كبار)', how: 'ثلاث نجوم في الدربكة وفي العود بمستوى الكبار' },
  { id: 'oud', icon: '🎶', name: 'عازف العود', how: 'أكملي مقطعًا لحنيًا على العود أو الشبابة' },
  { id: 'reader', icon: '📖', name: 'قارئ الأغنية', how: 'اقرئي أغنية حتى نهايتها مع الإرشاد' },
  { id: 'voice', icon: '🎤', name: 'صوتي في التراث', how: 'احفظي أول تسجيل لصوتك' },
  { id: 'memory', icon: '📜', name: 'حافظ الذاكرة', how: 'وثّقي أغنية من جدّتك أو جدّك' },
  { id: 'ear', icon: '👂', name: 'أذن موسيقية', how: 'أجيبي ٤ من ٥ أسئلة في تدريب الأذن' },
  { id: 'words', icon: '🧠', name: 'فاهمة الكلمات', how: 'أجيبي ٨٠٪ من أسئلة المفردات' },
  { id: 'organ', icon: '⛪', name: 'حارس أرغن المهد', how: 'أنجزي محطات رحلة الأرغن الخمس' },
  { id: 'digger', icon: '⛏️', name: 'منقّب الأنابيب', how: 'اكتشفي الأنابيب الثمانية في أرض الدير' },
  { id: 'organExpert', icon: '🎓', name: 'خبير الأرغن', how: 'أجيبي ٨٠٪ من أسئلة أرغن المهد' },
  { id: 'streak', icon: '📅', name: 'مواظبة', how: 'أنجزي تحدّي اليوم ثلاثة أيام متتالية' },
];

// Five stations needed for the certificate.
const STATIONS = ['drum', 'oud', 'reader', 'words', 'memory'];

const RANKS = [
  [0, 'ضيف التراث'],
  [60, 'متعلّم الإيقاع'],
  [150, 'ابن التراث'],
  [300, 'عازف الحارة'],
  [500, 'حارس التراث'],
];

const Progress = {
  addPoints(n) {
    if (!n) return;
    Store.s.points += n;
    Store.save();
    toast('+' + ar(n) + ' ⭐');
  },

  // Points for an exercise: full reward for each new star, a small bonus on replays.
  reward(key, stars, perStar) {
    const best = Store.s.best[key] || 0;
    const gain = Math.max(0, stars - best) * perStar + (stars > 0 ? 2 : 0);
    if (stars > best) Store.s.best[key] = stars;
    this.addPoints(gain);
  },

  // One-time reward (e.g. finishing a song for the first time).
  once(key, points, repeatPoints = 0) {
    if (Store.s.best[key]) { this.addPoints(repeatPoints); return; }
    Store.s.best[key] = 1;
    this.addPoints(points);
  },

  has(id) { return !!Store.s.badges[id]; },

  award(id) {
    if (this.has(id)) return false;
    Store.s.badges[id] = Date.now();
    Store.save();
    const b = BADGES.find((x) => x.id === id);
    if (b) toast('🏅 شارة جديدة: ' + b.icon + ' ' + b.name, 'gold');
    Bus.emit('badge', id);
    return true;
  },

  markOldThree(kind) {
    Store.s.oldThree[kind] = true;
    Store.save();
    if (Store.s.oldThree.drum && Store.s.oldThree.oud) this.award('guardian');
  },

  rank() {
    let i = 0;
    RANKS.forEach((r, k) => { if (Store.s.points >= r[0]) i = k; });
    return { name: RANKS[i][1], min: RANKS[i][0], next: RANKS[i + 1] || null };
  },

  stationsDone() { return STATIONS.filter((id) => this.has(id)).length; },
};
