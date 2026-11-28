/**
 * sim-render.js
 * Master SVG & Canvas Render Engine
 */

function render() {
  // Check active applied modifiers in strict tracked order
  const appliedKeys = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() :
    ['copy', 'invis', 'unmovable'].filter(k => state.stamps && state.stamps[k] && state.stamps[k].applied);
  const modCount = appliedKeys.length;

  const w = state.width;
  const h = state.height;
  const r = Math.min(state.radius, w / 2, h / 2);
  const cx = state.clipX;
  const cy = state.clipY;

  // 1. Position on workspace desk (Center-locked around reference base shape)
  const baseRefW = 120, baseRefH = 120;
  const leftOffset = (w - baseRefW) / 2;
  const topOffset = (h - baseRefH) / 2;
  wrapper.style.left = `${state.posX - leftOffset}px`;
  wrapper.style.top = `${state.posY - topOffset}px`;

  // 2. SVG Canvas ViewBox with padding for stroke and flap overhang
  const pad = 24;
  svg.setAttribute('width', w + pad * 2);
  svg.setAttribute('height', h + pad * 2);
  svg.setAttribute('viewBox', `-${pad} -${pad} ${w + pad * 2} ${h + pad * 2}`);

  // 3. Generate Single Unified Squircle Path
  const squircleD = generateSquircle(w, h, r);

  // Apply to Base Sticker Body
  bodyPath.setAttribute('d', squircleD);
  bodyPath.setAttribute('fill', state.fillColor);
  bodyPath.setAttribute('stroke', state.strokeColor);
  bodyPath.setAttribute('stroke-width', state.strokeWidth);

  // Apply to Squircle Inner Clip
  if (squircleClipPath) {
    squircleClipPath.setAttribute('d', squircleD);
  }

  // Surface Highlight Layer: Locked to Top-Right Corner (1:1 Unscaled)
  if (state.highlightEnabled) {
    highlightLayer.style.display = 'block';
    highlightLayer.style.mixBlendMode = state.highlightBlendMode;
    highlightLayer.style.opacity = state.highlightOpacity;
    const hx = (w - 117) + (state.highlightOffsetX || 0);
    const hy = (state.highlightOffsetY || 0);
    highlightBeams.setAttribute('transform', `translate(${hx}, ${hy})`);
  } else {
    highlightLayer.style.display = 'none';
  }

  // 4. Centered Bebas Neue Text & Dynamic Word-Length Scaling
  textEl.textContent = state.text;
  textEl.setAttribute('letter-spacing', `${state.letterSpacing}px`);

  if (state.autoFitText && state.text.length > 0) {
    // Only recompute if Bebas Neue is actually loaded in document.fonts
    const isBebasLoaded = !document.fonts || document.fonts.check("20px 'Bebas Neue'");
    if (isBebasLoaded) {
      // Measure text at reference 50px font size
      textEl.setAttribute('font-size', '50px');
      let measured = 0;
      try {
        measured = textEl.getComputedTextLength();
      } catch(e) {}

      if (measured > 0) {
        const baseW = 120; // Reference width: ensures text size stays constant when sticker expands to pill!
        const targetWidth = baseW * (state.textWidthRatio || 1.10);
        const computed = Math.round(50 * (targetWidth / measured));
        state.fontSize = Math.min(120, Math.max(16, computed));

        const inputFont = document.getElementById('inputFontSize');
        const numFont = document.getElementById('numFontSize');
        const valFont = document.getElementById('valFontSize');
        if (inputFont) inputFont.value = state.fontSize;
        if (numFont) numFont.value = state.fontSize;
        if (valFont) valFont.textContent = `${state.fontSize}px`;
      }
    }
  }

  textEl.setAttribute('font-size', `${state.fontSize}px`);
  textEl.setAttribute('x', (w / 2) + state.textOffsetX);
  textEl.setAttribute('y', (h / 2) + state.textOffsetY);
  textEl.setAttribute('fill', state.textColor);
  textEl.setAttribute('stroke', state.textStrokeColor);
  textEl.setAttribute('stroke-width', state.textStrokeWidth);
  textEl.setAttribute('stroke-linejoin', state.textStrokeRounded ? 'round' : 'miter');
  textEl.setAttribute('stroke-linecap', state.textStrokeRounded ? 'round' : 'butt');
  textEl.setAttribute('paint-order', state.textStrokeWidth > 0 ? 'stroke fill' : 'fill');

  // 4b. Straight horizontal clipping boundary relative to sticker bounding box bottom edge
  const clipBottomOffset = state.iconClipBottomOffset !== undefined ? state.iconClipBottomOffset : 6;
  const clipLineY = Math.round(h - clipBottomOffset);
  if (typeof internalModClipPoly !== 'undefined' && internalModClipPoly) {
    internalModClipPoly.setAttribute('points', `-60,-60 ${w + 60},-60 ${w + 60},${clipLineY} -60,${clipLineY}`);
  }
  if (typeof internalModClipWrapper !== 'undefined' && internalModClipWrapper) {
    internalModClipWrapper.setAttribute('clip-path', 'url(#internalModClip)');
  }
  const guideLine = document.getElementById('iconClipGuideLine');
  if (guideLine) {
    guideLine.setAttribute('x1', -20);
    guideLine.setAttribute('y1', clipLineY);
    guideLine.setAttribute('x2', w + 20);
    guideLine.setAttribute('y2', clipLineY);
    guideLine.style.display = (state.showClipGuide || state._isScrubbingClipGuide) ? 'block' : 'none';
  }

  // 4c. Render internal modifier icons when active or morphing active peel
  if (internalModifiersGroup) {
    const isPeelActive = (typeof animId !== 'undefined' && animId);
    if ((state.isActive || isPeelActive) && modCount > 0) {
      const iconSize = state.activeIconSize || 22;
      const gap = state.appliedStampsGap !== undefined ? state.appliedStampsGap : -10;
      const gapY = state.iconTextGap !== undefined ? state.iconTextGap : 0;
      const totalW = modCount * iconSize + (modCount - 1) * gap;
      const startX = (w - totalW) / 2;
      const iconY = (modCount === 3 ? (h / 2) + 26 : (h / 2) + 24) + gapY;

      // Retain existing slots in DOM so CSS transitions glide smoothly without re-animating
      const validIds = new Set(appliedKeys.map(k => `internalMod_${k}`));
      if (internalModifiersGroup.children) {
        Array.from(internalModifiersGroup.children).forEach(child => {
          if (!validIds.has(child.id)) {
            internalModifiersGroup.removeChild(child);
          }
        });
      }

      appliedKeys.forEach((key, idx) => {
        const ix = startX + idx * (iconSize + gap);
        let slot = document.getElementById(`internalMod_${key}`);
        if (!slot) {
          slot = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          slot.id = `internalMod_${key}`;
          slot.setAttribute('class', 'internal-mod-slot');

          // Nested spring wrapper: decouples vertical entrance spring from dynamic sticker layout morphing
          const springWrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
          springWrap.setAttribute('class', 'internal-mod-spring');
          springWrap.style.transformOrigin = `${iconSize / 2}px ${iconSize / 2}px`;
          if (typeof renderInternalIconSnippet === 'function') {
            springWrap.innerHTML = renderInternalIconSnippet(key, 0, 0, state.fillColor);
          }
          slot.appendChild(springWrap);

          slot.setAttribute('data-fill', state.fillColor);
          slot.style.transform = `translate(${ix}px, ${iconY}px)`;
          internalModifiersGroup.appendChild(slot);

          // Tactile bottom-spring entrance: rises from behind straight horizontal clipping line at 100% solid opacity
          const isAnimActive = (typeof animId !== 'undefined' && animId);
          if (state.isActive && !isAnimActive && typeof springWrap.animate === 'function') {
            const animDuration = state.modAnimDurationActive || 460;
            springWrap.animate([
              { transform: 'translateY(28px) scale(0.7)', opacity: '1' },
              { transform: 'translateY(-3px) scale(1.06)', opacity: '1', offset: 0.7 },
              { transform: 'translateY(0px) scale(1)', opacity: '1' }
            ], {
              duration: animDuration,
              easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
            });
          }
        } else {
          // If sticker fillColor changed, update icon snippet stroke
          const springWrap = slot.querySelector('.internal-mod-spring');
          if (springWrap && slot.getAttribute('data-fill') !== state.fillColor && typeof renderInternalIconSnippet === 'function') {
            springWrap.innerHTML = renderInternalIconSnippet(key, 0, 0, state.fillColor);
            slot.setAttribute('data-fill', state.fillColor);
          }
        }
        // Disable CSS transition during active rAF morphology so rAF updates direct coords at 60fps without lag
        const isTransitioning = isPeelActive || (typeof modAnimId !== 'undefined' && modAnimId);
        slot.style.transition = isTransitioning ? 'none' : 'transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease';
        slot.style.transform = `translate(${ix}px, ${iconY}px)`;
      });

      if (!isPeelActive) {
        internalModifiersGroup.style.opacity = state.isActive ? '1' : '0';
        internalModifiersGroup.style.transform = 'translateY(0)';
      }
    } else {
      internalModifiersGroup.style.opacity = '0';
      internalModifiersGroup.style.transform = 'translateY(36px)';
      internalModifiersGroup.innerHTML = '';
    }
  }

  // 5. Crease Line & Complementary Clipping Plane
  const isFoldActive = state.clipEnabled && (cx > 0 || cy > 0);

  if (isFoldActive) {
    const big = Math.max(w, h) * 4;
    const halfPlanePoints = `0,${cy} ${cx},0 ${big},0 ${big},${big} 0,${big}`;

    baseClipPoly.setAttribute('points', halfPlanePoints);
    baseGroup.setAttribute('clip-path', 'url(#baseClip)');

    if (state.peelEnabled) {
      peelBody.setAttribute('d', squircleD);
      peelBody.setAttribute('fill', state.peelFillColor);
      peelBody.setAttribute('stroke', state.peelStrokeColor);
      peelBody.setAttribute('stroke-width', state.peelStrokeWidth);
      peelBody.setAttribute('opacity', state.peelOpacity);

      const angleDeg = Math.atan2(-cy, cx) * 180 / Math.PI;
      const reflectTransform = `translate(0, ${cy}) rotate(${angleDeg}) scale(1, -1) rotate(${-angleDeg}) translate(0, ${-cy})`;
      peelBody.setAttribute('transform', reflectTransform);

      peelClipPoly.setAttribute('points', halfPlanePoints);
      peelGroup.setAttribute('clip-path', 'url(#peelClip)');

      if (state.peelShadow) {
        peelGroup.setAttribute('filter', 'url(#peelShadowFilter)');
      } else {
        peelGroup.removeAttribute('filter');
      }

      peelGroup.style.display = 'block';
    } else {
      peelGroup.style.display = 'none';
    }

    if (state.showCreaseLine) {
      creaseLine.setAttribute('x1', 0);
      creaseLine.setAttribute('y1', cy);
      creaseLine.setAttribute('x2', cx);
      creaseLine.setAttribute('y2', 0);
      creaseLine.style.display = 'block';
    } else {
      creaseLine.style.display = 'none';
    }

    if (state.showCreaseShadow && state.peelEnabled) {
      creaseShadow.setAttribute('x1', 0);
      creaseShadow.setAttribute('y1', cy);
      creaseShadow.setAttribute('x2', cx);
      creaseShadow.setAttribute('y2', 0);
      creaseShadow.style.display = 'block';
    } else {
      creaseShadow.style.display = 'none';
    }

  } else {
    baseGroup.removeAttribute('clip-path');
    peelGroup.style.display = 'none';
    creaseLine.style.display = 'none';
    creaseShadow.style.display = 'none';
  }

  // 6. Text Layer Ordering
  if (state.textOnTop) {
    svg.appendChild(textEl);
  } else {
    svg.insertBefore(textEl, creaseShadow);
  }

  // 7. Update Sync Badge & JSON Output
  badgeSync.textContent = `LOCKED: ${w}x${h} r:${r}`;

  jsonOutput.textContent = JSON.stringify({
    position: { x: state.posX, y: state.posY },
    baseShape: {
      width: state.width,
      height: state.height,
      radius: state.radius,
      fillColor: state.fillColor,
      strokeColor: state.strokeColor,
      strokeWidth: state.strokeWidth
    },
    foldCrease: {
      enabled: state.clipEnabled,
      clipX: state.clipX,
      clipY: state.clipY,
      creaseLine: state.showCreaseLine,
      creaseShadow: state.showCreaseShadow
    },
    peelLayer: {
      enabled: state.peelEnabled,
      strictlyLockedGeometry: {
        width: state.width,
        height: state.height,
        radius: state.radius
      },
      fillColor: state.peelFillColor,
      strokeColor: state.peelStrokeColor,
      strokeWidth: state.peelStrokeWidth,
      opacity: state.peelOpacity,
      shadow: state.peelShadow
    },
    highlight: {
      enabled: state.highlightEnabled,
      opacity: state.highlightOpacity,
      blendMode: state.highlightBlendMode,
      offsetX: state.highlightOffsetX,
      offsetY: state.highlightOffsetY
    },
    typography: {
      font: "Bebas Neue, sans-serif",
      text: state.text,
      fontSize: `${state.fontSize}px`,
      autoFitRatio: state.autoFitText ? `${Math.round(state.textWidthRatio * 100)}%` : false,
      offsetX: state.textOffsetX,
      offsetY: state.textOffsetY,
      letterSpacing: `${state.letterSpacing}px`,
      color: state.textColor,
      strokeColor: state.textStrokeColor,
      strokeWidth: state.textStrokeWidth,
      strokeRounded: state.textStrokeRounded
    },
    animation: {
      durationOn: `${state.animDurationOn}ms`,
      durationOff: `${state.animDurationOff}ms`,
      easing: state.easing,
      blendColor: state.blendColor
    },
    tier1Modifiers: {
      appliedOrder: appliedKeys,
      copy: state.stamps.copy.applied,
      invis: state.stamps.invis.applied,
      unmovable: state.stamps.unmovable.applied,
      activeIconSize: `${state.activeIconSize}px`,
      appliedStampsGap: `${state.appliedStampsGap !== undefined ? state.appliedStampsGap : -10}px`,
      iconTextGap: `${state.iconTextGap || 0}px`,
      inactiveStampSize: `${state.stampSize}px`,
      perimeterOffset: `${state.perimeterRadiusOffset}px`,
      iconClipBottomOffset: `${state.iconClipBottomOffset !== undefined ? state.iconClipBottomOffset : 6}px`,
      modAnimDurationActive: `${state.modAnimDurationActive || 310}ms`,
      modAnimDurationInactive: `${state.modAnimDurationInactive || 300}ms`
    }
  }, null, 2);

  if (typeof updateStampColors === 'function') {
    updateStampColors();
  }
  if (!animId && !modAnimId && typeof updatePerimeterStamps === 'function') {
    updatePerimeterStamps(state.isActive ? 0 : 1);
  }
}

