/*
 * Body sheet. Signature interaction.
 * - First visit: six polaroids sit in a pile, slide out and build him feet first, head last.
 *   The ruler grows to 6'0", then the pen adds chest, waist and shoe.
 * - Every piece can be dragged off. Let go within 120 px of home and it snaps back.
 * - Click (or Enter/Space) moves a piece out or back, so nothing needs a drag.
 * - "put him back together" appears when any piece is out.
 * - Pointing at Chest, Waist or Shoe lifts the matching polaroids and darkens the pen note,
 *   and pointing at a pen note does the same the other way round.
 */
import { gsap, Draggable, PAPER, penDraw, penWrite, reducedMotion } from './motion';

const SNAP_RADIUS = 120;

export function initBody(root: HTMLElement, stage: HTMLElement) {
  const art = root.querySelector<HTMLElement>('[data-art]')!;
  const outers = [...root.querySelectorAll<HTMLElement>('.piece')];
  const inners = outers.map((o) => o.querySelector<HTMLElement>('.piece-inner')!);
  const shadows = inners.map((i) => i.querySelector<HTMLElement>('.lift-shadow')!);
  const putBack = root.querySelector<HTMLButtonElement>('.put-back')!;
  const baseZ = outers.map((_, i) => i + 1);
  let topZ = outers.length;

  const isOut = (el: HTMLElement) =>
    Math.abs(gsap.getProperty(el, 'x') as number) > 0.5 || Math.abs(gsap.getProperty(el, 'y') as number) > 0.5;

  const updatePutBack = () => {
    const anyOut = inners.some(isOut);
    putBack.hidden = !anyOut;
    inners.forEach((el) => el.setAttribute('aria-pressed', String(isOut(el))));
  };

  const toFront = (i: number) => {
    outers[i].style.zIndex = String(++topZ);
  };

  const sendHome = (targets: HTMLElement[], stagger = 0) =>
    gsap.to(targets, {
      x: 0,
      y: 0,
      rotation: 0,
      ...PAPER,
      stagger,
      overwrite: true,
      onComplete: updatePutBack,
    });

  // Step out sideways, away from the middle of the figure.
  const stepOut = (i: number) => {
    const outer = outers[i];
    const centre = outer.offsetLeft + outer.offsetWidth / 2;
    const dir = outer.dataset.piece === 'head' ? 1 : centre < 1095 ? -1 : 1;
    const dy = outer.dataset.piece === 'head' ? 40 : 20;
    gsap.to(inners[i], {
      x: 230 * dir,
      y: dy,
      rotation: 8 * dir,
      ...PAPER,
      overwrite: true,
      onComplete: updatePutBack,
    });
  };

  const toggle = (i: number) => {
    toFront(i);
    if (isOut(inners[i])) sendHome([inners[i]]);
    else stepOut(i);
  };

  // Keep at least a third of every piece on the desk.
  // Pieces live in the drawing's own 1920 x 1080 space; on a phone that drawing is shrunk
  // and moved, so the desk edges are converted into drawing space first.
  const boundsFor = (i: number) => {
    const o = outers[i];
    const w = o.offsetWidth;
    const h = o.offsetHeight;
    const l = o.offsetLeft;
    const t = o.offsetTop;
    const m = new DOMMatrix(getComputedStyle(art).transform === 'none' ? undefined : getComputedStyle(art).transform);
    const s = m.a || 1;
    const x0 = -art.offsetLeft / s;
    const y0 = -art.offsetTop / s;
    const x1 = (stage.offsetWidth - art.offsetLeft) / s;
    const y1 = (stage.offsetHeight - art.offsetTop) / s;
    return {
      minX: x0 - l - (w * 2) / 3,
      maxX: x1 - l - w / 3,
      minY: y0 - t - (h * 2) / 3,
      maxY: y1 - t - h / 3,
    };
  };

  inners.forEach((el, i) => {
    let lastX = 0;
    Draggable.create(el, {
      type: 'x,y',
      bounds: boundsFor(i),
      edgeResistance: 0.8,
      minimumMovement: 4,
      zIndexBoost: false,
      onPress() {
        this.applyBounds(boundsFor(i));
        toFront(i);
        lastX = this.x;
        gsap.to(el, { scale: 1.03, duration: 0.15, overwrite: 'auto' });
        gsap.to(shadows[i], { opacity: 1, duration: 0.15 });
      },
      onDrag() {
        // Up to 6 degrees of tilt based on horizontal speed.
        const dx = this.x - lastX;
        lastX = this.x;
        gsap.to(el, { rotation: gsap.utils.clamp(-6, 6, dx * 0.8), duration: 0.25, overwrite: 'auto' });
      },
      onRelease() {
        gsap.to(el, { scale: 1, duration: 0.2 });
        gsap.to(shadows[i], { opacity: 0, duration: 0.25 });
      },
      onDragEnd() {
        if (Math.hypot(this.x, this.y) < SNAP_RADIUS) sendHome([el]);
        else gsap.to(el, { rotation: 0, duration: 0.3, ease: 'power2.out', onComplete: updatePutBack });
        updatePutBack();
      },
      onClick() {
        toggle(i);
      },
    });

    // Keyboard: Enter/Space fire a click with detail 0. Pointer clicks go through Draggable.
    el.addEventListener('click', (e) => {
      if ((e as MouseEvent).detail === 0) toggle(i);
    });
  });

  putBack.addEventListener('click', () => {
    const out = inners.filter(isOut);
    sendHome(out, 0.06);
    putBack.hidden = true;
    inners[0].focus({ preventScroll: true });
  });

  // ---------- Linked details ----------
  const rows = [...root.querySelectorAll<HTMLElement>('.form-line[data-link]')];
  const notes = [...root.querySelectorAll<HTMLElement>('.pen-note[data-link]')];
  let linked: string | null = null;

  const setLinked = (key: string | null) => {
    if (key === linked) return;
    linked = key;
    rows.forEach((r) => r.classList.toggle('is-linked', r.dataset.link === key));
    notes.forEach((n) => n.classList.toggle('is-linked', n.dataset.link === key));
    outers.forEach((o, i) => {
      const on = key !== null && o.dataset.link === key;
      // Lift on the outer so it never fights with the drag on the inner.
      gsap.to(o, { y: on ? -10 : 0, scale: on ? 1.02 : 1, duration: 0.25, ease: 'power2.out', overwrite: 'auto' });
      gsap.to(shadows[i], { opacity: on ? 0.8 : 0, duration: 0.25, overwrite: 'auto' });
    });
  };

  [...rows, ...notes].forEach((el) => {
    const key = el.dataset.link!;
    el.addEventListener('pointerenter', () => setLinked(key));
    el.addEventListener('pointerleave', () => setLinked(null));
    el.addEventListener('focus', () => setLinked(key));
    el.addEventListener('blur', () => setLinked(null));
  });

  // ---------- Landing (first visit only) ----------
  const ruler = root.querySelector<SVGPathElement>('.ruler-line')!;
  const ticks = [...root.querySelectorAll<SVGPathElement>('.ruler-tick')];
  const heightLabel = root.querySelector<HTMLElement>('.height-label .reveal')!;
  const arrowPaths = notes.map((n) => [...n.querySelectorAll<SVGPathElement>('path')]);
  const noteWords = notes.map((n) => n.querySelector<HTMLElement>('.note-text')!);

  const buildOrder = [...inners].sort(
    (a, b) => Number(a.parentElement!.dataset.order) - Number(b.parentElement!.dataset.order),
  );

  function landing() {
    if (reducedMotion()) return null;
    const tl = gsap.timeline();

    // Start as a messy pile, a little left of where he stands.
    const pileX = 1060;
    const pileY = 600;
    tl.set(buildOrder, {
      x: (i, el: HTMLElement) => {
        const o = el.parentElement!;
        return pileX - (o.offsetLeft + o.offsetWidth / 2) + gsap.utils.random(-30, 30);
      },
      y: (i, el: HTMLElement) => {
        const o = el.parentElement!;
        return pileY - (o.offsetTop + o.offsetHeight / 2) + gsap.utils.random(-25, 25);
      },
      rotation: () => gsap.utils.random(-14, 14),
    });
    // The pile: last to be placed sits on top.
    tl.set(buildOrder.map((el) => el.parentElement!), { zIndex: (i) => 100 - i });
    tl.set([ruler, ...ticks, ...arrowPaths.flat()], { drawSVG: '0%' });
    tl.set([heightLabel, ...noteWords], { clipPath: 'inset(-20% 105% -20% -5%)' });

    tl.to(buildOrder, { x: 0, y: 0, rotation: 0, duration: 0.6, ease: 'power3.out', stagger: 0.09 }, '+=0.3');
    tl.set(outers, { zIndex: (i) => baseZ[i] });

    // Ruler grows bottom to top, ticks come with it.
    tl.to(ruler, { drawSVG: '100%', duration: 0.8, ease: 'power2.out' }, '-=0.15');
    tl.to(ticks, { drawSVG: '100%', duration: 0.08, stagger: 0.8 / ticks.length }, '<');
    tl.add(penWrite(heightLabel, 0.4), '-=0.2');

    // Pen: arrow, then the words.
    notes.forEach((_, n) => {
      tl.add(penDraw(arrowPaths[n][0], 0.4), n === 0 ? '-=0.1' : '>-0.05');
      tl.add(penDraw(arrowPaths[n][1], 0.15), '>-0.02');
      tl.add(penWrite(noteWords[n], 0.35), '>-0.05');
    });

    tl.eventCallback('onComplete', updatePutBack);
    return tl;
  }

  /** Called when the tab changes: stacking order goes back to the design. */
  function resetOrder() {
    outers.forEach((o, i) => (o.style.zIndex = String(baseZ[i])));
    topZ = outers.length;
    setLinked(null);
  }

  /** Layout switch (phone turned, window resized): every piece goes straight home. */
  function reset() {
    gsap.killTweensOf(inners);
    gsap.set(inners, { x: 0, y: 0, rotation: 0, scale: 1 });
    resetOrder();
    updatePutBack();
  }

  resetOrder();
  return { landing, resetOrder, reset };
}
