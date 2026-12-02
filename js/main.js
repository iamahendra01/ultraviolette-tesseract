/* =========================================================
   Ultraviolette Tesseract · Showroom IMT Manesar
   Prices, WhatsApp enquiries, hero slider, lineup, calculator.
   Every enquiry button opens WhatsApp. No online payments.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Edit these to change showroom details ---------- */
  var SHOWROOM = {
    name: 'Ultraviolette Tesseract Showroom, IMT Manesar',
    whatsapp: '917988778417'          // country code + number, digits only
  };

  var VARIANTS = [
    { id: '3.5', battery: '3.5 kWh', range: 161, price: 145000 },
    { id: '5.0', battery: '5.0 kWh', range: 220, price: 165000 },
    { id: '6.0', battery: '6.0 kWh', range: 261, price: 195000 }
  ];

  var COLOURS = [
    { id: 'sonic-pink',    name: 'Sonic Pink',    hex: '#e0157a', image: 'images/tesseract-pink.jpg',  folder: 'pink'  },
    { id: 'solar-white',   name: 'Solar White',   hex: '#e9e7df', image: 'images/tesseract-white.jpg', folder: 'white' },
    { id: 'stealth-black', name: 'Stealth Black', hex: '#2a2a30', image: 'images/tesseract-black.jpg', folder: 'black' },
    { id: 'desert-sand',   name: 'Desert Sand',   hex: '#d6ccb0', image: 'images/tesseract-sand.jpg',  folder: 'sand'  }
  ];

  var TOP_SPEED = '125 km/h';
  var WARRANTY = '8 years / 2,00,000 km';

  /* ---------- Helpers ---------- */
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var byId = function (list, id) { return list.filter(function (x) { return x.id === id; })[0]; };

  function inr(n) {
    return '₹' + Math.round(n).toLocaleString('en-IN');
  }

  function h(tag, attrs, children) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'html') el.innerHTML = attrs[k];
      else el.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) el.appendChild(c); });
    return el;
  }

  var WA_ICON = '<svg class="ic"><use href="#i-wa"/></svg>';

  /* ---------- Selection shared by the whole page ---------- */
  var state = { colour: 'sonic-pink', variant: '3.5', filter: 'all' };

  /* ---------- WhatsApp messages ---------- */
  var INTENTS = {
    book: 'I would like to book the Ultraviolette Tesseract.',
    price: 'I would like to know the on-road price of the Ultraviolette Tesseract.',
    enquire: 'I would like to enquire about the Ultraviolette Tesseract.'
  };

  function modelLines(colourId, variantId) {
    var c = byId(COLOURS, colourId) || byId(COLOURS, state.colour);
    var v = byId(VARIANTS, variantId) || byId(VARIANTS, state.variant);
    return [
      'Model: Ultraviolette Tesseract - ' + c.name,
      'Variant: ' + v.battery + ' | ' + v.range + ' km range',
      'Ex-showroom price: ' + inr(v.price)
    ];
  }

  function waUrl(lines) {
    return 'https://wa.me/' + SHOWROOM.whatsapp + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  function enquiryUrl(kind, colourId, variantId) {
    return waUrl(
      ['Hello ' + SHOWROOM.name + ',', '', INTENTS[kind] || INTENTS.enquire, '']
        .concat(modelLines(colourId, variantId))
        .concat(['', 'Please share the details and next steps. Thank you.'])
    );
  }

  /* Every element with data-wa gets a WhatsApp link for the current selection. */
  function refreshLinks() {
    $$('[data-wa]').forEach(function (a) {
      a.href = enquiryUrl(a.getAttribute('data-wa'), a.getAttribute('data-colour'), a.getAttribute('data-variant'));
    });
    var c = byId(COLOURS, state.colour), v = byId(VARIANTS, state.variant);
    var label = 'Tesseract ' + c.name + ' · ' + v.battery;
    $('#stickyLabel').textContent = label;
    $('#formModel').textContent = label;
  }

  /* ---------- Missing photos become a coloured panel ---------- */
  function usePlaceholder(img) {
    var ph = h('div', { 'class': 'ph', role: 'img', 'aria-label': img.alt }, [h('span', { text: img.getAttribute('data-ph') || '' })]);
    ph.style.setProperty('--tint', img.getAttribute('data-tint') || '#7c4dff');
    if (img.parentNode) img.parentNode.replaceChild(ph, img);
  }
  function watchImage(img) {
    if (img.complete && !img.naturalWidth) usePlaceholder(img);
    else img.addEventListener('error', function () { usePlaceholder(img); });
  }

  /* ---------- Radio-style button groups ---------- */
  function buildGroup(el, items, kind, onPick) {
    items.forEach(function (it) {
      var b = h('button', { type: 'button', role: 'radio', 'class': kind, 'data-id': it.id, 'aria-checked': 'false' });
      if (it.hex) b.appendChild(h('i', { style: 'background:' + it.hex }));
      b.appendChild(document.createTextNode(it.label));
      b.addEventListener('click', function () { onPick(it.id); });
      el.appendChild(b);
    });
  }
  function markGroup(el, id) {
    $$('[role="radio"]', el).forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-id') === id));
    });
  }

  var colourItems = COLOURS.map(function (c) { return { id: c.id, label: c.name, hex: c.hex }; });
  var variantItems = VARIANTS.map(function (v) { return { id: v.id, label: v.battery }; });

  /* ---------- Lineup cards ---------- */
  function buildCards() {
    var wrap = $('#modelCards');
    COLOURS.forEach(function (c) {
      var img = h('img', { src: c.image, alt: 'Ultraviolette Tesseract in ' + c.name, loading: 'lazy', draggable: 'false', width: '800', height: '600', 'data-ph': c.name, 'data-tint': c.hex });
      var card = h('article', { 'class': 'card', 'data-colour': c.id }, [
        h('div', { 'class': 'card__media' }, [
          h('span', { 'class': 'card__tag', html: '<i style="background:' + c.hex + '"></i>' + c.name }),
          img
        ]),
        h('div', { 'class': 'card__body' }, [
          h('h3', { 'class': 'card__name', html: '<small>Tesseract</small>' + c.name }),
          h('dl', { 'class': 'card__specs', html:
            '<div><dt>Battery</dt><dd data-out="battery"></dd></div>' +
            '<div><dt>Range</dt><dd data-out="range"></dd></div>' }),
          h('p', { 'class': 'card__price', html: '<span data-out="price"></span><small>Ex-showroom</small>' }),
          h('div', { 'class': 'card__actions', html:
            '<a class="btn btn--lime btn--sm" data-wa="book" data-colour="' + c.id + '" target="_blank" rel="noopener">' + WA_ICON + 'Book Now</a>' +
            '<a class="btn btn--ghost btn--sm" data-wa="price" data-colour="' + c.id + '" target="_blank" rel="noopener">Get On-Road Price</a>' })
        ])
      ]);
      wrap.appendChild(card);
      watchImage(img);
    });
  }

  function renderCards() {
    var v = byId(VARIANTS, state.variant);
    $$('#modelCards .card').forEach(function (card) {
      card.hidden = state.filter !== 'all' && card.getAttribute('data-colour') !== state.filter;
      $('[data-out="battery"]', card).textContent = v.battery;
      $('[data-out="range"]', card).textContent = v.range + ' km';
      $('[data-out="price"]', card).textContent = inr(v.price);
    });
  }

  /* ---------- Spec sheet ---------- */
  function buildSpecs() {
    var rows = [
      ['Battery', function (v) { return v.battery; }],
      ['Range', function (v) { return v.range + ' km'; }],
      ['Top speed', function () { return TOP_SPEED; }],
      ['Battery warranty', function () { return WARRANTY; }],
      ['Colours', function () { return COLOURS.length + ' colours'; }],
      ['Ex-showroom price', function (v) { return '<span class="price">' + inr(v.price) + '</span>'; }],
      ['', function (v) { return '<a data-wa="enquire" data-variant="' + v.id + '" target="_blank" rel="noopener">Enquire</a>'; }]
    ];
    var html = '<thead><tr><th scope="col">Variant</th>' + VARIANTS.map(function (v) {
      return '<th scope="col" data-v="' + v.id + '">' + v.battery + '</th>';
    }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      html += '<tr><th scope="row">' + r[0] + '</th>' + VARIANTS.map(function (v) {
        return '<td data-v="' + v.id + '">' + r[1](v) + '</td>';
      }).join('') + '</tr>';
    });
    $('#specTable').innerHTML = html + '</tbody>';
  }

  function renderSpecs() {
    $$('#specTable [data-v]').forEach(function (cell) {
      cell.classList.toggle('is-on', cell.getAttribute('data-v') === state.variant);
    });
  }

  /* ---------- On-road price calculator ---------- */
  function amount(id) {
    var n = parseFloat($(id).value);
    return isFinite(n) && n > 0 ? Math.min(n, 10000000) : 0;
  }

  /* The rule: on-road = ex-showroom + registration + insurance + accessories. */
  function onRoadTotal(exShowroom, rto, insurance, accessories) {
    return exShowroom + rto + insurance + accessories;
  }

  function renderCalc() {
    var c = byId(COLOURS, state.colour), v = byId(VARIANTS, state.variant);
    var rto = amount('#calcRto'), ins = amount('#calcIns'), acc = amount('#calcAcc');
    var total = onRoadTotal(v.price, rto, ins, acc);
    $('#calcModel').textContent = 'Tesseract ' + c.name + ' · ' + v.battery + ' · ' + v.range + ' km';
    $('#calcEx').textContent = inr(v.price);
    $('#calcRtoOut').textContent = inr(rto);
    $('#calcInsOut').textContent = inr(ins);
    $('#calcAccOut').textContent = inr(acc);
    $('#calcTotal').textContent = inr(total);
    $('#calcCta').href = waUrl(
      ['Hello ' + SHOWROOM.name + ',', '', INTENTS.price, '']
        .concat(modelLines())
        .concat(['Website estimate (on-road): ' + inr(total), '', 'Please confirm the exact on-road price and availability. Thank you.'])
    );
  }

  /* ---------- One place that redraws everything ---------- */
  var viewer = null;
  var shownColour = null;

  function render() {
    markGroup($('#viewerColours'), state.colour);
    markGroup($('#calcColours'), state.colour);
    markGroup($('#variantChips'), state.variant);
    markGroup($('#calcVariants'), state.variant);
    markGroup($('#colourChips'), state.filter);
    renderCards();
    renderSpecs();
    renderCalc();
    refreshLinks();
    if (viewer && shownColour !== state.colour) {
      shownColour = state.colour;
      viewer.setColour(byId(COLOURS, state.colour));
    }
  }

  function setColour(id) { state.colour = id; render(); }
  function setVariant(id) { state.variant = id; render(); }
  function setFilter(id) {
    state.filter = id;
    if (id !== 'all') state.colour = id;
    render();
  }

  /* ---------- Hero slider (autoplay) ---------- */
  function initHero() {
    var slides = $$('.slide');
    var num = $('#heroNum'), bar = $('#heroProgress'), playBtn = $('#heroPlay');
    var DURATION = 6000;
    var index = 0, elapsed = 0, last = 0, hover = false;
    var playing = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function show(i) {
      index = (i + slides.length) % slides.length;
      elapsed = 0;
      slides.forEach(function (s, k) {
        s.classList.toggle('is-active', k === index);
        s.setAttribute('aria-hidden', String(k !== index));
        if ('inert' in s) s.inert = k !== index;
      });
      num.textContent = '0' + (index + 1);
      bar.style.width = playing ? '0%' : ((index + 1) / slides.length * 100) + '%';
    }

    function setPlaying(on) {
      playing = on;
      playBtn.setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow');
      playBtn.innerHTML = '<svg class="ic"><use href="#i-' + (on ? 'pause' : 'play') + '"/></svg>';
      show(index);
    }

    function frame(now) {
      var dt = now - last; last = now;
      if (playing && !hover && !document.hidden) {
        elapsed += Math.min(dt, 100);
        bar.style.width = Math.min(elapsed / DURATION * 100, 100) + '%';
        if (elapsed >= DURATION) show(index + 1);
      }
      requestAnimationFrame(frame);
    }

    $('#heroPrev').addEventListener('click', function () { show(index - 1); });
    $('#heroNext').addEventListener('click', function () { show(index + 1); });
    playBtn.addEventListener('click', function () { setPlaying(!playing); });
    var hero = $('#hero');
    hero.addEventListener('mouseenter', function () { hover = true; });
    hero.addEventListener('mouseleave', function () { hover = false; });

    // Swipe the banner on touch screens.
    var startX = null;
    hero.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    setPlaying(playing);
    last = performance.now();
    requestAnimationFrame(frame);
  }

  /* ---------- Mobile menu ---------- */
  function initMenu() {
    var btn = $('#menuBtn'), nav = $('#nav');
    function toggle(open) {
      nav.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    btn.addEventListener('click', function () { toggle(!nav.classList.contains('is-open')); });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') toggle(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
  }

  /* ---------- Enquiry form -> WhatsApp ---------- */
  function initForm() {
    var form = $('#enquiryForm'), error = $('#formError');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim().slice(0, 80);
      var mobile = form.elements.mobile.value.trim();
      var message = form.elements.message.value.trim().slice(0, 600);
      var ok = name.length > 1 && /^[0-9+ ]{10,14}$/.test(mobile);
      error.hidden = ok;
      if (!ok) return;
      var lines = ['Hello ' + SHOWROOM.name + ',', '', 'Enquiry about: ' + form.elements.topic.value, '']
        .concat(modelLines())
        .concat(['', 'Name: ' + name, 'Mobile: ' + mobile]);
      if (message) lines.push('Message: ' + message);
      lines.push('', 'Thank you.');
      window.open(waUrl(lines), '_blank', 'noopener');
    });
  }

  /* ---------- Start ---------- */
  function init() {
    $$('img[data-ph]').forEach(watchImage);

    buildGroup($('#viewerColours'), colourItems, 'swatch', setColour);
    buildGroup($('#calcColours'), colourItems, 'swatch', setColour);
    buildGroup($('#variantChips'), variantItems, 'chip', setVariant);
    buildGroup($('#calcVariants'), variantItems, 'chip', setVariant);
    buildGroup($('#colourChips'), [{ id: 'all', label: 'All' }].concat(colourItems.map(function (c) {
      return { id: c.id, label: c.label };
    })), 'chip', setFilter);

    buildCards();
    buildSpecs();
    ['#calcRto', '#calcIns', '#calcAcc'].forEach(function (id) { $(id).addEventListener('input', renderCalc); });

    initHero();
    initMenu();
    initForm();

    if (window.Viewer360) viewer = window.Viewer360.create($('#viewer360'));
    render();
  }

  // Kept reachable for quick checks from the browser console.
  window.UVT = { state: state, enquiryUrl: enquiryUrl, onRoadTotal: onRoadTotal, VARIANTS: VARIANTS, COLOURS: COLOURS };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ===== PRE-BOOKING FORM TO DIRECT WHATSAPP ===== */
