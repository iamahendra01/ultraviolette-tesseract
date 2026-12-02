/* =========================================================
   360° drag-to-rotate viewer (image sequence)
   ---------------------------------------------------------
   Reads photos from images/360/ and lets visitors turn the
   scooter by dragging or swiping left and right.

   File names:  images/360/frame_01.jpg, frame_02.jpg, ...
   Per colour:  images/360/pink/frame_01.jpg, ... (optional)

   No library needed. Works from file:// and any static host.
   ========================================================= */
(function () {
  'use strict';

  var CONFIG = {
    basePath: 'images/360/',            // folder that holds the frames
    prefix: 'frame_',                   // file name before the number
    extensions: ['jpg', 'png', 'webp'], // tried in this order
    padding: [2, 3],                    // frame_01 or frame_001
    startIndex: 1,                      // number of the first frame
    frameCount: 0,                      // 0 = count the frames automatically
    maxFrames: 360,                     // upper limit when counting automatically
    fit: 'cover',                       // 'cover' fills the viewer, 'contain' shows the whole photo
    turnsPerWidth: 1,                   // full turns for one drag across the viewer
    reverse: false,                     // true = flip the spin direction
    friction: 4,                        // higher = the spin stops sooner
    introSpin: true                     // slow turn until the visitor touches it
  };

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pad(n, len) {
    var s = String(n);
    while (s.length < len) s = '0' + s;
    return s;
  }

  function loadImage(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.decoding = 'async';
      img.draggable = false;
      img.onload = function () { resolve(img.naturalWidth ? img : null); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  /* Finds which file naming a folder uses by looking for its first frame. */
  function findPattern(folder) {
    var tries = [];
    CONFIG.padding.forEach(function (len) {
      CONFIG.extensions.forEach(function (ext) {
        tries.push({ len: len, ext: ext });
      });
    });
    return Promise.all(tries.map(function (t) {
      return loadImage(folder + CONFIG.prefix + pad(CONFIG.startIndex, t.len) + '.' + t.ext);
    })).then(function (results) {
      for (var i = 0; i < results.length; i++) {
        if (results[i]) return { len: tries[i].len, ext: tries[i].ext, first: results[i] };
      }
      return null;
    });
  }

  /* Loads every frame of a folder. Resolves with an array of images, or null. */
  function loadFrames(folder, onProgress) {
    return findPattern(folder).then(function (pattern) {
      if (!pattern) return null;
      var frames = [pattern.first];
      var known = CONFIG.frameCount > 0;
      var limit = known ? CONFIG.frameCount : CONFIG.maxFrames;
      var BATCH = 8;
      onProgress(1, known ? limit : 0);

      function next() {
        if (frames.length >= limit) return frames;
        var jobs = [];
        for (var k = 0; k < BATCH && frames.length + k < limit; k++) {
          var n = CONFIG.startIndex + frames.length + k;
          jobs.push(loadImage(folder + CONFIG.prefix + pad(n, pattern.len) + '.' + pattern.ext));
        }
        return Promise.all(jobs).then(function (batch) {
          for (var i = 0; i < batch.length; i++) {
            if (!batch[i]) return frames;          // first gap = end of the sequence
            frames.push(batch[i]);
          }
          onProgress(frames.length, known ? limit : 0);
          return next();
        });
      }
      return next();
    });
  }

  function create(root) {
    var canvas = root.querySelector('.viewer__canvas');
    var still = root.querySelector('.viewer__still');
    var loader = root.querySelector('.viewer__loader');
    var loadText = root.querySelector('.viewer__loadtext');
    var bar = root.querySelector('.viewer__bar');
    var barFill = bar ? bar.querySelector('i') : null;
    var hint = root.querySelector('.viewer__hint');
    var ctx = canvas.getContext('2d');

    var cache = {};          // folder -> Promise<frames|null>
    var frames = null;       // frames on screen
    var pos = 0;             // position in frames (not rounded)
    var drawn = -1;
    var velocity = 0;        // frames per second
    var dragging = false;
    var lastX = 0, lastT = 0;
    var raf = 0, lastTick = 0;
    var intro = false;
    var visible = true;
    var token = 0;
    var placeholder = null;

    function setLoading(on, loaded, total) {
      loader.hidden = !on;
      if (!on) return;
      if (total) {
        bar.classList.remove('is-indeterminate');
        barFill.style.width = Math.round(loaded / total * 100) + '%';
        loadText.textContent = 'Loading 360° view… ' + Math.round(loaded / total * 100) + '%';
      } else {
        bar.classList.add('is-indeterminate');
        barFill.style.width = '';
        loadText.textContent = loaded ? 'Loading 360° view… ' + loaded + ' frames' : 'Loading 360° view…';
      }
    }

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(root.clientWidth * dpr), h = Math.round(root.clientHeight * dpr);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
        drawn = -1;
      }
      draw();
    }

    function draw() {
      if (!frames || !frames.length) return;
      var n = frames.length;
      var i = ((Math.round(pos) % n) + n) % n;
      if (i === drawn) return;
      var img = frames[i];
      var cw = canvas.width, ch = canvas.height;
      var fit = CONFIG.fit === 'contain' ? Math.min : Math.max;
      var s = fit(cw / img.naturalWidth, ch / img.naturalHeight);
      var w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx.clearRect(0, 0, cw, ch);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      drawn = i;
    }

    function tick(now) {
      raf = 0;
      var dt = Math.min((now - lastTick) / 1000, 0.05);
      lastTick = now;
      if (!frames || dragging) return;
      if (intro) {
        if (visible) pos += (frames.length / 14) * dt * (CONFIG.reverse ? -1 : 1);
      } else {
        pos += velocity * dt;
        velocity *= Math.exp(-CONFIG.friction * dt);
        if (Math.abs(velocity) < 0.6) { velocity = 0; draw(); return; }
      }
      draw();
      run();
    }

    function run() {
      if (!raf) { lastTick = performance.now(); raf = requestAnimationFrame(tick); }
    }

    function stopIntro() {
      intro = false;
      if (hint) hint.classList.add('is-hidden');
    }

    /* ----- drag / swipe ----- */
    function framesPerPixel() {
      return (frames.length * CONFIG.turnsPerWidth) / Math.max(root.clientWidth, 1) * (CONFIG.reverse ? -1 : 1);
    }

    root.addEventListener('pointerdown', function (e) {
      if (!frames || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true;
      velocity = 0;
      lastX = e.clientX;
      lastT = performance.now();
      stopIntro();
      root.classList.add('is-dragging');
      try { root.setPointerCapture(e.pointerId); } catch (err) {}
    });

    root.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now();
      var dx = e.clientX - lastX;
      var dt = Math.max(now - lastT, 1) / 1000;
      var moved = dx * framesPerPixel();
      pos += moved;
      velocity = velocity * 0.4 + (moved / dt) * 0.6;
      lastX = e.clientX;
      lastT = now;
      draw();
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('is-dragging');
      try { root.releasePointerCapture(e.pointerId); } catch (err) {}
      if (performance.now() - lastT > 90 || reduceMotion) velocity = 0;   // paused before letting go
      var max = frames.length * 3;
      velocity = Math.max(-max, Math.min(max, velocity));
      if (velocity) run();
    }
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);
    root.addEventListener('lostpointercapture', endDrag);

    // Stops the browser from picking the picture up as a draggable image.
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });
    root.addEventListener('contextmenu', function (e) { if (frames) e.preventDefault(); });

    root.addEventListener('keydown', function (e) {
      if (!frames) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        stopIntro();
        velocity = 0;
        pos = Math.round(pos) + (e.key === 'ArrowRight' ? 1 : -1);
        draw();
      }
    });

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(root);
    else window.addEventListener('resize', resize);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }).observe(root);
    }

    /* ----- show a colour ----- */
    function clearPlaceholder() {
      if (placeholder) { placeholder.remove(); placeholder = null; }
    }

    function showStill(colour) {
      frames = null;
      velocity = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      root.classList.add('is-still');
      clearPlaceholder();
      still.hidden = true;
      return loadImage(colour.image).then(function (img) {
        if (img) {
          still.src = colour.image;
          still.alt = 'Ultraviolette Tesseract in ' + colour.name;
          still.classList.add('is-cover');
          still.hidden = false;
        } else {
          placeholder = document.createElement('div');
          placeholder.className = 'ph';
          placeholder.style.setProperty('--tint', colour.hex);
          placeholder.innerHTML = '<span></span>';
          placeholder.firstChild.textContent = colour.name;
          root.insertBefore(placeholder, loader);
        }
      });
    }

    function showFrames(list) {
      var keepAngle = frames && frames.length ? pos / frames.length : 0;
      clearPlaceholder();
      still.hidden = true;
      root.classList.remove('is-still');
      frames = list;
      pos = keepAngle * list.length;
      drawn = -1;
      resize();
      if (CONFIG.introSpin && !reduceMotion && hint && !hint.classList.contains('is-hidden')) {
        intro = true;
        run();
      }
    }

    function get(folder, onProgress) {
      if (!cache[folder]) cache[folder] = loadFrames(folder, onProgress);
      return cache[folder];
    }

    /* colour = { name, hex, image, folder } */
    function setColour(colour) {
      var mine = ++token;
      var progress = function (loaded, total) { if (mine === token) setLoading(true, loaded, total); };
      setLoading(true, 0, 0);
      return get(CONFIG.basePath + colour.folder + '/', progress)
        .then(function (list) {
          return list && list.length > 1 ? list : get(CONFIG.basePath, progress);
        })
        .then(function (list) {
          if (mine !== token) return;
          if (list && list.length > 1) { showFrames(list); return; }
          return showStill(colour);
        })
        .then(function () { if (mine === token) setLoading(false); });
    }

    return { setColour: setColour };
  }

  window.Viewer360 = { create: create, CONFIG: CONFIG };
})();
