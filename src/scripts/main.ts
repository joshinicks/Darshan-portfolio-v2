/*
 * The folder.
 *
 * All sheets sit in one line: Cover → Body → Digitals → … → Contact.
 * One scroll, one swipe, one arrow key or one press of the big arrows moves exactly one sheet.
 * Tabs are real links (#body, #screen-test) and jump to the first sheet of that tab.
 *
 * Inside a tab: the next sheet slides in from the right on top of the one you were reading (paper, 0.45 s).
 * Into another tab: the new sheet rises 40 px out of the folder, comes to the front and drops into place.
 * Loose items land after it, the first time only.
 * Interruptions: one timeline at a time. A new step finishes the running one instantly.
 */
import { gsap, PAPER, paperIn, penWrite, polaroidDrop, stampHit, reducedMotion } from './motion';
import { Observer } from 'gsap/Observer';
import { initBody } from './body';
import { initScreenTest } from './screen-test';
import { initContact } from './contact';

gsap.registerPlugin(Observer);

type Landing = () => gsap.core.Timeline | gsap.core.Tween | null;
type Stop = { tab: string; page: string; label: string };

const stage = document.querySelector<HTMLElement>('[data-stage]')!;
const sheets = new Map<string, HTMLElement>();
stage.querySelectorAll<HTMLElement>('.folder-sheet').forEach((s) => sheets.set(s.dataset.tab!, s));

const pagesOf = (tab: string) => [...sheets.get(tab)!.querySelectorAll<HTMLElement>('.page')];
const currentPage = new Map<string, string>();
sheets.forEach((_, tab) => currentPage.set(tab, pagesOf(tab)[0].dataset.page!));

// The line of sheets, in reading order.
const line: Stop[] = [];
sheets.forEach((_, tab) =>
  pagesOf(tab).forEach((p) => line.push({ tab, page: p.dataset.page!, label: p.dataset.label || p.dataset.page! })),
);
const indexOf = (tab: string, page: string) => line.findIndex((s) => s.tab === tab && s.page === page);
const firstPage = (tab: string) => pagesOf(tab)[0].dataset.page!;
// A tab's first sheet is just #tab; the others are #tab/sheet.
const hashFor = (s: Stop) => (s.page === firstPage(s.tab) ? `#${s.tab}` : `#${s.tab}/${s.page}`);

// ---------- Per-sheet behaviour ----------
const landings = new Map<string, Landing>();
const leaveHooks = new Map<string, () => void>();

const bodyEl = document.querySelector<HTMLElement>('[data-body]');
const bodyApi = bodyEl ? initBody(bodyEl, stage) : null;
if (bodyApi) landings.set('body', bodyApi.landing);

const screenEl = document.querySelector<HTMLElement>('[data-screen]');
const screenApi = screenEl ? initScreenTest(screenEl) : null;
if (screenApi) {
  landings.set('screen-test', screenApi.landing);
  leaveHooks.set('screen-test', screenApi.leave); // scrolling away cuts a running take
}

// Cover: two polaroids land, the clip slides on, FOR CASTING gets stamped,
// then the front polaroid develops from pale brown to full colour.
landings.set('cover', () => {
  const root = document.querySelector<HTMLElement>('[data-cover]')!;
  const page = root.closest('.page');
  const tl = gsap.timeline();
  const front = root.querySelector('.cover-front .slot')!;
  tl.set(front, { filter: 'sepia(0.85) saturate(0.35) brightness(1.3) contrast(0.7)' });
  tl.add(paperIn(root.querySelector('[data-paper]')!), 0);
  tl.add(polaroidDrop(root.querySelectorAll('[data-drop]')), 0.1);
  tl.from(root.querySelector('[data-clip]'), { y: -70, autoAlpha: 0, duration: 0.45, ease: 'power3.out' }, '-=0.15');
  tl.add(stampHit(root.querySelector('[data-stamp]')!, page), '+=0.05');
  tl.to(front, { filter: 'sepia(0) saturate(1) brightness(1) contrast(1)', duration: 2.4, ease: 'power1.inOut', clearProps: 'filter' }, '+=0.1');
  return tl;
});

// Every other sheet: paper slides in, polaroids drop, clips slide on, pen writes.
function standardLanding(root: Element) {
  const tl = gsap.timeline();
  const papers = root.querySelectorAll('[data-paper]');
  const drops = root.querySelectorAll('[data-drop]');
  const clips = root.querySelectorAll('[data-clip]');
  const pens = root.querySelectorAll('[data-pen]');
  if (papers.length) tl.add(paperIn(papers), 0);
  if (drops.length) tl.add(polaroidDrop(drops), 0.05);
  if (clips.length) tl.from(clips, { y: -60, autoAlpha: 0, duration: 0.4, ease: 'power3.out' }, '-=0.15');
  if (pens.length) tl.add(penWrite(pens), '-=0.1');
  return tl;
}
for (const id of ['looks', 'suede', 'leather', 'yellow', 'again', 'headphones', 'comp-card', 'contact']) {
  landings.set(id, () => standardLanding(document.querySelector(`[data-page="${id}"]`)!));
}

