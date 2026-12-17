(() => {
  'use strict';

  const $ = (selector, ctx = document) => ctx.querySelector(selector);
  const $$ = (selector, ctx = document) => Array.from(ctx.querySelectorAll(selector));
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Год в подвале ---------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Шапка и кнопка «наверх» ---------- */
  const header = $('#header');
  const toTop = $('.to-top');
  const navLinks = $$('.nav a');

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    toTop.classList.toggle('is-visible', y > 700);
    if (y < 200) navLinks.forEach((link) => link.classList.remove('is-active'));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  });

  /* ---------- Мобильное меню ---------- */
  const burger = $('.burger');
  const mobileMenu = $('#mobile-menu');

  const setMenu = (open) => {
    document.body.classList.toggle('menu-open', open);
    mobileMenu.classList.toggle('is-open', open);
    mobileMenu.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  mobileMenu.setAttribute('aria-hidden', 'true');

  burger.addEventListener('click', () => {
    setMenu(!document.body.classList.contains('menu-open'));
  });

  $$('a', mobileMenu).forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
      setMenu(false);
      burger.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1080 && document.body.classList.contains('menu-open')) {
      setMenu(false);
    }
  });

  /* ---------- Подсветка активного пункта меню ---------- */
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle('is-active', link.getAttribute('href') === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    navLinks.forEach((link) => {
      const section = $(link.getAttribute('href'));
      if (section) spy.observe(section);
    });
  }

  /* ---------- Появление блоков при прокрутке ---------- */
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !prefersReduced) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach((el) => revealObserver.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Вкладки меню ---------- */
  const tabs = $$('.tab');
  const panels = $$('.menu-panel');

  const selectTab = (tab, focus = false) => {
    tabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = panel.id !== tab.getAttribute('aria-controls');
    });
    if (focus) tab.focus();
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const index = tabs.indexOf(tab);
      let next = null;
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      else if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (event.key === 'Home') next = tabs[0];
      else if (event.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        event.preventDefault();
        selectTab(next, true);
      }
    });
  });

  /* ---------- Уведомление ---------- */
  const toast = $('#toast');
  let toastTimer = null;
  const showToast = (message) => {
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 4200);
  };

  /* ---------- Форма бронирования ---------- */
  const form = $('#booking-form');
  const success = $('#form-success');
  const successName = $('#success-name');
  const successText = $('#success-text');
  const newBookingBtn = $('#new-booking');
  const dateInput = $('#date');

  const pad = (n) => String(n).padStart(2, '0');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  dateInput.min = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  const fields = {
    name: {
      el: $('#name'),
      validate: (value) => value.trim().length >= 2 ? true : 'Напишите, как к вам обращаться',
    },
    phone: {
      el: $('#phone'),
      validate: (value) => value.replace(/\D/g, '').length >= 10 ? true : 'Укажите телефон из 10–11 цифр',
    },
    date: {
      el: dateInput,
      validate: (value) => {
        if (!value) return 'Выберите дату визита';
        const chosen = new Date(value + 'T00:00:00');
        if (Number.isNaN(chosen.getTime())) return 'Проверьте дату';
        if (chosen < today) return 'Эта дата уже прошла';
        return true;
      },
    },
    time: {
      el: $('#time'),
      validate: (value) => value ? true : 'Выберите удобное время',
    },
  };

  const setFieldState = (field, message) => {
    const wrap = field.el.closest('.field');
    const error = $('.error', wrap);
    if (message) {
      wrap.classList.add('is-invalid');
      field.el.setAttribute('aria-invalid', 'true');
      error.textContent = message;
    } else {
      wrap.classList.remove('is-invalid');
      field.el.removeAttribute('aria-invalid');
      error.textContent = '';
    }
  };

  Object.values(fields).forEach((field) => {
    const clear = () => {
      if (field.el.closest('.field').classList.contains('is-invalid')) setFieldState(field, '');
    };
    field.el.addEventListener('input', clear);
    field.el.addEventListener('change', clear);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let firstInvalid = null;

    Object.values(fields).forEach((field) => {
      const result = field.validate(field.el.value);
      if (result !== true) {
        setFieldState(field, result);
        if (!firstInvalid) firstInvalid = field.el;
      } else {
        setFieldState(field, '');
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const rawName = fields.name.el.value.trim().split(/\s+/)[0];
    const name = rawName.charAt(0).toUpperCase() + rawName.slice(1);
    const date = new Date(fields.date.el.value + 'T00:00:00');
    const dateText = date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
    const time = fields.time.el.value;

    successName.textContent = name;
    successText.textContent = `Заявка на ${dateText} в ${time} принята. Перезвоним в течение 15 минут, чтобы подтвердить бронь.`;

    form.hidden = true;
    success.hidden = false;
    showToast(`Заявка на ${dateText}, ${time} отправлена`);
    success.scrollIntoView({ block: 'center', behavior: prefersReduced ? 'auto' : 'smooth' });
  });

  newBookingBtn.addEventListener('click', () => {
    form.reset();
    Object.values(fields).forEach((field) => setFieldState(field, ''));
    success.hidden = true;
    form.hidden = false;
    fields.name.el.focus();
  });

  /* ---------- Легкий параллакс обложки ---------- */
  const artWrap = $('.hero-art-wrap');
  const art = $('.hero-art');
  if (artWrap && art && window.matchMedia('(pointer: fine)').matches && !prefersReduced) {
    artWrap.addEventListener('pointermove', (event) => {
      const rect = artWrap.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      art.style.transform = `perspective(900px) rotateY(${(x * 5).toFixed(2)}deg) rotateX(${(-y * 5).toFixed(2)}deg)`;
    });
    artWrap.addEventListener('pointerleave', () => {
      art.style.transform = '';
    });
  }
})();
