(() => {
  const root = document.getElementById('nav');
  const bar = root && root.querySelector('.nav__bar');
  if (!bar) return;
  const num = bar.querySelector('.nav__num');
  const label = bar.querySelector('.nav__label');
  const index = root.querySelector('.index');
  const openButton = bar.querySelector('.nav__index');
  const closeButton = index && index.querySelector('.index__close');
  const sections = [...document.querySelectorAll('main > section[data-8b-section]')];
  let current = 0;
  const show = i => {
    current = i;
    const chapter = sections[i] && sections[i].querySelector('.chapter');
    if (!chapter) return;
    const n = chapter.querySelector('.chapter__num');
    const l = chapter.querySelector('.chapter__label');
    if (n && num) num.textContent = n.textContent;
    if (l && label) label.textContent = l.textContent;
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) show(sections.indexOf(entry.target));
    }), { rootMargin: '-50% 0px -50% 0px' });
    sections.forEach(section => observer.observe(section));
  }
  const go = target => {
    if (!target) return;
    if (window.lenis) window.lenis.scrollTo(target, { offset: 0 });
    else target.scrollIntoView();
  };
  bar.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
    const next = Math.min(sections.length - 1, Math.max(0, current + Number(button.dataset.step)));
    go(sections[next]);
  }));
  let lastY = window.scrollY, travel = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, delta = y - lastY;
    lastY = y;
    if (!delta || (index && !index.hidden)) return;
    if (Math.sign(delta) !== Math.sign(travel)) travel = 0;
    travel += delta;
    if (y < 120 || travel < -32) bar.classList.remove('is-hidden');
    else if (travel > 32) bar.classList.add('is-hidden');
  }, { passive: true });
  if (openButton && openButton.tagName === 'A') return;
  if (!index || !openButton || !closeButton) return;
  const open = () => {
    index.hidden = false;
    openButton.setAttribute('aria-expanded', 'true');
    bar.classList.remove('is-hidden');
    if (window.lenis) window.lenis.stop();
    closeButton.focus();
  };
  const close = (returnFocus = true) => {
    index.hidden = true;
    openButton.setAttribute('aria-expanded', 'false');
    if (window.lenis) window.lenis.start();
    if (returnFocus) openButton.focus();
  };
  openButton.addEventListener('click', open);
  closeButton.addEventListener('click', () => close());
  index.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  index.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target) return;
    event.preventDefault();
    close(false);
    go(target);
  }));
})();
(() => {
  'use strict';
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  const parsed = document.readyState === 'loading' ? new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true })) : Promise.resolve();
  const ready = () => Promise.all([fonts, parsed]).then(() => firsts);
  const nextTask = () => window.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve));
  const refresh = () => {
    if (typeof window.refreshScroll === 'function') return window.refreshScroll();
    window.ScrollTrigger?.sort(); window.ScrollTrigger?.refresh();
  };
  const run = (setup, name) => {
    for (const trigger of window.ScrollTrigger?.getAll() || []) if (!trigger.end && window.ScrollTrigger.getAll().includes(trigger)) trigger.refresh(0, 1);
    const context = window.gsap.context(() => {});
    const log = new MutationObserver(() => {});
    log.observe(document.documentElement, { attributes: true, attributeOldValue: true, subtree: true });
    let failure = null, records;
    try { context.add(() => { try { setup(); } catch (error) { failure = error; } }); }
    finally { records = log.takeRecords(); log.disconnect(); }
    if (!failure) return true;
    try { context.revert(); } catch (error) { console.error(name, 'revert failed', error); }
    for (const { target, attributeName, oldValue } of records.reverse()) {
      const now = target.getAttribute(attributeName);
      if (oldValue == null) { if (now != null) target.removeAttribute(attributeName); }
      else if (now !== oldValue) target.setAttribute(attributeName, oldValue);
    }
    console.error(name, failure);
    return false;
  };
  let firsts = Promise.resolve(), tail = null, pending = 0, lazy = null, building = 0, firstCount = 0;
  window.motionReady = ready();
  parsed.then(() => { if (firstCount && !tail) firsts.then(refresh); });
  window.queueMotion = (setup, { first = false, near, id } = {}) => {
    if (!window.gsap || typeof setup !== 'function') return;
    const name = id || document.currentScript?.getAttribute('data-8b-part') || 'motion';
    if (near instanceof Element && window.IntersectionObserver) {
      const watch = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        watch.disconnect();
        building++;
        lazy = (lazy || ready()).then(nextTask).then(() => run(setup, name)).finally(() => { if (!--building) refresh(); });
      }, { rootMargin: '100% 0px' });
      watch.observe(near);
      return;
    }
    if (first) { firstCount++; firsts = firsts.then(() => fonts).then(() => { if (!run(setup, name)) refresh(); }); }
    else {
      pending++;
      tail = (tail || ready()).then(nextTask).then(() => run(setup, name))
        .finally(() => { if (!--pending) refresh(); });
    }
    window.motionReady = Promise.all([firsts, tail]);
  };
})();
if (window.gsap && window.ScrollTrigger) {
gsap.registerPlugin(ScrollTrigger);
function refreshScroll() { ScrollTrigger.sort(); ScrollTrigger.refresh(); }
gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  const bar = document.querySelector('#nav .nav__bar');
  if (!window.Lenis) return () => {};
  const lenis = window.lenis = new Lenis({ lerp: 0.09, anchors: { offset: -(bar ? bar.offsetHeight : 0) } });
  const tick = time => lenis.raf(time * 1000);
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  return () => { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); lenis.destroy(); window.lenis = null; };
});
const effects = {
  frame(element, vars = {}) {
    const image = element.querySelector('img');
    const timeline = gsap.timeline(vars);
    timeline.fromTo(element, { clipPath: 'inset(14% 18% 14% 18% round 44px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1.2, ease: 'expo.out' }, 0);
    if (image) timeline.fromTo(image, { scale: 1.22 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0);
    return timeline;
  },
  measure(element, vars = {}) {
    const vertical = element.classList.contains('m-dim-2');
    const line = element.querySelector(vertical ? '.m-dim-2__line' : '.m-dim__line');
    const label = element.querySelector(vertical ? '.m-dim-2__label' : '.m-dim__label');
    const timeline = gsap.timeline(vars);
    if (line) timeline.fromTo(line, vertical ? { scaleY: 0 } : { scaleX: 0 }, vertical ? { scaleY: 1, duration: 1, ease: 'power3.inOut' } : { scaleX: 1, duration: 1, ease: 'power3.inOut' }, 0);
    if (label) timeline.fromTo(label, { opacity: 0 }, { opacity: 1, duration: .4, ease: 'none' }, .55);
    return timeline;
  },
  rise(element, vars = {}) {
    return gsap.timeline(vars).fromTo(element, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out' });
  }
};
const effectStarts = { frame: 'top 88%', measure: 'top 86%', rise: 'top 92%' };
Object.keys(effects).forEach(name => {
  document.querySelectorAll('[data-8b-section]').forEach(section => {
    const elements = section.querySelectorAll(`[data-8b-motion~="${name}"]`);
    if (!elements.length) return;
    const id = `effect:${name}:${section.id}`;
    queueMotion(() => gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      elements.forEach((element, i) => ScrollTrigger.create({
        id: `${id}:${i}`, trigger: element, start: effectStarts[name], once: true,
        animation: effects[name](element, { paused: true })
      }));
    }), { first: section.getBoundingClientRect().top < innerHeight, id });
  });
});
}

(() => {
  const strip = document.getElementById('festival');
  if (!strip) return;
  const root = document.documentElement;
  fetch('/api/festival').then(r => r.json()).then(f => {
    if (!f || !f.message) return;
    strip.textContent = f.message;
    strip.style.setProperty('--fest-bg', f.bg);
    strip.style.setProperty('--fest-fg', f.fg);
    strip.hidden = false;
    const place = () => root.style.setProperty('--fest-off', Math.max(0, strip.offsetHeight - window.scrollY) + 'px');
    place();
    window.addEventListener('scroll', place, { passive: true });
  }).catch(() => {});
})();

/* WhatsApp enquiry widget: opens a prefilled WhatsApp chat with the office number */
(() => {
  const NUMBER = '919049990369';
  const wrap = document.createElement('div');
  wrap.className = 'wa';
  wrap.innerHTML = `
    <section class="wa__panel" id="wa-panel" role="dialog" aria-modal="true" aria-label="Chat with LaiKa Buildcon Pvt Ltd on WhatsApp" hidden>
      <header class="wa__head">
        <span class="wa__pic"><img src="/img/team-ajinkya-laigude.jpg" width="52" height="52" alt=""><i class="wa__dot"></i></span>
        <div class="wa__who"><span class="wa__qual">B.E civil, M.E structures</span><strong>Er. Ajinkya Laigude</strong><span class="wa__status">I'm here to help!</span></div>
        <button class="wa__close" type="button" aria-label="Close chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      </header>
      <div class="wa__body">
        <span class="wa__time"></span>
        <p class="wa__bubble">Hello! How may I assist you ?</p>
      </div>
      <form class="wa__form">
        <label class="visually-hidden" for="wa-text">Your message</label>
        <textarea id="wa-text" rows="2">Hello! I need to enquire related to construction work</textarea>
        <button class="wa__send" type="submit" aria-label="Send on WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z"/></svg></button>
      </form>
      <p class="wa__foot">Feel free to reach out to us anytime!</p>
    </section>
    <button class="wa__toggle" type="button" aria-expanded="false" aria-controls="wa-panel" aria-label="Chat on WhatsApp">
      <svg class="wa__logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
    </button>`;
  document.body.appendChild(wrap);
  const panel = wrap.querySelector('.wa__panel'), toggle = wrap.querySelector('.wa__toggle');
  const text = wrap.querySelector('textarea');
  const set = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      wrap.dataset.previousFocus = '';
      wrap._previousFocus = document.activeElement;
      wrap.querySelector('.wa__time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      text.focus();
    } else if (wrap._previousFocus) {
      wrap._previousFocus.focus();
      wrap._previousFocus = null;
    }
  };
  toggle.addEventListener('click', () => set(panel.hidden));
  wrap.querySelector('.wa__close').addEventListener('click', () => { set(false); toggle.focus(); });
  wrap.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { set(false); toggle.focus(); return; }
    if (e.key !== 'Tab' || panel.hidden) return;
    const controls = [...panel.querySelectorAll('button:not([disabled]), textarea, a[href]')].filter(control => !control.hidden);
    if (!controls.length) return;
    const first = controls[0], last = controls[controls.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  wrap.querySelector('.wa__form').addEventListener('submit', e => {
    e.preventDefault();
    const msg = text.value.trim();
    if (!msg) return;
    window.open(`https://wa.me/${NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });
})();
