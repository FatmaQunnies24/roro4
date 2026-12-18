'use strict';
// Small shared helpers used by every module.

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

// Format a number with Arabic-Indic digits.
const ar = (n) => Number(n).toLocaleString('ar-EG', { maximumFractionDigits: 0 });

// Tiny element builder: h('div', {class: 'x', onclick: fn}, 'text', child)
function h(tag, attrs, ...kids) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    node.append(kid.nodeType ? kid : String(kid));
  }
  return node;
}

function toast(msg, kind = '') {
  const box = $('#toasts');
  if (!box) return;
  const t = h('div', { class: 'toast ' + kind, role: 'status' }, msg);
  box.append(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3100);
}

// True when a key event comes from a text field (so shortcuts must not fire).
function isTyping(e) {
  const t = e.target;
  if (!t || !t.tagName) return false;
  if (t.isContentEditable) return true;
  if (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return true;
  if (t.tagName === 'INPUT') return !['range', 'checkbox', 'radio', 'button'].includes(t.type);
  return false;
}

// Minimal event bus between modules.
const Bus = {
  _h: {},
  on(ev, fn) { (this._h[ev] || (this._h[ev] = [])).push(fn); },
  emit(ev, ...args) { (this._h[ev] || []).forEach((fn) => fn(...args)); },
};

// Normalise Arabic for loose matching (drop diacritics, unify alef/ta marbuta/ya).
function normalizeAr(s) {
  return String(s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function fmtDate(ts) {
  return new Date(ts).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
}

function fmtClock(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return ar(m) + ':' + (s < 10 ? '٠' : '') + ar(s);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const isYoung = () => Store.s.level === 'young';

// --- Notes -------------------------------------------------------------
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const hzToMidi = (f) => 69 + 12 * Math.log2(f / 440);

// Keyed by pitch class * 2 so quarter tones (x.5) fit.
const NOTE_NAMES = {
  0: 'دو', 2: 'دو♯', 4: 'ري', 6: 'مي♭', 7: 'مي نصف♭', 8: 'مي', 10: 'فا', 12: 'فا♯',
  14: 'صول', 16: 'صول♯', 18: 'لا', 20: 'سي♭', 21: 'سي نصف♭', 22: 'سي',
};

function noteName(midi, withOctave = true) {
  const pc = ((midi % 12) + 12) % 12;
  const name = NOTE_NAMES[Math.round(pc * 2)] || '';
  const octave = Math.floor(Math.round(midi * 2) / 24) - 1;
  return withOctave ? `${name} ${ar(octave)}` : name;
}
