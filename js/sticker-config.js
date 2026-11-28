// ====================================================
// UNIFIED SQUIRCLE STICKER NAVIGATION CONFIGURATION
// Matches the exact physics, geometry & animation from sticker-system-sim:
// - 0-Modifier baseline: All 3 start as 120x120 squircle (radius 78, textOffsetY: 5)
// - WORK: Automatically active by default (stuck flat, black #000000)
// - CONTACT: Inactive by default (peeled flap, gray #ababab)
// - ABOUT: Inactive by default (peeled flap, gray #ababab)
// - Preserves morphology profiles (active3, activeDefault, inactiveDefault)
//   ready for when Tier 1 modifiers are attached in the future.
// ====================================================

const stickerProps = {
  // ====================================================
  // MASTER SCALE CONTROLLER
  // Change this single number (e.g. 1.0 = standard 120px, 0.85 = ~102px, 0.75 = 90px)
  // to scale all stickers, their typography, peel folds, and margins uniformly.
  // Can also be overridden per sticker (e.g. work.scale: 0.9).
  // ====================================================
  scale: 0.67,

  // Shared animation timing & easing profiles
  animation: {
    durationOn: 150,
    durationOff: 160,
    easing: 'easeOutCubic',
    blendColor: true
  },

  // Master morphology definitions (retained for future modifier tiers)
  morphology: {
    active0: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    activeDefault: { width: 120, height: 120, radius: 78, textOffsetY: -9 }, // 1 or 2 stamps
    active3: { width: 144, height: 128, radius: 71, textOffsetY: -6 },       // 3 stamps
    inactiveDefault: { width: 120, height: 120, radius: 78, textOffsetY: 5 }
  },

  // 1. WORK Navigation Sticker (Automatically applied / active by default, 0-modifier baseline)
  work: {
    id: 'work',
    name: 'Work',
    text: 'WORK',
    initialActive: true,
    activeColor: '#000000',
    fillColor: '#ababab',
    strokeColor: '#5c5c5c',
    strokeWidth: 0,
    peelFillColor: '#c4c4c4',
    peelStrokeColor: '#000000',
    peelStrokeWidth: 0,
    peelShadow: false,
    highlightEnabled: true,
    highlightOpacity: 1.0,
    highlightBlendMode: 'screen',
    highlightOffsetX: 0,
    highlightOffsetY: 0,
    // 0-Modifier State: 120x120, radius: 78, textOffsetY: 5
    activeGeometry: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    inactiveGeometry: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    clipX: 83,
    clipY: 26,
    durationOn: 150,
    durationOff: 160,
    easing: 'easeOutCubic',
    typography: {
      fontSize: 74,
      autoFitText: true,
      textWidthRatio: 1.10,
      textOffsetX: 0,
      textOffsetY: 5,
      letterSpacing: 0,
      textColor: '#ffffff',
      textStrokeColor: '#ababab',
      textStrokeWidth: 9,
      textStrokeRounded: true
    },
    initialPosition: {
      align: 'left',
      offsetY: 24
    }
  },

  // 2. CONTACT Navigation Sticker (Inactive / peeled by default, 0-modifier baseline)
  contact: {
    id: 'contact',
    name: 'Contact',
    text: 'contact',
    initialActive: false,
    activeColor: '#000000',
    fillColor: '#ababab',
    strokeColor: '#5c5c5c',
    strokeWidth: 0,
    peelFillColor: '#c4c4c4',
    peelStrokeColor: '#000000',
    peelStrokeWidth: 0,
    peelShadow: false,
    highlightEnabled: true,
    highlightOpacity: 1.0,
    highlightBlendMode: 'screen',
    highlightOffsetX: 0,
    highlightOffsetY: 0,
    // 0-Modifier State: 120x120, radius: 78, textOffsetY: 5
    activeGeometry: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    inactiveGeometry: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    clipX: 83,
    clipY: 26,
    durationOn: 150,
    durationOff: 160,
    easing: 'easeOutCubic',
    typography: {
      fontSize: 49,
      autoFitText: true,
      textWidthRatio: 1.10,
      textOffsetX: 0,
      textOffsetY: 5,
      letterSpacing: 0,
      textColor: '#ffffff',
      textStrokeColor: '#ababab',
      textStrokeWidth: 9,
      textStrokeRounded: true
    },
    initialPosition: {
      align: 'center',
      offsetY: 24
    }
  },

  // 3. ABOUT Navigation Sticker (Inactive / peeled by default, 0-modifier baseline)
  about: {
    id: 'about',
    name: 'About',
    text: 'About',
    initialActive: false,
    activeColor: '#000000',
    fillColor: '#ababab',
    strokeColor: '#5c5c5c',
    strokeWidth: 0,
    peelFillColor: '#c4c4c4',
    peelStrokeColor: '#000000',
    peelStrokeWidth: 0,
    peelShadow: false,
    highlightEnabled: true,
    highlightOpacity: 1.0,
    highlightBlendMode: 'screen',
    highlightOffsetX: 0,
    highlightOffsetY: 0,
    // 0-Modifier State: 120x120, radius: 78, textOffsetY: 5
    activeGeometry: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    inactiveGeometry: { width: 120, height: 120, radius: 78, textOffsetY: 5 },
    clipX: 83,
    clipY: 26,
    durationOn: 150,
    durationOff: 160,
    easing: 'easeOutCubic',
    typography: {
      fontSize: 60,
      autoFitText: true,
      textWidthRatio: 1.10,
      textOffsetX: 0,
      textOffsetY: 5,
      letterSpacing: 0,
      textColor: '#ffffff',
      textStrokeColor: '#ababab',
      textStrokeWidth: 9,
      textStrokeRounded: true
    },
    initialPosition: {
      align: 'right',
      offsetY: 24
    }
  }
};

if (typeof window !== 'undefined') {
  window.stickerProps = stickerProps;
}
