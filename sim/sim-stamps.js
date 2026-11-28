/**
 * sim-stamps.js
 * Tier 1 Modifier Stamps Visuals, Internal SVGs & Perimeter Satellite Orbit Engine
 */

// ----------------------------------------------------
// STAMP COLOR TOKEN & VISUAL STATE
// ----------------------------------------------------
function updateStampVisual(stampEl, isOverOrApplied) {
  if (!stampEl) return;
  // External physical stamps always retain their natural idle colors:
  // #EBEBEB base circle with #000000 black vector icon (they fade/scale out upon absorption)
  const baseFill = state.stampIdleBase;
  const iconFill = state.stampIdleIcon;

  const baseRect = stampEl.querySelector('.stamp-base');
  if (baseRect) baseRect.setAttribute('fill', baseFill);

  stampEl.querySelectorAll('.stamp-icon-fill').forEach(el => el.setAttribute('fill', iconFill));
  stampEl.querySelectorAll('.stamp-icon-stroke').forEach(el => {
    el.setAttribute('fill', iconFill);
    el.setAttribute('stroke', baseFill);
  });
  stampEl.querySelectorAll('.stamp-icon-circle').forEach(el => {
    el.setAttribute('stroke', baseFill);
  });
}

function updateStampColors() {
  for (const [type, el] of Object.entries(stampElements)) {
    if (!el) continue;
    const isApplied = state.stamps[type].applied;
    updateStampVisual(el, isApplied);

    const svgEl = el.querySelector('.stamp-svg');
    if (svgEl) {
      svgEl.setAttribute('width', state.stampSize);
      svgEl.setAttribute('height', state.stampSize);
    }
  }
  updateModifierBadges();
}

function updateModifierBadges() {
  const appliedKeys = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() :
    ['copy', 'invis', 'unmovable'].filter(k => state.stamps && state.stamps[k] && state.stamps[k].applied);
  const nameMap = { copy: 'COPY', invis: 'INVIS', unmovable: 'LOCK' };
  const activeList = appliedKeys.map(k => nameMap[k]);

  const badge = document.getElementById('appliedModifiersBadge');
  if (badge) {
    badge.textContent = activeList.length > 0 ? activeList.join(' + ') : 'None';
    badge.style.color = activeList.length > 0 ? '#111' : '#888';
    badge.style.fontWeight = activeList.length > 0 ? '700' : 'normal';
  }

  // Interactive Reorder Row in Control Panel
  const orderListEl = document.getElementById('appliedOrderList');
  if (orderListEl) {
    if (appliedKeys.length === 0) {
      orderListEl.innerHTML = '<span style="font-size:10px; color:#999; font-style:italic;">No stamps applied</span>';
    } else {
      orderListEl.innerHTML = appliedKeys.map((key, i) => `
        <div style="display:inline-flex; align-items:center; background:#ebebeb; border:1px solid #ccc; border-radius:4px; padding:2px 6px; font-size:10px; font-weight:700; gap:3px;">
          ${(!state.isActive && i > 0) ? `<button onclick="moveStampOrder(${i}, -1)" title="Move Left / Counter-Clockwise" style="border:none; background:transparent; cursor:pointer; font-size:9px; padding:0 2px; color:#333;">◀</button>` : ''}
          <span>${nameMap[key]}</span>
          ${(!state.isActive && i < appliedKeys.length - 1) ? `<button onclick="moveStampOrder(${i}, 1)" title="Move Right / Clockwise" style="border:none; background:transparent; cursor:pointer; font-size:9px; padding:0 2px; color:#333;">▶</button>` : ''}
        </div>
      `).join('') + (state.isActive ? '<span style="font-size:9px; color:#888; margin-left:4px; align-self:center;">(Locked in Active)</span>' : '');
    }
  }

  const btnCopy = document.getElementById('btnToggleCopy');
  const btnInvis = document.getElementById('btnToggleInvis');
  const btnLock = document.getElementById('btnToggleUnmovable');

  if (btnCopy) {
    btnCopy.textContent = state.stamps.copy.applied ? 'COPY [Active]' : 'COPY [Off]';
    btnCopy.style.background = state.stamps.copy.applied ? '#222' : '#fff';
    btnCopy.style.color = state.stamps.copy.applied ? '#fff' : '#111';
  }
  if (btnInvis) {
    btnInvis.textContent = state.stamps.invis.applied ? 'INVIS [Active]' : 'INVIS [Off]';
    btnInvis.style.background = state.stamps.invis.applied ? '#222' : '#fff';
    btnInvis.style.color = state.stamps.invis.applied ? '#fff' : '#111';
  }
  if (btnLock) {
    btnLock.textContent = state.stamps.unmovable.applied ? 'LOCK [Active]' : 'LOCK [Off]';
    btnLock.style.background = state.stamps.unmovable.applied ? '#222' : '#fff';
    btnLock.style.color = state.stamps.unmovable.applied ? '#fff' : '#111';
  }
}

