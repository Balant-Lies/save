// ====================================================
// UNIVERSAL MARQUEE SELECTOR CONFIGURATION
// Controls the moving dashed outline (Marching Ants):
// - dashLength: length of each dash in pixels
// - dashGap: space between dashes in pixels
// - strokeWidth: outline thickness in pixels
// - invertOutline: whether the outline line inverts pixels below it (XOR line)
// - strokeColor: outline color when invertOutline is false
// - speed: animation speed in seconds per cycle (lower = faster)
// - padding: individual padding controls for top, right, bottom, left (badge)
// - cardPadding: individual padding controls for project cards
// - buttonPadding: individual padding controls for action buttons (tight framing)
// - draggable: allow moving the badge within the top section
// - followFocus: travels to focused elements on Tab
// - travelSpeed: glide duration in seconds when traveling to a new target
// ====================================================

const marqueeProps = {
  // ----------------------------------------------------
  // VISIBILITY & HIGHLIGHT CONTROLS
  // ----------------------------------------------------
  showBadge: false,         // false = turns off / removes the photo badge
  initialHighlight: false,  // false = turns off default highlight on load (starts completely unhighlighted)

  dashLength: 6,          // Length of each dash
  dashGap: 4,             // Space between dashes
  strokeWidth: 1.5,       // Outline thickness
  invertOutline: true,    // True = Inverts pixels directly under the outline (XOR line)
  strokeColor: '#050505ff', // Color when invertOutline is false
  speed: 0.35,            // Speed in seconds (lower = faster march)

  // Individual padding for home badge (balant l. graphic)
  padding: {
    top: 4,
    right: 4,
    bottom: 4,
    left: 4
  },

  // Dedicated padding for project cards
  cardPadding: {
    top: 8,
    right: 8,
    bottom: 8,
    left: 8
  },

  // Dedicated padding for action buttons (tight, shortened framing)
  buttonPadding: {
    top: -10,
    right: -10,
    bottom: -10,
    left: -10
  },

  draggable: true,        // Moveable by dragging directly on the badge

  // Universal Focus Navigation & Travel
  followFocus: true,      // Travels to any focused element on Tab
  travelSpeed: 0.22       // Glide duration in seconds when moving between elements
};

if (typeof window !== 'undefined') {
  window.marqueeProps = marqueeProps;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { marqueeProps };
}
