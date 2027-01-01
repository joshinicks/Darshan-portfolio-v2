# Darshan Mahanubhav · The Casting File (V3)

A portfolio shaped like the folder on a casting director's desk. Built from the
V3 page of the `darshan-portfolio` Figma file and its motion spec frame.

**This is the first prototype.** The Body and Screen test tabs are built for desktop.
Cover, Looks and Contact are stand-ins until you've tried these two.

## Run it

Needs Node 22.23.4 or newer.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
```

## What's built

| Tab | Sheets | What happens |
|---|---|---|
| Body | Body, Digitals | Six polaroids fly out of a pile and build him feet first, head last. The ruler grows to 6′0″ and the pen adds chest, waist and shoe. Drag any piece off: let go within 120 px and it snaps home. Click a piece to move it out or back. "put him back together" appears once any piece is out. Hover Chest, Waist or Shoe (or a pen note) and the matching polaroids lift. |
| Screen test | Screen test, Sixteen faces, Your notes | Press **Action**: four beats of 1.4 s each, with a pen underline, a filled number and hard cuts between photos. Press **Cut** to stop. Click a number, a line or a photo to jump to that beat. Your notes are typed in ballpoint and saved in the browser. |

Moving around. All sheets sit in one line, Cover to Contact:
- **One scroll, trackpad flick or swipe moves one sheet.** A long trackpad flick still moves only one.
- **Big arrow buttons:** top right on desktop, bottom of the screen on a phone. They show the current sheet's name and where you are in the line.
- **Keys:** → ↓ PageDown Space go forward, ← ↑ PageUp go back, Home and End jump to the first and last sheet.
- **Tabs** jump to the first sheet of that tab. Ticks inside the open tab show which of its sheets you're on.
- **Moving:** inside a tab, the next sheet slides in from the right. Into a new tab, the new sheet rises out of the folder, as in the spec.
- **Links:** every sheet has its own, like `#body/digitals` or `#screen-test/notes`.
- **Exceptions:** scrolling away from Screen test cuts a running take. A finger on a Body polaroid drags it instead of changing sheets, and so does the text field you're typing in.
- A handwritten hint ("scroll, or use the arrows") shows until the first move.

## Phones and tablets held upright

When the screen is taller than it is wide, the site switches to a 400 × 800 portrait layout:
- Each sheet is rearranged for it. The Digitals shots go 2 × 2, the photo strips sit side by side, and the script sits above the four screen-test shots.
- The Body figure, ruler and pen notes shrink together as one drawing. You can still drag the pieces, and they stay on the desk.
- Your notes keeps full-size type, so you can write in it without the page zooming.
- Turning the phone swaps layouts and puts any loose polaroids back.

Motion follows the four materials in the spec:
- **Paper:** 0.45 s, power3.out.
- **Polaroid:** drops 30 px, back.out(1.2).
- **Pen:** DrawSVG, 0.4 s per stroke.
- **Stamp:** comes with Cover and Contact.

The full landing plays once per sheet. A new click finishes any running animation instantly. With reduced motion on, everything starts in place and the screen test steps one beat per press. Without JavaScript, all sheets stack down the page.

## Photos

All 31 photos are already in `src/assets/photos/`, exported from the Figma layers with the design's crops at about 1.8x display size. Every slot looks up its file by name. A missing file shows a grey placeholder with the slot name. Astro turns each photo into AVIF with a JPG fallback at 1x and 2x.

To replace a photo (for example with a sharper original), save the new file under the same name. To re-export from Figma: select the layer by its node ID (shown below), choose Export, JPG, 2x, and save it with the file name shown. The export keeps the crop used in the design.

| File name | Figma layer |
|---|---|
| `body-head` | 5:1216 |
| `body-torso-left` | 5:1212 |
| `body-torso-right` | 5:1214 |
| `body-legs-left` | 5:1206 |
| `body-legs-right` | 5:1208 |
| `body-feet` | 5:1210 |
| `digitals-front` | 5:1257 |
| `digitals-close` | 5:1259 |
| `digitals-back` | 5:1261 |
| `digitals-side` | 5:1263 |
| `screen-1-headshot` | 5:1368 |
| `screen-2-lollipop` | 5:1371 |
| `screen-3-hands` | 5:1374 |
| `screen-4-back` | 5:1377 |
| `faces-01-headshot` … `faces-04-hands` | 5:1386 – 5:1389 |
| `faces-05-dance` … `faces-08-bus` | 5:1391 – 5:1394 |
| `faces-09-hermes` … `faces-12-door` | 5:1396 – 5:1399 |
| `faces-13-yard2` … `faces-16-floor` | 5:1401 – 5:1404 |
| `notes-back` | photo inside the "Polaroid · back" instance, 5:1407 |

The 16 face names, in order: headshot, lollipop, green, hands, dance, sit, bwface, bus, hermes, palm, lean, door, yard2, chair, wall, floor.

## Changes from the spec, and why

- **Scroll moves one sheet at a time.** The spec says nothing depends on scrolling. Scroll here is just one more way to step, alongside tabs, keys and the arrows, and it uses GSAP's own Observer plugin, not a separate scroll library.
- **Big arrow buttons and the phone layout** aren't in the Figma file.
- **"put him back together" sits under the measurements list.** The spec doesn't place it, and the open desk space there keeps it clear of the pen notes.
- **Your notes are real fields.** They are saved in the browser only. Nothing is sent anywhere.
- **The screen test underlines the action line** ("He looks.") and highlights nothing else. The spec says "the current line".

## Files

```
src/pages/index.astro           the desk, folder sheets, tabs, arrow buttons
src/components/sheets/*.astro   one file per Figma frame, each block with a desktop and a phone position
src/lib/geom.ts                 place() helper for those two positions
src/components/Photo.astro      photo slot (AVIF + JPG, or placeholder)
src/scripts/motion.ts           the four materials
src/scripts/main.ts             the line of sheets, scroll/swipe/keys, tabs, links, interruptions
src/scripts/body.ts             assembling figure, drag, snap home, linked details
src/scripts/screen-test.ts      Action / Cut timeline
src/styles/global.css           tokens from Figma (v3/desk, v3/folder, v3/ink ...)
```
