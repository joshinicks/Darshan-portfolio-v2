/*
 * The folder. Tabs are real links (#body, #screen-test/notes ...) so the back button works.
 *
 * Tab change: the chosen sheet rises 40 px out of the folder, comes to the front and drops
 * into place (0.45 s). Its loose items land after it, the first time only.
 * Sheet change inside a tab: the next sheet slides in on top (paper, 0.45 s).
 * Interruptions: one timeline at a time. A new click finishes the running one instantly.
 */
import { gsap, PAPER, paperIn, penWrite, polaroidDrop, reducedMotion } from './motion';
import { initBody } from './body';
import { initScreenTest } from './screen-test';

type Landing = () => gsap.core.Timeline | gsap.core.Tween | null;

const stage = document.querySelector<HTMLElement>('[data-stage]')!;
const sheets = new Map<string, HTMLElement>();
stage.querySelectorAll<HTMLElement>('.folder-sheet').forEach((s) => sheets.set(s.dataset.tab!, s));

const pagesOf = (tab: string) => [...sheets.get(tab)!.querySelectorAll<HTMLElement>('.page')];
const currentPage = new Map<string, string>();
sheets.forEach((_, tab) => currentPage.set(tab, pagesOf(tab)[0].dataset.page!));

// ---------- Per-sheet behaviour ----------
const landings = new Map<string, Landing>();
const leaveHooks: (() => void)[] = [];

const bodyEl = document.querySelector<HTMLElement>('[data-body]');
const bodyApi = bodyEl ? initBody(bodyEl) : null;
if (bodyApi) landings.set('body', bodyApi.landing);

const screenEl = document.querySelector<HTMLElement>('[data-screen]');
const screenApi = screenEl ? initScreenTest(screenEl) : null;
if (screenApi) {
  landings.set('screen-test', screenApi.landing);
  leaveHooks.push(screenApi.leave);
}

landings.set('digitals', () => {
  const root = document.querySelector('[data-digitals]')!;
  const tl = gsap.timeline();
  tl.add(paperIn(root.querySelector('.digitals-sheet')!));
  tl.add(penWrite(root.querySelectorAll('figcaption')), '-=0.15');
  return tl;
});

landings.set('sixteen-faces', () => {
  const root = document.querySelector('[data-faces]')!;
  const tl = gsap.timeline();
  tl.add(polaroidDrop(root.querySelectorAll('.strip-inner')));
  tl.add(penWrite(root.querySelector('.hand.reveal')!, 0.45), '-=0.2');
  return tl;
});

landings.set('notes', () => {
  const root = document.querySelector('[data-notes]')!;
  const tl = gsap.timeline();
  tl.add(polaroidDrop(root.querySelector('.notes-polaroid .polaroid')!));
  tl.add(paperIn(root.querySelector('.notes-page')!), '-=0.35');
  return tl;
});

// "Your notes" stay on this device between visits.
const notesForm = document.querySelector<HTMLFormElement>('[data-notes-form]');
if (notesForm) {
  const KEY = 'casting-file-notes';
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    for (const [k, v] of Object.entries(saved)) {
      const field = notesForm.elements.namedItem(k) as HTMLInputElement | null;
      if (field) field.value = String(v);
    }
  } catch {}
  notesForm.addEventListener('input', () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(new FormData(notesForm))));
    } catch {}
  });
}

// ---------- Navigation ----------
const visited = new Set<string>();
let activeTab = [...sheets.values()].find((s) => s.classList.contains('is-active'))!.dataset.tab!;
let running: gsap.core.Timeline | null = null;
let zTop = 20;

function finishRunning() {
  const tl = running;
  running = null;
  if (tl) {
    tl.progress(1); // jump to the end so nothing is left half-moved
    tl.kill();
  }
}

function landingFor(page: string, tl: gsap.core.Timeline, position: gsap.Position) {
  if (visited.has(page)) return;
  visited.add(page);
  const make = landings.get(page);
  const anim = make?.();
  if (anim) tl.add(anim, position);
}

