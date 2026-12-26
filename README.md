# Cosmic Portal

A pure, minimal, mobile-first universe wallpaper app featuring high-resolution astrophotography, live looping planetary visuals, and a signature screen-locked portal transition between cosmic regions.

No accounts. No ads. No social feeds. No cluttered settings.

## Features

- **Launch Preloader (~2.8s)**: Full-screen orbital approach video (`TO_MARS`), floating brand mark, thin `0–100%` counter that blurs and drifts upward, logo FLIP glide to the top-left header slot, and cinematic first mask reveal.
- **Screen-Locked Parallax Portal**: Centered rounded portal window displaying the *next* cosmic region. The wallpaper inside stays anchored to the viewport while the portal frame tilts gently (`±15°`) via device gyroscope or touch/pointer drag.
- **Signature Portal Jump Transition**: Blurs HUD chrome, expands the portal window smoothly from its exact screen bounds to full viewport, plays transition video at `1.3×` speed when available, holds seamlessly into the destination wallpaper, and reveals the next portal mask with staggered title/specs motion.
- **Touch Gestures**:
  - **Tap Portal**: Jump to the next universe wallpaper.
  - **Swipe Left / Right**: Step through wallpapers in the current sector.
  - **Swipe Up**: Open the Explore Grid sheet.
  - **Long-Press Background**: Temporarily hide all UI to inspect the raw wallpaper.
- **Explore Grid Sheet**: Clean borderless 2-column vertical masonry grid (3-column on tablet/desktop) with filter chips (`All`, `Solar System`, `Nebulae`, `Galaxies`, `Deep Space`, `Live`, `Still`).
- **Set Wallpaper & Offline Cache**: One-tap full-resolution Save / Download and native mobile Web Share flow (`Home Screen`, `Lock Screen`, `Both`, or `Save to Photos` / `Download Live Wallpaper`). Service Worker (`sw.js`) caches the app shell and visited universe media for instant repeat switching and offline viewing.
- **Reduced Motion & Safe Areas**: Full `env(safe-area-inset-*)` notch/home-indicator awareness and `prefers-reduced-motion` support.

## Universe Collection

| Index | Title | Sector | Type | Source |
| :--- | :--- | :--- | :--- | :--- |
| `[01]` | `MARS` | Solar System | Live (MP4) | Remote CloudFront (`MARS_BG` / `TO_MARS`) |
| `[02]` | `EARTH` | Solar System | Live (MP4) | Remote CloudFront (`TO_EARTH`) |
| `[03]` | `VENUS` | Solar System | Live (MP4) | Remote CloudFront (`TO_VENUS`) |
| `[04]` | `MERCURY` | Solar System | Still (JPG) | Remote CloudFront (`MERCURY`) |
| `[05]` | `SATURN RINGS` | Solar System | Still (JPG) | `./assets/saturn-rings.jpg` |
| `[06]` | `ORION NEBULA` | Nebulae | Still (JPG) | `./assets/orion-nebula.jpg` |
| `[07]` | `ANDROMEDA` | Galaxies | Still (JPG) | `./assets/andromeda.jpg` |
| `[08]` | `EVENT HORIZON` | Deep Space | Still (JPG) | `./assets/event-horizon.jpg` |

## Adding More Wallpapers

Append entries to `COSMIC_WALLPAPERS` inside `data.js` and update the `nextId` chain. No build step or external framework required.

## Run Locally

Serve the folder over HTTP (required for ES modules and Service Worker caching):

```powershell
python -m http.server 4173
```

Then open `http://localhost:4173` on mobile or desktop browser.
