/* SAVN · Sativa Network — comportamiento compartido (header, menu, hero) */
(function () {
  'use strict';

  var header = document.querySelector('[data-header]');
  var menuToggle = document.querySelector('.menu-toggle');
  var mobileMQ = window.matchMedia('(max-width: 1279px)');

  /* ── header: solido al desplazarse (solo importa en la home con video) ── */
  if (header) {
    var onScroll = function () { header.classList.toggle('is-solid', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── submenus: se abren con click/tecla, no dependen del hover ── */
  var subItems = Array.prototype.slice.call(document.querySelectorAll('.has-sub'));

  function closeSub(li, returnFocus) {
    li.classList.remove('is-open');
    var btn = li.querySelector('.sub-toggle');
    btn.setAttribute('aria-expanded', 'false');
    if (returnFocus) btn.focus();
  }
  function closeAllSubs(except) {
    subItems.forEach(function (li) { if (li !== except && li.classList.contains('is-open')) closeSub(li, false); });
  }

  subItems.forEach(function (li) {
    var btn = li.querySelector('.sub-toggle');
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !li.classList.contains('is-open');
      closeAllSubs(li);
      li.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (open && !mobileMQ.matches) {
        var first = li.querySelector('.sub-menu a');
        if (first) first.focus();
      }
    });
    li.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && li.classList.contains('is-open')) { e.stopPropagation(); closeSub(li, true); }
    });
    // al salir con Tab del submenu (escritorio) se cierra
    li.addEventListener('focusout', function (e) {
      if (!mobileMQ.matches && !li.contains(e.relatedTarget)) closeSub(li, false);
    });
  });

  document.addEventListener('click', function (e) {
    subItems.forEach(function (li) { if (!li.contains(e.target)) closeSub(li, false); });
  });

  /* ── menu movil ──
     Con el panel abierto, el contenido de atras queda inerte y Tab recorre solo
     el boton Menu/Cerrar y los enlaces del panel (en el HTML el panel esta antes del boton). */
  var behind = Array.prototype.slice.call(document.querySelectorAll('main, .site-footer, .skip-link'));
  function setMenu(open) {
    if (!header || !menuToggle) return;
    header.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.querySelector('.menu-toggle__label').textContent = open ? 'Cerrar' : 'Menú';
    document.body.classList.toggle('nav-locked', open);
    behind.forEach(function (el) { el.inert = open; });
    if (!open) closeAllSubs(null);
  }
  function panelItems() {
    var links = Array.prototype.filter.call(document.querySelectorAll('.site-nav a[href], .site-nav button'), function (el) {
      return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    });
    return [menuToggle].concat(links);
  }
  if (menuToggle) {
    menuToggle.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) {
      if (!header.classList.contains('is-open')) return;
      if (e.key === 'Escape') { setMenu(false); menuToggle.focus(); return; }
      if (e.key !== 'Tab') return;
      var items = panelItems();
      var i = items.indexOf(document.activeElement);
      var next = i === -1 ? 0 : (i + (e.shiftKey ? -1 : 1) + items.length) % items.length;
      e.preventDefault();
      items[next].focus();
    });
    // un link del menu movil cierra el panel (necesario para anclas de la misma pagina)
    document.querySelectorAll('.site-nav a').forEach(function (a) {
      a.addEventListener('click', function () { if (mobileMQ.matches) setMenu(false); });
    });
    mobileMQ.addEventListener('change', function (e) { if (!e.matches) setMenu(false); });
  }

  /* ── aparicion al entrar en pantalla (y linea de progreso de los pasos) ── */
  var revealEls = document.querySelectorAll('.reveal, [data-steps]');
  if ('IntersectionObserver' in window) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-in'); revealIO.unobserve(entry.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ── pestanas accesibles: sistemas (Infraestructura) y capturas (Tecnologia) ── */
  document.querySelectorAll('[data-systems], [data-tabs]').forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.classList.toggle('is-active', on);
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* ── galeria de capturas (Tecnologia): flechas, contador, teclado, gesto tactil y ampliacion ──
     Sin avance automatico. La ampliacion usa <dialog>: retiene el foco, cierra con Escape
     y devuelve el foco al control que la abrio. */
  var lightbox = null, lightboxImg = null, lightboxCap = null, lightboxReturn = null;
  function openLightbox(img, caption, trigger) {
    if (!lightbox) {
      lightbox = document.createElement('dialog');
      lightbox.className = 'lightbox';
      lightbox.setAttribute('aria-label', 'Captura ampliada');
      lightbox.innerHTML = '<button class="lightbox__close" type="button">Cerrar <span aria-hidden="true">&#10005;</span></button>' +
        '<img class="lightbox__img" alt=""><p class="lightbox__caption"></p>';
      document.body.appendChild(lightbox);
      lightboxImg = lightbox.querySelector('.lightbox__img');
      lightboxCap = lightbox.querySelector('.lightbox__caption');
      lightbox.querySelector('.lightbox__close').addEventListener('click', function () { lightbox.close(); });
      lightboxImg.addEventListener('click', function () { lightboxImg.classList.toggle('is-actual'); });
      lightbox.addEventListener('click', function (e) { if (e.target === lightbox) lightbox.close(); });
      lightbox.addEventListener('close', function () {
        document.body.classList.remove('nav-locked');
        if (lightboxReturn) lightboxReturn.focus();
      });
    }
    if (typeof lightbox.showModal !== 'function') { window.open(img.currentSrc || img.src, '_blank', 'noopener'); return; }
    lightboxImg.classList.remove('is-actual');
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    lightboxCap.textContent = caption + ' · Vista de demostración. Tocá la imagen para alternar el tamaño real.';
    lightboxReturn = trigger;
    lightbox.showModal();
    document.body.classList.add('nav-locked');
  }

  document.querySelectorAll('[data-gallery]').forEach(function (g) {
    var slides = Array.prototype.slice.call(g.querySelectorAll('.gallery__slide'));
    var view = g.querySelector('.gallery__viewport');
    var countEl = g.querySelector('[data-gallery-index]');
    var zoom = g.querySelector('[data-gallery-zoom]');
    var i = 0, x0 = null, y0 = 0, swiped = false;
    if (!slides.length) return;

    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-current', k === i); });
      countEl.textContent = String(i + 1);
    }
    function current() {
      var s = slides[i];
      return { img: s.querySelector('img'), caption: s.querySelector('figcaption').textContent };
    }

    g.querySelector('[data-gallery-prev]').addEventListener('click', function () { show(i - 1); });
    g.querySelector('[data-gallery-next]').addEventListener('click', function () { show(i + 1); });
    zoom.addEventListener('click', function () { var c = current(); openLightbox(c.img, c.caption, zoom); });

    view.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') show(i - 1);
      else if (e.key === 'ArrowRight') show(i + 1);
      else if (e.key === 'Home') show(0);
      else if (e.key === 'End') show(slides.length - 1);
      else if (e.key === 'Enter' || e.key === ' ') { var c = current(); openLightbox(c.img, c.caption, view); }
      else return;
      e.preventDefault();
    });

    // gesto tactil: deslizar en horizontal cambia de captura; tocarla la amplia
    view.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; swiped = false; });
    view.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; show(dx < 0 ? i + 1 : i - 1); }
    });
    view.addEventListener('pointercancel', function () { x0 = null; });
    // evita el arrastre nativo de la imagen, que cancela el gesto
    view.addEventListener('dragstart', function (e) { e.preventDefault(); });
    view.addEventListener('click', function (e) {
      if (swiped || e.target.tagName !== 'IMG') return;
      var c = current(); openLightbox(c.img, c.caption, view);
    });

    show(0);
  });

  /* ── carrusel simple (Infraestructura · control climatico): flechas, contador, teclado y gesto tactil ── */
  document.querySelectorAll('[data-carousel]').forEach(function (c) {
    var slides = Array.prototype.slice.call(c.querySelectorAll('.carousel__slide'));
    var countEl = c.querySelector('[data-carousel-index]');
    var i = 0, x0 = null, y0 = 0;
    if (slides.length < 2) return;
    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('is-current', k === i); });
      countEl.textContent = String(i + 1);
    }
    c.querySelector('[data-carousel-prev]').addEventListener('click', function () { show(i - 1); });
    c.querySelector('[data-carousel-next]').addEventListener('click', function () { show(i + 1); });
    c.addEventListener('keydown', function (e) {
      if (e.target !== c) return;
      if (e.key === 'ArrowLeft') show(i - 1);
      else if (e.key === 'ArrowRight') show(i + 1);
      else return;
      e.preventDefault();
    });
    c.addEventListener('dragstart', function (e) { e.preventDefault(); });
    c.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; });
    c.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? i + 1 : i - 1);
    });
    c.addEventListener('pointercancel', function () { x0 = null; });
  });

  /* ── formulario de contacto ── */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('cf-status');
    var motivo = form.elements.motivo;

    // precarga del motivo desde paginas internas: /?motivo=infraestructura#contacto
    var param = new URLSearchParams(window.location.search).get('motivo');
    if (param && motivo.querySelector('option[value="' + CSS.escape(param) + '"]')) motivo.value = param;

    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var MESSAGES = {
      nombre: 'Ingresá tu nombre.',
      email: 'Ingresá un email válido.',
      tipo_entidad: 'Seleccioná el tipo de entidad.',
      motivo: 'Seleccioná el motivo de la consulta.',
      mensaje: 'Escribí un mensaje de al menos 10 caracteres.',
      privacidad: 'Necesitamos tu aceptación para poder responderte.'
    };

    function fieldError(field) {
      var v = field.type === 'checkbox' ? field.checked : field.value.trim();
      if (field.name === 'email') return EMAIL_RE.test(v) ? '' : MESSAGES.email;
      if (field.name === 'mensaje') return v.length >= 10 ? '' : MESSAGES.mensaje;
      if (field.required && !v) return MESSAGES[field.name] || 'Completá este campo.';
      return '';
    }
    function showError(field, msg) {
      var box = document.getElementById(field.id + '-err');
      field.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (box) box.textContent = msg;
    }
    var required = Array.prototype.filter.call(form.elements, function (el) { return el.required; });

    // valida al salir del campo y corrige en vivo una vez marcado el error
    required.forEach(function (field) {
      var ev = field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'blur';
      field.addEventListener(ev, function () { showError(field, fieldError(field)); });
      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') showError(field, fieldError(field));
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.className = 'form-status';
      status.textContent = '';

      var firstInvalid = null;
      required.forEach(function (field) {
        var msg = fieldError(field);
        showError(field, msg);
        if (msg && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) {
        firstInvalid.focus();
        status.classList.add('is-error');
        status.textContent = 'Revisá los campos marcados.';
        return;
      }
      // honeypot completado: probablemente un bot; no se hace nada
      if (form.elements.web.value) return;

      var endpoint = form.dataset.endpoint;
      if (!endpoint) {
        // PENDIENTE: conectar servicio de envio (data-endpoint). No simular un envio exitoso.
        status.classList.add('is-warning');
        status.textContent = 'El formulario todavía no está conectado a un servicio de envío. Tu mensaje no fue enviado.';
        return;
      }

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      // Netlify Forms: POST urlencoded a la misma pagina; el aviso por mail se configura en el panel de Netlify
      fetch(endpoint, { method: 'POST', body: new URLSearchParams(new FormData(form)).toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
        .then(function (res) {
          if (!res.ok) throw new Error(res.status);
          form.reset();
          status.textContent = 'Gracias. Recibimos tu mensaje.';
        })
        .catch(function () {
          status.classList.add('is-error');
          status.textContent = 'No pudimos enviar el mensaje. Intentá nuevamente más tarde.';
        })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ── hero: video segun pantalla, pausa, movimiento reducido, ahorro de datos ── */
  var video = document.querySelector('.hero__video');
  var pauseBtn = document.querySelector('.hero__pause');
  if (video && pauseBtn) {
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    var smallMQ = window.matchMedia('(max-width: 900px)');
    // el video vertical es un recorte central 4:5 (576x720): cubre sin ampliar pantallas de esa proporcion o mas angostas
    var portraitMQ = window.matchMedia('(max-aspect-ratio: 4/5)');
    var userPaused = reduceMotion || saveData;
    var av1 = video.canPlayType('video/mp4; codecs="av01.0.08M.08"') === 'probably';

    // fuente segun pantalla: escritorio (AV1 si el navegador lo decodifica, si no H.264),
    // celular vertical (recorte central: la misma imagen visible con la mitad de datos) o celular horizontal / tablet.
    // Los atributos -av1 y -portrait son opcionales.
    function pickSource() {
      var d = video.dataset;
      if (smallMQ.matches) return (portraitMQ.matches && d.srcMobilePortrait) || d.srcMobile;
      return (av1 && d.srcDesktopAv1) || d.srcDesktop;
    }
    video.muted = true;

    var ready = false;   // el video se asigna recien con la pagina cargada (primero texto, fuentes y poster)
    var inView = true;

    function setPausedUI(paused) {
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.setAttribute('aria-label', paused ? 'Reproducir video' : 'Pausar video');
    }
    function tryPlay() {
      if (!ready) return;
      var p = video.play();
      // reproduccion automatica bloqueada: queda en pausa y el boton ofrece reproducir
      if (p && p.catch) p.catch(function () { userPaused = true; setPausedUI(true); });
    }
    function setSource() {
      var src = pickSource();
      if (!src || video.getAttribute('src') === src) return;
      // poster = el mismo que el CSS eligio para esta pantalla (--poster / --poster-mobile).
      // Necesario: el video empieza con un fundido desde negro y, en pausa, mostraria ese cuadro.
      var bg = /url\(["']?([^"')]+)["']?\)/.exec(getComputedStyle(video.parentNode).backgroundImage);
      if (bg) video.poster = bg[1];
      video.src = src;
      if (!userPaused && inView) tryPlay();
    }
    function start() { ready = true; setSource(); }

    setPausedUI(userPaused);
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
    // al rotar el celular o cambiar el ancho de la ventana se elige la fuente que corresponda
    [smallMQ, portraitMQ].forEach(function (mq) {
      mq.addEventListener('change', function () { if (ready) setSource(); });
    });

    pauseBtn.addEventListener('click', function () {
      if (userPaused) { userPaused = false; setPausedUI(false); tryPlay(); }
      else { userPaused = true; video.pause(); setPausedUI(true); }
    });

    // no gastar CPU/bateria cuando el hero no esta en pantalla
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          inView = entry.isIntersecting;
          if (userPaused) return;
          if (inView) tryPlay(); else video.pause();
        });
      }, { threshold: 0.1 }).observe(video);
    }
  }

  /* ── confirmacion de edad (+21) al ingresar: una vez por navegador ──
     Escape no la cierra; el resto de la pagina queda inerte mientras esta abierta (dialog modal). */
  (function () {
    var KEY = 'savn-mayor-21';
    try { if (localStorage.getItem(KEY) === 'si') return; } catch (e) {}
    var d = document.createElement('dialog');
    if (typeof d.showModal !== 'function') return;
    d.className = 'age-gate';
    // la firma es la misma del encabezado de la pagina: SATIVA NETWORK en el Home, SAVN en el resto
    var brandImg = document.querySelector('.brand img');
    var wordmark = !!document.querySelector('.brand--wordmark');
    var logoHTML = '<img class="age-gate__logo' + (wordmark ? ' age-gate__logo--wordmark' : '') + '" src="' +
      (brandImg ? brandImg.getAttribute('src') : '/assets/img/marca/savn-principal-lavanda.svg') + '" alt="' +
      (brandImg ? brandImg.getAttribute('alt') : 'SAVN') + '" width="' + (wordmark ? 300 : 180) + '" height="' + (wordmark ? 25 : 41) + '">';
    d.setAttribute('aria-labelledby', 'age-gate-title');
    d.setAttribute('aria-describedby', 'age-gate-text');
    d.innerHTML =
      logoHTML +
      '<h2 class="age-gate__title" id="age-gate-title">Contenido para mayores de 21 años</h2>' +
      '<p class="age-gate__text" id="age-gate-text">Este sitio contiene información sobre cannabis medicinal y cáñamo. Para ingresar, confirmá que tenés 21 años o más.</p>' +
      '<div class="age-gate__actions">' +
        '<button class="btn" type="button" data-age="si">Soy mayor de 21 años</button>' +
        '<button class="btn btn--ghost" type="button" data-age="no">Soy menor de 21 años</button>' +
      '</div>' +
      '<div class="age-gate__denied" hidden>' +
        '<p>Este sitio está destinado únicamente a personas mayores de 21 años.</p>' +
        '<button class="age-gate__back" type="button" data-age="volver">Volver</button>' +
      '</div>';
    document.body.appendChild(d);
    var actions = d.querySelector('.age-gate__actions'), denied = d.querySelector('.age-gate__denied');
    d.addEventListener('cancel', function (e) { e.preventDefault(); });
    d.querySelector('[data-age="si"]').addEventListener('click', function () {
      try { localStorage.setItem(KEY, 'si'); } catch (e) {}
      d.close();
      document.body.classList.remove('nav-locked');
    });
    d.querySelector('[data-age="no"]').addEventListener('click', function () {
      actions.hidden = true; denied.hidden = false; denied.querySelector('button').focus();
    });
    d.querySelector('[data-age="volver"]').addEventListener('click', function () {
      denied.hidden = true; actions.hidden = false; actions.querySelector('button').focus();
    });
    d.showModal();
    document.body.classList.add('nav-locked');
  })();
})();
