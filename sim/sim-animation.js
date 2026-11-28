/**
 * sim-animation.js
 * Physics-driven Animation Engine
 * Handles Active/Inactive peel & unpeel, and in-between modifier morphology & satellite motion
 */

let animId = null;
let modAnimId = null;

function syncInputs() {
  const inFill = document.getElementById('inputFill');
  if (inFill) {
    document.getElementById('pickFill').value = state.fillColor;
    inFill.value = state.fillColor;
    document.getElementById('pickTextStrokeColor').value = state.textStrokeColor;
    document.getElementById('inputTextStrokeColor').value = state.textStrokeColor;
    document.getElementById('inputClipX').value = state.clipX;
    document.getElementById('numClipX').value = state.clipX;
    document.getElementById('valClipX').textContent = state.clipX;
    document.getElementById('inputClipY').value = state.clipY;
    document.getElementById('numClipY').value = state.clipY;
    document.getElementById('valClipY').textContent = state.clipY;

    const inW = document.getElementById('inputW');
    if (inW) {
      inW.value = state.width;
      document.getElementById('numW').value = state.width;
      document.getElementById('valW').textContent = state.width;
      document.getElementById('inputH').value = state.height;
      document.getElementById('numH').value = state.height;
      document.getElementById('valH').textContent = state.height;
      document.getElementById('inputR').value = state.radius;
      document.getElementById('numR').value = state.radius;
      document.getElementById('valR').textContent = state.radius;
      document.getElementById('inputTextOffsetY').value = state.textOffsetY;
      document.getElementById('numTextOffsetY').value = state.textOffsetY;
      document.getElementById('valTextOffsetY').textContent = state.textOffsetY;
    }
  }
}

// ----------------------------------------------------
// ACTIVATION STATE (ON / OFF) & ANIMATION ENGINE
// ----------------------------------------------------
function setStickerActive(active, animate = true) {
  state.isActive = active;

  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
  if (modAnimId) {
    cancelAnimationFrame(modAnimId);
    modAnimId = null;
  }

  const targetClipX = active ? 0 : 83;
  const targetClipY = 26;
  const targetColor = active ? state.activeColor : "#ababab";

  const appliedKeys = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() :
    ['copy', 'invis', 'unmovable'].filter(k => state.stamps && state.stamps[k] && state.stamps[k].applied);
  const modCount = appliedKeys.length;

  let targetW, targetH, targetR, targetTextOffsetY;
  const morph = state.morphology || {
    active3: { width: 144, height: 128, radius: 71, textOffsetY: -6 },
    activeDefault: { width: 120, height: 120, radius: 78, textOffsetY: -9 },
    inactiveDefault: { width: 120, height: 120, radius: 78, textOffsetY: 5 }
  };

  if (active) {
    if (modCount === 3) {
      targetW = morph.active3.width;
      targetH = morph.active3.height;
      targetR = morph.active3.radius;
      targetTextOffsetY = morph.active3.textOffsetY;
    } else if (modCount >= 1) {
      targetW = morph.activeDefault.width;
      targetH = morph.activeDefault.height;
      targetR = morph.activeDefault.radius;
      targetTextOffsetY = morph.activeDefault.textOffsetY;
    } else {
      targetW = morph.inactiveDefault.width;
      targetH = morph.inactiveDefault.height;
      targetR = morph.inactiveDefault.radius;
      targetTextOffsetY = morph.inactiveDefault.textOffsetY;
    }
  } else {
    targetW = morph.inactiveDefault.width;
    targetH = morph.inactiveDefault.height;
    targetR = morph.inactiveDefault.radius;
    targetTextOffsetY = morph.inactiveDefault.textOffsetY;
  }
  const targetSatelliteP = active ? 0 : 1;

  // Immediate button styling for responsive tactile feedback
  const btnOn = document.getElementById('btnStateOn');
  const btnOff = document.getElementById('btnStateOff');
  if (active) {
    if (btnOn) {
      btnOn.style.background = state.activeColor;
      btnOn.style.color = '#fff';
      btnOn.style.borderColor = '#000';
    }
    if (btnOff) {
      btnOff.style.background = '#fff';
      btnOff.style.color = '#777';
      btnOff.style.borderColor = '#ccc';
    }
  } else {
    if (btnOff) {
      btnOff.style.background = '#ababab';
      btnOff.style.color = '#fff';
      btnOff.style.borderColor = '#ababab';
    }
    if (btnOn) {
      btnOn.style.background = '#fff';
      btnOn.style.color = '#777';
      btnOn.style.borderColor = '#ccc';
    }
  }

  const duration = active ? state.animDurationOn : state.animDurationOff;

  if (!animate || duration <= 0) {
    state.clipX = targetClipX;
    state.clipY = targetClipY;
    state.fillColor = targetColor;
    state.textStrokeColor = targetColor;
    state.width = targetW;
    state.height = targetH;
    state.radius = targetR;
    state.textOffsetY = targetTextOffsetY;
    state.satelliteP = targetSatelliteP;
    updatePerimeterStamps(state.satelliteP);
    syncInputs();
    render();
    return;
  }

  const startClipX = state.clipX;
  const startFillColor = state.fillColor;
  const startW = state.width;
  const startH = state.height;
  const startR = state.radius;
  const startTextOffsetY = state.textOffsetY;
  const startSatelliteP = state.satelliteP !== undefined ? state.satelliteP : (active ? 1 : 0);

  const startTime = performance.now();
  const easeFn = EASING_FNS[state.easing] || EASING_FNS.springPeel || EASING_FNS.easeOutCubic;

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const easeT = easeFn(progress);

    // Fold crease position
    const rawClipX = startClipX + (targetClipX - startClipX) * easeT;
    state.clipX = Math.round(Math.max(0, rawClipX));

    // Smooth Color Crossfade
    if (state.blendColor) {
      const colorT = Math.min(1, Math.max(0, easeT));
      state.fillColor = lerpColor(startFillColor, targetColor, colorT);
      state.textStrokeColor = state.fillColor;
    } else if (progress >= 1) {
      state.fillColor = targetColor;
      state.textStrokeColor = targetColor;
    }

    // Geometry & Morphology Interpolation
    state.width = Math.round(startW + (targetW - startW) * easeT);
    state.height = Math.round(startH + (targetH - startH) * easeT);
    state.radius = Math.round(startR + (targetR - startR) * easeT);
    state.textOffsetY = Math.round(startTextOffsetY + (targetTextOffsetY - startTextOffsetY) * easeT);

    // Satellite unmerging / absorption along curved trajectory
    state.satelliteP = startSatelliteP + (targetSatelliteP - startSatelliteP) * easeT;
    updatePerimeterStamps(state.satelliteP);

    syncInputs();
    render();

    if (progress < 1) {
      animId = requestAnimationFrame(step);
    } else {
      state.clipX = targetClipX;
      state.fillColor = targetColor;
      state.textStrokeColor = targetColor;
      state.width = targetW;
      state.height = targetH;
      state.radius = targetR;
      state.textOffsetY = targetTextOffsetY;
      state.satelliteP = targetSatelliteP;
      animId = null;
      updatePerimeterStamps(state.satelliteP);
      syncInputs();
      render();
    }
  }

  animId = requestAnimationFrame(step);
}