// Global Move / Rearrange function for direct one-click UI reordering (only permitted in inactive state)
function moveStampOrder(index, dir) {
  if (state.isActive) return; // Order is locked in active state
  const appliedKeys = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() : [];
  const targetIdx = index + dir;
  if (targetIdx < 0 || targetIdx >= appliedKeys.length) return;
  const temp = appliedKeys[index];
  appliedKeys[index] = appliedKeys[targetIdx];
  appliedKeys[targetIdx] = temp;
  state.appliedOrder = appliedKeys;
  updateModifierBadges();
  animateModifierChange();
}
window.moveStampOrder = moveStampOrder;

// ----------------------------------------------------
// INTERNAL MODIFIER VECTOR ICONS (Inside Active Squircle)
// ----------------------------------------------------
function renderInternalIconSnippet(type, x, y, accentColor) {
  const iconSize = state.activeIconSize || 22;
  const strokeGap = accentColor || '#000000';
  let inner = '';
  if (type === 'copy') {
    inner = `
      <rect x="16" y="15" width="28" height="28" rx="2" fill="#ffffff"/>
      <path d="M26 22.5H50C51.933 22.5 53.5 24.067 53.5 26V50C53.5 51.933 51.933 53.5 50 53.5H26C24.067 53.5 22.5 51.933 22.5 50V26C22.5 24.067 24.067 22.5 26 22.5Z" fill="#ffffff" stroke-width="3.5" stroke="${strokeGap}"/>
    `;
  } else if (type === 'invis') {
    inner = `
      <path d="M32.641 48.8107C41.3037 51.3596 61.4839 34.7316 61.4839 34.7316C61.4839 34.7316 43.3873 18.0348 32.641 19.0397C21.8946 20.0446 9.08594 34.7316 9.08594 34.7316C9.08594 34.7316 23.9783 46.2618 32.641 48.8107Z" fill="#ffffff" stroke-width="2" stroke="${strokeGap}"/>
      <circle cx="33.8284" cy="34.0364" r="9.65" stroke="${strokeGap}" stroke-width="5" fill="none"/>
      <path d="M53.3024 50.3825L50.3823 53.3026L14.867 17.7873L17.7871 14.8672L53.3024 50.3825Z" fill="#ffffff" stroke-width="2" stroke="${strokeGap}"/>
    `;
  } else if (type === 'unmovable') {
    inner = `
      <path d="M24 34V35H43V34V33H24V34ZM15 34L25 39.7735V28.2265L15 34ZM52 34L42 28.2265V39.7735L52 34Z" fill="#ffffff"/>
      <path d="M49.5107 46.5908L46.5906 49.5109L17.7205 20.6408L20.6406 17.7207L49.5107 46.5908Z" fill="#ffffff" stroke-width="2" stroke="${strokeGap}"/>
      <path d="M34 43L35 43L35 24L34 24L33 24L33 43L34 43ZM34 52L39.7735 42L28.2265 42L34 52ZM34 15L28.2265 25L39.7735 25L34 15Z" fill="#ffffff"/>
    `;
  }
  return `<svg x="${x}" y="${y}" width="${iconSize}" height="${iconSize}" viewBox="0 0 68 67">${inner}</svg>`;
}

