# OMBAK COFFEE® — Beachside Roastery UI

A frontend-only UI project inspired directly by the **OMBAK COFFEE®** brand guidelines PDF. Zero backend required — works directly by opening `index.html` in any browser or serving locally.

## How to Open

- **Instant**: Double-click `index.html` in your file explorer.
- **Local server (optional)**:
  ```bash
  python -m http.server 8080
  ```
  Then open `http://localhost:8080`.

## Design System (from PDF)

- **Typography**: `Gelasio` (brand serif & editorial italic), `Archivo Black` (chunky `OMBAK` display wordmark), `DM Sans` (UI labels & body)
- **Color Palette**:
  - Drift Wood `#9D7856`
  - Sunrise `#FFAF63`
  - Sea Mud `#C8B98F`
  - Light Gold `#F4F197`
  - Deep Sea `#1A6DA9`
  - Ocean Sky `#64B3EC`
  - Ice Blue `#B8D6FE`
  - White `#FCFCFC`

## What's Inside

- **Hero Storefront**: Beachside cafe hero photo with giant white `OMBAK` wordmark, floating Sunrise wave egg badge, and iconic blue inverted-triangle `OPEN 24 HOURS` sign.
- **Brand Story & Moodboard**: Editorial coastal collage featuring the sky-cup photo, Icy Blue swatch card, rotating Indonesian Shine seal, and die-cut Surfer Dog sticker.
- **Signature Roasts (`Our Hearty Family~`)**: Interactive bag cards for **Blue Giant (01)**, **Sunup Tide (02)**, and **Drift Wood (03)** with roast filtering, grind & bag-weight pricing, and a Brew Guide modal.
- **Shore Café Menu + Live Thermal Receipt**: Tabbed cafe menu synchronized with a serrated thermal receipt preview.
- **Indonesian Highlands Origin Map**: Interactive archipelago map highlighting **Aceh**, **Toraja**, **Flores**, and **Java**.
- **The Regulars**: All 8 hand-drawn retro rubber-hose characters with clickable bio cards.
- **Le Compass Journal Spread**: Two-page magazine recreation from Page 16 of the brand deck.
- **Shore Merch Drop & Click-to-Copy Swatch Sheet**: Tees, caps, sticker sheets, totes, and exact PDF color swatches.
- **Slide-Over Order Bag**: Full client-side cart persisted in `localStorage`, promo code (`HIGHSWELL` for 10% off), and mock checkout confirmation receipt.
