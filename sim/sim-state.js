/**
 * sim-state.js
 * Master Parametric State & DOM Element References
 */

// Master Parametric State
const state = {
  // Activation State & Dynamic Accent Color
  isActive: false,
  activeColor: "#000000",

  // Animation Timing (ms) & Physics
  animDurationOn: 150,
  animDurationOff: 160,
  easing: "easeOutCubic",
  blendColor: true,

  // Position
  posX: 414,
  posY: 445,

  // Base Shape
  width: 120,
  height: 120,
  radius: 78,
  fillColor: "#ababab",
  strokeColor: "#5c5c5c",
  strokeWidth: 0,

  // Top-Left Fold Line
  clipEnabled: true,
  clipX: 83,
  clipY: 26,
  showCreaseLine: false,
  showCreaseShadow: false,

  // Peel Layer (Duplicate Geometry)
  peelEnabled: true,
  peelFillColor: "#c4c4c4",
  peelStrokeColor: "#000000",
  peelStrokeWidth: 0,
  peelOpacity: 1.0,
  peelShadow: false,

  // Highlight Layer (Screen Blend)
  highlightEnabled: true,
  highlightOpacity: 1.0,
  highlightBlendMode: "screen",
  highlightOffsetX: 0,
  highlightOffsetY: 0,

  // Text (Bebas Neue)
  text: "WORK",
  fontSize: 74,
  autoFitText: true,
  textWidthRatio: 1.10,
  textOffsetX: 0,
  textOffsetY: 5,
  letterSpacing: 0,
  textColor: "#ffffff",
  textStrokeColor: "#ababab",
  textStrokeWidth: 9,
  textStrokeRounded: true,
  textOnTop: true,

  // Tier 1 Modifier Stamps
  activeIconSize: 44,
  iconTextGap: -12,
  appliedStampsGap: -10,
  stampSize: 44,
  perimeterRadiusOffset: 4,
  modAnimDurationActive: 310,
  modAnimDurationInactive: 300,
  iconClipBottomOffset: 6,
  showClipGuide: false,
  stampIdleBase: "#ebebeb",
  stampIdleIcon: "#000000",
  stampActiveBase: "#000000",
  stampActiveIcon: "#ffffff",
  syncStampWithSticker: true,
  satelliteP: 1, // 0 = absorbed inside (Active), 1 = unmerged at perimeter (Inactive)
  appliedOrder: ['invis', 'unmovable', 'copy'],
  // Configurable morphology profiles (user tweaks via sliders stick permanently without being reset)
  morphology: {
    active3: { width: 144, height: 128, radius: 71, textOffsetY: -6 },
    activeDefault: { width: 120, height: 120, radius: 78, textOffsetY: -9 },
    inactiveDefault: { width: 120, height: 120, radius: 78, textOffsetY: 5 }
  },
  stamps: {
    copy: { applied: true, inDock: false },
    invis: { applied: true, inDock: false },
    unmovable: { applied: true, inDock: false }
  }
};

// Helper: Get applied stamp keys in strictly tracked appliedOrder
function getAppliedStampKeys() {
  if (!Array.isArray(state.appliedOrder)) {
    state.appliedOrder = ['copy', 'invis', 'unmovable'];
  }
  return state.appliedOrder.filter(k => state.stamps && state.stamps[k] && state.stamps[k].applied);
}

// DOM Elements
const wrapper = document.getElementById('stickerWrapper');
const svg = document.getElementById('stickerSvg');
const baseGroup = document.getElementById('baseGroup');
const baseClipPoly = document.getElementById('baseClipPoly');
const bodyPath = document.getElementById('stickerBody');
const squircleClipPath = document.getElementById('squircleClipPath');
const highlightLayer = document.getElementById('highlightLayer');
const highlightBeams = document.getElementById('highlightBeams');
const peelGroup = document.getElementById('peelGroup');
const peelClipPoly = document.getElementById('peelClipPoly');
const peelBody = document.getElementById('peelBody');
const creaseLine = document.getElementById('stickerCreaseLine');
const creaseShadow = document.getElementById('stickerCreaseShadow');
const textEl = document.getElementById('stickerText');
const internalModifiersGroup = document.getElementById('internalModifiersGroup');
const internalModClipWrapper = document.getElementById('internalModClipWrapper');
const internalModClipPoly = document.getElementById('internalModClipPoly');
const iconClipGuideLine = document.getElementById('iconClipGuideLine');
const badgeSync = document.getElementById('badgePeelSync');
const jsonOutput = document.getElementById('jsonOutput');

// Modifier Stamps Elements
const workspaceEl = document.getElementById('workspace');
const dockTrayEl = document.querySelector('#stampsDock .dock-tray');
const stampElements = {
  copy: document.getElementById('stampCopy'),
  invis: document.getElementById('stampInvis'),
  unmovable: document.getElementById('stampUnmovable')
};