(function () {
  var form = document.getElementById('bookingForm');
  var notes = document.getElementById('bookNotes');
  var count = document.getElementById('charCount');
  var err = document.getElementById('bookingError');

  if (notes && count) {
    notes.addEventListener('input', function () {
      count.textContent = notes.value.length + '/500';
    });
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = document.getElementById('bookName').value.trim();
      var mobile = document.getElementById('bookMobile').value.trim();
      var email = document.getElementById('bookEmail').value.trim();
      var address = document.getElementById('bookAddress').value.trim();
      var model = document.getElementById('bookModel').value;
      var colour = document.getElementById('bookColour').value;
      var noteVal = notes ? notes.value.trim() : '';

      if (!name || !mobile || mobile.length < 10 || !email || !address) {
        if (err) {
          err.hidden = false;
          err.textContent = 'Please fill all required fields (*) with a valid 10-digit number.';
        }
        return;
      }
      if (err) err.hidden = true;

      var lines = [
        '⚡ *NEW PRE-BOOKING REQUEST*',
        'Ultraviolette Tesseract (IMT Manesar)',
        '',
        '🛵 *Model:* ' + model,
        '🎨 *Colour:* ' + colour,
        '👤 *Name:* ' + name,
        '📞 *Mobile:* ' + mobile,
        '✉️ *Email:* ' + email,
        '🏠 *Address:* ' + address,
        noteVal ? ('📝 *Notes:* ' + noteVal) : '',
        '',
        'Pre-booking amount: ₹5,000 (payable at showroom)'
      ].filter(Boolean).join('\n');

      // Direct WhatsApp without blank tab
      window.location.href = 'https://wa.me/917988778417?text=' + encodeURIComponent(lines);
    });
  }
})();
