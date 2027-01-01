/*
 * Screen test sheet. Signature interaction.
 * Press "Action": four beats, 1.4 s each. The current line gets a blue pen underline,
 * its circled number fills in, its photo goes to full strength and the others drop to 25%.
 * Cuts are hard: gsap.set, no fades. "Action" becomes "Cut" while it plays.
 * Clicking a circled number, a script line or a photo jumps to that beat.
 * Reduced motion: no autoplay. Each press of the button steps one beat.
 */
import { gsap, PAPER, penDraw, reducedMotion } from './motion';

const BEAT = 1.4;
const BEATS = 4;

export function initScreenTest(root: HTMLElement) {
  const btn = root.querySelector<HTMLButtonElement>('.action-btn')!;
  const label = btn.querySelector<HTMLElement>('.action-label')!;
  const shots = [...root.querySelectorAll<HTMLElement>('[data-shot]')];
  const nums = [...root.querySelectorAll<HTMLElement>('.beat-num')];
  const unders = [...root.querySelectorAll<SVGSVGElement>('[data-underline]')].sort(
    (a, b) => Number(a.dataset.underline) - Number(b.dataset.underline),
  );
  const underPaths = unders.map((u) => u.querySelector('path')!);
  const lines = [...root.querySelectorAll<HTMLElement>('.script-line[data-beat]')];

  let tl: gsap.core.Timeline | null = null;
  let current = -1;

  const setLabel = (text: string) => {
    label.textContent = text;
  };

  function showBeat(i: number, animate = true) {
    current = i;
    gsap.killTweensOf(underPaths);
    shots.forEach((s, j) => gsap.set(s, { opacity: i < 0 || j === i ? 1 : 0.25 }));
    nums.forEach((n, j) => n.classList.toggle('is-on', j === i));
    lines.forEach((l) => l.classList.toggle('is-current', Number(l.dataset.beat) === i));
    unders.forEach((u, j) => {
      u.style.visibility = j === i ? 'visible' : 'hidden';
    });
    if (i >= 0) {
      if (animate && !reducedMotion()) penDraw(underPaths[i], 0.35);
      else gsap.set(underPaths[i], { drawSVG: '100%' });
    }
  }

  function stop() {
    tl?.kill();
    tl = null;
    showBeat(-1);
    setLabel('Action');
  }

  function play(from = 0) {
    tl?.kill();
    tl = gsap.timeline({ onComplete: stop });
    for (let k = from; k < BEATS; k++) {
      tl.call(showBeat, [k], (k - from) * BEAT);
    }
    tl.set({}, {}, (BEATS - from) * BEAT); // hold the last beat for its full 1.4 s
    setLabel('Cut');
  }

  // Reduced motion: step through by hand.
  function step() {
    const next = current + 1;
    if (next >= BEATS) {
      showBeat(-1);
      setLabel('Action');
    } else {
      showBeat(next, false);
      setLabel(next === BEATS - 1 ? 'Cut' : 'Next');
    }
  }

  btn.addEventListener('click', () => {
    if (reducedMotion()) return step();
    if (tl) stop();
    else play(0);
  });

  root.querySelectorAll<HTMLElement>('[data-beat]').forEach((el) => {
    el.addEventListener('click', () => {
      const i = Number(el.dataset.beat);
      if (reducedMotion()) {
        showBeat(i, false);
        setLabel(i === BEATS - 1 ? 'Cut' : 'Next');
      } else {
        play(i);
      }
    });
  });

  function landing() {
    if (reducedMotion()) return null;
    const tl = gsap.timeline();
    tl.from(root.querySelector('.script'), { y: 28, ...PAPER });
    tl.from(shots, { y: 24, autoAlpha: 0, ...PAPER, stagger: 0.06, clearProps: 'opacity,visibility' }, '-=0.3');
    tl.add(penDraw(root.querySelectorAll('.pen-circle path'), 0.3), '-=0.2');
    tl.add(penDraw(btn.querySelector('.pen path')!, 0.3), '-=0.1');
    return tl;
  }

  /** Leaving the tab: cut, so nothing keeps playing behind the folder. */
  function leave() {
    if (tl) stop();
  }

  return { landing, leave };
}
