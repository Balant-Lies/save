// ====================================================
// MASTER CONFIGURATION HUB (CardConfig)
// ====================================================
// Welcome! To make learning and customizing easy, settings
// are now organized into 3 bite-sized, dedicated files:
//
// 1. 🎴 js/card-config.js
//    Controls card dimensions, wiggle math, peel flap coordinates,
//    Figma eye icon, button routes, and animation speeds.
//
// 2. 🗂️ js/projects-config.js
//    Controls the list of project cards (titles, custom button links)
//    and card grid spacing/padding.
//
// 3. 🏷️ js/sticker-config.js
//    Controls sticker physics, drag speeds, 3D world lighting,
//    specular sheen, and gloss effects.
//
// This file (config.js) automatically gathers all settings into
// the global "CardConfig" namespace so all scripts work seamlessly!
// ====================================================

// Group everything into a single namespace object for easy access
const CardConfig = {
  // Theme & Appearance (from js/card-config.js)
  themeProps: typeof themeProps !== 'undefined' ? themeProps : {},
  buttonTextProps: typeof buttonTextProps !== 'undefined' ? buttonTextProps : {},
  grainProps: typeof grainProps !== 'undefined' ? grainProps : {},
  titleProps: typeof titleProps !== 'undefined' ? titleProps : {},
  strokeProps: typeof strokeProps !== 'undefined' ? strokeProps : {},
  LINE_MODE: typeof LINE_MODE !== 'undefined' ? LINE_MODE : 4,
  transitionProps: typeof transitionProps !== 'undefined' ? transitionProps : {},
  eyeProps: typeof eyeProps !== 'undefined' ? eyeProps : {},
  summaryProps: typeof summaryProps !== 'undefined' ? summaryProps : {},
  loveProps: typeof loveProps !== 'undefined' ? loveProps : {},
  buttonProximityProps: typeof buttonProximityProps !== 'undefined' ? buttonProximityProps : {},
  cardProps: typeof cardProps !== 'undefined' ? cardProps : {},
  innerTriProps: typeof innerTriProps !== 'undefined' ? innerTriProps : {},

  // Flap Polygon Coordinates (from js/card-config.js)
  flapClosedState: typeof flapClosedState !== 'undefined' ? flapClosedState : {},
  greenPeelClosedState: typeof greenPeelClosedState !== 'undefined' ? greenPeelClosedState : {},
  greenPeelOpenState: typeof greenPeelOpenState !== 'undefined' ? greenPeelOpenState : {},
  flapOpenState: typeof flapOpenState !== 'undefined' ? flapOpenState : {},
  flapOpenState3: typeof flapOpenState3 !== 'undefined' ? flapOpenState3 : {},
  flapOpenState2: typeof flapOpenState2 !== 'undefined' ? flapOpenState2 : {},
  flapOpenState2_AB: typeof flapOpenState2_AB !== 'undefined' ? flapOpenState2_AB : {},
  flapOpenState2_BC: typeof flapOpenState2_BC !== 'undefined' ? flapOpenState2_BC : {},
  flapOpenState1: typeof flapOpenState1 !== 'undefined' ? flapOpenState1 : {},

  // Action Buttons Geometry & Offsets (from js/card-config.js)
  sqProps: typeof sqProps !== 'undefined' ? sqProps : {},
  sqCorners: typeof sqCorners !== 'undefined' ? sqCorners : [],
  offsets: typeof offsets !== 'undefined' ? offsets : {},
  MOBILE_HOLD_DELAY: typeof MOBILE_HOLD_DELAY !== 'undefined' ? MOBILE_HOLD_DELAY : 150,
  CLICK_DRAG_X: typeof CLICK_DRAG_X !== 'undefined' ? CLICK_DRAG_X : 100,
  CLICK_DRAG_Y: typeof CLICK_DRAG_Y !== 'undefined' ? CLICK_DRAG_Y : 80,
  routes: typeof routes !== 'undefined' ? routes : {},
  focusNudge: typeof focusNudge !== 'undefined' ? focusNudge : {},
  buttonLabels: typeof buttonLabels !== 'undefined' ? buttonLabels : {},

  // Project Catalog & Layout (from js/projects-config.js)
  projects: typeof projects !== 'undefined' ? projects : [],
  gridProps: typeof gridProps !== 'undefined' ? gridProps : {},

  // Hero Logo & Line Boil Controls (from js/hero-config.js)
  heroLogoProps: typeof heroLogoProps !== 'undefined' ? heroLogoProps : {},

  // Sticker & 3D Gloss PBR Physics (from js/sticker-config.js)
  stickerProps: typeof stickerProps !== 'undefined' ? stickerProps : {}
};

// Expose globally to window for browser compatibility
window.CardConfig = CardConfig;
if (typeof heroLogoProps !== 'undefined') window.heroLogoProps = heroLogoProps;
if (typeof gridProps !== 'undefined') window.gridProps = gridProps;
if (typeof stickerProps !== 'undefined') window.stickerProps = stickerProps;
