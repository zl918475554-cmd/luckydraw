# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

转盘游戏 (Lucky Draw) - A pure frontend wheel-spinning game. Users configure options with weights, spin the wheel, and can export the entire game as a single self-contained HTML file for offline use.

## Development

No build system required. Open `index.html` directly in a browser.

```
# Run locally
open index.html   # macOS
xdg-open index.html  # Linux
start index.html  # Windows
```

## Architecture

### Single-File Export Pattern

The core feature is exporting the wheel configuration as a standalone HTML file. The export function:
1. Serializes current state (options, weights, theme, title) to JSON
2. Embeds CSS as `<style>` block
3. Embeds JS as `<script>` block
4. Embeds audio files as Base64 data URIs
5. Generates a complete HTML document that can run offline

### Canvas Wheel Rendering

- `src/app.js` handles Canvas drawing
- Wheel segments are calculated by weight ratios
- Animation uses `requestAnimationFrame` with ease-out easing
- Rotation: 4000ms duration, 5-8 full rotations random

### Theme System

Themes are CSS custom properties defined in `src/styles.css`. Each theme overrides `--color-*` variables. The wheel colors are passed to Canvas rendering.

## File Structure

```
luckydraw/
├── index.html          # Entry point (development and export template)
├── src/
│   ├── styles.css      # All styles + theme variables
│   └── app.js          # Main logic, Canvas rendering, export
├── assets/
│   └── sounds/         # tick.mp3, win.mp3 (embedded as Base64 on export)
└── readme.md           # Full requirements spec
```

## Key Constraints

- **No external dependencies**: Pure vanilla HTML/CSS/JS
- **Export file size**: < 200KB including embedded audio
- **Browser support**: Chrome, Firefox, Safari, Edge (latest)
- **Responsive**: 375px mobile to 1440px desktop
