# Asset provenance

The PNG originals listed below are preserved under `artwork/` in the project root. Phase 4.2 serves full-size WebP derivatives under `public/assets/backgrounds/` (libwebp quality 94, compression level 6). Both UI typefaces are bundled locally via Fontsource. See `public/licenses/` for SIL OFL 1.1 and library notices.

`backgrounds/neon-research-station.png` is an original raster environment generated specifically for Family Quest – MLN131 with OpenAI's built-in image-generation tool on 2026-12-15. It contains no third-party characters, logos, or text.

The same built-in image generator produced three original Phase 2 environments. Each image was requested as a wide side-scroller background without characters, text or logos.

| Asset | Prompt direction |
| --- | --- |
| `backgrounds/thanh-pho-chuyen-minh.png` | Traditional Vietnamese waterfront and tiled architecture transitioning to a modern cyan-and-gold skyline |
| `backgrounds/khu-pho-ket-noi.png` | Futuristic Vietnamese apartment district with connecting bridges and purple city lighting |
| `backgrounds/thanh-pho-tuong-lai.png` | Green-and-gold future city with parks and a central energy reactor |

## Phase 4.1 Runtime-Generated Assets

All character sprite sheets, per-level platform tilesets, midground architectural silhouettes, environmental props, interactive objects, and particle/VFX textures are original assets generated at runtime on HTML5 Canvas2D with no external third-party dependencies:

- `src/game/utils/characterSprites.ts`: 23-frame `explorer` sprite sheet (idle, 6-frame run, jump, fall, land, dash, carry idle/run, interact, victory) and Phaser animation definitions.
- `src/game/utils/createTextures.ts`: Level-specific platform tilesets (`platform-level-1` to `platform-level-4`), parallax midground silhouettes (`midground-level-1` to `midground-level-4`), `terminal`, `capsule`, `checkpoint`, `portal-locked`, `portal-open`, `energy-barrier`, `core-off`, `core-on`, `prop-lantern`, `prop-holo-dna`, and particle/VFX textures (`spark`, `dust`, `ring`, `glow-pool`).

Sound effects and level-specific ambient music are synthesized at runtime with the Web Audio API in `src/services/AudioManager.ts`.
