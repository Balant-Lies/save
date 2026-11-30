// ====================================================
// LIQUID BRIDGE WAVE SELECTOR ENGINE
// Dynamic, touch- & mouse-reactive low liquid wave
// rising from the white background pool along the
// bottom edge of #heroRect.
// - Waits for 10px horizontal drag (mobile scroll safe)
// - Heavily damped upward pull (e.g. 100px up -> 5px)
// - Triggers button focus state only when the wave
//   center is close to a button's center
// - Drop on a focused button selects that page
// ====================================================

(function() {
  'use strict';

  function getWaveConfig() {
    const heroCfg = (typeof window !== 'undefined' && window.heroLogoProps) ? window.heroLogoProps : {};
    const wp = heroCfg.waveProps || {};
    return {
      enabled: wp.enabled !== false,
      fill: wp.fill || '#ffffff',
      svgHeight: wp.svgHeight !== undefined ? wp.svgHeight : 64,
      restingLift: wp.restingLift !== undefined ? wp.restingLift : 0,
      dragLift: wp.dragLift !== undefined ? wp.dragLift : 14,
      upwardPullRatio: wp.upwardPullRatio !== undefined ? wp.upwardPullRatio : 0.05,
      maxExtraLift: wp.maxExtraLift !== undefined ? wp.maxExtraLift : 12,
      crestRadius: wp.crestRadius !== undefined ? wp.crestRadius : 24,
      baseHalfWidth: wp.baseHalfWidth !== undefined ? wp.baseHalfWidth : 102,
      focusRadius: wp.focusRadius !== undefined ? wp.focusRadius : 42,
      dragThreshold: wp.dragThreshold !== undefined ? wp.dragThreshold : 10,
      dragSensitivity: wp.dragSensitivity !== undefined ? wp.dragSensitivity : 1.0,
      swipeEnabled: wp.swipeEnabled !== false,
      swipeMinDistance: wp.swipeMinDistance !== undefined ? wp.swipeMinDistance : 28,
      swipeVelocity: wp.swipeVelocity !== undefined ? wp.swipeVelocity : 0.35,
      swipeMaxTime: wp.swipeMaxTime !== undefined ? wp.swipeMaxTime : 260,
      magnetStrength: wp.magnetStrength !== undefined ? wp.magnetStrength : 0.18,
      travelLift: wp.travelLift !== undefined ? wp.travelLift : 20,
      introOnLoad: wp.introOnLoad !== false,
      introDelayMs: wp.introDelayMs !== undefined ? wp.introDelayMs : 250,
      edgeGuardPx: wp.edgeGuardPx !== undefined ? wp.edgeGuardPx : 20,
      springStiffness: wp.springStiffness !== undefined ? wp.springStiffness : 0.16,
      autoTravelStiffness: wp.autoTravelStiffness !== undefined ? wp.autoTravelStiffness : 0.10,
      retractSpeed: wp.retractSpeed !== undefined ? wp.retractSpeed : 0.06,
      baseLagStiffness: wp.baseLagStiffness !== undefined ? wp.baseLagStiffness : 0.35,
      damping: wp.damping !== undefined ? wp.damping : 0.85,
      mobileTopDock: wp.mobileTopDock || {}
    };
  }

  function isExcludedTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest('.inner-rect, .hitbox, .triangle-svg, .sq-A, .sq-B, .sq-C, .hero-diamond, button, a, input, textarea, select')
    );
  }

  /**
   * Builds a smooth, low C1-continuous liquid wave / ball crest rising from
   * the bottom edge (like svg/wave.svg), leaning naturally with drag lag.
   */
  function buildLiquidBridgePath(params) {
    const {
      width,
      height,
      ballX,
      baseX,
      lift,
      dragLift,
      maxExtraLift,
      crestRadius,
      baseHalfWidth,
      inverted
    } = params;

    if (!width || !height || lift <= 0.2) {
      return '';
    }

    const totalMaxLift = Math.max(1, (dragLift || 14) + (maxExtraLift || 12));
    const t = Math.max(0, Math.min(1, lift / Math.max(1, dragLift || 14)));
    const extraT = Math.max(0, Math.min(1, lift / totalMaxLift));

    const baseY = inverted ? 0 : height;
    const apexY = inverted ? lift : (height - lift);
    const footSpread = baseHalfWidth * (0.68 + 0.32 * t);

    // Clamp base lag so the wave leans subtly like taut paper and never folds weirdly
    const maxSkew = footSpread * 0.22;
    const clampedDx = Math.max(-maxSkew, Math.min(maxSkew, ballX - baseX));
    const effectiveBaseX = ballX - clampedDx;

    const leftFootX = effectiveBaseX - footSpread;
    const rightFootX = effectiveBaseX + footSpread;

    // Crisp, consistent rounded crest (no velocity-based slimy stretching)
    const crestCtrl = crestRadius * (0.72 + 0.28 * t);

    // Foot tangent handles along edge (clean paper-fold S-curve shoulders)
    const leftSpan = Math.max(24, ballX - leftFootX);
    const rightSpan = Math.max(24, rightFootX - ballX);
    const shoulderRatio = 0.50 - 0.06 * extraT;

    const leftFootCtrlX = leftFootX + leftSpan * shoulderRatio;
    const rightFootCtrlX = rightFootX - rightSpan * shoulderRatio;

    const f = (n) => Number(n.toFixed(2));

    return [
      `M ${f(leftFootX)} ${f(baseY)}`,
      `C ${f(leftFootCtrlX)} ${f(baseY)}, ${f(ballX - crestCtrl)} ${f(apexY)}, ${f(ballX)} ${f(apexY)}`,
      `C ${f(ballX + crestCtrl)} ${f(apexY)}, ${f(rightFootCtrlX)} ${f(baseY)}, ${f(rightFootX)} ${f(baseY)}`,
      'Z'
    ].join(' ');
  }

  const HeroWave = {
    wrapEl: null,
    svgEl: null,
    pathEl: null,
    rectEl: null,
    topDockEl: null,
    topWaveSvg: null,
    topWaveOuter: null,
    topWavePath: null,
    topWaveClipPath: null,
    topLabelsLayer: null,
    topActiveTitle: null,
    topDiamondsWrap: null,
    usingTopDock: false,
    selectedSlot: null,
    _topBebasActive: false,
    isTopBubbleTweening: false,
    _topWaveTween: null,
    _otherDiamondsTween: null,
    _stage3Timeline: null,
    otherLift: 0,
    targetOtherLift: 0,
    selectedLift: 0,
    targetSelectedLift: 0,
    topCrestRadius: 24,
    targetTopCrestRadius: 24,
    topBaseHalfWidth: 102,
    targetTopBaseHalfWidth: 102,
    _selectHoldTimer: null,

    // Pointer tracking state
    activePointerId: null,
    startX: 0,
    startY: 0,
    lastClientX: 0,
    lastMoveTime: 0,
    dragStartTime: 0,
    swipeVx: 0,
    dragOriginBallX: 0,
    isTracking: false,
    isDragging: false,
    cancelledForScroll: false,
    focusedSlot: null,
    dragOriginSlot: 1,
    hasLeftOriginSlot: false,
    isAutoTraveling: false,
    autoTargetSlot: null,
    autoActivateOnArrive: false,
    _introTimer: null,

    // Spring physics state
    ballX: 0,
    targetBallX: 0,
    vx: 0,
    baseX: 0,
    baseVx: 0,
    lift: 0,
    targetLift: 0,
    vLift: 0,
    rafId: null,
    _bound: false,

    getRectWidth() {
      if (!this.rectEl) return 632;
      const rect = this.rectEl.getBoundingClientRect ? this.rectEl.getBoundingClientRect() : null;
      return (rect && rect.width) ? rect.width : (this.rectEl.offsetWidth || 632);
    },

    getResponsiveMultiplier() {
      const width = this.getRectWidth();
      return width < 632 ? Math.max(0.48, width / 632) : 1.0;
    },

    isTopDockMode() {
      const cfg = getWaveConfig();
      const dockCfg = cfg.mobileTopDock || {};
      if (dockCfg.enabled === false) return false;

      const width = this.getRectWidth();
      const isMobile = width < 632 || (typeof window !== 'undefined' && window.innerWidth && window.innerWidth <= 632);
      if (!isMobile || !this.rectEl || typeof this.rectEl.getBoundingClientRect !== 'function') return false;

      const rect = this.rectEl.getBoundingClientRect();
      return rect && rect.bottom !== undefined && rect.bottom <= 0;
    },

    getSlotCenters() {
      const width = this.getRectWidth();
      const cfg = getWaveConfig();
      const dockCfg = cfg.mobileTopDock || {};
      const heroCfg = (typeof window !== 'undefined' && window.heroLogoProps) ? window.heroLogoProps : {};
      const diamondProps = heroCfg.diamondProps || {};
      const mobileCfg = diamondProps.mobile || {};
      const responsiveMultiplier = this.getResponsiveMultiplier();
      const isMobile = responsiveMultiplier < 1.0 || (typeof window !== 'undefined' && window.innerWidth && window.innerWidth <= 632);
      const hasMobileSlots = isMobile && Array.isArray(mobileCfg.slots) && mobileCfg.slots.length > 0;
      const slots = hasMobileSlots ? mobileCfg.slots : (diamondProps.slots || [{ x: -160 }, { x: 0 }, { x: 160 }]);
      const slotMultiplier = hasMobileSlots ? 1.0 : responsiveMultiplier;
      const spread = (this.usingTopDock && dockCfg.spread !== undefined) ? dockCfg.spread : 1.0;
      const centerX = width / 2;
      return slots.map((s, idx) => {
        const rawX = s && s.x !== undefined ? s.x : (idx - 1) * 160;
        return centerX + rawX * slotMultiplier * spread;
      });
    },

    getNearestSlot(x) {
      const centers = this.getSlotCenters();
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < centers.length; i++) {
        const d = Math.abs(x - centers[i]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return { index: bestIdx, distance: bestDist, center: centers[bestIdx] };
    },

    updateButtonFocusForPosition(x) {
      const cfg = getWaveConfig();
      const effectiveRadius = cfg.focusRadius * this.getResponsiveMultiplier();
      const exitRadius = effectiveRadius * 1.25;
      const nearest = this.getNearestSlot(x);
      const activeIdx = (typeof window !== 'undefined' && window.HeroLogo && window.HeroLogo.activeDiamondIndex !== undefined)
        ? window.HeroLogo.activeDiamondIndex
        : 1;

      const enterOrHoldRadius = (this.focusedSlot !== null && nearest.index === this.focusedSlot)
        ? exitRadius
        : effectiveRadius;

      let nextFocused = (nearest.distance <= enterOrHoldRadius && (this.usingTopDock || nearest.index !== activeIdx))
        ? nearest.index
        : null;

      if (!this.hasLeftOriginSlot) {
        if (nearest.index === this.dragOriginSlot && nearest.distance <= effectiveRadius) {
          nextFocused = null;
        } else {
          this.hasLeftOriginSlot = true;
        }
      }

      if (nextFocused !== this.focusedSlot) {
        if (!this.usingTopDock && this.focusedSlot !== null && typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.blurDiamond === 'function') {
          window.HeroLogo.blurDiamond(this.focusedSlot);
        }
        this.focusedSlot = nextFocused;
        if (!this.usingTopDock && this.focusedSlot !== null && typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.focusDiamond === 'function') {
          window.HeroLogo.focusDiamond(this.focusedSlot);
        }
      }
    },

    clearButtonFocus() {
      if (!this.usingTopDock && this.focusedSlot !== null && typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.blurDiamond === 'function') {
        window.HeroLogo.blurDiamond(this.focusedSlot);
      }
      this.focusedSlot = null;
    },

    applyConfig() {
      this.rectEl = document.getElementById('heroRect');
      this.wrapEl = document.getElementById('heroWaveWrap');
      this.svgEl = document.getElementById('heroWaveSvg');
      this.pathEl = document.getElementById('heroWavePath');

      this.topDockEl = document.getElementById('heroMobileTopDock');
      this.topWaveSvg = document.getElementById('heroTopWaveSvg');
      this.topWaveOuter = document.getElementById('heroTopWaveOuter');
      this.topWavePath = document.getElementById('heroTopWavePath');
      this.topWaveClipPath = document.getElementById('heroTopWaveClipPath');
      this.topLabelsLayer = document.getElementById('heroTopLabelsLayer');
      this.topActiveTitle = document.getElementById('heroTopActiveTitle');
      this.topDiamondsWrap = document.getElementById('heroTopDiamondsWrap');

      if (!this.wrapEl || !this.svgEl || !this.pathEl) return;

      const cfg = getWaveConfig();
      const dockCfg = cfg.mobileTopDock || {};
      const width = this.getRectWidth();
      const height = cfg.svgHeight;

      this.wrapEl.style.display = cfg.enabled ? 'block' : 'none';
      this.wrapEl.style.height = `${height}px`;
      this.svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);
      this.pathEl.setAttribute('fill', cfg.fill);

      if (this.topWaveOuter && this.topWavePath) {
        this.topWaveOuter.setAttribute('stroke', dockCfg.outerStrokeColor || '#ffffff');
        this.topWaveOuter.setAttribute('stroke-width', String(dockCfg.outerStrokeWidth !== undefined ? dockCfg.outerStrokeWidth : 4.5));
        this.topWavePath.setAttribute('fill', cfg.fill);
        this.topWavePath.setAttribute('stroke', dockCfg.innerStrokeColor || '#000000');
        this.topWavePath.setAttribute('stroke-width', String(dockCfg.innerStrokeWidth !== undefined ? dockCfg.innerStrokeWidth : 1.5));
      }

      const centers = this.getSlotCenters();
      const activeIdx = (typeof window !== 'undefined' && window.HeroLogo && window.HeroLogo.activeDiamondIndex !== undefined)
        ? window.HeroLogo.activeDiamondIndex
        : 1;
      const initX = centers[activeIdx] !== undefined ? centers[activeIdx] : width / 2;

      if (!this.isDragging) {
        const topLift = this.getTopLiftParams(cfg);
        this.ballX = initX;
        this.targetBallX = initX;
        this.baseX = initX;
        this.lift = cfg.restingLift;
        this.targetLift = cfg.restingLift;
        this.otherLift = cfg.restingLift;
        this.targetOtherLift = cfg.restingLift;
        this.topCrestRadius = topLift.crestRadius;
        this.targetTopCrestRadius = topLift.crestRadius;
        this.topBaseHalfWidth = topLift.baseHalfWidth;
        this.targetTopBaseHalfWidth = topLift.baseHalfWidth;
      }

      this.render();
    },

    getTopLiftParams(cfg) {
      const dockCfg = cfg.mobileTopDock || {};
      const crestRadius = dockCfg.crestRadius !== undefined ? dockCfg.crestRadius : cfg.crestRadius;
      const baseHalfWidth = dockCfg.baseHalfWidth !== undefined ? dockCfg.baseHalfWidth : cfg.baseHalfWidth;
      return {
        dragLift: dockCfg.dragLift !== undefined ? dockCfg.dragLift : 36,
        maxExtraLift: dockCfg.maxExtraLift !== undefined ? dockCfg.maxExtraLift : 14,
        pullRatio: dockCfg.pullRatio !== undefined ? dockCfg.pullRatio : cfg.upwardPullRatio,
        retractSpeed: dockCfg.retractSpeed !== undefined ? dockCfg.retractSpeed : cfg.retractSpeed,
        crestRadius,
        baseHalfWidth,
        selectOffsetY: dockCfg.selectOffsetY !== undefined ? dockCfg.selectOffsetY : 16,
        selectLift: dockCfg.selectLift !== undefined ? dockCfg.selectLift : 56,
        selectCrestRadius: dockCfg.selectCrestRadius !== undefined ? dockCfg.selectCrestRadius : Math.max(crestRadius, 42),
        selectBaseHalfWidth: dockCfg.selectBaseHalfWidth !== undefined ? dockCfg.selectBaseHalfWidth : Math.max(baseHalfWidth, 120)
      };
    },

    renderTopDock(cfg, width, height) {
      if (!this.topDockEl) return;
      const showDock = this.usingTopDock && (this.isDragging || this.lift > 0.2 || this.selectedSlot !== null);

      if (!showDock) {
        this.topDockEl.style.display = 'none';
        if (this.topWaveOuter) this.topWaveOuter.setAttribute('d', '');
        if (this.topWavePath) this.topWavePath.setAttribute('d', '');
        if (this.topWaveClipPath) this.topWaveClipPath.setAttribute('d', '');
        if (!this.isDragging && this.lift <= 0.2 && this.selectedSlot === null) {
          this.usingTopDock = false;
        }
        return;
      }

      this.topDockEl.style.display = 'block';
      const dockCfg = cfg.mobileTopDock || {};
      const topLiftParams = this.getTopLiftParams(cfg);
      const vw = (typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : width;
      const xShift = (vw - width) / 2;

      const waveOffsetY = dockCfg.waveOffsetY !== undefined ? dockCfg.waveOffsetY : -6;
      if (this.topWaveSvg) {
        this.topWaveSvg.style.top = `${waveOffsetY}px`;
        this.topWaveSvg.style.height = `${height}px`;
        this.topWaveSvg.setAttribute('viewBox', `0 0 ${vw} ${height}`);
      }

      const dTop = buildLiquidBridgePath({
        width: vw,
        height,
        ballX: this.ballX + xShift,
        baseX: this.baseX + xShift,
        lift: this.lift,
        dragLift: topLiftParams.dragLift,
        maxExtraLift: topLiftParams.maxExtraLift,
        crestRadius: this.topCrestRadius,
        baseHalfWidth: this.topBaseHalfWidth,
        inverted: true
      });

      if (this.topWaveOuter) this.topWaveOuter.setAttribute('d', dTop);
      if (this.topWavePath) this.topWavePath.setAttribute('d', dTop);
      if (this.topWaveClipPath) {
        this.topWaveClipPath.setAttribute('d', dTop);
        this.topWaveClipPath.setAttribute('transform', `translate(0, ${waveOffsetY})`);
      }

      if (!this.topDiamondsWrap || !this.topDiamondsWrap.querySelectorAll) return;

      const heroCfg = (typeof window !== 'undefined' && window.heroLogoProps) ? window.heroLogoProps : {};
      const diamondProps = heroCfg.diamondProps || {};
      const diamondCfg = diamondProps.diamondIndicator || {};
      const mobileCfg = diamondProps.mobile || {};
      const labelCfg = diamondProps.labelProps || {};
      const slots = diamondProps.slots || [{ x: -160 }, { x: 0 }, { x: 160 }];
      const resp = this.getResponsiveMultiplier();
      const isMobile = resp < 1.0 || (typeof window !== 'undefined' && window.innerWidth && window.innerWidth <= 632);
      const hasMobileSlots = isMobile && Array.isArray(mobileCfg.slots) && mobileCfg.slots.length > 0;
      const activeSlots = hasMobileSlots ? mobileCfg.slots : slots;
      const slotMultiplier = hasMobileSlots ? 1.0 : resp;

      const buttonScale = dockCfg.scale !== undefined ? dockCfg.scale : (mobileCfg.scale !== undefined ? mobileCfg.scale : 0.85);
      const spread = dockCfg.spread !== undefined ? dockCfg.spread : 1.25;
      const restingSize = dockCfg.diamondSize !== undefined
        ? dockCfg.diamondSize
        : (mobileCfg.diamondSize !== undefined ? mobileCfg.diamondSize : (diamondProps.size || 16));
      const focusScale = dockCfg.focusScale !== undefined
        ? dockCfg.focusScale
        : (mobileCfg.focusScale !== undefined ? mobileCfg.focusScale : (diamondCfg.focusScale || 0.5));
      const selectDiamondScale = dockCfg.selectScale !== undefined ? dockCfg.selectScale : focusScale;
      const focusDuration = dockCfg.focusDuration !== undefined ? dockCfg.focusDuration : 0.16;
      const selectScaleDuration = dockCfg.selectScaleDuration !== undefined ? dockCfg.selectScaleDuration : 0.18;
      const focusEase = dockCfg.focusEase || 'back.out';
      const restingFill = diamondProps.fill || '#ffffff';
      const restingInnerStroke = diamondProps.innerStrokeColor || '#000000';
      const restingOuterStroke = diamondProps.outerStrokeColor || '#ffffff';
      const activeFill = diamondCfg.activeFill || '#000000';
      const activeStroke = diamondCfg.activeStroke || '#ffffff';

      const hiddenY = dockCfg.hiddenY !== undefined ? dockCfg.hiddenY : -56;
      const peekY = dockCfg.peekY !== undefined ? dockCfg.peekY : 0;
      const focusOffsetY = dockCfg.focusOffsetY !== undefined ? dockCfg.focusOffsetY : 5;
      const selectOffsetY = topLiftParams.selectOffsetY;
      const labelY = dockCfg.labelY !== undefined ? dockCfg.labelY : 20;
      const labelFocusY = dockCfg.labelFocusY !== undefined ? dockCfg.labelFocusY : 16;
      const labelSelectY = dockCfg.labelSelectY !== undefined ? dockCfg.labelSelectY : (labelY + selectOffsetY);
      const labelSelectScale = dockCfg.labelSelectScale !== undefined ? dockCfg.labelSelectScale : 1.0;
      const labelsList = labelCfg.labels || ['About', 'Work', 'Contact'];

      const activeLift = this.selectedSlot !== null ? this.otherLift : this.lift;
      const progress = Math.max(-0.35, Math.min(1, activeLift / Math.max(1, topLiftParams.dragLift)));
      const basePeekY = hiddenY + (peekY - hiddenY) * progress;

      const selectedProgress = this.selectedSlot !== null
        ? Math.max(0, Math.min(1, this.selectedLift / Math.max(1, topLiftParams.dragLift)))
        : 0;
      const selectedPeekY = hiddenY + (peekY - hiddenY) * selectedProgress;

      const topItems = this.topDiamondsWrap.querySelectorAll('.hero-top-diamond');
      topItems.forEach((item, idx) => {
        const slotX = activeSlots[idx] && activeSlots[idx].x !== undefined ? activeSlots[idx].x : (idx - 1) * 160;
        const scaledX = Math.round(slotX * slotMultiplier * spread);
        const isFocused = (this.focusedSlot === idx);
        const isSelected = (this.selectedSlot === idx);
        const visualState = isSelected ? 'selected' : (isFocused ? 'focused' : 'resting');
        const stateChanged = (item._topState !== visualState);
        item._topState = visualState;

        const itemY = isSelected ? selectedPeekY : basePeekY;
        item.style.left = `calc(50% + ${scaledX}px)`;
        item.style.transform = `translate(-50%, -50%) translateY(${itemY.toFixed(2)}px) scale(${buttonScale})`;

        const nd = item.querySelector ? item.querySelector('.hero-top-diamond-normal') : null;
        if (nd) {
          nd.style.width = `${restingSize}px`;
          nd.style.height = `${restingSize}px`;
          const innerP = nd.querySelector ? nd.querySelector('.hero-diamond-inner') : null;
          const outerP = nd.querySelector ? nd.querySelector('.hero-diamond-outer') : null;
          const isFilled = isFocused || isSelected;
          if (innerP) {
            innerP.style.fill = isFilled ? activeFill : restingFill;
            innerP.style.stroke = isFilled ? activeFill : restingInnerStroke;
          }
          if (outerP) {
            outerP.style.stroke = isFilled ? activeStroke : restingOuterStroke;
          }
          if (stateChanged) {
            const targetScale = isSelected ? selectDiamondScale : (isFocused ? focusScale : 1.0);
            const targetY = isSelected ? selectOffsetY : (isFocused ? focusOffsetY : 0);
            const dur = isSelected ? selectScaleDuration : focusDuration;
            if (typeof gsap !== 'undefined') {
              gsap.to(nd, {
                y: targetY,
                scale: targetScale,
                duration: dur,
                ease: focusEase,
                overwrite: 'auto'
              });
            } else {
              nd.style.transform = `translateY(${targetY}px) scale(${targetScale})`;
            }
          }
        }
      });

      // Position fixed labels inside the wave-clipped layer (physically revealed ONLY by the wave)
      const labelEls = (this.topLabelsLayer && this.topLabelsLayer.querySelectorAll)
        ? this.topLabelsLayer.querySelectorAll('.hero-top-diamond-label')
        : [];
      labelEls.forEach((lbl, idx) => {
        if (labelCfg.enabled === false) {
          lbl.style.display = 'none';
          return;
        }
        const slotX = activeSlots[idx] && activeSlots[idx].x !== undefined ? activeSlots[idx].x : (idx - 1) * 160;
        const scaledX = Math.round(slotX * slotMultiplier * spread);
        const isFocused = (this.focusedSlot === idx);
        const isSelected = (this.selectedSlot === idx);
        const labelState = isSelected ? 'selected' : (isFocused ? 'focused' : 'resting');
        const stateChanged = (lbl._topState !== labelState);
        lbl._topState = labelState;

        lbl.style.display = 'inline-block';
        lbl.style.left = `calc(50% + ${scaledX}px)`;
        lbl.style.top = isSelected ? `${(selectedPeekY - peekY).toFixed(2)}px` : '0px';
        if (labelsList[idx] !== undefined) lbl.textContent = labelsList[idx];
        lbl.style.fontSize = `${Math.round((labelCfg.fontSize !== undefined ? labelCfg.fontSize : 10) * buttonScale * 10) / 10}px`;
        lbl.style.color = labelCfg.color || '#000000';

        if (stateChanged || lbl._topLabelInit !== true) {
          lbl._topLabelInit = true;
          const targetLblY = isSelected ? labelSelectY : (isFocused ? labelFocusY : labelY);
          const targetLblScale = isSelected ? labelSelectScale : 1.0;
          const dur = isSelected ? selectScaleDuration : focusDuration;
          if (typeof gsap !== 'undefined') {
            gsap.to(lbl, {
              x: 0,
              xPercent: -50,
              y: targetLblY,
              scale: targetLblScale,
              duration: dur,
              ease: focusEase,
              overwrite: 'auto'
            });
          } else {
            lbl.style.transform = `translate(-50%, ${targetLblY}px) scale(${targetLblScale})`;
          }
        }
      });

      // Stage 3: Active Bebas Neue title rises up from below the wave edge (back.out), stays put so retracting wave clips it
      if (this.topActiveTitle) {
        const selectBebasFontSize = dockCfg.selectBebasFontSize !== undefined ? dockCfg.selectBebasFontSize : 20;
        const selectBebasStartY = dockCfg.selectBebasStartY !== undefined ? dockCfg.selectBebasStartY : 72;
        const selectBebasY = dockCfg.selectBebasY !== undefined ? dockCfg.selectBebasY : 24;
        const selectBebasEase = dockCfg.selectBebasEase || 'back.out(1.7)';

        if (this.selectedSlot !== null && labelCfg.enabled !== false) {
          const selIdx = this.selectedSlot;
          const slotX = activeSlots[selIdx] && activeSlots[selIdx].x !== undefined ? activeSlots[selIdx].x : (selIdx - 1) * 160;
          const scaledX = Math.round(slotX * slotMultiplier * spread);
          this.topActiveTitle.style.display = 'inline-block';
          this.topActiveTitle.style.left = `calc(50% + ${scaledX}px)`;
          this.topActiveTitle.style.top = '0px';
          if (labelsList[selIdx] !== undefined) this.topActiveTitle.textContent = labelsList[selIdx];
          this.topActiveTitle.style.fontSize = `${Math.round(selectBebasFontSize * buttonScale * 10) / 10}px`;
          this.topActiveTitle.style.color = labelCfg.color || '#000000';

          if (!this._topBebasActive) {
            this._topBebasActive = true;
            if (typeof gsap !== 'undefined') {
              gsap.killTweensOf(this.topActiveTitle);
              gsap.set(this.topActiveTitle, { x: 0, xPercent: -50, y: selectBebasStartY, scale: 1 });
              gsap.to(this.topActiveTitle, {
                y: selectBebasY,
                duration: selectScaleDuration,
                ease: selectBebasEase,
                overwrite: 'auto'
              });
            } else {
              this.topActiveTitle.style.transform = `translate(-50%, ${selectBebasY}px)`;
            }
          }
        } else {
          if (this._topBebasActive) {
            this._topBebasActive = false;
            if (typeof gsap !== 'undefined') {
              gsap.killTweensOf(this.topActiveTitle);
              gsap.set(this.topActiveTitle, { x: 0, xPercent: -50, y: selectBebasStartY, scale: 1 });
            } else {
              this.topActiveTitle.style.transform = `translate(-50%, ${selectBebasStartY}px)`;
            }
          }
          this.topActiveTitle.style.top = '0px';
          this.topActiveTitle.style.display = 'none';
        }
      }
    },

    render() {
      if (!this.pathEl || !this.svgEl) return;
      const cfg = getWaveConfig();
      const width = this.getRectWidth();
      const height = cfg.svgHeight;

      if (this.svgEl.getAttribute('viewBox') !== `0 0 ${width} ${height}`) {
        this.svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);
      }

      if (this.usingTopDock) {
        this.pathEl.setAttribute('d', '');
        this.renderTopDock(cfg, width, height);
        return;
      }

      if (this.topDockEl) {
        this.topDockEl.style.display = 'none';
      }

      const d = buildLiquidBridgePath({
        width,
        height,
        ballX: this.ballX,
        baseX: this.baseX,
        lift: this.lift,
        dragLift: cfg.dragLift,
        maxExtraLift: cfg.maxExtraLift,
        crestRadius: cfg.crestRadius,
        baseHalfWidth: cfg.baseHalfWidth
      });

      this.pathEl.setAttribute('d', d);
    },

    stepPhysics() {
      const cfg = getWaveConfig();
      const rate = this.isAutoTraveling ? cfg.autoTravelStiffness : cfg.springStiffness;
      const baseRate = Math.min(0.85, Math.max(0.15, cfg.baseLagStiffness));

      // Overdamped exponential ease-out (zero left/right overshoot or bounce)
      const prevBallX = this.ballX;
      this.ballX += (this.targetBallX - this.ballX) * rate;
      this.vx = this.ballX - prevBallX;

      // Base meniscus follows smoothly without oscillating
      const prevBaseX = this.baseX;
      this.baseX += (this.ballX - this.baseX) * baseRate;
      this.baseVx = this.baseX - prevBaseX;

      // Vertical lift ease-out (uses dedicated slower retractSpeed when sinking after selection)
      const isRetracting = !this.isDragging && !this.isAutoTraveling && this.targetLift <= cfg.restingLift;
      const topLiftParams = this.usingTopDock ? this.getTopLiftParams(cfg) : null;
      const retractRate = topLiftParams ? topLiftParams.retractSpeed : cfg.retractSpeed;
      const liftRate = isRetracting ? retractRate : rate;
      if (!this.isTopBubbleTweening) {
        const prevLift = this.lift;
        this.lift += (this.targetLift - this.lift) * liftRate;
        this.vLift = this.lift - prevLift;

        // Top-dock wave width/crest morphing (Stage 3 bigger circle halo -> resting)
        this.topCrestRadius += (this.targetTopCrestRadius - this.topCrestRadius) * liftRate;
        this.topBaseHalfWidth += (this.targetTopBaseHalfWidth - this.topBaseHalfWidth) * liftRate;
      } else {
        this.vLift = 0;
      }

      // Selected top-dock diamond confirmation lift (falls back to physics lerp only when no Stage 3 GSAP timeline is running)
      if (this.selectedSlot !== null && !this._stage3Timeline) {
        const selRate = this.targetSelectedLift <= cfg.restingLift ? retractRate : rate;
        this.selectedLift += (this.targetSelectedLift - this.selectedLift) * selRate;
        if (this.targetSelectedLift <= cfg.restingLift && this.selectedLift <= 0.25) {
          this.selectedLift = 0;
          this.selectedSlot = null;
        }
      }

      // Auto-travel arrival (click transition or page-load intro sweep)
      if (this.isAutoTraveling && Math.abs(this.targetBallX - this.ballX) < 6) {
        this.isAutoTraveling = false;
        this.targetLift = cfg.restingLift;
        if (this.autoActivateOnArrive && this.autoTargetSlot !== null) {
          const targetIdx = this.autoTargetSlot;
          this.autoActivateOnArrive = false;
          this.autoTargetSlot = null;
          if (typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.setActiveDiamond === 'function') {
            window.HeroLogo.setActiveDiamond(targetIdx, true);
          }
        }
      }

      this.render();

      const settled =
        !this.isDragging &&
        !this.isTopBubbleTweening &&
        this.selectedSlot === null &&
        Math.abs(this.targetBallX - this.ballX) < 0.08 &&
        Math.abs(this.vx) < 0.08 &&
        Math.abs(this.ballX - this.baseX) < 0.08 &&
        Math.abs(this.baseVx) < 0.08 &&
        Math.abs(this.targetLift - this.lift) < 0.08 &&
        Math.abs(this.vLift) < 0.08 &&
        Math.abs(this.targetTopCrestRadius - this.topCrestRadius) < 0.08 &&
        Math.abs(this.targetTopBaseHalfWidth - this.topBaseHalfWidth) < 0.08;

      if (settled) {
        this.ballX = this.targetBallX;
        this.baseX = this.targetBallX;
        this.lift = this.targetLift;
        this.vx = 0;
        this.baseVx = 0;
        this.vLift = 0;
        this.render();
        this.rafId = null;
        return;
      }

      if (typeof requestAnimationFrame === 'function') {
        this.rafId = requestAnimationFrame(() => this.stepPhysics());
      } else {
        this.rafId = null;
      }
    },

    ensureLoop() {
      if (this.rafId !== null) return;
      if (typeof requestAnimationFrame === 'function') {
        this.rafId = requestAnimationFrame(() => this.stepPhysics());
      } else {
        this.ballX = this.targetBallX;
        this.baseX = this.targetBallX;
        this.lift = this.targetLift;
        this.render();
      }
    },

    getPoint(e) {
      if (!e) return null;
      if (e.touches && e.touches.length > 0) {
        return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY, id: e.touches[0].identifier, isTouch: true };
      }
      if (e.changedTouches && e.changedTouches.length > 0) {
        return { clientX: e.changedTouches[0].clientX, clientY: e.changedTouches[0].clientY, id: e.changedTouches[0].identifier, isTouch: true };
      }
      return { clientX: e.clientX, clientY: e.clientY, id: e.pointerId !== undefined ? e.pointerId : 'mouse', isTouch: e.pointerType === 'touch' };
    },

    setBodyDragLock(locked) {
      if (typeof document === 'undefined' || !document.body || !document.body.style) return;
      document.body.style.userSelect = locked ? 'none' : '';
      document.body.style.webkitUserSelect = locked ? 'none' : '';
    },

    travelToSlot(fromSlot, toSlot) {
      const cfg = getWaveConfig();
      if (!cfg.enabled || this.isDragging) return;
      if (this._introTimer) {
        clearTimeout(this._introTimer);
        this._introTimer = null;
      }

      const centers = this.getSlotCenters();
      const targetX = centers[toSlot];
      if (targetX === undefined) return;

      const startX = (fromSlot !== undefined && fromSlot >= 0 && centers[fromSlot] !== undefined)
        ? centers[fromSlot]
        : targetX;
      if (Math.abs(targetX - startX) < 1) return;

      this.ballX = startX;
      this.baseX = startX;
      this.vx = 0;
      this.baseVx = 0;
      this.targetBallX = targetX;
      this.targetLift = cfg.travelLift;
      this.isAutoTraveling = true;
      this.autoTargetSlot = toSlot;
      this.autoActivateOnArrive = false;
      this.ensureLoop();
    },

    playIntro(targetSlot) {
      const cfg = getWaveConfig();
      if (!cfg.enabled || !cfg.introOnLoad) return;
      if (typeof requestAnimationFrame !== 'function') return;

      const centers = this.getSlotCenters();
      const destSlot = targetSlot !== undefined ? targetSlot : 1;
      const destX = centers[destSlot];
      if (destX === undefined) return;

      if (typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.setActiveDiamond === 'function') {
        window.HeroLogo.setActiveDiamond(-1, false);
      }

      const startX = Math.max(cfg.crestRadius + 16, (centers[0] || destX) * 0.45);
      this._introTimer = setTimeout(() => {
        this._introTimer = null;
        if (this.isDragging || this.isTracking) return;
        this.ballX = startX;
        this.baseX = startX;
        this.vx = 0;
        this.baseVx = 0;
        this.lift = cfg.restingLift;
        this.targetBallX = destX;
        this.targetLift = cfg.travelLift;
        this.isAutoTraveling = true;
        this.autoTargetSlot = destSlot;
        this.autoActivateOnArrive = true;
        this.ensureLoop();
      }, cfg.introDelayMs);
    },

    onPointerDown(e) {
      const cfg = getWaveConfig();
      if (!cfg.enabled) return;

      const pt = this.getPoint(e);
      if (!pt) return;
      if (pt.isTouch) {
        this.lastTouchTime = Date.now();
        // Avoid fighting mobile OS back/forward swipe at viewport edges
        if (typeof window !== 'undefined' && window.innerWidth &&
          (pt.clientX < cfg.edgeGuardPx || pt.clientX > window.innerWidth - cfg.edgeGuardPx)) {
          return;
        }
      } else if (this.lastTouchTime && (Date.now() - this.lastTouchTime < 600)) {
        return; // Ignore synthetic mouse event after touch
      }

      if (!pt.isTouch && e.button !== undefined && e.button !== 0) return;
      if (isExcludedTarget(e.target)) return;

      if (this._introTimer) {
        clearTimeout(this._introTimer);
        this._introTimer = null;
      }
      this.isAutoTraveling = false;
      this.autoActivateOnArrive = false;

      this.activePointerId = pt.id;
      this.startX = pt.clientX;
      this.startY = pt.clientY;
      this.lastClientX = pt.clientX;
      this.lastMoveTime = Date.now();
      this.dragStartTime = this.lastMoveTime;
      this.swipeVx = 0;
      this.isTracking = true;
      this.isDragging = false;
      this.cancelledForScroll = false;
      this.focusedSlot = null;

      const centers = this.getSlotCenters();
      const activeIdx = (typeof window !== 'undefined' && window.HeroLogo && window.HeroLogo.activeDiamondIndex !== undefined)
        ? window.HeroLogo.activeDiamondIndex
        : 1;
      const startSlotX = centers[activeIdx] !== undefined ? centers[activeIdx] : this.getRectWidth() / 2;

      if (this._selectHoldTimer) {
        clearTimeout(this._selectHoldTimer);
        this._selectHoldTimer = null;
      }
      if (this._stage3Timeline) {
        this._stage3Timeline.kill();
        this._stage3Timeline = null;
      }
      if (this._topWaveTween) {
        this._topWaveTween.kill();
        this._topWaveTween = null;
      }
      if (this._otherDiamondsTween) {
        this._otherDiamondsTween.kill();
        this._otherDiamondsTween = null;
      }
      this.isTopBubbleTweening = false;
      this.selectedSlot = null;
      this._topBebasActive = false;
      if (this.topActiveTitle) {
        if (typeof gsap !== 'undefined') gsap.killTweensOf(this.topActiveTitle);
        this.topActiveTitle.style.display = 'none';
      }
      this.otherLift = 0;
      this.targetOtherLift = 0;
      this.selectedLift = 0;
      this.targetSelectedLift = 0;
      const topLiftInit = this.getTopLiftParams(getWaveConfig());
      this.targetTopCrestRadius = topLiftInit.crestRadius;
      this.targetTopBaseHalfWidth = topLiftInit.baseHalfWidth;
      this.dragOriginSlot = activeIdx;
      this.hasLeftOriginSlot = false;
      this.usingTopDock = this.isTopDockMode();
      this.dragOriginBallX = startSlotX;
      if (pt.isTouch) this.attachTouchMove();
    },

    onPointerMove(e) {
      if (!this.isTracking || this.cancelledForScroll) return;
      const pt = this.getPoint(e);
      if (!pt) return;
      if (this.activePointerId !== 'mouse' && pt.id !== undefined && pt.id !== this.activePointerId) return;

      const cfg = getWaveConfig();
      const now = Date.now();
      const dt = Math.max(1, now - (this.lastMoveTime || now));
      const instantVx = (pt.clientX - this.lastClientX) / dt;
      this.swipeVx = this.swipeVx * 0.5 + instantVx * 0.5;
      this.lastClientX = pt.clientX;
      this.lastMoveTime = now;

      const dx = pt.clientX - this.startX;
      const dy = pt.clientY - this.startY;

      if (!this.isDragging) {
        if (Math.abs(dy) > cfg.dragThreshold && Math.abs(dy) > Math.abs(dx)) {
          // Vertical scroll gesture — do not hijack
          this.cancelledForScroll = true;
          this.isTracking = false;
          this.detachTouchMove();
          return;
        }
        if (Math.abs(dx) < cfg.dragThreshold) return;

        // Engage low liquid wave drag after 10px horizontal travel
        this.isDragging = true;
        this.setBodyDragLock(true);
        this.ballX = this.dragOriginBallX;
        this.baseX = this.dragOriginBallX;
        this.targetBallX = this.dragOriginBallX;
        this.targetLift = this.usingTopDock ? this.getTopLiftParams(cfg).dragLift : cfg.dragLift;

        // Switch the currently active button to neutral/unselected while dragging (when hero is visible)
        if (!this.usingTopDock && typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.setActiveDiamond === 'function') {
          window.HeroLogo.setActiveDiamond(-1, true);
        }
      }

      // Lock horizontal touch gesture so mobile browsers do not cancel or scroll
      if (e && e.cancelable && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }

      const width = this.getRectWidth();
      const vw = (this.usingTopDock && typeof window !== 'undefined' && window.innerWidth) ? window.innerWidth : width;
      const xShift = this.usingTopDock ? (vw - width) / 2 : 0;
      const edgePad = 8;
      const minX = -xShift + edgePad;
      const maxX = width + xShift - edgePad;
      const rawX = Math.max(minX, Math.min(maxX, this.dragOriginBallX + dx * cfg.dragSensitivity));

      const nearest = this.getNearestSlot(rawX);
      const effectiveRadius = cfg.focusRadius * this.getResponsiveMultiplier();

      // Subtle magnetic pull only when close to a button's center
      if (nearest.distance <= effectiveRadius) {
        this.targetBallX = nearest.center + (rawX - nearest.center) * (1 - cfg.magnetStrength);
      } else {
        this.targetBallX = rawX;
      }

      // Heavily damped vertical pull: upward (-dy) on hero bottom, downward (+dy) on top-edge dock
      if (this.usingTopDock) {
        const topLift = this.getTopLiftParams(cfg);
        const extraLift = Math.min(topLift.maxExtraLift, Math.max(0, dy) * topLift.pullRatio);
        this.targetLift = topLift.dragLift + extraLift;
      } else {
        const extraLift = Math.min(cfg.maxExtraLift, Math.max(0, -dy) * cfg.upwardPullRatio);
        this.targetLift = cfg.dragLift + extraLift;
      }

      // Focus/blur diamond buttons based on center proximity
      this.updateButtonFocusForPosition(this.targetBallX);

      this.ensureLoop();
    },

    onPointerUp(e) {
      if (!this.isTracking) return;
      const pt = this.getPoint(e);
      if (pt && this.activePointerId !== 'mouse' && pt.id !== undefined && pt.id !== this.activePointerId) return;
      if (pt && pt.isTouch) this.lastTouchTime = Date.now();

      const wasDragging = this.isDragging;
      this.isTracking = false;
      this.isDragging = false;
      this.detachTouchMove();
      this.setBodyDragLock(false);
      this.activePointerId = null;

      if (!wasDragging) return;

      const cfg = getWaveConfig();
      const dockCfg = cfg.mobileTopDock || {};
      const centers = this.getSlotCenters();
      const hadFocused = this.focusedSlot !== null;
      let targetSlot = hadFocused ? this.focusedSlot : this.dragOriginSlot;
      let didSelect = hadFocused;

      if (!hadFocused && cfg.swipeEnabled) {
        const totalDx = (pt ? pt.clientX : this.lastClientX) - this.startX;
        const elapsed = Math.max(1, Date.now() - (this.dragStartTime || Date.now()));
        const sameDirection = Math.abs(this.swipeVx) < 0.02 || ((this.swipeVx > 0) === (totalDx > 0));
        const isQuickSwipe = sameDirection && Math.abs(totalDx) >= cfg.swipeMinDistance &&
          (Math.abs(this.swipeVx) >= cfg.swipeVelocity || elapsed <= cfg.swipeMaxTime);
        if (isQuickSwipe) {
          const step = totalDx > 0 ? 1 : -1;
          const swipedSlot = Math.max(0, Math.min(centers.length - 1, this.dragOriginSlot + step));
          if (swipedSlot !== this.dragOriginSlot) {
            targetSlot = swipedSlot;
            didSelect = true;
          }
        }
      }

      if (didSelect) {
        // Drop on focused button OR quick swipe: activate target page!
        this.focusedSlot = null;
        if (this.usingTopDock) {
          const topLift = this.getTopLiftParams(cfg);
          this.selectedSlot = targetSlot;
          this.selectedLift = Math.max(this.lift, topLift.dragLift);
          this.targetSelectedLift = topLift.selectLift;
          this.otherLift = this.lift;
          this.targetOtherLift = cfg.restingLift;
          this.targetLift = topLift.selectLift;
          this.targetTopCrestRadius = topLift.selectCrestRadius;
          this.targetTopBaseHalfWidth = topLift.selectBaseHalfWidth;

          if (this._selectHoldTimer) {
            clearTimeout(this._selectHoldTimer);
            this._selectHoldTimer = null;
          }
          if (this._stage3Timeline) {
            this._stage3Timeline.kill();
            this._stage3Timeline = null;
          }
          if (this._otherDiamondsTween) {
            this._otherDiamondsTween.kill();
            this._otherDiamondsTween = null;
          }
          if (this._topWaveTween) {
            this._topWaveTween.kill();
            this._topWaveTween = null;
          }

          const retractCrest = dockCfg.retractCrestRadius !== undefined ? dockCfg.retractCrestRadius : 90;
          const retractHalfW = dockCfg.retractBaseHalfWidth !== undefined ? dockCfg.retractBaseHalfWidth : 210;

          if (typeof gsap !== 'undefined' && typeof gsap.timeline === 'function') {
            const otherDur = dockCfg.otherRetractDuration !== undefined ? dockCfg.otherRetractDuration : 0.20;
            const otherEase = dockCfg.otherRetractEase || 'back.in(1.4)';
            const shrinkDur = dockCfg.selectShrinkDuration !== undefined ? dockCfg.selectShrinkDuration : 0.08;
            const shrinkLift = dockCfg.selectShrinkLift !== undefined ? dockCfg.selectShrinkLift : 30;
            const shrinkCrest = Math.max(16, topLift.crestRadius * 0.78);
            const shrinkHalfW = Math.max(60, topLift.baseHalfWidth * 0.84);
            const bloomDur = dockCfg.selectWaveDuration !== undefined ? dockCfg.selectWaveDuration : 0.20;
            const bloomEase = dockCfg.selectWaveEase || 'power3.out';
            const holdSec = (dockCfg.selectHoldMs !== undefined ? dockCfg.selectHoldMs : 280) / 1000;
            const retractDur = dockCfg.retractDuration !== undefined ? dockCfg.retractDuration : 0.26;
            const retractEase = dockCfg.retractEase || 'power3.out';

            this.isTopBubbleTweening = true;
            const tl = gsap.timeline({
              onComplete: () => {
                this._stage3Timeline = null;
                this.isTopBubbleTweening = false;
                this.selectedSlot = null;
                this.selectedLift = 0;
                this.otherLift = 0;
                this.lift = cfg.restingLift;
                this.targetLift = cfg.restingLift;
                this.topCrestRadius = topLift.crestRadius;
                this.targetTopCrestRadius = topLift.crestRadius;
                this.topBaseHalfWidth = topLift.baseHalfWidth;
                this.targetTopBaseHalfWidth = topLift.baseHalfWidth;
                this._topBebasActive = false;
                if (this.topActiveTitle) this.topActiveTitle.style.display = 'none';
                this.render();
              }
            });
            this._stage3Timeline = tl;

            // Beat 0: Other diamonds exit upward first (back.in) while wave gently tucks in
            tl.to(this, {
              otherLift: cfg.restingLift,
              duration: otherDur,
              ease: otherEase
            }, 0);
            tl.to(this, {
              lift: shrinkLift,
              topCrestRadius: shrinkCrest,
              topBaseHalfWidth: shrinkHalfW,
              duration: shrinkDur,
              ease: 'power2.out'
            }, 0);

            // Beat 1: Wave blooms smoothly into the Stage 3 circle
            tl.to(this, {
              lift: topLift.selectLift,
              topCrestRadius: topLift.selectCrestRadius,
              topBaseHalfWidth: topLift.selectBaseHalfWidth,
              duration: bloomDur,
              ease: bloomEase
            }, shrinkDur);

            // Beat 2 & 3: Hold for holdSec, then flatten curve into a straight line as it eases out upward
            tl.to(this, {
              lift: cfg.restingLift,
              selectedLift: cfg.restingLift,
              topCrestRadius: retractCrest,
              topBaseHalfWidth: retractHalfW,
              duration: retractDur,
              ease: retractEase
            }, `+=${holdSec}`);
          } else {
            this.isTopBubbleTweening = false;
            const holdMs = dockCfg.selectHoldMs !== undefined ? dockCfg.selectHoldMs : 280;
            this._selectHoldTimer = setTimeout(() => {
              this._selectHoldTimer = null;
              this.targetLift = cfg.restingLift;
              this.targetSelectedLift = cfg.restingLift;
              this.targetTopCrestRadius = retractCrest;
              this.targetTopBaseHalfWidth = retractHalfW;
              this.ensureLoop();
            }, holdMs);
          }
        }
      } else {
        // Slow in-between drop with no swipe intent: blur & restore original active button
        this.clearButtonFocus();
      }

      if (typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.setActiveDiamond === 'function') {
        window.HeroLogo.setActiveDiamond(targetSlot, !this.usingTopDock);
      }

      this.targetBallX = centers[targetSlot] !== undefined ? centers[targetSlot] : this.targetBallX;
      if (!didSelect || !this.usingTopDock) {
        this.targetLift = cfg.restingLift;
      }
      this.ensureLoop();
    },

    onPointerCancel(e) {
      if (!this.isTracking) return;
      const pt = this.getPoint(e);
      if (pt && this.activePointerId !== 'mouse' && pt.id !== undefined && pt.id !== this.activePointerId) return;

      const wasDragging = this.isDragging;
      this.isTracking = false;
      this.isDragging = false;
      this.detachTouchMove();
      this.setBodyDragLock(false);
      this.activePointerId = null;

      if (!wasDragging) return;

      this.clearButtonFocus();

      const cfg = getWaveConfig();
      const centers = this.getSlotCenters();
      const restoreSlot = this.dragOriginSlot;

      if (!this.usingTopDock && typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.setActiveDiamond === 'function') {
        window.HeroLogo.setActiveDiamond(restoreSlot, true);
      }

      this.targetBallX = centers[restoreSlot] !== undefined ? centers[restoreSlot] : this.targetBallX;
      this.targetLift = cfg.restingLift;
      this.ensureLoop();
    },

    attachTouchMove() {
      if (this._touchMoveAttached || typeof document === 'undefined') return;
      if (!this._boundTouchMove) {
        this._boundTouchMove = (e) => this.onPointerMove(e);
      }
      this._touchMoveAttached = true;
      document.addEventListener('touchmove', this._boundTouchMove, { passive: false });
    },

    detachTouchMove() {
      if (!this._touchMoveAttached || typeof document === 'undefined') return;
      this._touchMoveAttached = false;
      if (typeof document.removeEventListener === 'function' && this._boundTouchMove) {
        document.removeEventListener('touchmove', this._boundTouchMove, { passive: false });
      }
    },

    init() {
      this.applyConfig();

      if (!this._bound && typeof document !== 'undefined') {
        this._bound = true;
        this._boundTouchMove = (e) => this.onPointerMove(e);
        // Passive touch listeners while idle; non-passive touchmove only attaches during an active tracked drag
        document.addEventListener('touchstart', (e) => this.onPointerDown(e), { passive: true });
        document.addEventListener('touchend', (e) => this.onPointerUp(e), { passive: true });
        document.addEventListener('touchcancel', (e) => this.onPointerCancel(e), { passive: true });
        // Mouse events
        document.addEventListener('mousedown', (e) => this.onPointerDown(e));
        document.addEventListener('mousemove', (e) => this.onPointerMove(e));
        document.addEventListener('mouseup', (e) => this.onPointerUp(e));
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', () => this.applyConfig());
      }

      const heroCfg = (typeof window !== 'undefined' && window.heroLogoProps) ? window.heroLogoProps : {};
      const defaultActive = (heroCfg.diamondProps && heroCfg.diamondProps.activePage !== undefined)
        ? heroCfg.diamondProps.activePage
        : 1;
      this.playIntro(defaultActive);
    }
  };

  if (typeof window !== 'undefined') {
    window.HeroWave = HeroWave;
    window.HeroWave.buildLiquidBridgePath = buildLiquidBridgePath;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => HeroWave.init());
    } else {
      HeroWave.init();
    }
  }
})();
