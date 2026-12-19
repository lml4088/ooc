(() => {
  const base = new URL('./', document.baseURI);
  const files = Array.from({length: 62}, (_, i) =>
    'promo-' + String(i).padStart(3, '0') + '.m4s');
  const mime = 'video/mp4; codecs="avc1.640028,mp4a.40.2"';

  window.oocAttachPromo = video => {
    if (video.dataset.streamAttached) return;
    video.dataset.streamAttached = '1';
    const caption = video.closest('.promo-section')?.querySelector('.promo-title p');
    const original = caption?.textContent || '';
    let stopped = false, busy = false, next = 0, buffer, media, timer;
    const status = text => { if (caption) caption.textContent = text; };
    const get = async name => {
      const response = await fetch(new URL(name, base));
      if (!response.ok) throw new Error(name + ' HTTP ' + response.status);
      return response.arrayBuffer();
    };
    const fallback = async () => {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      video.removeEventListener('timeupdate', pump);
      video.removeEventListener('playing', pump);
      video.removeEventListener('play', pump);
      video.removeEventListener('error', mediaError);
      video.removeAttribute('src');
      video.load();
      video.dataset.streamState = 'loading';
      status('正在加载宣传片…');
      try {
        const names = ['promo-init.mp4', ...files];
        const parts = new Array(names.length);
        let cursor = 0, finished = 0;
        async function worker() {
          while (cursor < names.length) {
            const i = cursor++;
            parts[i] = await get(names[i]);
            finished++;
            status('正在加载宣传片… ' + Math.round(finished / names.length * 100) + '%');
          }
        }
        await Promise.all(Array.from({length: 6}, worker));
        video.src = URL.createObjectURL(new Blob(parts, {type: 'video/mp4'}));
        video.addEventListener('error', () => {
          video.dataset.streamState = 'error';
          status('浏览器无法播放宣传片。');
        }, {once: true});
        video.dataset.streamState = 'ready';
        status(original);
        video.dispatchEvent(new Event('ooc:stream-ready'));
      } catch (error) {
        video.dataset.streamState = 'error';
        video.dataset.streamError = String(error);
        status('宣传片加载失败，请检查视频分段文件。');
      }
    };
    const mediaError = () => { if (!stopped) fallback(); };
    const append = bytes => new Promise((resolve, reject) => {
      const done = () => { buffer.removeEventListener('error', fail); resolve(); };
      const fail = () => { buffer.removeEventListener('updateend', done); reject(new Error('Buffer error')); };
      buffer.addEventListener('updateend', done, {once: true});
      buffer.addEventListener('error', fail, {once: true});
      try { buffer.appendBuffer(bytes); }
      catch (error) {
        buffer.removeEventListener('updateend', done);
        buffer.removeEventListener('error', fail);
        reject(error);
      }
    });
    async function pump() {
      if (stopped || busy || !buffer || media.readyState !== 'open') return;
      busy = true;
      try {
        const end = () => buffer.buffered.length ? buffer.buffered.end(buffer.buffered.length - 1) : 0;
        while (!stopped && next < files.length &&
               (!video.paused || video.readyState < 2) && end() - video.currentTime < 18) {
          await append(await get(files[next]));
          next++;
        }
        if (!stopped && next === files.length && media.readyState === 'open') media.endOfStream();
      } catch (_) { fallback(); }
      finally { busy = false; }
    }
    if (!window.MediaSource || !MediaSource.isTypeSupported(mime)) {
      fallback();
      return;
    }
    try {
      media = new MediaSource();
      const url = URL.createObjectURL(media);
      timer = setTimeout(fallback, 12000);
      video.addEventListener('error', mediaError);
      media.addEventListener('sourceopen', async () => {
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        if (stopped) return;
        try {
          timer = setTimeout(() => { if (video.readyState < 2) fallback(); }, 15000);
          video.addEventListener('loadeddata', () => clearTimeout(timer), {once: true});
          buffer = media.addSourceBuffer(mime);
          await append(await get('promo-init.mp4'));
          video.addEventListener('timeupdate', pump);
          video.addEventListener('playing', pump);
          video.addEventListener('play', pump);
          await pump();
        } catch (_) { fallback(); }
      }, {once: true});
      video.src = url;
    } catch (_) { fallback(); }
  };
})();

