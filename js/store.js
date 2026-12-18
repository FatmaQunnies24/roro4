'use strict';
// Progress and settings live in localStorage; recordings and the archive live in IndexedDB.

const Store = (() => {
  const KEY = 'turathna:v1';
  const defaults = () => ({
    points: 0,
    level: 'young',
    badges: {},        // badgeId -> timestamp
    best: {},          // exercise key -> best stars
    oldThree: {},      // {drum: true, oud: true} three stars at the older level
    organ: {},         // challengeId -> true
    seenPipes: [],
    songs: {},         // songId -> edited or added song
    deletedSongs: [],
    currentSong: 'zarif',
    team: {},
    certName: '',
    name: '',
    onboarded: false,
    daily: {},         // 'YYYY-MM-DD' -> true
    dailyCount: null,  // {day, n} for counted daily tasks
  });

  let s = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    s = Object.assign(defaults(), saved);
  } catch (e) { /* corrupted or blocked storage: start fresh */ }

  const listeners = [];
  return {
    get s() { return s; },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ }
      listeners.forEach((fn) => fn());
    },
    onChange(fn) { listeners.push(fn); },
    resetProgress() {
      const keep = {
        songs: s.songs, deletedSongs: s.deletedSongs, team: s.team, currentSong: s.currentSong,
        level: s.level, name: s.name, onboarded: s.onboarded, certName: s.certName,
      };
      s = Object.assign(defaults(), keep);
      this.save();
    },
  };
})();

const DB = (() => {
  let opening = null;

  function open() {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open('turathna', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('recordings')) db.createObjectStore('recordings', { keyPath: 'id', autoIncrement: true });
        if (!db.objectStoreNames.contains('archive')) db.createObjectStore('archive', { keyPath: 'id', autoIncrement: true });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return opening;
  }

  function run(store, mode, fn) {
    return open().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode);
      const req = fn(tx.objectStore(store));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    }));
  }

  return {
    add: (store, obj) => run(store, 'readwrite', (os) => os.add(obj)),
    all: (store) => run(store, 'readonly', (os) => os.getAll()),
    del: (store, id) => run(store, 'readwrite', (os) => os.delete(id)),
    count: (store) => run(store, 'readonly', (os) => os.count()),
  };
})();
