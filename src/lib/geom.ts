/**
 * Figma reports a rotated layer by its rotated bounding box.
 * This turns that box back into the unrotated position and size,
 * so the wrapper can carry the design angle with transform: rotate().
 */
export function rotBox(
  bbLeft: number,
  bbTop: number,
  bbW: number,
  bbH: number,
  w: number,
  h: number,
  deg: number,
) {
  return {
    left: +(bbLeft + (bbW - w) / 2).toFixed(2),
    top: +(bbTop + (bbH - h) / 2).toFixed(2),
    w,
    h,
    deg,
  };
}

/** Inline style string for an absolutely placed box in design pixels (no phone override). */
export function box(left: number, top: number, w?: number, h?: number, extra = '') {
  let s = `left:${left}px;top:${top}px;`;
  if (w !== undefined) s += `width:${w}px;`;
  if (h !== undefined) s += `height:${h}px;`;
  return s + extra;
}

/** Where a block sits on the phone stage (400 x 800). `s` scales the whole block from its top-left. */
export type Phone = { x: number; y: number; s?: number; w?: number; h?: number };

/**
 * A block with a desktop position (1920 x 1080 stage) and a phone position (400 x 800 stage).
 * Use with class="place". Values go in custom properties so the layout switch is pure CSS.
 */
export function place(x: number, y: number, w: number | undefined, h: number | undefined, m: Phone, extra = '') {
  const v = (n: number) => `${+n.toFixed(2)}px`;
  let s = `--x:${v(x)};--y:${v(y)};--ml:${v(m.x)};--mt:${v(m.y)};--ms:${m.s ?? 1};`;
  if (w !== undefined) s += `--w:${v(w)};`;
  if (h !== undefined) s += `--h:${v(h)};`;
  if (m.w !== undefined) s += `--mw:${v(m.w)};`;
  if (m.h !== undefined) s += `--mh:${v(m.h)};`;
  return s + extra;
}