function setPageState(tab: string, page: string) {
  const sheet = sheets.get(tab)!;
  pagesOf(tab).forEach((p) => {
    const on = p.dataset.page === page;
    p.toggleAttribute('inert', !on);
  });
  const pager = sheet.querySelector<HTMLElement>('.pager');
  if (pager) {
    const ids = pagesOf(tab).map((p) => p.dataset.page!);
    const idx = ids.indexOf(page);
    pager.querySelectorAll<HTMLAnchorElement>('[data-pager]').forEach((a) => {
      if (a.dataset.pager === page) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    const href = (id: string) => (id === tab ? `#${tab}` : `#${tab}/${id}`);
    const prev = pager.querySelector<HTMLAnchorElement>('[data-step="-1"]')!;
    const next = pager.querySelector<HTMLAnchorElement>('[data-step="1"]')!;
    prev.href = href(ids[Math.max(0, idx - 1)]);
    next.href = href(ids[Math.min(ids.length - 1, idx + 1)]);
    prev.setAttribute('aria-disabled', String(idx === 0));
    next.setAttribute('aria-disabled', String(idx === ids.length - 1));
  }
}

function showPage(tab: string, page: string, tl: gsap.core.Timeline | null) {
  const from = currentPage.get(tab)!;
  const pages = pagesOf(tab);
  const incoming = pages.find((p) => p.dataset.page === page)!;
  const outgoing = pages.find((p) => p.dataset.page === from)!;
  currentPage.set(tab, page);
  setPageState(tab, page);

  if (from === page || !tl || reducedMotion()) {
    pages.forEach((p) => p.classList.toggle('is-current', p === incoming));
    if (tl) landingFor(page, tl, 0);
    return;
  }

  // The next sheet slides in on top of the one you were reading.
  const ids = pages.map((p) => p.dataset.page);
  const dir = ids.indexOf(page) > ids.indexOf(from) ? 1 : -1;
  incoming.classList.add('is-current');
  tl.set(incoming, { zIndex: 2 });
  tl.set(outgoing, { zIndex: 1 });
  tl.fromTo(incoming, { x: 110 * dir, rotation: 0.6 * dir }, { x: 0, rotation: 0, ...PAPER }, 0);
  tl.fromTo(incoming, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: 'none' }, 0);
  tl.to(outgoing, { x: -40 * dir, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0);
  tl.add(() => {
    outgoing.classList.remove('is-current');
    gsap.set([incoming, outgoing], { clearProps: 'transform,zIndex,opacity,visibility' });
  });
  landingFor(page, tl, '>-0.1');
}

function go(tab: string, page: string, { initial = false } = {}) {
  if (!sheets.has(tab)) return;
  if (!pagesOf(tab).some((p) => p.dataset.page === page)) page = pagesOf(tab)[0].dataset.page!;

  finishRunning();
  const tl = gsap.timeline();
  running = tl;
  tl.eventCallback('onComplete', () => {
    if (running === tl) running = null;
  });

  if (tab !== activeTab || initial) {
    const prev = sheets.get(activeTab)!;
    const next = sheets.get(tab)!;

    if (tab !== activeTab) {
      leaveHooks.forEach((fn) => fn());
      bodyApi?.resetOrder();
    }

    // Tab styling and aria change straight away.
    sheets.forEach((s, id) => {
      s.classList.toggle('is-active', id === tab);
      s.querySelector('.tab')!.toggleAttribute('aria-current', false);
    });
    next.querySelector('.tab')!.setAttribute('aria-current', 'page');

    const bringFront = () => {
      next.style.zIndex = String(++zTop);
      next.classList.add('is-shown');
      if (prev !== next) prev.classList.remove('is-shown');
    };

    if (initial || reducedMotion()) {
      bringFront();
    } else {
      // Rises out of the folder, comes to the front, drops into place.
      tl.to(next, { y: -40, duration: 0.18, ease: 'power2.out' });
      tl.add(bringFront);
      tl.to(next, { y: 0, duration: 0.27, ease: 'power3.out' });
    }
    activeTab = tab;
    const current = currentPage.get(tab)!;
    if (current !== page) {
      // Jumped straight to a deeper sheet of this tab: no slide, just show it.
      currentPage.set(tab, page);
      pagesOf(tab).forEach((p) => p.classList.toggle('is-current', p.dataset.page === page));
    }
    setPageState(tab, page);
    landingFor(page, tl, initial ? 0 : '>-0.05');
  } else {
    showPage(tab, page, tl);
  }
}

function parseHash() {
  const [tab, page] = location.hash.replace(/^#/, '').split('/');
  const t = sheets.has(tab) ? tab : activeTab;
  return { tab: t, page: page || t };
}

window.addEventListener('hashchange', () => {
  const { tab, page } = parseHash();
  go(tab, page);
});

// Left / right arrows move between sheets inside a tab.
document.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const t = e.target as HTMLElement;
  if (t.closest('input, textarea, [contenteditable]')) return;
  const ids = pagesOf(activeTab).map((p) => p.dataset.page!);
  if (ids.length < 2) return;
  const idx = ids.indexOf(currentPage.get(activeTab)!);
  const nextIdx = idx + (e.key === 'ArrowRight' ? 1 : -1);
  if (nextIdx < 0 || nextIdx >= ids.length) return;
  const id = ids[nextIdx];
  location.hash = id === activeTab ? activeTab : `${activeTab}/${id}`;
});

// Scale fallback for browsers without CSS trig functions.
if (!CSS.supports('width', 'calc(1px * tan(atan2(1px, 1px)))')) {
  const fit = () =>
    stage.style.setProperty('--s', String(Math.min(innerWidth / 1920, innerHeight / 1080)));
  fit();
  addEventListener('resize', fit);
}

// Start.
const start = parseHash();
go(location.hash ? start.tab : activeTab, location.hash ? start.page : activeTab, { initial: true });
