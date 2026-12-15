# Visual themes

Open **Preferences → Themes** to select **Original**, **Monolith**, or **B42**. The
separate **Color mode** controls select Light or Dark for any theme. The
toolbar's sun/moon control changes color mode while keeping the selected theme.
Changing either setting keeps running shells, harnesses and terminal buffers.
Selection is saved automatically. Reset defaults returns to Original / Light.

Monolith takes its direction from industrial graphic panels: monochrome layered
surfaces, clipped corners, registration marks, diagonal hatching and circuit
traces. The idle poster uses the angular **Orbitron Black** typeface, bundled
under the SIL Open Font License. Animated scan lines, circuit signals, waveform
traces, rotating dial marks and tracking reticles extend the technical style.
Motion takes cues from [this supplied reference](https://mx.pinterest.com/pin/80431543340421609/);
no video or third-party footage is embedded. **Animate background** and system
**Reduce Motion** disable the moving effects.

B42 reinterprets the supplied poster's crosses, dots and diamonds as botanical
illustrations. Soft curves and warm cream, rose and sage distinguish Light mode;
Dark mode gives the same artwork a plum backdrop. With **Blueprint**, the
workspace header and terminal footer feature hand-drawn sprigs outside the text
area. **Clean** removes those decorations without changing the theme's colors.

The artwork is native SVG/CSS and uses bundled fonts. It requires no
external font or image downloads. Provider logos keep their original colors;
terminal ANSI colors remain semantic. Clean hides the decorative terminal art.
Dual AI uses a neutral edge glow and independent agent states.

Existing settings without a visual-theme preference retain Original and the
saved Light/Dark mode, typography, line spacing and motion settings.

![Monolith Light](assets/themes/monolith-light.webp)

![Monolith Dark with Dual AI](assets/themes/monolith-dark.webp)

![Theme and color-mode selection](assets/themes/settings.webp)

![Angular idle poster and technical motion details](assets/themes/poster.webp)

## Validation

`npm test` checks migration, saved theme validation and terminal palettes.
`npm run test:themes-desktop` runs the actual Electron application with a local
PTY fixture. It covers all themes in both color modes, expanded and compact
windows, readable label contrast, active agent/model preservation, Dual AI,
shell PID and scrollback preservation, and saved appearance after restarting.
The screenshots above come from that controlled local workspace; their bottom
machine-identification bar is cropped out. No provider API calls are made.

`npm run build` checks TypeScript and both production renderers. CI runs the
theme desktop test on macOS and Linux alongside the existing harness and
clipboard checks.
