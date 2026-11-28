// ====================================================
// STICKER OPTICS & PBR SHADER MODULE
// Physically-Based Optical Gloss, Lighting Presets,
// Blinn-Phong Specular Math, Fresnel, and 3D World Parallax
// Derived directly from sticker-lab.html & sticker-gloss-config.json
// Strictly 2D on-screen simulation (no CSS 3D transforms applied)
// ====================================================

(function() {
  'use strict';

  // ----------------------------------------------------
  // PHYSICALLY-BASED OPTICAL GLOSS & LIGHTING PRESETS
  // ----------------------------------------------------
  const LIGHT_COLORS = {
    warm:    { core: [255, 248, 235], edge: [255, 235, 210] },
    cool:    { core: [235, 240, 255], edge: [210, 220, 255] },
    neutral: { core: [255, 255, 255], edge: [240, 240, 240] },
    golden:  { core: [255, 230, 180], edge: [255, 210, 140] }
  };

  const ENV_PRESETS = {
    studio: (nx, ny) => {
      const cx = 50 + nx * 20;
      const cy = 30 + ny * 15;
      return `radial-gradient(ellipse 80% 50% at ${cx}% ${cy}%, rgba(255,252,245,0.35) 0%, rgba(255,252,245,0.08) 40%, transparent 70%)`;
    },
    window: (nx, ny) => {
      const cx = 70 + nx * 15;
      const cy = 25 + ny * 10;
      return `radial-gradient(ellipse 60% 90% at ${cx}% ${cy}%, rgba(200,220,255,0.3) 0%, rgba(200,220,255,0.05) 50%, transparent 80%)`;
    },
    outdoor: (nx, ny) => {
      const cy = 35 + ny * 15;
      return `linear-gradient(180deg, rgba(160,200,255,0.2) 0%, transparent ${cy}%, rgba(180,160,130,0.08) 100%)`;
    },
    neon: (nx, ny) => {
      const cx = 50 + nx * 25;
      const cy = 50 + ny * 25;
      return `radial-gradient(ellipse 50% 50% at ${cx}% ${cy}%, rgba(255,100,200,0.2) 0%, rgba(100,100,255,0.1) 40%, transparent 70%)`;
    }
  };

  function fresnelFactor(tiltX, tiltY, maxTilt, frExp) {
    const tiltMag = Math.sqrt(tiltX * tiltX + tiltY * tiltY);
    const normAngle = Math.min(tiltMag / (maxTilt || 1), 1);
    const f0 = 0.04;
    return f0 + (1 - f0) * Math.pow(normAngle, frExp || 3);
  }

  // Directional diffuse shadow tone color definitions
  const DIFFUSE_TONES = {
    navy:    [0, 10, 25],
    neutral: [0, 0, 0],
    warm:    [25, 12, 5]
  };

  function renderDiffuseShadow(el, nx, ny, cfg) {
    if (!el) return;
    if (!cfg || cfg.enabled === false || (cfg.intensity != null && cfg.intensity <= 0.001)) {
      el.style.opacity = '0';
      return;
    }

    // Direction opposite the light source (180 deg out of phase with specular)
    const angle = (Math.atan2(ny, nx) * 180 / Math.PI + 90 + 360) % 360;
    const rgb = DIFFUSE_TONES[cfg.tone] || DIFFUSE_TONES.navy;
    const tone = `${rgb[0]},${rgb[1]},${rgb[2]}`;
    const soft = cfg.softness != null ? cfg.softness : 62;

    // Linear gradient with quadratic quadratic ease curve for natural atmospheric falloff
    el.style.background = `linear-gradient(${angle}deg,
      rgba(${tone},0.65) 0%,
      rgba(${tone},0.35) ${Math.round(soft * 0.4)}%,
      rgba(${tone},0.12) ${Math.round(soft * 0.7)}%,
      rgba(${tone},0.02) ${Math.round(soft)}%,
      transparent 100%)`;

    // Dynamic contrast depth: shadow deepens as tilt/deflection increases
    const mag = Math.min(1, Math.hypot(nx, ny) * 1.4 + 0.35);
    const baseIntensity = cfg.intensity != null ? cfg.intensity : 0.41;
    el.style.opacity = (baseIntensity * mag).toFixed(3);
    el.style.mixBlendMode = cfg.blendMode || 'overlay';
  }

  function renderSpecular(el, nx, ny, fresnel, cfg, glint) {
    if (!el) return;
    if (!cfg || cfg.enabled === false || (cfg.intensity != null && cfg.intensity <= 0.001)) {
      el.style.opacity = '0';
      return;
    }
    const colors = LIGHT_COLORS[cfg.color] || LIGHT_COLORS.warm;
    const travel = cfg.travel != null ? cfg.travel : 65;
    const rx = 50 + nx * travel;
    const ry = 50 + ny * travel;

    const size = cfg.size != null ? cfg.size : 80;
    const fall = cfg.falloff != null ? cfg.falloff : 0.72;

    const mid1 = Math.round(size * fall * 0.3);
    const mid2 = Math.round(size * fall * 0.7);

    const core = colors.core;
    const edge = colors.edge;

    el.style.background = `radial-gradient(ellipse ${size}% ${size * 0.9}% at ${rx}% ${ry}%,
      rgba(${core[0]},${core[1]},${core[2]},0.95) 0%,
      rgba(${core[0]},${core[1]},${core[2]},0.55) ${mid1}%,
      rgba(${edge[0]},${edge[1]},${edge[2]},0.18) ${mid2}%,
      transparent ${Math.round(size)}%)`;

    el.style.mixBlendMode = cfg.blendMode || 'overlay';

    // Blinn-Phong specular glint: peaks sharply when viewing reflection vector
    const baseIntensity = cfg.intensity != null ? cfg.intensity : 0.28;
    const gFactor = glint != null ? glint : 0.5;
    const dynamicIntensity = baseIntensity * (0.35 + 0.65 * gFactor);
    const fresnelBoost = fresnel * 0.3;
    el.style.opacity = Math.min(1, dynamicIntensity + fresnelBoost).toFixed(3);
  }

  function renderFresnel(el, nx, ny, fresnel, cfg) {
    if (!el) return;
    if (!cfg || cfg.enabled === false) { el.style.opacity = '0'; return; }

    const rimW = cfg.rimWidth != null ? cfg.rimWidth : 20;
    const leftWeight  = Math.max(0, -nx);
    const rightWeight = Math.max(0,  nx);
    const topWeight   = Math.max(0, -ny);
    const botWeight   = Math.max(0,  ny);

    const base = fresnel * (cfg.intensity != null ? cfg.intensity : 0.4);
    const lA = (base * (0.3 + leftWeight  * 0.7)).toFixed(3);
    const rA = (base * (0.3 + rightWeight * 0.7)).toFixed(3);
    const tA = (base * (0.3 + topWeight   * 0.7)).toFixed(3);
    const bA = (base * (0.3 + botWeight   * 0.7)).toFixed(3);

    el.style.background = `
      linear-gradient(90deg,  rgba(255,255,255,${lA}) 0%, transparent ${rimW}%),
      linear-gradient(270deg, rgba(255,255,255,${rA}) 0%, transparent ${rimW}%),
      linear-gradient(180deg, rgba(255,255,255,${tA}) 0%, transparent ${rimW}%),
      linear-gradient(0deg,   rgba(255,255,255,${bA}) 0%, transparent ${rimW}%)
    `;
    el.style.opacity = '1';
  }

  function renderEnvReflection(el, nx, ny, cfg) {
    if (!el) return;
    if (!cfg || cfg.enabled === false) { el.style.opacity = '0'; return; }
    const presetFn = ENV_PRESETS[cfg.preset] || ENV_PRESETS.studio;
    el.style.background = presetFn(nx, ny);
    el.style.opacity = (cfg.intensity != null ? cfg.intensity : 0.57).toString();
    if (cfg.blur) {
      el.style.filter = `blur(${cfg.blur}px)`;
    } else {
      el.style.filter = 'none';
    }
  }

  function renderWashout(el, fresnel, cfg) {
    if (!el) return;
    if (!cfg || !cfg.washout) { el.style.opacity = '0'; return; }
    const str = cfg.washoutStrength != null ? cfg.washoutStrength : 0.15;
    el.style.opacity = (fresnel * str).toFixed(3);
  }

  function renderIridescence(el, nx, ny, fresnel, cfg) {
    if (!el) return;
    if (!cfg || !cfg.iridescence) { el.style.opacity = '0'; return; }
    const angle = Math.atan2(ny, nx) * (180 / Math.PI);
    el.style.background = `linear-gradient(${angle}deg,
      rgba(255,0,128,0.12) 0%,
      rgba(0,255,255,0.12) 25%,
      rgba(255,255,0,0.12) 50%,
      rgba(128,0,255,0.12) 75%,
      rgba(255,0,128,0.12) 100%)`;
    const str = cfg.iridescenceStrength != null ? cfg.iridescenceStrength : 0.12;
    el.style.opacity = (fresnel * str).toFixed(3);
  }

  function makeBarStops(centerPct, halfWidthPct, softnessPct, peakAlpha) {
    const start  = centerPct - halfWidthPct;
    const end    = centerPct + halfWidthPct;
    const leadIn = start - softnessPct;
    const fadeOut= end   + softnessPct;

    const stops = [
      { pos: leadIn,                                 alpha: 0 },
      { pos: start - softnessPct * 0.5,             alpha: peakAlpha * 0.08 },
      { pos: start,                                  alpha: peakAlpha * 0.45 },
      { pos: centerPct - halfWidthPct * 0.45,        alpha: peakAlpha * 0.88 },
      { pos: centerPct,                              alpha: peakAlpha },
      { pos: centerPct + halfWidthPct * 0.45,        alpha: peakAlpha * 0.88 },
      { pos: end,                                    alpha: peakAlpha * 0.45 },
      { pos: end   + softnessPct * 0.5,             alpha: peakAlpha * 0.08 },
      { pos: fadeOut,                                alpha: 0 }
    ];
    return stops.filter(s => s.pos >= -60 && s.pos <= 160);
  }

  function renderStudioBar(glareCfg, nx, ny) {
    const angle = `${glareCfg.angle != null ? glareCfg.angle : -135}deg`;
    const tint  = glareCfg.tint || '255, 255, 255';
    const soft  = glareCfg.softness   != null ? glareCfg.softness   : 14;
    const halfW = (glareCfg.barWidth  != null ? glareCfg.barWidth   : 22) / 2;
    const peakAlpha = glareCfg.intensity != null ? glareCfg.intensity : 0.65;

    const travel  = glareCfg.travel != null ? glareCfg.travel : 44;
    const posPct  = 50 + nx * travel;

    let rawStops = makeBarStops(posPct, halfW, soft, peakAlpha);

    if (glareCfg.dualBar) {
      const off = glareCfg.dualBarOffset || 26;
      const secCenter = posPct + off;
      const secStops = makeBarStops(secCenter, halfW * 0.55, soft * 0.75, peakAlpha * 0.38);
      rawStops = rawStops.concat(secStops);
    }
    rawStops.sort((a, b) => a.pos - b.pos);
    const formatted = [];
    let lastPos = -9999;
    for (const stop of rawStops) {
      const p = Math.round(stop.pos * 10) / 10;
      if (p <= lastPos) continue;
      lastPos = p;
      formatted.push(`rgba(${tint}, ${stop.alpha.toFixed(3)}) ${p}%`);
    }
    return `linear-gradient(${angle},
      ${formatted.join(',\n      ')}
    )`;
  }

  // ----------------------------------------------------
  // GLOBAL 3D OVERHEAD ROOM LIGHT & BLINN-PHONG OPTICS
  // Models the screen as a vertical flat plane at Z=0.
  // The virtual room light is overhead (Y < 0) and in front of the screen (Z > 0) near the viewer.
  // Calculates exact physical half-vectors and dynamic glints per sticker.
  // ----------------------------------------------------
  function computeWorldParallax(sticker, glossCfg) {
    const g = glossCfg || (window.CardConfig && window.CardConfig.stickerProps && window.CardConfig.stickerProps.gloss) || {};
    const wl = g.worldLight || {};
    if (wl.enabled === false) return { hx: 0, hy: -0.3, hz: 0.95 };

    const lightX = wl.x != null ? wl.x : 0.5;
    const lightY = wl.y != null ? wl.y : -0.6; // Overhead above screen plane
    const lightZ = wl.z != null ? wl.z : 1.2;  // In front of screen, near/above viewer
    const viewerX = 0.5;
    const viewerY = 0.5;
    const viewerZ = wl.viewerZ != null ? wl.viewerZ : 1.2;

    if (!sticker || !sticker.rootEl) return { hx: 0, hy: -0.3, hz: 0.95 };

    const rect = sticker.rootEl.getBoundingClientRect();
    const screenX = rect.left + rect.width * 0.5;
    const screenY = rect.top + rect.height * 0.5;
    const winW = Math.max(1, window.innerWidth);
    const winH = Math.max(1, window.innerHeight);

    // Normalized coordinates on screen plane (0 to 1)
    const u = Math.max(0, Math.min(1, screenX / winW));
    const v = Math.max(0, Math.min(1, screenY / winH));

    // Vector from sticker surface point (u, v, 0) to light source
    const Lx = lightX - u;
    const Ly = lightY - v;
    const Lz = lightZ;
    const Llen = Math.hypot(Lx, Ly, Lz) || 1;

    // Vector from sticker surface point (u, v, 0) to viewer eye
    const Vx = viewerX - u;
    const Vy = viewerY - v;
    const Vz = viewerZ;
    const Vlen = Math.hypot(Vx, Vy, Vz) || 1;

    // Blinn-Phong Half-vector (ideal reflection surface normal)
    const Hx = (Lx / Llen) + (Vx / Vlen);
    const Hy = (Ly / Llen) + (Vy / Vlen);
    const Hz = (Lz / Llen) + (Vz / Vlen);
    const Hlen = Math.hypot(Hx, Hy, Hz) || 1;

    return {
      hx: Hx / Hlen,
      hy: Hy / Hlen,
      hz: Hz / Hlen
    };
  }

  function applyOpticalState(sticker, hx, hy, hz, tiltX, tiltY, maxTilt) {
    const Nx = Math.max(-0.6, Math.min(0.6, tiltX));
    const Ny = Math.max(-0.6, Math.min(0.6, tiltY));
    const Nz = Math.sqrt(Math.max(0.01, 1 - Nx * Nx - Ny * Ny));

    // Specular hotspot offset: difference between half-vector and surface normal
    const nx = Math.max(-1, Math.min(1, hx - Nx));
    const ny = Math.max(-1, Math.min(1, hy - Ny));

    // Blinn-Phong alignment: surface normal dot half-vector
    const dot = Math.max(0, Nx * hx + Ny * hy + Nz * hz);
    const glint = Math.pow(dot, 14);

    sticker.tgtNX = nx;
    sticker.tgtNY = ny;
    sticker.tgtTX = nx * maxTilt;
    sticker.tgtTY = ny * maxTilt;
    sticker.tgtGlint = glint;
  }

  // Export StickerOptics API
  const StickerOptics = {
    LIGHT_COLORS,
    ENV_PRESETS,
    DIFFUSE_TONES,
    fresnelFactor,
    renderDiffuseShadow,
    renderSpecular,
    renderFresnel,
    renderEnvReflection,
    renderWashout,
    renderIridescence,
    renderStudioBar,
    computeWorldParallax,
    applyOpticalState
  };

  window.StickerOptics = StickerOptics;
})();
