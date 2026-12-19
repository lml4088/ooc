(() => {
  const base = new URL('promo-media/', document.baseURI);
  const files = Array.from({length: 13}, (_, i) =>
    'promo-' + String(i).padStart(3, '0') + '.m4s');
  const mime = 'video/mp4; codecs="avc1.640028,mp4a.40.2"';

  window.oocAttachPromo = video => {
    if (video.dataset.streamAttached) return;
    video.dataset.streamAttached = '1';
    let stopped = false;
    let busy = false;
    let next = 0;
    let buffer;
    let media;

    const nativeHls = () => Boolean(video.canPlayType('application/vnd.apple.mpegurl'));
    const fallback = () => {
      if (stopped) return;
      stopped = true;
      video.removeEventListener('timeupdate', pump);
      video.removeEventListener('playing', pump);
      if (nativeHls()) {
        video.src = new URL('promo.m3u8', base).href;
        video.load();
        video.dispatchEvent(new Event('ooc:stream-ready'));
      } else {
        console.error('This browser cannot play the promotional video stream.');
      }
    };
    const get = async name => {
      const response = await fetch(new URL(name, base));
      if (!response.ok) throw new Error('Video segment unavailable');
      return response.arrayBuffer();
    };
    const append = bytes => new Promise((resolve, reject) => {
      const done = () => { buffer.removeEventListener('error', fail); resolve(); };
      const fail = () => { buffer.removeEventListener('updateend', done); reject(new Error('Video buffer error')); };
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
        while (!stopped && next < files.length && end() - video.currentTime < 18) {
          await append(await get(files[next]));
          next++;
        }
        if (!stopped && next === files.length && media.readyState === 'open') media.endOfStream();
      } catch (_) { fallback(); }
      finally { busy = false; }
    }

    const safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
    if ((safari && nativeHls()) || !window.MediaSource || !MediaSource.isTypeSupported(mime)) {
      fallback();
      return;
    }
    try {
      media = new MediaSource();
      const url = URL.createObjectURL(media);
      media.addEventListener('sourceopen', async () => {
        URL.revokeObjectURL(url);
        try {
          buffer = media.addSourceBuffer(mime);
          await append(await get('promo-init.mp4'));
          video.addEventListener('timeupdate', pump);
          video.addEventListener('playing', pump);
          await pump();
        } catch (_) { fallback(); }
      }, {once: true});
      video.src = url;
    } catch (_) { fallback(); }
  };
})();