// ----------------------------------------------------
// IN-BETWEEN MODIFIER STATE ANIMATION ENGINE
// Smoothly morphs base geometry, text offset, internal icons,
// and perimeter satellite positions when stamps are added / removed
// ----------------------------------------------------
function animateModifierChange(onComplete) {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
  if (modAnimId) {
    cancelAnimationFrame(modAnimId);
    modAnimId = null;
  }

  const appliedKeys = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() :
    ['copy', 'invis', 'unmovable'].filter(k => state.stamps && state.stamps[k] && state.stamps[k].applied);
  const modCount = appliedKeys.length;

  // 1. Target Squircle Geometry based on current Active/Inactive state and configurable morphology
  let targetW, targetH, targetR, targetTextOffsetY;
  const morph = state.morphology || {
    active3: { width: 144, height: 128, radius: 71, textOffsetY: -6 },
    activeDefault: { width: 120, height: 120, radius: 78, textOffsetY: -9 },
    inactiveDefault: { width: 120, height: 120, radius: 78, textOffsetY: 5 }
  };

  if (state.isActive) {
    if (modCount === 3) {
      targetW = morph.active3.width;
      targetH = morph.active3.height;
      targetR = morph.active3.radius;
      targetTextOffsetY = morph.active3.textOffsetY;
    } else if (modCount >= 1) {
      targetW = morph.activeDefault.width;
      targetH = morph.activeDefault.height;
      targetR = morph.activeDefault.radius;
      targetTextOffsetY = morph.activeDefault.textOffsetY;
    } else {
      targetW = morph.inactiveDefault.width;
      targetH = morph.inactiveDefault.height;
      targetR = morph.inactiveDefault.radius;
      targetTextOffsetY = morph.inactiveDefault.textOffsetY;
    }
  } else {
    targetW = morph.inactiveDefault.width;
    targetH = morph.inactiveDefault.height;
    targetR = morph.inactiveDefault.radius;
    targetTextOffsetY = morph.inactiveDefault.textOffsetY;
  }

  const startW = state.width;
  const startH = state.height;
  const startR = state.radius;
  const startTextOffsetY = state.textOffsetY;

  // 2. Snapshot current workspace positions and scales for all stamps
  const wsRect = workspaceEl.getBoundingClientRect();
  const S = state.stampSize || 44;
  const stampInit = {};

  for (const [key, el] of Object.entries(stampElements)) {
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    const curLeft = parseFloat(el.style.left) || (rect.left - wsRect.left);
    const curTop = parseFloat(el.style.top) || (rect.top - wsRect.top);
    const curScale = parseFloat(el.getAttribute('data-scale')) || (el.style.transform ? parseFloat(el.style.transform.replace(/[^0-9.]/g, '')) : 1) || 1;
    const curOpacity = (el.style.opacity !== '') ? parseFloat(el.style.opacity) : 1;

    stampInit[key] = {
      left: curLeft,
      top: curTop,
      scale: curScale,
      opacity: curOpacity
    };
  }

  // 3. Compute target positions for all stamps
  const pad = 24;
  const offset = state.perimeterRadiusOffset !== undefined ? state.perimeterRadiusOffset : 4;
  const cx = state.posX + pad + 120 / 2;
  const cy = state.posY + pad + 120 / 2;
  const dist = (targetW / 2) + (S / 2) + offset;

  // Clockwise angles centered around 6 o'clock (90 deg)
  let angles = [];
  if (modCount === 1) {
    // 6 o'clock (directly bottom)
    angles = [90 * Math.PI / 180];
  } else if (modCount === 2) {
    // Symmetrically spaced around 6 o'clock (~6:45 at 108°, ~5:15 at 72°)
    angles = [108 * Math.PI / 180, 72 * Math.PI / 180];
  } else if (modCount === 3) {
    // 7 o'clock (120°), 6 o'clock (90°), 5 o'clock (60°)
    angles = [120 * Math.PI / 180, 90 * Math.PI / 180, 60 * Math.PI / 180];
  }

  const iconSize = state.activeIconSize || 22;
  const gap = state.appliedStampsGap !== undefined ? state.appliedStampsGap : -10;
  const gapY = state.iconTextGap !== undefined ? state.iconTextGap : 0;
  const totalW = modCount * iconSize + (modCount - 1) * gap;
  const startX = (targetW - totalW) / 2;
  const iconY = ((modCount === 3) ? (targetH / 2) + 26 : (targetH / 2) + 24) + gapY;

  // Center-locked wrapper coordinates on workspace
  const wrapLeft = state.posX - (targetW - 120) / 2;
  const wrapTop = state.posY - (targetH - 120) / 2;

  const dockRect = dockTrayEl.getBoundingClientRect();
  const stampTargets = {};

  for (const [key, el] of Object.entries(stampElements)) {
    if (!el) continue;
    const isApplied = state.stamps[key].applied;
    const idx = appliedKeys.indexOf(key);

    if (isApplied) {
      if (!state.isActive) {
        // Target is perimeter satellite dock
        const angle = angles[idx];
        stampTargets[key] = {
          left: Math.round(cx + dist * Math.cos(angle) - S / 2),
          top: Math.round(cy + dist * Math.sin(angle) - S / 2),
          scale: 1,
          opacity: 1,
          inDock: false
        };
      } else {
        // Target is absorbed into sticker body
        const intX = wrapLeft + pad + startX + idx * (iconSize + gap) + iconSize / 2 - S / 2;
        const intY = wrapTop + pad + iconY + iconSize / 2 - S / 2;
        stampTargets[key] = {
          left: Math.round(intX),
          top: Math.round(intY),
          scale: 0,
          opacity: 0,
          inDock: false
        };
      }
    } else {
      // Unapplied stamp:
      // If it's already sitting on the canvas, let it stay undisturbed where the user placed it!
      if (!state.stamps[key].inDock && stampInit[key]) {
        stampTargets[key] = {
          left: Math.round(stampInit[key].left),
          top: Math.round(stampInit[key].top),
          scale: 1,
          opacity: 1,
          inDock: false
        };
      } else {
        // Target is returning to dock tray (e.g. from Reset to Dock)
        const dockOffset = key === 'copy' ? 0 : (key === 'invis' ? (S + 12) : (S + 12) * 2);
        stampTargets[key] = {
          left: Math.round(dockRect.left - wsRect.left + dockOffset),
          top: Math.round(dockRect.top - wsRect.top),
          scale: 1,
          opacity: 1,
          inDock: true
        };
      }
    }
  }

  // Ensure all animating stamps are absolute in workspaceEl
  for (const [key, el] of Object.entries(stampElements)) {
    if (!el) continue;
    if (el.parentElement !== workspaceEl) {
      workspaceEl.appendChild(el);
      el.style.position = 'absolute';
      el.style.left = `${stampInit[key].left}px`;
      el.style.top = `${stampInit[key].top}px`;
    }
    if (state.stamps[key].applied) {
      el.classList.add('is-applied');
    }
  }

  const duration = state.isActive ?
    (state.modAnimDurationActive !== undefined ? state.modAnimDurationActive : 460) :
    (state.modAnimDurationInactive !== undefined ? state.modAnimDurationInactive : 460);
  const startTime = performance.now();
  const easeFn = EASING_FNS[state.easing] || EASING_FNS.springPeel;

  function stepMod(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / duration);
    const easeT = easeFn(progress);

    // Interpolate base morphology
    state.width = Math.round(startW + (targetW - startW) * easeT);
    state.height = Math.round(startH + (targetH - startH) * easeT);
    state.radius = Math.round(startR + (targetR - startR) * easeT);
    state.textOffsetY = Math.round(startTextOffsetY + (targetTextOffsetY - startTextOffsetY) * easeT);

    // Interpolate stamp positions
    for (const [key, el] of Object.entries(stampElements)) {
      if (!el || el.classList.contains('is-dragging')) continue;
      const s = stampInit[key];
      const tg = stampTargets[key];
      if (!s || !tg) continue;

      const curX = s.left + (tg.left - s.left) * easeT;
      const curY = s.top + (tg.top - s.top) * easeT;
      const curScale = Math.max(0, s.scale + (tg.scale - s.scale) * easeT);
      const curOpacity = Math.max(0, Math.min(1, s.opacity + (tg.opacity - s.opacity) * easeT));

      el.style.left = `${Math.round(curX)}px`;
      el.style.top = `${Math.round(curY)}px`;
      el.style.transform = `scale(${curScale.toFixed(3)})`;
      el.style.opacity = `${curOpacity.toFixed(3)}`;
      el.setAttribute('data-scale', curScale.toFixed(3));
      el.style.pointerEvents = (curScale > 0.4 && !tg.inDock) ? 'auto' : 'none';

      updateStampVisual(el, state.stamps[key].applied);
    }

    // Internal icons stay stably anchored on active sticker during modifier transitions
    if (internalModifiersGroup) {
      if (state.isActive && modCount > 0) {
        internalModifiersGroup.style.opacity = '1';
        internalModifiersGroup.style.transform = 'translateY(0)';
      } else {
        internalModifiersGroup.style.opacity = '0';
      }
    }

    syncInputs();
    render();

    if (progress < 1) {
      modAnimId = requestAnimationFrame(stepMod);
    } else {
      modAnimId = null;
      state.width = targetW;
      state.height = targetH;
      state.radius = targetR;
      state.textOffsetY = targetTextOffsetY;

      for (const [key, el] of Object.entries(stampElements)) {
        if (!el) continue;
        const tg = stampTargets[key];
        if (tg && tg.inDock) {
          dockTrayEl.appendChild(el);
          el.style.position = 'relative';
          el.style.left = '';
          el.style.top = '';
          el.style.transform = '';
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
          el.classList.remove('is-applied');
          updateStampVisual(el, false);
        } else if (state.stamps[key].applied) {
          el.classList.add('is-applied');
        }
      }

      if (typeof onComplete === 'function') onComplete();
      updateModifierBadges();
      render();
    }
  }

  modAnimId = requestAnimationFrame(stepMod);
}

// ----------------------------------------------------
// DROP-POINT ABSORPTION & TACTILE BOTTOM-SPRING CHOREOGRAPHY
// Absorbs stamp circle at the exact drop location,
// while newly applied icon springs in from the bottom of the sticker
// ----------------------------------------------------
function animateStampAbsorption(type, stampEl, onComplete) {
  if (!stampEl || !state.isActive) {
    animateModifierChange(onComplete);
    return;
  }

  // 1. Stage 1: Shrink & absorb stamp circle right where it was released
  stampEl.style.transition = 'transform 0.22s cubic-bezier(0.2, 0, 0, 1), opacity 0.20s ease';
  stampEl.style.transform = 'scale(0.08)';
  stampEl.style.opacity = '0';
  stampEl.setAttribute('data-scale', '0');
  stampEl.style.pointerEvents = 'none';

  // 2. Stage 2: Animate modifier layout reflow (internal icon springs in once on render)
  setTimeout(() => {
    stampEl.style.transition = '';
    animateModifierChange(onComplete);
  }, 90);
}

