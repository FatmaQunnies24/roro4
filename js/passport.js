'use strict';
// Heritage passport: badge grid, certificate stations and printable certificate.

const Passport = (() => {
  const els = {};

  function render() {
    els.badges.replaceChildren(...BADGES.map((b) => {
      const on = Progress.has(b.id);
      return h('div', { class: 'badge' + (on ? ' on' : ''), title: b.how },
        h('span', { class: 'badge-icon', 'aria-hidden': 'true' }, b.icon),
        h('strong', null, b.name),
        h('small', null, on ? `فُتحت ${fmtDate(Store.s.badges[b.id])}` : b.how));
    }));
    const done = Progress.stationsDone();
    const names = STATIONS.map((id) => {
      const b = BADGES.find((x) => x.id === id);
      return (Progress.has(id) ? '✔ ' : '◻ ') + b.name;
    });
    els.stations.replaceChildren(
      done >= STATIONS.length
        ? h('strong', null, '🎉 أنجزتِ المحطات الخمس! اكتبي اسمك واطبعي شهادتك.')
        : `أنجزتِ ${ar(done)} من ${ar(STATIONS.length)} محطات للحصول على الشهادة.`,
      h('span', { class: 'station-list' }, names.join(' · ')),
    );
    els.print.disabled = done < STATIONS.length;
    const rl = $('#ranksList');
    if (rl) {
      const cur = Progress.rank().name;
      rl.replaceChildren(...RANKS.map(([min, name]) => h('li', {
        class: (Store.s.points >= min ? 'reached' : '') + (name === cur ? ' current' : ''),
      }, h('strong', null, name), ` — من ${ar(min)} نقطة`)));
    }
  }

  function printCert() {
    const name = els.name.value.trim();
    if (!name) { els.name.focus(); toast('اكتبي الاسم أولًا.'); return; }
    Store.s.certName = name;
    Store.save();
    const earned = BADGES.filter((b) => Progress.has(b.id));
    els.cert.replaceChildren(
      h('div', { class: 'cert-inner' },
        h('div', { class: 'tatreez' }),
        h('p', { class: 'cert-top' }, 'تراثنا يُعزف'),
        h('h1', null, 'شهادة جواز التراث'),
        h('p', null, 'تشهد المنصة بأنّ'),
        h('p', { class: 'cert-name' }, name),
        h('p', null, 'أتمّ/أتمّت محطات رحلة التراث: العزف على الدربكة والعود، وقراءة الأغنية وفهم كلماتها، وتوثيق أغنية من ذاكرة الكبار.'),
        h('p', { class: 'cert-badges' }, earned.map((b) => `${b.icon} ${b.name}`).join('  ·  ')),
        h('p', null, `النقاط: ${ar(Store.s.points)} ⭐ — الرتبة: ${Progress.rank().name}`),
        h('p', { class: 'cert-date' }, fmtDate(Date.now())),
        h('div', { class: 'cert-sign' }, h('span', null, 'توقيع المعلم/ة'), h('span', null, 'ختم المدرسة')),
        h('div', { class: 'tatreez' })));
    document.body.classList.add('printing-cert');
    window.print();
  }

  function init() {
    els.badges = $('#badges');
    els.stations = $('#stations');
    els.name = $('#certName');
    els.print = $('#certPrint');
    els.cert = $('#certificate');
    els.name.value = Store.s.certName || '';
    els.print.addEventListener('click', printCert);
    window.addEventListener('afterprint', () => document.body.classList.remove('printing-cert'));
    render();
    Store.onChange(render);
  }

  return { init };
})();
