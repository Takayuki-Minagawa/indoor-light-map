# Room Luminance Map (室内明暗・グレア疑似カラーマップ)

[![License: MIT](https://img.shields.io/badge/License-MIT-00b4d8.svg)](LICENSE)

**Live Demo (GitHub Pages):** https://takayuki-minagawa.github.io/indoor-light-map/

A zero-build, zero-npm-dependency static Web app that visualizes **relative luminance heatmaps**, **cross-section brightness profiles**, **luminance histograms**, and **glare area ratios** directly in your smartphone or desktop browser.

Built for quick architectural daylighting and lighting checks—evaluating daylight falloff from windows, contrast balance, and potential glare hotspots—with **100% on-device processing** (no video or photos are ever uploaded).

> **Important Physical Disclaimer**
> Smartphone and desktop web cameras apply automatic exposure (AE), auto white balance (AWB), and tone mapping.
> Therefore, this application is **NOT a calibrated illuminance meter (lux) or luminance meter (cd/m²)**.
> It is a visual reference tool for comparing **relative brightness distribution, P95/P05 contrast ratios, and glare-prone regions within a single frame**.

---

## Features

- **Real-time Rear Camera & Photo / Demo Modes**
  - Uses `getUserMedia({ video: { facingMode: { ideal: 'environment' } } })` on smartphones.
  - Works seamlessly on desktop PCs via **Photo Upload** (`JPEG/PNG/WebP/...`) or the built-in **Demo Room** generator (simulating a sunlit window with glare + daylight decay into a dark interior corner).
- **HOLD (Freeze Frame) Analysis**
  - Freeze any live frame and interactively tweak colormaps, glare threshold, blend ratio, linear gamma decoding, and cross-section lines.
- **3 Pseudocolor Maps + Color-Vision Accessibility**
  - **Inferno** (perceptually uniform default), **Thermo (Jet)**, and **Glare Focus** (grayscale + magenta highlight).
  - Optional diagonal **glare hatching overlay** so glare hotspots remain unmistakable regardless of color vision.
- **Interactive Cross-Section Profile & Histogram (Chart.js)**
  - Drag directly on the heatmap canvas (or use the slider) to inspect **Horizontal**, **Vertical**, or **Custom 2-point** luminance profiles alongside a 32-bin histogram.
- **Before / After Comparison**
  - Pin a baseline snapshot (e.g., blinds open vs. closed, lighting ON vs. OFF) to see live `ΔMean`, `ΔRatio`, and `ΔGlare` deltas.
- **Export & Re-import**
  - Export annotated **PNG** (with KPI header & color bar), **Profile CSV**, **Summary JSON**, or a complete **ZIP bundle** (via JSZip), plus **Web Share API** support and JSON summary re-import.
- **Bilingual & Theme-Ready UI**
  - **Japanese (default) / English** toggle including a built-in Quick Manual & Disclaimer modal (`?`).
  - **Dark (default) / Light** theme toggle synchronized across UI and Chart.js charts.
  - **Screen Wake Lock** support with automatic `visibilitychange` handling and safe camera track teardown on `visibilitychange` / `pagehide`.

---

## Repository Structure

```text
.
├── index.html                  # Landing page, terms consent, camera diagnostics & mode router
├── diagnostics.css             # Dark/light styles for landing & legal pages
├── diagnostics.js              # Secure-context check, camera probe, sessionStorage profile
├── favicon.svg                 # SVG icon
├── legal/
│   ├── terms.html              # Terms of Use & relative-luminance disclaimer
│   └── privacy.html            # Privacy Policy (100% local processing & CDN notice)
├── app/
│   ├── index.html              # Main analyzer UI (Chart.js + JSZip via jsDelivr with SRI)
│   ├── style.css               # Mobile-first (max-width: 480px) dark/light design system
│   ├── limits.js               # Safety caps, file limits, defaults & dimension clamping
│   ├── wake-lock.js            # Screen Wake Lock manager with async race protection
│   ├── sensor.js               # Rear camera stream lifecycle & frame capture
│   ├── analysis.js             # Pure JS RGBA luminance, LUTs, stats, histogram, profile, demo scene
│   ├── export.js               # PNG compositor, CSV/JSON builders, JSZip & Web Share helpers
│   ├── import.js               # Photo decoder & exported JSON schema validator
│   └── app.js                  # UI bindings, Canvas interaction, Chart.js, lifecycle, i18n
├── tests/
│   ├── analysis.test.js        # Rec.709 math, gradient glare %, LUT integrity, edge cases
│   ├── diagnostics.test.js     # HTTPS/camera error classification & profile storage
│   ├── sensor.test.js          # Camera start/stop/race cancellation & error handling
│   ├── wake-lock.test.js       # Wake Lock async race & visibility recovery
│   ├── package-io.test.js      # CSV/JSON export & import round-trip tests
│   ├── app-lifecycle.test.js   # visibilitychange / pagehide / HOLD / photo / demo tests
│   └── html.test.js            # HTML structure, SRI hashes, legal links, i18n & package checks
├── .github/workflows/
│   ├── test.yml                # Node 22/24 CI (npm run check && npm test)
│   └── deploy.yml              # GitHub Pages deployment gated by CI tests
├── package.json                # Zero dependencies; Node >= 22 check & test scripts
├── LICENSE                     # MIT License
└── THIRD-PARTY-NOTICES         # Chart.js & JSZip license attributions
```

---

## Local Development & Testing

Requires **Node.js >= 22** (no `npm install` needed).

```bash
# Syntax check all JS modules
npm run check

# Run unit test suite (node:test)
npm test
```

To preview locally in a browser, serve the repository root over `localhost` (required by browsers for camera access):

```bash
python3 -m http.server 8080
# Open http://localhost:8080/
```

---

## Third-Party Libraries (Runtime CDN with SRI)

- **Chart.js v4.5.1** (MIT License) — loaded from jsDelivr with SRI verification
- **JSZip v3.10.1** (MIT License) — loaded from jsDelivr with SRI verification

See [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES) for full license texts.

---

## License

MIT License — see [LICENSE](LICENSE).
