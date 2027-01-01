/**
 * Figma reports a rotated layer by its rotated bounding box.
 * This turns that box back into the unrotated position and size,
 * so the outer wrapper can carry the design angle with transform: rotate().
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

/** Inline style string for an absolutely placed box in design pixels. */
export function box(left: number, top: number, w?: number, h?: number, extra = '') {
  let s = `left:${left}px;top:${top}px;`;
  if (w !== undefined) s += `width:${w}px;`;
  if (h !== undefined) s += `height:${h}px;`;
  return s + extra;
}
