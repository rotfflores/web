/* Regalos digitales: previas en video.
   Al tocar la imagen de un regalo se abre una ventana con un video corto (sin sonido)
   que muestra cómo se ve por dentro. No se abre la página del regalo.
   Los videos están en media/previews/ con el nombre del regalo (.mp4) y su póster (.jpg). */
(() => {
  'use strict';

  const triggers = [...document.querySelectorAll('[data-preview]')];
  if (!triggers.length) return;

  const BASE = 'media/previews/';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const NOTE = 'Así se ve por dentro. Tu regalo lleva sus fotos, su música y sus mensajes.';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const make = (tag, className, attrs, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) Object.keys(attrs).forEach((name) => node.setAttribute(name, attrs[name]));
    if (text) node.textContent = text;
    return node;
  };

  const ICON_PATHS = {
    badge: 'M6 4.2v7.6L12 8z',
    close: 'M3 3l10 10M13 3L3 13',
    prev: 'M10 3L5 8l5 5',
    next: 'M6 3l5 5-5 5',
    play: 'M5 3v10l8-5z',
    pause: 'M5 3v10M11 3v10',
  };

  const icon = (name) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', ICON_PATHS[name]);
    svg.appendChild(path);
    return svg;
  };

  /* Un regalo por id, en el orden en que aparecen en la página. */
  const gifts = new Map();
  triggers.forEach((trigger) => {
    const id = trigger.dataset.preview;
    if (gifts.has(id)) return;
    const card = trigger.closest('article');
    const image = trigger.querySelector('img');
    gifts.set(id, {
      id,
      title: card?.querySelector('h3')?.textContent.trim() || id,
      order: card?.querySelector('.inv-card-actions .button.primary')?.getAttribute('href') || 'contacto.html?proyecto=experiencia-digital#contact-form',
      whatsapp: card?.querySelector('.inv-card-actions a[href^="https://wa.me"]')?.getAttribute('href') || '',
      still: image?.getAttribute('src') || '',
      stillAlt: image?.getAttribute('alt') || '',
      note: trigger.dataset.previewNote || NOTE,
    });
  });
  const ids = [...gifts.keys()];

  /* Botón de play sobre cada imagen para que se entienda que abre una previa. */
  triggers.forEach((trigger) => {
    const badge = make('span', 'gift-play', { 'aria-hidden': 'true' });
    badge.appendChild(icon('badge'));
    trigger.appendChild(badge);
  });

  /* Ventana de previa */
  const root = make('div', 'gift-preview', { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'gift-preview-title' });
  root.hidden = true;

  const backdrop = make('div', 'gift-preview__backdrop', { 'data-close': '' });
  const panel = make('div', 'gift-preview__panel');
  const closeButton = make('button', 'gift-preview__close', { type: 'button', 'data-close': '', 'aria-label': 'Cerrar previa' });
  closeButton.appendChild(icon('close'));

  const phone = make('div', 'gift-preview__phone');
  const video = make('video', 'gift-preview__video', { muted: '', loop: '', playsinline: '', preload: 'none' });
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  const still = make('img', 'gift-preview__still', { alt: '' });
  still.hidden = true;
  const spinner = make('span', 'gift-preview__spinner', { 'aria-hidden': 'true' });
  const toggle = make('button', 'gift-preview__toggle', { type: 'button', 'aria-label': 'Pausar previa' });
  toggle.appendChild(icon('pause'));
  const bar = make('span', 'gift-preview__bar', { 'aria-hidden': 'true' });
  const barFill = make('i');
  bar.appendChild(barFill);
  phone.append(video, still, spinner, toggle, bar);

  const info = make('div', 'gift-preview__info');
  const title = make('h3', 'gift-preview__title', { id: 'gift-preview-title' });
  const note = make('p', 'gift-preview__note', { 'data-note': '' }, NOTE);
  const orderLink = make('a', 'gift-preview__btn gift-preview__btn--main', { 'data-order': '', href: 'contacto.html' }, 'Pide el tuyo');
  const whatsappLink = make('a', 'gift-preview__btn gift-preview__btn--ghost', { 'data-whatsapp': '', href: 'https://wa.me/526182051723', target: '_blank', rel: 'noopener noreferrer' }, 'Pedir por WhatsApp');
  const actions = make('div', 'gift-preview__actions');
  actions.append(orderLink, whatsappLink);
  const prevButton = make('button', null, { type: 'button', 'data-step': '-1', 'aria-label': 'Regalo anterior' });
  prevButton.appendChild(icon('prev'));
  const position = make('span', null, { 'data-position': '', 'aria-live': 'polite' });
  const nextButton = make('button', null, { type: 'button', 'data-step': '1', 'aria-label': 'Regalo siguiente' });
  nextButton.appendChild(icon('next'));
  const pager = make('div', 'gift-preview__pager');
  pager.append(prevButton, position, nextButton);
  info.append(make('p', 'gift-preview__tag', null, 'PREVIA'), title, note, actions, pager);

  panel.append(closeButton, phone, info);
  root.append(backdrop, panel);
  document.body.appendChild(root);

  let current = -1;
  let opener = null;

  const setToggle = (playing) => {
    toggle.textContent = '';
    toggle.appendChild(icon(playing ? 'pause' : 'play'));
    toggle.setAttribute('aria-label', playing ? 'Pausar previa' : 'Reproducir previa');
    root.classList.toggle('is-paused', !playing);
  };

  const showStill = (gift) => {
    video.hidden = true;
    still.src = gift.still;
    still.alt = gift.stillAlt;
    still.hidden = false;
    root.classList.remove('is-loading');
    root.classList.add('is-unavailable');
    toggle.hidden = true;
    note.textContent = 'La previa en video no está disponible por ahora. Escríbenos y te la mostramos.';
  };

  const load = (index) => {
    current = (index + ids.length) % ids.length;
    const gift = gifts.get(ids[current]);
    title.textContent = gift.title;
    position.textContent = `${current + 1} de ${ids.length}`;
    orderLink.setAttribute('href', gift.order);
    orderLink.setAttribute('aria-label', `Pide el tuyo: ${gift.title}`);
    if (gift.whatsapp) whatsappLink.setAttribute('href', gift.whatsapp);
    whatsappLink.setAttribute('aria-label', `Pedir por WhatsApp: ${gift.title}`);
    video.setAttribute('aria-label', `Previa en video de ${gift.title}`);
    note.textContent = gift.note;

    root.classList.remove('is-unavailable', 'is-paused');
    root.classList.add('is-loading');
    video.hidden = false;
    still.hidden = true;
    toggle.hidden = false;
    barFill.style.transform = 'scaleX(0)';

    video.pause();
    video.poster = `${BASE}${gift.id}.jpg`;
    video.src = `${BASE}${gift.id}.mp4`;
    video.load();
    if (reducedMotion.matches) {
      root.classList.remove('is-loading');
      setToggle(false);
    } else {
      const started = video.play();
      if (started !== undefined) {
        started.catch(() => { root.classList.remove('is-loading'); setToggle(false); });
      }
    }
  };

  video.addEventListener('playing', () => { root.classList.remove('is-loading'); setToggle(true); });
  video.addEventListener('waiting', () => root.classList.add('is-loading'));
  video.addEventListener('canplay', () => root.classList.remove('is-loading'));
  video.addEventListener('error', () => {
    if (video.getAttribute('src')) showStill(gifts.get(ids[current]));
  });
  video.addEventListener('timeupdate', () => {
    if (video.duration) barFill.style.transform = `scaleX(${Math.min(video.currentTime / video.duration, 1)})`;
  });
  toggle.addEventListener('click', () => {
    if (video.paused) {
      const resumed = video.play();
      if (resumed !== undefined) resumed.catch(() => {});
      setToggle(true);
    } else {
      video.pause();
      setToggle(false);
    }
  });

  const focusables = () => [...panel.querySelectorAll('button, a[href]')].filter((el) => (el.hidden ? false : el.offsetParent !== null));

  const open = (id, from) => {
    const index = ids.indexOf(id);
    if (index === -1) return;
    opener = from || document.activeElement;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    if (gutter > 0) document.documentElement.style.setProperty('--gift-preview-gutter', `${gutter}px`);
    document.documentElement.classList.add('gift-preview-open');
    root.hidden = false;
    load(index);
    requestAnimationFrame(() => closeButton.focus());
  };

  const close = () => {
    if (root.hidden) return;
    video.pause();
    video.removeAttribute('src');
    video.removeAttribute('poster');
    video.load();
    root.hidden = true;
    document.documentElement.classList.remove('gift-preview-open');
    document.documentElement.style.removeProperty('--gift-preview-gutter');
    if (opener) {
      if (document.contains(opener)) opener.focus();
    }
    opener = null;
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      open(trigger.dataset.preview, trigger);
    });
    trigger.addEventListener('keydown', (event) => {
      if (event.key === ' ') {
        event.preventDefault();
        trigger.click();
      }
    });
  });

  root.addEventListener('click', (event) => {
    if (event.target.closest('[data-close]')) {
      close();
      return;
    }
    const step = event.target.closest('[data-step]');
    if (step) load(current + Number(step.dataset.step));
  });

  document.addEventListener('keydown', (event) => {
    if (root.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowLeft') {
      load(current - 1);
      return;
    }
    if (event.key === 'ArrowRight') {
      load(current + 1);
      return;
    }
    if (event.key !== 'Tab') return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const inside = panel.contains(document.activeElement);
    if (!inside) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey) {
      if (document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
