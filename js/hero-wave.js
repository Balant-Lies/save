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
      target.closest('.inner-rect, .hitbox, .hero-diamond, button, a, input, textarea, select')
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
    topDiamondsWrap: null,
    usingTopDock: false,
    selectedSlot: null,
    selectedLift: 0,
    targetSelectedLift: 0,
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
      const slots = diamondProps.slots || [{ x: -160 }, { x: 0 }, { x: 160 }];
      const responsiveMultiplier = this.getResponsiveMultiplier();
      const spread = (this.usingTopDock && dockCfg.spread !== undefined) ? dockCfg.spread : 1.0;
      const centerX = width / 2;
      return slots.map((s, idx) => {
        const rawX = s && s.x !== undefined ? s.x : (idx - 1) * 160;
        return centerX + rawX * responsiveMultiplier * spread;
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
        this.ballX = initX;
        this.targetBallX = initX;
        this.baseX = initX;
        this.lift = cfg.restingLift;
        this.targetLift = cfg.restingLift;
      }

      this.render();
    },

    getTopLiftParams(cfg) {
      const dockCfg = cfg.mobileTopDock || {};
      return {
        dragLift: dockCfg.dragLift !== undefined ? dockCfg.dragLift : 36,
        maxExtraLift: dockCfg.maxExtraLift !== undefined ? dockCfg.maxExtraLift : 14,
        pullRatio: dockCfg.pullRatio !== undefined ? dockCfg.pullRatio : cfg.upwardPullRatio,
        retractSpeed: dockCfg.retractSpeed !== undefined ? dockCfg.retractSpeed : cfg.retractSpeed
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
        crestRadius: cfg.crestRadius,
        baseHalfWidth: cfg.baseHalfWidth,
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

      const buttonScale = dockCfg.scale !== undefined ? dockCfg.scale : (mobileCfg.scale !== undefined ? mobileCfg.scale : 0.85);
      const spread = dockCfg.spread !== undefined ? dockCfg.spread : 1.25;
      const restingSize = dockCfg.diamondSize !== undefined
        ? dockCfg.diamondSize
        : (mobileCfg.diamondSize !== undefined ? mobileCfg.diamondSize : (diamondProps.size || 16));
      const focusScale = dockCfg.focusScale !== undefined
        ? dockCfg.focusScale
        : (mobileCfg.focusScale !== undefined ? mobileCfg.focusScale : (diamondCfg.focusScale || 0.5));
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
      const labelY = dockCfg.labelY !== undefined ? dockCfg.labelY : 20;
      const labelFocusY = dockCfg.labelFocusY !== undefined ? dockCfg.labelFocusY : 16;
      const labelsList = labelCfg.labels || ['About', 'Work', 'Contact'];

      const progress = Math.max(0, Math.min(1, this.lift / Math.max(1, topLiftParams.dragLift)));
      const basePeekY = hiddenY + (peekY - hiddenY) * progress;

      const selectedProgress = this.selectedSlot !== null
        ? Math.max(0, Math.min(1, this.selectedLift / Math.max(1, topLiftParams.dragLift)))
        : 0;
      const selectedPeekY = hiddenY + (peekY - hiddenY) * selectedProgress;

      const topItems = this.topDiamondsWrap.querySelectorAll('.hero-top-diamond');
      topItems.forEach((item, idx) => {
        const slotX = slots[idx] && slots[idx].x !== undefined ? slots[idx].x : (idx - 1) * 160;
        const scaledX = Math.round(slotX * resp * spread);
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
            const targetScale = isSelected ? 1.0 : (isFocused ? focusScale : 1.0);
            const targetY = (isFocused || isSelected) ? focusOffsetY : 0;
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
        const slotX = slots[idx] && slots[idx].x !== undefined ? slots[idx].x : (idx - 1) * 160;
        const scaledX = Math.round(slotX * resp * spread);
        const isFocused = (this.focusedSlot === idx);
        const focusChanged = (lbl._topFocused !== isFocused);
        lbl._topFocused = isFocused;

        lbl.style.display = 'inline-block';
        lbl.style.left = `calc(50% + ${scaledX}px)`;
        if (labelsList[idx] !== undefined) lbl.textContent = labelsList[idx];
        lbl.style.fontSize = `${Math.round((labelCfg.fontSize !== undefined ? labelCfg.fontSize : 10) * buttonScale * 10) / 10}px`;
        lbl.style.color = labelCfg.color || '#000000';

        if (focusChanged || lbl._topLabelInit !== true) {
          lbl._topLabelInit = true;
          const targetLblY = isFocused ? labelFocusY : labelY;
          if (typeof gsap !== 'undefined') {
            gsap.to(lbl, {
              x: 0,
              xPercent: -50,
              y: targetLblY,
              duration: focusDuration,
              ease: focusEase,
              overwrite: 'auto'
            });
          } else {
            lbl.style.transform = `translate(-50%, ${targetLblY}px)`;
          }
        }
      });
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
      const prevLift = this.lift;
      this.lift += (this.targetLift - this.lift) * liftRate;
      this.vLift = this.lift - prevLift;

      // Selected top-dock diamond confirmation lift (holds at full peek, then retracts)
      if (this.selectedSlot !== null) {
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
        this.selectedSlot === null &&
        Math.abs(this.targetBallX - this.ballX) < 0.08 &&
        Math.abs(this.vx) < 0.08 &&
        Math.abs(this.ballX - this.baseX) < 0.08 &&
        Math.abs(this.baseVx) < 0.08 &&
        Math.abs(this.targetLift - this.lift) < 0.08 &&
        Math.abs(this.vLift) < 0.08;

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
      this.selectedSlot = null;
      this.selectedLift = 0;
      this.targetSelectedLift = 0;
      this.dragOriginSlot = activeIdx;
      this.hasLeftOriginSlot = false;
      this.usingTopDock = this.isTopDockMode();
      this.dragOriginBallX = startSlotX;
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
          this.selectedLift = topLift.dragLift;
          this.targetSelectedLift = topLift.dragLift;
          if (this._selectHoldTimer) clearTimeout(this._selectHoldTimer);
          const holdMs = dockCfg.selectHoldMs !== undefined ? dockCfg.selectHoldMs : 240;
          this._selectHoldTimer = setTimeout(() => {
            this._selectHoldTimer = null;
            this.targetSelectedLift = cfg.restingLift;
            this.ensureLoop();
          }, holdMs);
        }
      } else {
        // Slow in-between drop with no swipe intent: blur & restore original active button
        this.clearButtonFocus();
      }

      if (typeof window !== 'undefined' && window.HeroLogo && typeof window.HeroLogo.setActiveDiamond === 'function') {
        window.HeroLogo.setActiveDiamond(targetSlot, !this.usingTopDock);
      }

      this.targetBallX = centers[targetSlot] !== undefined ? centers[targetSlot] : this.targetBallX;
      this.targetLift = cfg.restingLift;
      this.ensureLoop();
    },

    onPointerCancel(e) {
      if (!this.isTracking) return;
      const pt = this.getPoint(e);
      if (pt && this.activePointerId !== 'mouse' && pt.id !== undefined && pt.id !== this.activePointerId) return;

      const wasDragging = this.isDragging;
      this.isTracking = false;
      this.isDragging = false;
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

    init() {
      this.applyConfig();

      if (!this._bound && typeof document !== 'undefined') {
        this._bound = true;
        // Touch events (non-passive touchmove prevents mobile browser scroll/cancel hijacking)
        document.addEventListener('touchstart', (e) => this.onPointerDown(e), { passive: true });
        document.addEventListener('touchmove', (e) => this.onPointerMove(e), { passive: false });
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
