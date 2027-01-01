/*
 * Contact sheet. Tick Callback, Option or Book:
 * the pen draws the tick (0.25 s), the sheet is stamped with the word,
 * and 0.6 s later an email to him opens with the subject filled in.
 * "Write the email" opens the same email. The address has a Copy button ("Copied" for 2 s).
 */
import { gsap, penDraw, stampHit, reducedMotion } from './motion';

const SUBJECT: Record<string, string> = { callback: 'Callback', option: 'Option', book: 'Booking' };
const STAMP: Record<string, string> = { callback: 'CALLBACK', option: 'OPTION', book: 'BOOK' };

export function initContact(root: HTMLElement) {
  const emailLink = root.querySelector<HTMLAnchorElement>('[data-email]')!;
  const email = emailLink.textContent!.trim();
  const write = root.querySelector<HTMLAnchorElement>('[data-write]')!;
  const stamp = root.querySelector<HTMLElement>('[data-contact-stamp]')!;
  const sheet = root.querySelector<HTMLElement>('[data-contact-form]')!;
  let openTimer = 0;

  const mailto = (choice?: string) => {
    const subject = `${choice ? SUBJECT[choice] : 'Casting'}: Darshan Mahanubhav`;
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent('Hi Darshan,\n\n')}`;
  };

  root.querySelectorAll<HTMLInputElement>('input[name="decision"]').forEach((input) => {
    input.addEventListener('change', () => {
      const v = input.value;
      write.href = mailto(v);
      window.clearTimeout(openTimer);

      const tick = root.querySelector<SVGPathElement>(`[data-tick="${v}"] path`)!;
      stamp.textContent = STAMP[v];
      stamp.hidden = false;

      if (reducedMotion()) {
        gsap.set(tick, { drawSVG: '100%' });
        gsap.set(stamp, { autoAlpha: 1, scale: 1 });
        openTimer = window.setTimeout(() => (location.href = mailto(v)), 600);
        return;
      }
      const tl = gsap.timeline();
      tl.add(penDraw(tick, 0.25));
      tl.add(stampHit(stamp, sheet));
      tl.call(() => {
        openTimer = window.setTimeout(() => (location.href = mailto(v)), 600);
      });
    });
  });

  root.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    let t = 0;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy!);
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = 'Press Ctrl+C';
        const r = document.createRange();
        r.selectNodeContents(emailLink);
        const sel = getSelection();
        sel?.removeAllRanges();
        sel?.addRange(r);
      }
      window.clearTimeout(t);
      t = window.setTimeout(() => (btn.textContent = 'Copy'), 2000);
    });
  });
}
