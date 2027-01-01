/*
 * The four materials from the spec. Everything on the page moves as one of these.
 *   Paper    slides and settles. 0.45 s, power3.out. Never bounces.
 *   Polaroid drops ~30 px with 4-6 deg extra turn. 0.5 s, back.out(1.2), 0.06 s apart.
 *   Pen      draws at writing speed. 0.4 s per arrow, power2.out. Words clip in left to right.
 *   Stamp    scale 1.5 -> 1 in 0.14 s, power4.in, the sheet jolts 3 px. (Cover/Contact, later.)
 */
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';

gsap.registerPlugin(Draggable, InertiaPlugin, DrawSVGPlugin);

export { gsap, Draggable };

const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => reduceQuery.matches;

export const PAPER = { duration: 0.45, ease: 'power3.out' } as const;
export const POLAROID = { duration: 0.5, ease: 'back.out(1.2)', stagger: 0.06 } as const;
export const PEN = { duration: 0.4, ease: 'power2.out' } as const;

type Targets = gsap.TweenTarget;

/** Paper slides in from below and settles. */
export function paperIn(targets: Targets, from = 28) {
  return gsap.from(targets, { y: from, autoAlpha: 0, ...PAPER, stagger: 0.06, clearProps: 'opacity,visibility' });
}

/** Polaroids drop from ~30 px up with a little extra turn, then settle on their design angle. */
export function polaroidDrop(targets: Targets) {
  return gsap.from(targets, {
    y: -30,
    rotation: () => gsap.utils.random(4, 6) * (Math.random() < 0.5 ? -1 : 1),
    autoAlpha: 0,
    ...POLAROID,
    clearProps: 'transform,opacity,visibility',
  });
}

/** Stamp: hits hard. Scale 1.5 to 1 in 0.14 s, power4.in. The sheet jolts 3 px and settles. */
export function stampHit(stamp: Element, sheet?: Element | null) {
  const tl = gsap.timeline();
  tl.fromTo(stamp, { scale: 1.5, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.14, ease: 'power4.in' });
  if (sheet) {
    tl.to(sheet, { y: 3, duration: 0.05, ease: 'power1.out' });
    tl.to(sheet, { y: 0, duration: 0.2, ease: 'power2.out', clearProps: 'transform' });
  }
  return tl;
}

/** Handwritten words appear left to right. */
export function penWrite(targets: Targets, duration = 0.35) {
  return gsap.fromTo(
    targets,
    { clipPath: 'inset(-20% 105% -20% -5%)' },
    { clipPath: 'inset(-20% -5% -20% -5%)', duration, ease: 'power1.inOut', stagger: 0.12 },
  );
}

/** A pen stroke draws along its path. */
export function penDraw(targets: Targets, duration: number = PEN.duration) {
  return gsap.fromTo(targets, { drawSVG: '0%' }, { drawSVG: '100%', duration, ease: PEN.ease, stagger: 0.1 });
}
