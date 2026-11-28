/**
 * sim-geometry.js
 * Squircle Path Generator, Color Interpolation & Easing Physics
 */

// Single source-of-truth squircle path with width w, height h, radius r
function generateSquircle(w, h, r) {
  const maxR = Math.min(w / 2, h / 2);
  r = Math.min(r, maxR);

  return `M ${r} 0 
          L ${w - r} 0 
          A ${r} ${r} 0 0 1 ${w} ${r} 
          L ${w} ${h - r} 
          A ${r} ${r} 0 0 1 ${w - r} ${h} 
          L ${r} ${h} 
          A ${r} ${r} 0 0 1 0 ${h - r} 
          L 0 ${r} 
          A ${r} ${r} 0 0 1 ${r} 0 Z`;
}

// Easing Profiles
const EASING_FNS = {
  linear: (t) => t,
  easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeInOutCubic: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  springPeel: (t) => {
    // Damped physical peel snap with tactile overshoot
    const s = 1.35;
    return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
  }
};

function parseHex(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }
  const num = parseInt(hex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  };
}

function lerpColor(c1, c2, t) {
  const rgb1 = parseHex(c1);
  const rgb2 = parseHex(c2);
  const r = Math.round(rgb1.r + (rgb2.r - rgb1.r) * t);
  const g = Math.round(rgb1.g + (rgb2.g - rgb1.g) * t);
  const b = Math.round(rgb1.b + (rgb2.b - rgb1.b) * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