const contactEl = document.querySelector<HTMLElement>('[data-contact]');
if (contactEl) initContact(contactEl);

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
  tl.add(penWrite(root.querySelector('.keep .reveal')!, 0.45), '-=0.2');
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

// ---------- Nav: big arrows, sheet name, ticks in the tab ----------
const nav = document.querySelector<HTMLElement>('[data-nav]')!;
const navName = nav.querySelector<HTMLElement>('[data-nav-name]')!;
const navIndex = nav.querySelector<HTMLElement>('[data-nav-index]')!;
const prevBtn = nav.querySelector<HTMLButtonElement>('[data-step="-1"]')!;
const nextBtn = nav.querySelector<HTMLButtonElement>('[data-step="1"]')!;

function updateNav(i: number) {
  const here = line[i];
  navName.textContent = here.label;
  navIndex.textContent = String(i + 1);
  prevBtn.disabled = i === 0;
  nextBtn.disabled = i === line.length - 1;
  prevBtn.setAttribute('aria-label', i > 0 ? `Previous sheet: ${line[i - 1].label}` : 'Previous sheet');
  nextBtn.setAttribute('aria-label', i < line.length - 1 ? `Next sheet: ${line[i + 1].label}` : 'Next sheet');

  const sheet = sheets.get(here.tab)!;
  const ids = pagesOf(here.tab).map((p) => p.dataset.page);
  sheet.querySelectorAll('.ticks i').forEach((t, k) => t.classList.toggle('is-on', ids[k] === here.page));
}

// The hint fades after the first move, and stays gone on this device.
const HINT_KEY = 'casting-file-moved';
try {
  if (localStorage.getItem(HINT_KEY)) stage.classList.add('has-moved');
} catch {}
function markMoved() {
  if (stage.classList.contains('has-moved')) return;
  stage.classList.add('has-moved');
  try {
    localStorage.setItem(HINT_KEY, '1');
  } catch {}
}

// ---------- Moving between sheets ----------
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
  const anim = landings.get(page)?.();
  if (anim) tl.add(anim, position);
}

function setPageState(tab: string, page: string) {
  pagesOf(tab).forEach((p) => p.toggleAttribute('inert', p.dataset.page !== page));
}

function currentStop(): Stop {
  return line[indexOf(activeTab, currentPage.get(activeTab)!)];
}

/** Slide the next sheet of the same tab in on top of the current one. */
function slideWithinTab(tab: string, page: string, tl: gsap.core.Timeline | null) {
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

  const dir = indexOf(tab, page) > indexOf(tab, from) ? 1 : -1;
  const dist = stage.offsetWidth * 0.06;
  incoming.classList.add('is-current');
  tl.set(incoming, { zIndex: 2 });
  tl.set(outgoing, { zIndex: 1 });
  tl.fromTo(incoming, { x: dist * dir, rotation: 0.6 * dir }, { x: 0, rotation: 0, ...PAPER }, 0);
  tl.fromTo(incoming, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15, ease: 'none' }, 0);
  tl.to(outgoing, { x: -dist * 0.4 * dir, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, 0);
  tl.add(() => {
    outgoing.classList.remove('is-current');
    gsap.set([incoming, outgoing], { clearProps: 'transform,zIndex,opacity,visibility' });
  });
  landingFor(page, tl, '>-0.1');
}

