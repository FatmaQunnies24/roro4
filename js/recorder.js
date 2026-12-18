'use strict';
// Microphone recording with MediaRecorder. Audio never leaves the device.

const Recorder = {
  supported() {
    return !!(window.isSecureContext && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  },

  whyNot() {
    if (!window.isSecureContext) return 'التسجيل يحتاج فتح الموقع عبر https أو من localhost (راجعي ملف README).';
    if (!this.supported()) return 'هذا المتصفح لا يدعم التسجيل. جرّبي Chrome أو Edge أو Safari حديثًا.';
    return '';
  },

  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const mime = types.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m));
    const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise((resolve) => {
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        resolve(new Blob(chunks, { type: mr.mimeType || mime || 'audio/webm' }));
      };
    });
    mr.start(250);
    return {
      stop() { if (mr.state !== 'inactive') mr.stop(); return done; },
    };
  },

  // Wire a record/stop toggle button with a timer.
  bind({ button, timeEl, labelStart, labelStop, canStart, onStart, onStop, onBlob, maxSec = 300 }) {
    let handle = null;
    let timer = null;
    let started = 0;
    let busy = false;

    const refresh = () => {
      if (handle) { button.disabled = false; return; }
      button.disabled = busy || !this.supported() || !canStart();
    };

    const stop = async () => {
      if (!handle) return;
      const hnd = handle;
      handle = null;
      clearInterval(timer);
      button.classList.remove('on');
      button.textContent = labelStart;
      const secs = (Date.now() - started) / 1000;
      if (onStop) onStop();
      busy = true; refresh();
      try {
        const blob = await hnd.stop();
        if (blob.size) await onBlob(blob, secs);
      } finally {
        busy = false;
        timeEl.textContent = '';
        refresh();
      }
    };

    button.addEventListener('click', async () => {
      if (handle) { stop(); return; }
      if (!canStart()) return;
      try {
        busy = true; refresh();
        handle = await this.start();
      } catch (e) {
        toast('لم نتمكن من فتح الميكروفون. تأكدي من السماح للمتصفح باستخدامه.', 'bad');
        return;
      } finally {
        busy = false;
        refresh();
      }
      started = Date.now();
      button.classList.add('on');
      button.textContent = labelStop;
      timeEl.textContent = '● ' + fmtClock(0);
      timer = setInterval(() => {
        const secs = (Date.now() - started) / 1000;
        timeEl.textContent = '● ' + fmtClock(secs);
        if (secs >= maxSec) stop();
      }, 250);
      if (onStart) onStart();
    });

    refresh();
    return { refresh, stop, get recording() { return !!handle; } };
  },
};

function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function dataURLToBlob(url) {
  const res = await fetch(url);
  return res.blob();
}
