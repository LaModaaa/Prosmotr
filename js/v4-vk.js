// MRinBLACK: всё движение сайта в одном цикле прокрутки
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width: 861px)');
  const top = $('.top'), dock = $('.dock'), hero = $('.hero');
  const toggle = $('.toggle');
  const menuOpen = open => {
    toggle.setAttribute('aria-expanded', open);
    top.classList.toggle('expanded', open);
  };
  toggle.onclick = () => menuOpen(!top.classList.contains('expanded'));
  document.addEventListener('click', e => { if (!toggle.contains(e.target)) menuOpen(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && top.classList.contains('expanded')) {
      menuOpen(false);
      toggle.focus();
    }
  });
  top.addEventListener('focusout', e => { if (!top.contains(e.relatedTarget)) menuOpen(false); });

  const gallery = $('[data-gallery]');
  $$('.works__intro button').forEach((btn,i) => btn.onclick = () => {
    const step = $('button',gallery).offsetWidth + parseFloat(getComputedStyle(gallery).columnGap);
    const end = gallery.scrollWidth - gallery.clientWidth;
    const left = i ? (gallery.scrollLeft >= end - 2 ? 0 : gallery.scrollLeft + step)
                   : (gallery.scrollLeft < 2 ? end : gallery.scrollLeft - step);
    gallery.scrollTo({left, behavior: calm ? 'instant' : 'smooth'});
  });

  const frame = () => {
    const y = scrollY;
    top.classList.toggle('is-solid', y > 40);
    const visible = y > hero.offsetHeight * 0.6;
    dock.classList.toggle('is-on', visible);
    if (dock.inert === visible) dock.inert = !visible;
    reveal();
    updateSteps();

  };
  addEventListener('scroll', frame, {passive: true});
  addEventListener('resize', frame);
  requestAnimationFrame(frame);

  // 5. Заголовки и фото проявляются, когда до них докрутили (проверка в главном цикле)
  let pending = $$('[data-reveal], [data-wipe], [data-fan]');

  // 5б. «Как проходит визит»: активный шаг – тот, что дошёл до середины экрана, фото меняется вместе с ним
  const steps = $$('.visit__steps li');
  const shots = $$('.visit__frame img');
  let activeStep = -1;
  const updateSteps = () => {
    if (!steps.length) return;
    const line = innerHeight * (wide.matches ? 0.6 : 0.8);
    let idx = 0;
    steps.forEach((li, i) => { if (li.getBoundingClientRect().top < line) idx = i; });
    if (idx === activeStep) return;
    activeStep = idx;
    steps.forEach((li, i) => li.classList.toggle('is-on', i === idx));
    shots.forEach((img, i) => img.classList.toggle('is-on', i <= idx));
  };
  const reveal = () => {
    if (!pending.length) return;
    pending = pending.filter((el) => {
      const r = el.getBoundingClientRect();
      const seen = r.top < innerHeight + 30 && r.bottom > 0;
      if (seen) el.classList.add('is-in');
      return !seen;
    });
  };

  // 6. Прайс: наведение или нажатие на услугу показывает её фото
  const frameBox = $('.prices__frame');
  const cap = $('.prices__aside figcaption');
  const rows = $$('.menu li');
  // У услуги без своего фото показываем её название, а не оставляем фото предыдущей услуги.
  const empty = $('.prices__empty');
  const emptyName = $('b', empty);
  const previews = new Map();
  function preview(src) {
    if (!previews.has(src)) {
      const photo = new Image();
      photo.src = src;
      previews.set(src, photo);
    }
    return previews.get(src);
  }
  if ('IntersectionObserver' in window && !navigator.connection?.saveData) {
    const nearPrices = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      nearPrices.disconnect();
      rows.forEach(row => { if (row.dataset.img) preview(row.dataset.img); });
    }, {rootMargin: '350px'});
    nearPrices.observe($('.menu'));
  }
  let selection = 0;
  const show = async (li) => {
    const ticket = ++selection;
    rows.forEach((r) => r.classList.toggle('is-active', r === li));
    const src = li.dataset.img;
    if (!src) {
      emptyName.textContent = $('.menu__name', li).textContent;
      frameBox.classList.add('is-empty');
      cap.textContent = '';
      return;
    }
    const photo = preview(src);
    try {
      await photo.decode();
    } catch {
      if (ticket !== selection) return;
      emptyName.textContent = $('.menu__name', li).textContent;
      frameBox.classList.add('is-empty');
      cap.textContent = '';
      return;
    }
    if (ticket !== selection) return;
    photo.alt = li.dataset.cap || '';
    frameBox.classList.remove('is-empty');
    cap.textContent = photo.alt;
    const previous = frameBox.lastElementChild;
    if (previous === photo) return;
    frameBox.append(photo);
    if (!calm) {
      const fade = photo.animate([{opacity: 0}, {opacity: 1}], {duration: 380, easing: 'ease-out'});
      await fade.finished;
    }
    if (previous !== frameBox.lastElementChild) previous.remove();
  };
  rows[0].classList.add("is-active");
  rows.forEach((li) => {
    li.addEventListener('mouseenter', () => show(li));
    li.addEventListener('focus', () => show(li));
    li.addEventListener('click', () => show(li));
  });

  // 8. Просмотр фото работ на весь экран
  const viewer = $('.viewer');
  const vImg = $('img', viewer), vCap = $('p', viewer);
  $$('[data-gallery] button').forEach((btn) => btn.addEventListener('click', () => {
    const img = $('img', btn);
    vImg.src = img.src; vImg.alt = img.alt;
    vCap.textContent = $('span', btn)?.textContent || '';
    viewer.showModal();
  }));
  $('.viewer__close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });

  // Внешний виджет подключается только по явному выбору посетителя.
  const choice = $('#map-choice');
  const status = $('#map-status');
  let selected;
  $$('[data-map]').forEach(box => {
    const button = $('button', box);
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => {
      selected = box;
      choice.showModal();
    });
  });
  $('#decline').onclick = () => choice.close();
  $('#allow').onclick = () => {
    choice.close();
    const frame = document.createElement('iframe');
    frame.title = 'Карта: ' + selected.dataset.map;
    frame.referrerPolicy = 'no-referrer';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    frame.src = 'https://yandex.ru/map-widget/v1/?z=16&text=' + encodeURIComponent(selected.dataset.map);
    $('button', selected).hidden = true;
    selected.append(frame);
    frame.focus();
    status.textContent = '';
  };
  $('#disable-maps').onclick = () => {
    $$('[data-map] iframe').forEach(frame => {
      $('button', frame.parentElement).hidden = false;
      frame.remove();
    });
    status.textContent = 'Карты отключены';
  };
  const openInfo = () => {
    const panel = document.getElementById(location.hash.slice(1));
    if (panel?.matches('.info details')) panel.open = true;
  };
  addEventListener('hashchange', openInfo);
  $$('.foot a[href^="#"]').forEach(a => a.addEventListener('click', () => {
    if (location.hash === a.hash) openInfo();
  }));
  openInfo();
  root.classList.add('js');
})();

