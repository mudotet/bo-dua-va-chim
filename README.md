# Bơ Dứa và Chim ✿

A 90s pastel-desktop outfit picker. Mix and match clothes from your closet on a 3D chibi doll, with soft ASMR sounds.

**Live:** https://bo-dua-va-chim.vercel.app

![The desktop: dressing room, closet and Sún the cat](docs/screenshots/desktop.png)

| Street show: the walk | The judges score her | Results |
| --- | --- | --- |
| ![Mai Chi walks the street](docs/screenshots/show-walk.png) | ![Judges hold up score cards](docs/screenshots/show-judging.png) | ![Results card with every judge's comment](docs/screenshots/show-results.png) |

<p align="center"><img src="docs/screenshots/mobile.png" alt="On a phone: closet, bottom tabs and Sún in the top bar" width="280"></p>

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests: color harmony, shuffle rules, judge personalities
npm run test:e2e # Playwright end-to-end + axe accessibility, runs in Brave
npm run build
```

## What's inside

| Window | What it does |
| --- | --- |
| Dressing room | 3D doll (React Three Fiber). Grab her and drag to turn her; flick to send her spinning (arrow keys work too). Tap her to giggle. Save looks. |
| My closet | Demo clothes as SVG stickers. Tap to wear or take off; ✎ edits; "+ Add item" with photo upload. |
| Pick for me | Slot machine: choose weather + occasion, 🔒 lock slots, re-roll the rest with color matching. |
| Street show | Mai Chi walks the street while the family judges. Scenes: title card and hello, a walk with paparazzi flashes, a pose, a close-up per judge with a drumroll and a rolling score card, then each judge speaks (typewriter bubble with babble voice). The judges bicker, and the finale has confetti and a crown for 44+. "Skip to results" jumps to the end. |
| Lookbook | Saved looks + a Monday–Sunday planner. |
| My doll | Skin tone, hair style/color, body build. |

## The judges

| Judge | Personality |
| --- | --- |
| Mẹ Uyên | Easy-going: almost always 8+ |
| Bố Hòa | Strict: wants warm, practical, complete outfits; very harsh on summer clothes in the cold |
| Chị Nhi | Strict stylist: color harmony, accessories, dressing for the occasion |
| Bốp | Moody bunny: loves pink, color and hats, but her mood swings a lot |
| Phễu | Người yêu: always 10 ♡ |

## Sún 🐾

Sún is the family's grey pixel-art cat and lives in the app. On desktop she roams anywhere on the wallpaper. She leaps onto the top of a window to sit or nap there, rides along if you drag that window, and tumbles down if it closes. She never settles on top of a window's buttons. On phones she sits in the top bar. She washes her paws and naps when nobody plays with her. Tap her and she meows; stroke her with the mouse and she purrs; drag her and drop her anywhere, including on a window's title bar. She chats now and then ("Không bao giờ thiếu Sún đâu nhé 🐾") and reacts when you change outfits, save a look, open the street show or set a new best score. Her lines are in `src/components/SunCat.tsx`.

Everything is saved in `localStorage` (key `mudo-dressing`). Start menu → "Reset demo closet" restores the demo clothes.

## Where things live

- `src/data/demoCloset.ts`: demo clothes (swap in real data here)
- `src/lib/shuffle.ts`, `src/lib/color.ts`: outfit rules (tested)
- `src/lib/judges.ts`: judge personalities, Vietnamese comments, banter (tested)
- `src/three/RunwayScene.tsx`: the street, the judges, the camera director, confetti and crown
- `src/components/SunCat.tsx`: Sún the cat
- `src/lib/sound.ts`: Web Audio synthesized sounds (no audio files)
- `src/three/Doll.tsx`: the chibi doll and every 3D garment, built from primitives
- `src/components/ClothSticker.tsx`: SVG sticker drawings for each clothing type
- `src/store.ts`: Zustand store with persistence