// ----------------------------------------------------
// PERIMETER SATELLITE UNMERGING & ABSORPTION ENGINE
// ----------------------------------------------------
function updatePerimeterStamps(p = (state.isActive ? 0 : 1)) {
  const appliedKeys = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() :
    ['copy', 'invis', 'unmovable'].filter(k => state.stamps && state.stamps[k] && state.stamps[k].applied);
  const modCount = appliedKeys.length;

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

  const pad = 24;
  const S = state.stampSize || 44;
  const offset = state.perimeterRadiusOffset !== undefined ? state.perimeterRadiusOffset : 4;
  // Locked center of the sticker (remains fixed regardless of width/height expansion)
  const cx = state.posX + pad + 120 / 2;
  const cy = state.posY + pad + 120 / 2;

  // Contact distance on sticker radius where stamp is closest to the sticker
  const contactDist = (state.width / 2) + offset;

  // Keep stamp colors fixed to physical idle tokens (stamps scale/fade without color morphing)
  const idleBase = state.stampIdleBase;
  const idleIcon = state.stampIdleIcon;

  const clampedP = Math.max(0, Math.min(1, p));

  appliedKeys.forEach((key, idx) => {
    const el = stampElements[key];
    if (!el || el.classList.contains('is-dragging')) return;

    if (el.parentElement !== workspaceEl) {
      workspaceEl.appendChild(el);
      el.style.position = 'absolute';
    }

    // Relative o'clock angle
    const angle = angles[idx];

    // Radial scaling anchored to the contact point on the sticker radius:
    // Scale grows from 0 to 1 as p goes from 0 (active) to 1 (inactive).
    // At scale s, center distance is contactDist + s * (S / 2),
    // keeping the inner edge pinned to contactDist throughout the scale transition.
    const s = clampedP;
    const curDist = contactDist + s * (S / 2);
    const curX = cx + curDist * Math.cos(angle) - S / 2;
    const curY = cy + curDist * Math.sin(angle) - S / 2;

    const opacity = Math.min(1, clampedP * 2);

    el.style.left = `${Math.round(curX)}px`;
    el.style.top = `${Math.round(curY)}px`;
    el.style.transform = `scale(${s.toFixed(3)})`;
    el.style.opacity = `${(clampedP <= 0.001 ? 0 : opacity).toFixed(3)}`;
    el.setAttribute('data-scale', s.toFixed(3));
    el.style.pointerEvents = (s > 0.4 && clampedP > 0.2) ? 'auto' : 'none';
    el.style.zIndex = '60';

    // Direct color application (fixed physical idle colors)
    const baseRect = el.querySelector('.stamp-base');
    if (baseRect) baseRect.setAttribute('fill', idleBase);

    el.querySelectorAll('.stamp-icon-fill').forEach(elem => elem.setAttribute('fill', idleIcon));
    el.querySelectorAll('.stamp-icon-stroke').forEach(elem => {
      elem.setAttribute('fill', idleIcon);
      elem.setAttribute('stroke', idleBase);
    });
    el.querySelectorAll('.stamp-icon-circle').forEach(elem => {
      elem.setAttribute('stroke', idleBase);
    });
  });

  // Handle unapplied stamps in dock
  for (const [k, el] of Object.entries(stampElements)) {
    if (!el) continue;
    if (!state.stamps[k].applied && el.parentElement === dockTrayEl) {
      el.style.transform = '';
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.classList.remove('is-applied');
      updateStampVisual(el, false);
    }
  }

  // Internal modifier icons inside sticker SVG (clipped to straight horizontal line in bottom sector)
  if (internalModifiersGroup) {
    const isPeelActive = state.isActive || (typeof animId !== 'undefined' && animId);
    if (modCount > 0 && isPeelActive) {
      // 100% solid at all times (no fading in or out)
      // Drops straight down behind the horizontal clipping line
      const clipBottomOffset = state.iconClipBottomOffset !== undefined ? state.iconClipBottomOffset : 6;
      const gapY = state.iconTextGap !== undefined ? state.iconTextGap : 0;
      const curH = state.height || 120;
      const iconY = (modCount === 3 ? (curH / 2) + 26 : (curH / 2) + 24) + gapY;
      const maxDrop = Math.max(40, (curH - clipBottomOffset) - iconY + 8);
      const internalYOffset = Math.round(clampedP * maxDrop);
      internalModifiersGroup.style.opacity = '1';
      internalModifiersGroup.style.transform = `translateY(${internalYOffset}px)`;
    } else {
      internalModifiersGroup.style.opacity = '0';
      internalModifiersGroup.style.transform = 'translateY(40px)';
    }
  }
}