function go(tab: string, page: string, { initial = false } = {}) {
  if (!sheets.has(tab)) return;
  if (!pagesOf(tab).some((p) => p.dataset.page === page)) page = pagesOf(tab)[0].dataset.page!;

  const before = currentStop();
  if (!initial && before.tab === tab && before.page === page) return;

  finishRunning();
  if (!initial) leaveHooks.get(before.page)?.();

  const tl = gsap.timeline();
  running = tl;
  tl.eventCallback('onComplete', () => {
    if (running === tl) running = null;
  });

  if (tab !== activeTab || initial) {
    const prev = sheets.get(activeTab)!;
    const next = sheets.get(tab)!;
    if (tab !== activeTab) bodyApi?.resetOrder();

    sheets.forEach((s, id) => {
      s.classList.toggle('is-active', id === tab);
      s.querySelector('.tab')!.removeAttribute('aria-current');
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
    currentPage.set(tab, page);
    pagesOf(tab).forEach((p) => p.classList.toggle('is-current', p.dataset.page === page));
    setPageState(tab, page);
    landingFor(page, tl, initial ? 0 : '>-0.05');
  } else {
    slideWithinTab(tab, page, tl);
  }

  updateNav(indexOf(tab, page));
}

/** Go to a sheet by its place in the line. Replaces the history entry, so Back isn't filled with every scroll. */
function goTo(i: number) {
  if (i < 0 || i >= line.length) return false;
  const target = line[i];
  history.replaceState(null, '', hashFor(target));
  go(target.tab, target.page);
  markMoved();
  return true;
}

const step = (dir: 1 | -1) => goTo(indexOf(activeTab, currentPage.get(activeTab)!) + dir);

function parseHash() {
  const [tab, page] = location.hash.replace(/^#/, '').split('/');
  return sheets.has(tab) ? { tab, page: page || firstPage(tab) } : null;
}

// Tabs and other links change the hash.
window.addEventListener('hashchange', () => {
  const h = parseHash();
  if (h) {
    go(h.tab, h.page);
    markMoved();
  }
});

// A tab always opens at its first sheet, even if it's already the open tab.
stage.querySelectorAll<HTMLAnchorElement>('.tab').forEach((a) => {
  a.addEventListener('click', (e) => {
    const tab = a.getAttribute('href')!.slice(1);
    if (location.hash === `#${tab}`) {
      e.preventDefault();
      go(tab, firstPage(tab));
    }
  });
});

// Big arrows
prevBtn.addEventListener('click', () => step(-1));
nextBtn.addEventListener('click', () => step(1));

// ---------- Scroll, trackpad, swipe: one gesture = one sheet ----------
const MIN_GAP = 380; // ms between steps, on top of the gesture rule below
let armed = true;
let lastStep = 0;

// A finger on a polaroid drags the polaroid. The field you're typing in keeps its own scroll
// and text selection; other fields don't block a swipe (on Your notes they cover most of the sheet).
const editing = (el: Element | null) => !!el && el === document.activeElement && !!el.closest('input, textarea');
const wheelBlocked = (el: Element | null) => editing(el) || !!el?.closest('[data-no-swipe]');
const touchBlocked = (el: Element | null) => editing(el) || !!el?.closest('.piece, [data-no-swipe]');

function tryStep(dir: 1 | -1) {
  const now = performance.now();
  if (!armed || now - lastStep < MIN_GAP) return;
  if (step(dir)) {
    armed = false; // stays locked until this gesture ends
    lastStep = now;
  }
}

// Wheel and trackpad. A trackpad flick keeps sending events as it coasts;
// the next step waits until they stop, so one flick never skips sheets.
Observer.create({
  target: window,
  type: 'wheel',
  wheelSpeed: -1,
  tolerance: 10,
  preventDefault: true,
  onUp: () => tryStep(1),
  onDown: () => tryStep(-1),
  onStopDelay: 0.16,
  onStop: () => {
    armed = true;
  },
  ignoreCheck: (e: Event) => wheelBlocked(e.target as Element),
});

// Touch. Swipe up or left for the next sheet; down or right for the previous one.
Observer.create({
  target: stage,
  type: 'touch',
  tolerance: 28,
  lockAxis: true,
  onUp: () => tryStep(1),
  onDown: () => tryStep(-1),
  onLeft: () => tryStep(1),
  onRight: () => tryStep(-1),
  onPress: () => {
    armed = true;
  },
  ignoreCheck: (e: Event) => touchBlocked(e.target as Element),
});

// Keys. → ↓ PageDown Space: next. ← ↑ PageUp: previous. Home / End: first / last.
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const t = e.target as HTMLElement;
  if (t.closest('input, textarea, [contenteditable]')) return;
  const onControl = !!t.closest('button, a, [tabindex]');
  let handled = true;
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
    case 'PageDown':
      step(1);
      break;
    case ' ':
      if (onControl) return; // Space presses the focused button
      step(1);
      break;
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'PageUp':
      step(-1);
      break;
    case 'Home':
      goTo(0);
      break;
    case 'End':
      goTo(line.length - 1);
      break;
    default:
      handled = false;
  }
  if (handled) e.preventDefault();
});

// Turning a phone or resizing across the portrait line swaps layouts: put loose pieces back.
matchMedia('(max-aspect-ratio: 1/1)').addEventListener('change', () => {
  finishRunning();
  bodyApi?.reset();
});

// Scale fallback for browsers without CSS trig functions.
if (!CSS.supports('width', 'calc(1px * tan(atan2(1px, 1px)))')) {
  const fit = () => {
    const portrait = innerWidth <= innerHeight;
    const W = portrait ? 400 : 1920;
    const H = portrait ? 800 : 1080;
    stage.style.setProperty('--s', String(Math.min(innerWidth / W, innerHeight / H)));
  };
  fit();
  addEventListener('resize', fit);
}

// Start: the sheet in the link, or the Cover.
const start = parseHash();
if (start) markMoved();
go(start?.tab ?? activeTab, start?.page ?? firstPage(activeTab), { initial: true });
