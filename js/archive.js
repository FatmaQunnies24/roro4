'use strict';
// School archive: songs documented from grandparents, stored on this device,
// with export/import so the teacher can collect them from several devices.

const Archive = (() => {
  const els = {};
  let rec = null;
  let pending = null; // {blob, secs} recorded but not yet saved
  let urls = [];

  function clearPreview() {
    if (pending && pending.url) URL.revokeObjectURL(pending.url);
    pending = null;
    els.preview.replaceChildren();
  }

  function showPreview() {
    els.preview.replaceChildren(
      h('p', { class: 'hint' }, `تسجيل جاهز (${fmtClock(pending.secs)}). سيُحفظ مع الأغنية.`),
      h('audio', { controls: true, src: pending.url }),
      h('button', { type: 'button', class: 'btn ghost small danger', onclick: clearPreview }, 'حذف التسجيل'),
    );
  }

  async function save(e) {
    e.preventDefault();
    const title = els.title.value.trim();
    if (!title) { els.title.focus(); return; }
    if (rec.recording) { toast('أوقفي التسجيل أولًا.', 'bad'); return; }
    if (pending && !els.consent.checked) { toast('موافقة الراوي مطلوبة لحفظ التسجيل.', 'bad'); return; }
    const item = {
      title,
      narrator: els.narrator.value.trim(),
      relation: els.relation.value,
      town: els.town.value.trim(),
      occasion: els.occasion.value.trim(),
      lyrics: els.lyrics.value.trim(),
      notes: els.notes.value.trim(),
      student: els.student.value.trim(),
      consent: els.consent.checked,
      createdAt: Date.now(),
      blob: pending ? pending.blob : null,
      duration: pending ? pending.secs : 0,
    };
    try {
      await DB.add('archive', item);
    } catch (err) {
      toast('تعذّر الحفظ على هذا الجهاز.', 'bad');
      return;
    }
    els.form.reset();
    clearPreview();
    rec.refresh();
    toast('أُضيفت الأغنية إلى أرشيف المدرسة 📜');
    Progress.addPoints(25);
    Progress.award('memory');
    Bus.emit('data');
  }

  function field(label, value) {
    return value ? h('p', null, h('strong', null, label + ': '), value) : null;
  }

  async function renderList() {
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    let items = [];
    try { items = await DB.all('archive'); } catch (e) { /* unavailable */ }
    if (!items.length) {
      els.list.replaceChildren(h('p', { class: 'empty' }, 'الأرشيف فارغ بعد. وثّقي أول أغنية.'));
      return;
    }
    els.list.replaceChildren(...items.reverse().map((it) => {
      let audio = null;
      if (it.blob) {
        const url = URL.createObjectURL(it.blob);
        urls.push(url);
        audio = h('audio', { controls: true, preload: 'none', src: url });
      }
      const who = [it.narrator, it.relation].filter(Boolean).join(' — ');
      return h('details', { class: 'arch-item' },
        h('summary', null, h('strong', null, it.title), h('small', null, ` ${who ? '· ' + who : ''} · ${fmtDate(it.createdAt)}`)),
        field('البلدة', it.town),
        field('المناسبة', it.occasion),
        it.lyrics ? h('pre', { class: 'arch-lyrics' }, it.lyrics) : null,
        field('ملاحظات', it.notes),
        field('وثّقها', it.student),
        audio,
        h('div', { class: 'rec-actions' },
          h('button', {
            type: 'button', class: 'btn ghost small danger',
            onclick: async () => {
              if (!confirm(`حذف «${it.title}» من الأرشيف على هذا الجهاز؟`)) return;
              await DB.del('archive', it.id);
              Bus.emit('data');
            },
          }, '🗑 حذف')));
    }));
  }

  async function exportAll() {
    const items = await DB.all('archive');
    if (!items.length) { toast('الأرشيف فارغ.'); return; }
    const out = [];
    for (const it of items) {
      const copy = Object.assign({}, it);
      delete copy.id;
      copy.audio = it.blob ? await blobToDataURL(it.blob) : null;
      delete copy.blob;
      out.push(copy);
    }
    const data = JSON.stringify({ app: 'turathna', version: 1, exportedAt: new Date().toISOString(), items: out }, null, 1);
    const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    const a = h('a', { href: url, download: `archive-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function importFile(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== 'turathna' || !Array.isArray(data.items)) throw new Error('bad file');
      const existing = await DB.all('archive');
      const sig = (x) => `${x.title}|${x.createdAt}`;
      const have = new Set(existing.map(sig));
      let added = 0;
      for (const raw of data.items) {
        if (!raw || typeof raw.title !== 'string' || have.has(sig(raw))) continue;
        const item = {
          title: String(raw.title).slice(0, 200),
          narrator: String(raw.narrator || ''), relation: String(raw.relation || ''),
          town: String(raw.town || ''), occasion: String(raw.occasion || ''),
          lyrics: String(raw.lyrics || ''), notes: String(raw.notes || ''),
          student: String(raw.student || ''), consent: !!raw.consent,
          createdAt: Number(raw.createdAt) || Date.now(), duration: Number(raw.duration) || 0,
          blob: null,
        };
        if (typeof raw.audio === 'string' && raw.audio.startsWith('data:audio/')) item.blob = await dataURLToBlob(raw.audio);
        await DB.add('archive', item);
        added++;
      }
      toast(added ? `استُوردت ${ar(added)} أغنية ✔` : 'لا توجد أغانٍ جديدة في الملف.');
      Bus.emit('data');
    } catch (e) {
      toast('الملف غير صالح. اختاري ملف أرشيف صدّرته المنصة.', 'bad');
    }
  }

  function init() {
    Object.assign(els, {
      form: $('#docForm'), title: $('#docTitle'), narrator: $('#docNarrator'), relation: $('#docRelation'),
      town: $('#docTown'), occasion: $('#docOccasion'), lyrics: $('#docLyrics'), notes: $('#docNotes'),
      student: $('#docStudent'), consent: $('#docConsent'), preview: $('#docPreview'), list: $('#archiveList'),
    });
    rec = Recorder.bind({
      button: $('#docRec'), timeEl: $('#docTime'),
      labelStart: '● سجّلي صوت الراوي', labelStop: '■ أوقفي التسجيل',
      canStart: () => els.consent.checked,
      onStart: clearPreview,
      onBlob: (blob, secs) => {
        pending = { blob, secs, url: URL.createObjectURL(blob) };
        showPreview();
      },
      maxSec: 600,
    });
    els.consent.addEventListener('change', rec.refresh);
    els.form.addEventListener('submit', save);
    els.form.addEventListener('reset', () => setTimeout(rec.refresh));
    $('#docExport').addEventListener('click', exportAll);
    $('#docImport').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (f) importFile(f);
      e.target.value = '';
    });
    if (!Recorder.supported()) $('#docTime').textContent = Recorder.whyNot();
    renderList();
    Bus.on('data', renderList);
  }

  function stop() { if (rec && rec.recording) rec.stop(); }

  return { init, stop };
})();
