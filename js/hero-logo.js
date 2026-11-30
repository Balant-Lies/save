// ====================================================
// HERO LOGO & MATHEMATICAL 2 FPS BOIL ENGINE
// Renders the hero logo and computes organic wobbly
// outlines for both the central line AND the 2 circles
// using pure vector mathematics (No SVG filters).
// ====================================================

(function () {
  // Original vector polyline vertices from svg/logo.svg
  const BASE_LINE_POINTS = [
    { x: 117.451, y: 151.176 },
    { x: 111.811, y: 182.306 },
    { x: 76.1218, y: 190.537 },
    { x: 92.5702, y: 219.554 },
    { x: 59.0904, y: 244.66 }
  ];

  // Original path strings for the 2 circular / crescent shapes
  const CIRCLE_PATHS_RAW = [
    "M209.246 192.893L208.053 190.869C199.311 196.233 187.86 199.093 176.934 197.71C166.075 196.336 155.76 190.784 148.985 179.291L146.983 180.519L144.98 181.748C152.568 194.62 164.219 200.877 176.32 202.409C188.353 203.933 200.854 200.798 210.439 194.917L209.246 192.893ZM146.983 180.519L148.985 179.291C135.297 156.067 144.974 128.137 162.221 117.556L161.028 115.533L159.835 113.509C140.425 125.416 129.946 156.24 144.98 181.748L146.983 180.519ZM161.028 115.533L162.221 117.556C171.053 112.138 181.775 108.936 191.896 109.936C201.914 110.927 211.482 116.037 218.275 127.563L220.278 126.334L222.28 125.106C214.712 112.266 203.819 106.354 192.385 105.223C181.052 104.103 169.33 107.683 159.835 113.509L161.028 115.533ZM220.278 126.334L218.275 127.563C225.148 139.224 226.893 152.461 224.73 164.114C222.562 175.799 216.516 185.677 208.053 190.869L209.246 192.893L210.439 194.917C220.304 188.865 226.955 177.647 229.311 164.954C231.672 152.23 229.769 137.81 222.28 125.106L220.278 126.334Z",
    "M142.499 111.029L141.155 109.123L141.051 109.197L140.956 109.282L142.499 111.029ZM112.927 43.3188L113.592 45.5662L113.818 45.4951L114.026 45.3804L112.927 43.3188ZM142.499 111.029L140.956 109.282C103.967 142.468 67.4994 120.288 64.2808 99.6655L61.9664 100.069L59.6519 100.472C63.5648 125.543 104.898 147.895 144.042 112.775L142.499 111.029ZM61.9664 100.069L64.2808 99.6655C62.6317 89.0995 66.4507 78.3042 74.9903 68.7269C83.5428 59.1351 96.7693 50.8598 113.592 45.5662L112.927 43.3188L112.261 41.0713C94.8135 46.5617 80.777 55.2382 71.5255 65.6138C62.2612 76.0039 57.7353 88.1917 59.6519 100.472L61.9664 100.069ZM112.927 43.3188L114.026 45.3804C123.122 40.3666 136.679 36.7429 148.292 37.1477C154.09 37.3499 159.204 38.5496 163.013 40.8935C166.743 43.1884 169.305 46.6201 170.085 51.6185L172.4 51.2153L174.714 50.812C173.711 44.3872 170.31 39.8181 165.507 36.8629C160.784 33.9567 154.796 32.657 148.533 32.4386C136.026 32.0026 121.629 35.8538 111.827 41.2572L112.927 43.3188ZM172.4 51.2153L170.085 51.6185C171.823 62.7532 171.258 72.1874 167.067 81.2158C162.855 90.291 154.848 99.2393 141.155 109.123L142.499 111.029L143.844 112.935C157.885 102.801 166.611 93.2656 171.307 83.15C176.024 72.9876 176.542 62.5237 174.714 50.812L172.4 51.2153Z"
  ];

  // Parse path string into commands once at startup
  function parseSvgPath(d) {
    const tokens = d.match(/[a-df-z]|[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/gi);
    if (!tokens) return [];
    const commands = [];
    let currentCmd = null;
    let currentCoords = [];

    for (let token of tokens) {
      if (/^[a-df-z]$/i.test(token)) {
        if (currentCmd) {
          commands.push({ cmd: currentCmd, coords: currentCoords });
        }
        currentCmd = token;
        currentCoords = [];
      } else {
        currentCoords.push(parseFloat(token));
      }
    }
    if (currentCmd) {
      commands.push({ cmd: currentCmd, coords: currentCoords });
    }
    return commands;
  }

  const PARSED_CIRCLES = CIRCLE_PATHS_RAW.map(d => parseSvgPath(d));

  let boilInterval = null;
  let currentSeed = 0;
  let isPageVisible = true;

  const getProps = () => {
    if (typeof heroLogoProps !== 'undefined') return heroLogoProps;
    if (typeof window !== 'undefined' && window.heroLogoProps) return window.heroLogoProps;
    return {};
  };

  const getWobblyPolyline = (points, freq, amp, segmentLen, seedOffset, forceStraight, pinEndpoints, boilOpts) => {
    if (typeof CardGeometry !== 'undefined' && CardGeometry.generateWobblyPolyline) {
      return CardGeometry.generateWobblyPolyline(points, freq, amp, segmentLen, seedOffset, forceStraight, pinEndpoints, boilOpts);
    }
    if (typeof generateWobblyPolyline === 'function') {
      return generateWobblyPolyline(points, freq, amp, segmentLen, seedOffset, forceStraight, pinEndpoints, boilOpts);
    }
    // Fallback straight path
    let d = `M ${points[0].x},${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x},${points[i].y}`;
    }
    return d;
  };

  // Displace circle paths using 2D harmonic spatial waves + threshold & power controls
  function computeDisplacedCirclePath(parsed, freq, amp, seedOffset, boilOpts = {}) {
    const power = boilOpts.power !== undefined ? boilOpts.power : 1.0;
    const threshold = boilOpts.threshold !== undefined ? boilOpts.threshold : 0.0;
    const snappiness = boilOpts.snappiness !== undefined ? boilOpts.snappiness : 1.0;

    if (amp <= 0 || power <= 0) {
      return parsed.map(c => {
        if (c.cmd.toUpperCase() === 'Z') return 'Z';
        return c.cmd + ' ' + c.coords.map(n => n.toFixed(2)).join(' ');
      }).join(' ');
    }

    return parsed.map(c => {
      if (c.cmd.toUpperCase() === 'Z') return 'Z';
      const newCoords = [];
      for (let i = 0; i < c.coords.length; i += 2) {
        const x = c.coords[i];
        const y = c.coords[i + 1];

        // Smooth continuous 2D multi-octave harmonic spatial noise (golden-ratio harmonics):
        let nx = (Math.sin((x * freq) + seedOffset) + Math.sin((y * freq * 1.618) + seedOffset * 1.31) + Math.sin(((x + y) * freq * 0.7) + seedOffset * 0.77)) / 2.5;
        let ny = (Math.cos((y * freq) + seedOffset * 0.91) + Math.cos((x * freq * 1.618) + seedOffset * 1.43) + Math.cos(((y - x) * freq * 0.7) + seedOffset * 0.83)) / 2.5;

        // Boil Threshold Gate & Snappiness
        if (threshold > 0) {
          let absX = Math.abs(nx);
          absX = absX < threshold ? 0 : (absX - threshold) / (1 - threshold);
          nx = Math.sign(nx) * (snappiness === 1.0 ? absX : Math.pow(absX, snappiness));

          let absY = Math.abs(ny);
          absY = absY < threshold ? 0 : (absY - threshold) / (1 - threshold);
          ny = Math.sign(ny) * (snappiness === 1.0 ? absY : Math.pow(absY, snappiness));
        } else if (snappiness !== 1.0) {
          nx = Math.sign(nx) * Math.pow(Math.abs(nx), snappiness);
          ny = Math.sign(ny) * Math.pow(Math.abs(ny), snappiness);
        }

        const ampMod = 0.6 + 0.4 * Math.sin(seedOffset * freq * 0.3 + (x + y) * 0.05);

        const dx = nx * amp * power * ampMod;
        const dy = ny * amp * power * ampMod;

        newCoords.push((x + dx).toFixed(2), (y + dy).toFixed(2));
      }
      return c.cmd + ' ' + newCoords.join(' ');
    }).join(' ');
  }

  // ----------------------------------------------------
  // FLAPSHAPE.SVG 24-POINT MORPH TOPOLOGY & GEOMETRY (CENTERED AT 0, 0)
  // Balanced: 6 facets on flap (4 pts each) = 24 points total
  //           4 sides on diamond (6 pts each) = 24 points total
  // ----------------------------------------------------
  const RAW_FLAP_CORNERS = [
    { x: 175.5, y: 0 },            // Top Peak (dead center)
    { x: 273.389, y: 48.9446 },    // Upper-Right Shoulder (symmetric)
    { x: 351, y: 86.7601 },        // Right Wing
    { x: 175.5, y: 156.314 },      // Bottom Peak (dead center)
    { x: 0, y: 86.7601 },          // Left Wing
    { x: 77.611, y: 48.9446 }      // Upper-Left Shoulder (symmetric)
  ];

  const SHAPE_CX = 175.5;
  const SHAPE_CY = 78.157;

  // Centered target shape coordinates: (0, 0) is the dead center!
  const CENTERED_FLAP_CORNERS = RAW_FLAP_CORNERS.map(p => ({
    x: Number((p.x - SHAPE_CX).toFixed(3)),
    y: Number((p.y - SHAPE_CY).toFixed(3))
  }));

  function interpolateSide(p1, p2, count) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const t = i / count;
      pts.push({
        x: Number((p1.x + (p2.x - p1.x) * t).toFixed(3)),
        y: Number((p1.y + (p2.y - p1.y) * t).toFixed(3))
      });
    }
    return pts;
  }

  // 6 sides * 4 points = 24 points for Flap (starts at Top, goes clockwise)
  const TARGET_FLAP_POINTS = [];
  for (let i = 0; i < 6; i++) {
    const next = (i + 1) % 6;
    TARGET_FLAP_POINTS.push(...interpolateSide(CENTERED_FLAP_CORNERS[i], CENTERED_FLAP_CORNERS[next], 4));
  }

  // 4 sides * 6 points = 24 points for Diamond (starts at Top, goes clockwise)
  const DIAMOND_CORNERS = [
    { x: 0, y: -78.157 },
    { x: 175.5, y: 0 },
    { x: 0, y: 78.157 },
    { x: -175.5, y: 0 }
  ];

  const DIAMOND_RESTING_POINTS = [];
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    DIAMOND_RESTING_POINTS.push(...interpolateSide(DIAMOND_CORNERS[i], DIAMOND_CORNERS[next], 6));
  }

  function getMorphD(fromPts, toPts, t) {
    let d = '';
    for (let i = 0; i < fromPts.length; i++) {
      const x = fromPts[i].x + (toPts[i].x - fromPts[i].x) * t;
      const y = fromPts[i].y + (toPts[i].y - fromPts[i].y) * t;
      d += (i === 0 ? 'M ' : ' L ') + x.toFixed(2) + ' ' + y.toFixed(2);
    }
    return d + ' Z';
  }

  function getNormalizedMorphD(fromPts, toPts, t) {
    let d = '';
    for (let i = 0; i < fromPts.length; i++) {
      const x = fromPts[i].x + (toPts[i].x - fromPts[i].x) * t;
      const y = fromPts[i].y + (toPts[i].y - fromPts[i].y) * t;
      const u = (x + 175.5) / 351;
      const v = (y + 78.2) / 156.4;
      d += (i === 0 ? 'M ' : ' L ') + u.toFixed(4) + ' ' + v.toFixed(4);
    }
    return d + ' Z';
  }

  const HeroLogo = {
    activeDiamondIndex: 1,
    diamondStates: [],

    // Smoothly activate a diamond tab (grows symmetrically from center + custom slot spacing)
    setActiveDiamond(index, animate = true) {
      const cfg = getProps();
      const diamondProps = cfg.diamondProps || {};
      const wrap = document.getElementById('heroDiamondsWrap');
      if (!wrap) return;

      const items = wrap.querySelectorAll ? wrap.querySelectorAll('.hero-diamond') : [];
      if (!items || items.length === 0) return;

      const prevActiveIndex = this.activeDiamondIndex;
      if (index === prevActiveIndex && animate) {
        return; // Already active, no action needed
      }
      this.activeDiamondIndex = index;
      const flapCfg = diamondProps.flapProps || {};
      const flapScale = flapCfg.scale !== undefined ? flapCfg.scale : (diamondProps.scale !== undefined ? diamondProps.scale : 1.0);
      const activeWidth = (flapCfg.activeWidth !== undefined ? flapCfg.activeWidth : (diamondProps.activeWidth !== undefined ? diamondProps.activeWidth : 180)) * flapScale;
      const activeHeight = (flapCfg.activeHeight !== undefined ? flapCfg.activeHeight : (diamondProps.activeHeight !== undefined ? diamondProps.activeHeight : 98)) * flapScale;
      const flapActiveY = flapCfg.activeY !== undefined ? flapCfg.activeY : 0;
      const flapInactiveY = flapCfg.inactiveY !== undefined ? flapCfg.inactiveY : 30;
      const flapDuration = flapCfg.duration !== undefined ? flapCfg.duration : (diamondProps.transitionDuration !== undefined ? diamondProps.transitionDuration : 0.5);
      const flapEase = flapCfg.ease || 'power3.out';

      const diamondCfg = diamondProps.diamondIndicator || {};
      const dropDistance = diamondCfg.dropDistance !== undefined ? diamondCfg.dropDistance : 40;
      const liftDistance = diamondCfg.liftDistance !== undefined ? diamondCfg.liftDistance : 15;
      const focusScale = diamondCfg.focusScale !== undefined ? diamondCfg.focusScale : 0.5;
      const shrinkScale = diamondCfg.shrinkScale !== undefined ? diamondCfg.shrinkScale : 0.5;

      const activeFill = diamondCfg.activeFill || '#000000';
      const activeStroke = diamondCfg.activeStroke || '#ffffffff';

      // Decoupled Motion (Y) & Scale Curves & Durations:
      // 1. Activation Phase 1: Lift UP & Focus (Unclipped)
      const liftMotionDuration = diamondCfg.liftMotionDuration !== undefined ? diamondCfg.liftMotionDuration : (diamondCfg.focusDuration !== undefined ? diamondCfg.focusDuration : 0.14);
      const liftMotionEase = diamondCfg.liftMotionEase || 'power3.out';
      const liftScaleDuration = diamondCfg.liftScaleDuration !== undefined ? diamondCfg.liftScaleDuration : liftMotionDuration;
      const liftScaleEase = diamondCfg.liftScaleEase || 'power3.out';

      // 2. Activation Phase 2: Plunge DOWN into Clip (Clipped once plunge starts)
      const dropMotionDuration = diamondCfg.dropMotionDuration !== undefined ? diamondCfg.dropMotionDuration : (diamondCfg.duration !== undefined ? diamondCfg.duration : 0.38);
      const dropMotionEase = diamondCfg.dropMotionEase || diamondCfg.ease || 'power2.in';
      const dropScaleDuration = diamondCfg.dropScaleDuration !== undefined ? diamondCfg.dropScaleDuration : dropMotionDuration;
      const dropScaleEase = diamondCfg.dropScaleEase || 'power2.in';

      // 3. Deactivation Phase 1: Emerge UP from Clip (Clipped until peak is reached)
      const riseMotionDuration = diamondCfg.riseMotionDuration !== undefined ? diamondCfg.riseMotionDuration : 0.32;
      const riseMotionEase = diamondCfg.riseMotionEase || 'power2.out';
      const riseScaleDuration = diamondCfg.riseScaleDuration !== undefined ? diamondCfg.riseScaleDuration : 0.32;
      const riseScaleEase = diamondCfg.riseScaleEase || 'power2.out';

      // 4. Deactivation Phase 2: Settle DOWN to Normal Position (Unclipped over the clip line)
      const settleMotionDuration = diamondCfg.settleMotionDuration !== undefined ? diamondCfg.settleMotionDuration : 0.18;
      const settleMotionEase = diamondCfg.settleMotionEase || 'power3.out';
      const settleScaleDuration = diamondCfg.settleScaleDuration !== undefined ? diamondCfg.settleScaleDuration : 0.18;
      const settleScaleEase = diamondCfg.settleScaleEase || 'power3.out';

      const restingFill = diamondProps.fill || (diamondProps.colors && diamondProps.colors.fill) || '#ffffff';
      const restingInnerStroke = diamondProps.innerStrokeColor || (diamondProps.colors && diamondProps.colors.innerStroke) || '#000000';
      const restingOuterStroke = diamondProps.outerStrokeColor || (diamondProps.colors && diamondProps.colors.outerStroke) || '#ffffff';

      const clipLineCfg = diamondProps.clipLine || {};
      const clipOffset = clipLineCfg.offset !== undefined ? clipLineCfg.offset : 0;
      const activeClipPath = `polygon(-500px -500px, 500px -500px, 500px ${clipOffset}px, -500px ${clipOffset}px)`;

      const restingSize = diamondProps.size !== undefined ? diamondProps.size : 16;
      const showContent = diamondProps.showActiveContent !== false;
      const pushDistance = diamondProps.siblingPushDistance !== undefined ? diamondProps.siblingPushDistance : 0;

      const defaultSlots = [
        { x: -160, y: 0 },
        { x: 0, y: 0 },
        { x: 160, y: 0 }
      ];
      const slots = diamondProps.slots || defaultSlots;

      // Responsive scaling multiplier for smaller screens
      const rect = document.getElementById('heroRect');
      let responsiveMultiplier = 1.0;
      if (rect) {
        const rectWidth = rect.getBoundingClientRect ? (rect.getBoundingClientRect().width || rect.offsetWidth) : rect.offsetWidth;
        if (rectWidth && rectWidth < 632) {
          responsiveMultiplier = Math.max(0.48, rectWidth / 632);
        }
      }

      // Mobile controls & per-state scale overrides (Option B):
      const mobileCfg = diamondProps.mobile || {};
      const isMobile = responsiveMultiplier < 1.0 || (typeof window !== 'undefined' && window.innerWidth <= 632);
      const hasMobileSlots = isMobile && Array.isArray(mobileCfg.slots) && mobileCfg.slots.length > 0;
      const activeSlots = hasMobileSlots ? mobileCfg.slots : slots;
      const slotMultiplier = hasMobileSlots ? 1.0 : responsiveMultiplier;
      const buttonScale = isMobile ? (mobileCfg.scale !== undefined ? mobileCfg.scale : (diamondProps.mobileScaleMultiplier !== undefined ? diamondProps.mobileScaleMultiplier : 0.85)) : 1.0;

      // Per-state overrides on mobile:
      const effectiveRestingSize = (isMobile && mobileCfg.diamondSize !== undefined) ? mobileCfg.diamondSize : restingSize;
      const effectiveFlapScale = (isMobile && mobileCfg.flapScale !== undefined) ? (flapScale * mobileCfg.flapScale) : flapScale;
      const effectiveFocusScale = (isMobile && mobileCfg.focusScale !== undefined) ? mobileCfg.focusScale : focusScale;
      const effectiveShrinkScale = (isMobile && mobileCfg.shrinkScale !== undefined) ? mobileCfg.shrinkScale : shrinkScale;

      const activeWidthFinal = (flapCfg.activeWidth !== undefined ? flapCfg.activeWidth : (diamondProps.activeWidth !== undefined ? diamondProps.activeWidth : 180)) * effectiveFlapScale;
      const activeHeightFinal = (flapCfg.activeHeight !== undefined ? flapCfg.activeHeight : (diamondProps.activeHeight !== undefined ? diamondProps.activeHeight : 98)) * effectiveFlapScale;

      // Label controls:
      const labelCfg = diamondProps.labelProps || {};
      const restingLabelY = labelCfg.restingY !== undefined ? labelCfg.restingY : 26;
      const focusLabelY = labelCfg.focusY !== undefined ? labelCfg.focusY : 14;
      const activeLabelY = labelCfg.activeY !== undefined ? labelCfg.activeY : -25;
      const labelLiftDuration = labelCfg.liftDuration !== undefined ? labelCfg.liftDuration : liftMotionDuration;
      const labelLiftEase = labelCfg.liftEase || liftMotionEase;
      const labelDropDuration = labelCfg.dropDuration !== undefined ? labelCfg.dropDuration : dropMotionDuration;
      const labelDropEase = labelCfg.dropEase || dropMotionEase;
      const labelRiseDuration = labelCfg.riseDuration !== undefined ? labelCfg.riseDuration : riseMotionDuration;
      const labelRiseEase = labelCfg.riseEase || riseMotionEase;
      const labelSettleDuration = labelCfg.settleDuration !== undefined ? labelCfg.settleDuration : settleMotionDuration;
      const labelSettleEase = labelCfg.settleEase || settleMotionEase;

      items.forEach((item, i) => {
        const isActive = (i === index);
        const wasActive = (i === prevActiveIndex);
        if (item.classList) item.classList.toggle('is-active', isActive);
        item.style.transform = `translate(-50%, 50%) scale(${buttonScale})`;

        const slot = activeSlots[i] || { x: (i - 1) * 160, y: 0 };
        let effectiveX = slot.x;

        // Dynamic Sibling Push (if enabled):
        if (pushDistance > 0) {
          if (index === 1) {
            if (i === 0) effectiveX -= pushDistance;
            if (i === 2) effectiveX += pushDistance;
          } else if (index === 0) {
            if (i === 1) effectiveX += pushDistance * 0.7;
            if (i === 2) effectiveX += pushDistance * 1.2;
          } else if (index === 2) {
            if (i === 1) effectiveX -= pushDistance * 0.7;
            if (i === 0) effectiveX -= pushDistance * 1.2;
          }
        }

        const scaledX = Math.round(effectiveX * slotMultiplier);
        const slotY = slot.y || 0;

        const flapRespScale = Math.max(0.8, responsiveMultiplier);
        const flapMobileRatio = flapScale > 0 ? (effectiveFlapScale / flapScale) : 1.0;
        const contentFlapRatio = flapRespScale * flapMobileRatio;

        const targetW = isActive ? Math.round(activeWidthFinal * flapRespScale) : effectiveRestingSize;
        const targetH = isActive ? Math.round(activeHeightFinal * flapRespScale) : effectiveRestingSize;
        const targetT = isActive ? 1.0 : 0.0;
        const targetFlapY = isActive ? flapActiveY : flapInactiveY;
        const targetNormalY = isActive ? dropDistance : 0;
        const targetNormalScale = isActive ? effectiveShrinkScale : 1.0;
        const targetInnerFill = isActive ? activeFill : restingFill;
        const targetInnerStroke = isActive ? activeFill : restingInnerStroke;
        const targetOuterStroke = isActive ? activeStroke : restingOuterStroke;

        const flap = item.querySelector ? item.querySelector('.hero-diamond-flap') : null;
        const morphPath = item.querySelector ? item.querySelector('.hero-diamond-morph-path') : null;
        const flapClipPath = item.querySelector ? item.querySelector('.hero-diamond-clip-path') : null;
        const normalDiamond = item.querySelector ? item.querySelector('.hero-diamond-normal') : null;
        const clipper = item.querySelector ? item.querySelector('.hero-diamond-clipper') : null;
        const contentGroup = item.querySelector ? item.querySelector('.hero-diamond-content') : null;
        const contentClipper = item.querySelector ? item.querySelector('.hero-diamond-content-clipper') : null;
        const labelEl = item.querySelector ? item.querySelector('.hero-diamond-label') : null;
        const labelClipper = item.querySelector ? item.querySelector('.hero-diamond-label-clipper') : null;
        if (labelClipper) labelClipper.style.top = `calc(50% + ${clipOffset}px)`;

        // Keep active flap font size & offset 1:1 proportional to the white flap on mobile
        const activeContentCfg = diamondProps.activeContentProps || {};
        if (contentGroup) {
          const baseFontSize = activeContentCfg.fontSize !== undefined ? activeContentCfg.fontSize : 16;
          contentGroup.style.fontSize = `${Number((baseFontSize * contentFlapRatio).toFixed(2))}px`;
        }
        if (contentClipper) {
          const cx = (activeContentCfg.xOffset !== undefined ? activeContentCfg.xOffset : 0) * contentFlapRatio;
          const cy = (activeContentCfg.yOffset !== undefined ? activeContentCfg.yOffset : 6) * contentFlapRatio;
          if (typeof gsap !== 'undefined') {
            gsap.set(contentClipper, { x: cx, y: cy, xPercent: -50, yPercent: -50 });
          } else {
            contentClipper.style.transform = `translate(-50%, -50%) translate(${cx}px, ${cy}px)`;
          }
        }

        if (!this.diamondStates[i]) {
          this.diamondStates[i] = { t: targetT };
        }
        const state = this.diamondStates[i];

        // Dynamic clipper management: unclipped (none) when inactive or focused; activeClipPath when plunging/rising below edge
        if (clipper && !animate) {
          clipper.style.clipPath = isActive ? activeClipPath : 'none';
        }
        if (labelEl && !animate) {
          const targetLabelY = isActive ? activeLabelY : restingLabelY;
          if (typeof gsap !== 'undefined') {
            gsap.set(labelEl, { x: 0, xPercent: -50, y: targetLabelY });
          } else {
            labelEl.style.transform = `translate(-50%, ${targetLabelY}px)`;
          }
        }
        if (normalDiamond) {
          const halfSize = Math.round(effectiveRestingSize / 2);
          normalDiamond.style.width = `${effectiveRestingSize}px`;
          normalDiamond.style.height = `${effectiveRestingSize}px`;
          normalDiamond.style.marginLeft = `${-halfSize}px`;
          normalDiamond.style.marginTop = `${-halfSize}px`;
        }

        if (animate && typeof gsap !== 'undefined') {
          // 1. Move slot along bottom edge
          gsap.to(item, {
            left: `calc(50% + ${scaledX}px)`,
            bottom: `${-slotY}px`,
            duration: flapDuration,
            ease: flapEase
          });

          // 2. DIAMOND FLAP (Behind Shape): morphs, scales, and rises UP from inactiveY to activeY (NO fading, solid opacity 1)
          if (flap) {
            flap.style.opacity = '1';
            gsap.to(flap, {
              width: targetW,
              height: targetH,
              y: targetFlapY,
              xPercent: -50,
              yPercent: -50,
              duration: flapDuration,
              ease: flapEase
            });
          }
          if (morphPath) {
            gsap.to(state, {
              t: targetT,
              duration: flapDuration,
              ease: flapEase,
              onUpdate: () => {
                morphPath.setAttribute('d', getMorphD(DIAMOND_RESTING_POINTS, TARGET_FLAP_POINTS, state.t));
                if (flapClipPath) {
                  flapClipPath.setAttribute('d', getNormalizedMorphD(DIAMOND_RESTING_POINTS, TARGET_FLAP_POINTS, state.t));
                }
              }
            });
          }

          // 3. THE DIAMOND (Above Shape):
          // Activation: Unclipped lift UP (cubic ease out), then clips and plunges DOWN.
          // Deactivation: Rises UP from clip (shrunk, white fill), then unclips at peak and settles DOWN over the line.
          if (item._tl) {
            item._tl.kill();
            item._tl = null;
          }
          if (normalDiamond) {
            const innerPoly = normalDiamond.querySelector ? normalDiamond.querySelector('.hero-diamond-inner') : null;
            const outerPoly = normalDiamond.querySelector ? normalDiamond.querySelector('.hero-diamond-outer') : null;

            if (isActive) {
              // Ensure black fill & active outline
              if (innerPoly) {
                innerPoly.style.fill = activeFill;
                innerPoly.style.stroke = activeFill;
              }
              if (outerPoly) {
                outerPoly.style.stroke = activeStroke;
              }

              if (item._isFocused) {
                // User already held mouse/touch down (focused at peak, unclipped).
                // On release, turn clipping on and plunge straight DOWN!
                item._isFocused = false;
                if (clipper) clipper.style.clipPath = activeClipPath;

                gsap.to(normalDiamond, {
                  y: dropDistance,
                  duration: dropMotionDuration,
                  ease: dropMotionEase,
                  overwrite: 'auto'
                });
                gsap.to(normalDiamond, {
                  scale: effectiveShrinkScale,
                  duration: dropScaleDuration,
                  ease: dropScaleEase,
                  overwrite: 'auto'
                });
                if (labelEl) {
                  gsap.to(labelEl, {
                    y: activeLabelY,
                    duration: labelDropDuration,
                    ease: labelDropEase,
                    overwrite: 'auto'
                  });
                }
              } else {
                // Instant click / tap / programmatic: Unified, continuous choreography!
                // 1. Ensure unclipped during focus lift
                if (clipper) clipper.style.clipPath = 'none';

                const diamondFocusDuration = Math.max(liftMotionDuration, liftScaleDuration);
                const tl = gsap.timeline();
                item._tl = tl;

                // Phase 1 (Focus Lift) - Y, Scale, and Label run independently starting at 0:
                tl.to(normalDiamond, {
                  y: -liftDistance,
                  duration: liftMotionDuration,
                  ease: liftMotionEase
                }, 0)
                .to(normalDiamond, {
                  scale: effectiveFocusScale,
                  duration: liftScaleDuration,
                  ease: liftScaleEase
                }, 0);

                if (labelEl) {
                  tl.to(labelEl, {
                    y: focusLabelY,
                    duration: labelLiftDuration,
                    ease: labelLiftEase
                  }, 0)
                  .to(labelEl, {
                    y: activeLabelY,
                    duration: labelDropDuration,
                    ease: labelDropEase
                  }, labelLiftDuration);
                }

                tl.call(() => {
                  // Only once focused state finishes, activate clipping for the downward plunge:
                  if (clipper) clipper.style.clipPath = activeClipPath;
                }, null, diamondFocusDuration)
                // Phase 2 (Downward Plunge) - Starts cleanly once focus is reached:
                .to(normalDiamond, {
                  y: dropDistance,
                  duration: dropMotionDuration,
                  ease: dropMotionEase
                }, diamondFocusDuration)
                .to(normalDiamond, {
                  scale: effectiveShrinkScale,
                  duration: dropScaleDuration,
                  ease: dropScaleEase
                }, diamondFocusDuration);
              }
            } else if (wasActive) {
              // DEACTIVATION (Active -> Inactive):
              // Symmetrical return: ONLY the previously active diamond rises UP from clip (shrunk, white fill), unclips at peak, settles DOWN over clip line.
              item._isFocused = false;

              // 1. Immediately white fill & outlines (no reverse color tweens)
              if (innerPoly) {
                innerPoly.style.fill = restingFill;
                innerPoly.style.stroke = restingInnerStroke;
              }
              if (outerPoly) {
                outerPoly.style.stroke = restingOuterStroke;
              }

              // 2. Active clipping while emerging from below the line:
              if (clipper) clipper.style.clipPath = activeClipPath;

              const diamondRiseDuration = Math.max(riseMotionDuration, riseScaleDuration);
              const tl = gsap.timeline();
              item._tl = tl;

              // Phase 1 (Emerge UP from clip) - Y and Scale run independently starting at 0:
              tl.to(normalDiamond, {
                y: -liftDistance,
                duration: riseMotionDuration,
                ease: riseMotionEase
              }, 0)
              .to(normalDiamond, {
                scale: effectiveFocusScale,
                duration: riseScaleDuration,
                ease: riseScaleEase
              }, 0);

              // Phase 2 (Settle DOWN over clip line to resting position) - runs immediately when diamond reaches peak (ZERO FREEZING!):
              tl.call(() => {
                // Emerged above the clip line at peak: remove clipping so it settles unclipped!
                if (clipper) clipper.style.clipPath = 'none';
              }, null, diamondRiseDuration)
              .to(normalDiamond, {
                y: 0,
                duration: settleMotionDuration,
                ease: settleMotionEase
              }, diamondRiseDuration)
              .to(normalDiamond, {
                scale: 1.0,
                duration: settleScaleDuration,
                ease: settleScaleEase
              }, diamondRiseDuration);

              // Label emerges from behind the hero rectangle independently:
              if (labelEl) {
                tl.to(labelEl, {
                  y: focusLabelY,
                  duration: labelRiseDuration,
                  ease: labelRiseEase
                }, 0)
                .to(labelEl, {
                  y: restingLabelY,
                  duration: labelSettleDuration,
                  ease: labelSettleEase
                }, labelRiseDuration);
              }
            } else {
              // Unaffected diamond: already inactive and resting! Do NOT animate or jump!
              item._isFocused = false;
              if (clipper) clipper.style.clipPath = 'none';
              if (innerPoly) {
                innerPoly.style.fill = restingFill;
                innerPoly.style.stroke = restingInnerStroke;
              }
              if (outerPoly) {
                outerPoly.style.stroke = restingOuterStroke;
              }
              if (typeof gsap !== 'undefined') {
                gsap.to(normalDiamond, {
                  y: 0,
                  scale: 1.0,
                  duration: 0.1,
                  overwrite: 'auto'
                });
              } else {
                normalDiamond.style.transform = 'translateY(0px) scale(1)';
              }
              if (labelEl) {
                if (typeof gsap !== 'undefined') {
                  gsap.to(labelEl, {
                    y: restingLabelY,
                    duration: 0.1,
                    overwrite: 'auto'
                  });
                } else {
                  labelEl.style.transform = `translate(-50%, ${restingLabelY}px)`;
                }
              }
            }
          }

          // 4. Content (slides down from the black hero into the white diamond flap, zero opacity fading)
          if (contentGroup) {
            if (!showContent) {
              contentGroup.style.display = 'none';
            } else {
              const activeContentCfg = diamondProps.activeContentProps || {};
              const revealDuration = activeContentCfg.revealDuration !== undefined ? activeContentCfg.revealDuration : 0.32;
              const revealDelay = activeContentCfg.revealDelay !== undefined ? activeContentCfg.revealDelay : 0.12;
              const revealEase = activeContentCfg.revealEase || 'power3.out';
              const startY = activeContentCfg.startY !== undefined ? activeContentCfg.startY : -65;
              const targetY = isActive ? 0 : startY;
              contentGroup.style.display = '';
              contentGroup.style.opacity = '1';
              gsap.to(contentGroup, {
                y: targetY,
                yPercent: 0,
                duration: isActive ? revealDuration : Math.min(0.2, revealDuration),
                delay: isActive ? revealDelay : 0,
                ease: revealEase,
                overwrite: 'auto'
              });
            }
          }
        } else {
          // Instant set without animation (initial load)
          state.t = targetT;
          item.style.left = `calc(50% + ${scaledX}px)`;
          item.style.bottom = `${-slotY}px`;
          if (flap) {
            flap.style.width = `${targetW}px`;
            flap.style.height = `${targetH}px`;
            flap.style.opacity = '1';
            if (typeof gsap !== 'undefined') {
              gsap.set(flap, { xPercent: -50, yPercent: -50, y: targetFlapY, opacity: 1 });
            } else {
              flap.style.transform = `translate(-50%, -50%) translateY(${targetFlapY}px)`;
            }
          }
          if (morphPath) {
            morphPath.setAttribute('d', getMorphD(DIAMOND_RESTING_POINTS, TARGET_FLAP_POINTS, targetT));
          }
          if (flapClipPath) {
            flapClipPath.setAttribute('d', getNormalizedMorphD(DIAMOND_RESTING_POINTS, TARGET_FLAP_POINTS, targetT));
          }
          if (clipper) {
            clipper.style.clipPath = isActive ? activeClipPath : 'none';
          }
          if (normalDiamond) {
            const innerPoly = normalDiamond.querySelector ? normalDiamond.querySelector('.hero-diamond-inner') : null;
            const outerPoly = normalDiamond.querySelector ? normalDiamond.querySelector('.hero-diamond-outer') : null;

            if (typeof gsap !== 'undefined') {
              gsap.set(normalDiamond, { y: targetNormalY, scale: targetNormalScale });
            } else {
              normalDiamond.style.transform = `translateY(${targetNormalY}px) scale(${targetNormalScale})`;
            }
            if (innerPoly) {
              innerPoly.style.fill = targetInnerFill;
              innerPoly.style.stroke = targetInnerStroke;
            }
            if (outerPoly) {
              outerPoly.style.stroke = targetOuterStroke;
            }
          }
          if (labelEl) {
            const targetLabelY = isActive ? activeLabelY : restingLabelY;
            if (typeof gsap !== 'undefined') {
              gsap.set(labelEl, { x: 0, xPercent: -50, y: targetLabelY });
            } else {
              labelEl.style.transform = `translate(-50%, ${targetLabelY}px)`;
            }
          }
          if (contentGroup) {
            if (!showContent) {
              contentGroup.style.display = 'none';
            } else {
              const activeContentCfg = diamondProps.activeContentProps || {};
              const startY = activeContentCfg.startY !== undefined ? activeContentCfg.startY : -65;
              const targetY = isActive ? 0 : startY;
              contentGroup.style.display = '';
              contentGroup.style.opacity = '1';
              if (typeof gsap !== 'undefined') {
                gsap.set(contentGroup, { y: targetY, yPercent: 0, opacity: 1 });
              } else {
                contentGroup.style.transform = `translateY(${targetY}px)`;
              }
            }
          }
        }
      });
    },
    // 1. Render the wobbly base line
    renderLine(seed) {
      const line = document.getElementById('heroLogoLine');
      if (!line) return;

      const cfg = getProps();
      const lineProps = cfg.baseLineProps || {};
      const boil = cfg.boil || {};

      const isWobble = lineProps.wobble !== false;
      const freq = lineProps.freq !== undefined ? lineProps.freq : 0.15;
      const amp = isWobble ? (lineProps.amp !== undefined ? lineProps.amp : 1.8) : 0;
      const smoothness = lineProps.smoothness !== undefined ? lineProps.smoothness : 4;
      const pinEndpoints = Boolean(lineProps.pinEndpoints);

      const boilOpts = {
        power: boil.power !== undefined ? boil.power : 1.0,
        threshold: boil.threshold !== undefined ? boil.threshold : 0.0,
        snappiness: boil.snappiness !== undefined ? boil.snappiness : 1.0
      };

      const d = getWobblyPolyline(BASE_LINE_POINTS, freq, amp, smoothness, seed, !isWobble, pinEndpoints, boilOpts);
      line.setAttribute('d', d);
    },

    // 2. Render the 2 wobbly circle / crescent shapes
    renderCircles(seed) {
      const el1 = document.getElementById('heroLogoCircle1');
      const el2 = document.getElementById('heroLogoCircle2');

      const cfg = getProps();
      const circleProps = cfg.circleProps || {};
      const boil = cfg.boil || {};

      const isWobble = circleProps.wobble !== false;
      const freq = circleProps.freq !== undefined ? circleProps.freq : 0.08;
      const amp = isWobble ? (circleProps.amp !== undefined ? circleProps.amp : 1.5) : 0;

      const boilOpts = {
        power: boil.power !== undefined ? boil.power : 1.0,
        threshold: boil.threshold !== undefined ? boil.threshold : 0.0,
        snappiness: boil.snappiness !== undefined ? boil.snappiness : 1.0
      };

      if (el1 && PARSED_CIRCLES[0]) {
        const d1 = computeDisplacedCirclePath(PARSED_CIRCLES[0], freq, amp, seed, boilOpts);
        el1.setAttribute('d', d1);
      }
      if (el2 && PARSED_CIRCLES[1]) {
        const d2 = computeDisplacedCirclePath(PARSED_CIRCLES[1], freq, amp, seed + 7.3, boilOpts);
        el2.setAttribute('d', d2);
      }
    },

    // Render all elements (line + 2 circles) based on target setting
    renderAll(seed) {
      const cfg = getProps();
      const boil = cfg.boil || {};
      const target = boil.target || 'all';

      // Line boil
      if (target === 'all' || target === 'line') {
        this.renderLine(seed);
      } else {
        this.renderLine(0); // static line
      }

      // Circles boil
      if (target === 'all' || target === 'circles') {
        this.renderCircles(seed);
      } else {
        this.renderCircles(0); // static circles
      }
    },

    // Dynamically calculate and apply responsive scale to the hero group
    updateScale() {
      const cfg = getProps();
      const heroGroup = document.getElementById('heroGroup');
      const wrap = document.getElementById('heroLogoWrap');
      const rect = document.getElementById('heroRect');

      const targetEl = heroGroup || wrap;
      if (!targetEl) return;

      const resp = cfg.responsiveScale || {};
      let responsiveMultiplier = 1.0;

      if (resp.enabled !== false && rect) {
        const rectWidth = rect.getBoundingClientRect ? (rect.getBoundingClientRect().width || rect.offsetWidth) : rect.offsetWidth;
        const baseWidth = resp.baseWidth || 632;
        if (rectWidth && baseWidth) {
          const ratio = rectWidth / baseWidth;
          const minScale = resp.minScale !== undefined ? resp.minScale : 0.45;
          const maxScale = resp.maxScale !== undefined ? resp.maxScale : 1.0;
          responsiveMultiplier = Math.max(minScale, Math.min(maxScale, ratio));
        }
      }

      const userScale = cfg.scale !== undefined ? cfg.scale : 1.0;
      const effectiveScale = userScale * responsiveMultiplier;
      const baseHeight = cfg.height !== undefined ? cfg.height : 96;
      const svg = document.getElementById('heroLogoSvg');
      const x = cfg.x !== undefined ? cfg.x : 0;
      const y = cfg.y !== undefined ? cfg.y : 0;
      const rotation = cfg.rotation !== undefined ? cfg.rotation : 0;
      const opacity = cfg.opacity !== undefined ? cfg.opacity : 1.0;

      // Decouple logo scale from #heroTextWrap so text stays at native font size on mobile & desktop
      if (svg && typeof baseHeight === 'number') {
        svg.style.height = `${Math.round(baseHeight * effectiveScale)}px`;
      }
      if (heroGroup) {
        heroGroup.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg)`;
        heroGroup.style.opacity = opacity;
      } else if (wrap) {
        wrap.style.transform = `translate(${x}px, ${y}px) rotate(${rotation}deg)`;
        wrap.style.opacity = opacity;
      }

      // Update diamond responsive slot positions
      this.setActiveDiamond(this.activeDiamondIndex !== undefined ? this.activeDiamondIndex : 1, false);
    },

    // Apply dimensions, transforms, line stroke properties, and colors
    applyConfig() {
      const cfg = getProps();
      const svg = document.getElementById('heroLogoSvg');
      const line = document.getElementById('heroLogoLine');
      const fills = document.querySelectorAll('.hero-logo-fill');

      if (!svg) return;

      // 0. Hero Section Height Controls (PC & Mobile)
      const rootStyle = (typeof document !== 'undefined' && document.documentElement && document.documentElement.style) ? document.documentElement.style : null;
      if (rootStyle) {
        if (cfg.sectionHeight !== undefined) {
          rootStyle.setProperty('--hero-height', typeof cfg.sectionHeight === 'number' ? `${cfg.sectionHeight}px` : cfg.sectionHeight);
        }
        if (cfg.sectionHeightMobile !== undefined) {
          rootStyle.setProperty('--hero-height-mobile', typeof cfg.sectionHeightMobile === 'number' ? `${cfg.sectionHeightMobile}px` : cfg.sectionHeightMobile);
        }
      }

      // 1. Dimensions & Sizing
      const height = cfg.height !== undefined ? cfg.height : 96;
      if (height) svg.style.height = typeof height === 'number' ? `${height}px` : height;

      // 2. Position & Responsive Transform (Applied to Hero Group)
      this.updateScale();

      // 3. Text Box Below Icon
      const textWrap = document.getElementById('heroTextWrap');
      const textEl = document.getElementById('heroText');
      const textProps = cfg.textProps || {};

      if (textWrap && textEl) {
        if (textProps.enabled === false) {
          textWrap.style.display = 'none';
        } else {
          textWrap.style.display = 'flex';
          textWrap.style.marginTop = `${textProps.gap !== undefined ? textProps.gap : 12}px`;

          textEl.textContent = textProps.text || '';
          textEl.style.fontSize = `${textProps.fontSize !== undefined ? textProps.fontSize : 11}px`;
          textEl.style.color = textProps.color || '#ffffff';
          textEl.style.letterSpacing = textProps.letterSpacing || '0.08em';
          textEl.style.textTransform = textProps.textTransform || 'uppercase';
          textEl.style.opacity = textProps.opacity !== undefined ? textProps.opacity : 0.85;
        }
      }

      // 4. Body Fills (The 2 Circles)
      const circleProps = cfg.circleProps || {};
      const fillColor = circleProps.fill || (cfg.colors && cfg.colors.fill) || '#ffffff';
      fills.forEach(fillEl => {
        fillEl.setAttribute('fill', fillColor);
        if (circleProps.opacity !== undefined) {
          fillEl.style.opacity = circleProps.opacity;
        }
      });

      // 5. Base Line Stroke Properties
      const lineProps = cfg.baseLineProps || {};
      if (line) {
        const strokeColor = lineProps.strokeColor || (cfg.colors && cfg.colors.stroke) || '#ffffff';
        line.setAttribute('stroke', strokeColor);
        line.setAttribute('stroke-width', lineProps.strokeWidth !== undefined ? lineProps.strokeWidth : 4.7);
        line.setAttribute('stroke-linecap', lineProps.strokeLinecap || 'round');
        line.setAttribute('stroke-linejoin', lineProps.strokeLinejoin || 'round');
        if (lineProps.opacity !== undefined) {
          line.style.opacity = lineProps.opacity;
        }
      }

      // 6. Bottom Edge Diamonds & Interactive Page Tabs
      const diamondsWrap = document.getElementById('heroDiamondsWrap');
      const diamondProps = cfg.diamondProps || {};

      if (diamondsWrap) {
        if (diamondProps.enabled === false) {
          diamondsWrap.style.display = 'none';
        } else {
          diamondsWrap.style.display = 'block';

          const fill = diamondProps.fill || (diamondProps.colors && diamondProps.colors.fill) || '#ffffff';
          const innerStroke = diamondProps.innerStrokeColor || (diamondProps.colors && diamondProps.colors.innerStroke) || '#000000';
          const innerWidth = diamondProps.innerStrokeWidth !== undefined ? diamondProps.innerStrokeWidth : (diamondProps.strokeWidth && diamondProps.strokeWidth.inner !== undefined ? diamondProps.strokeWidth.inner : 1.5);
          const outerStroke = diamondProps.outerStrokeColor || (diamondProps.colors && diamondProps.colors.outerStroke) || '#ffffff';
          const outerWidth = diamondProps.outerStrokeWidth !== undefined ? diamondProps.outerStrokeWidth : (diamondProps.strokeWidth && diamondProps.strokeWidth.outer !== undefined ? diamondProps.strokeWidth.outer : 4.5);

          const morphPaths = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-morph-path') : [];
          morphPaths.forEach(p => {
            p.style.fill = fill;
          });

          const outerPolys = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-outer') : [];
          outerPolys.forEach(p => {
            p.style.stroke = outerStroke;
            p.style.strokeWidth = `${outerWidth}px`;
          });

          const innerPolys = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-inner') : [];
          innerPolys.forEach(p => {
            p.style.fill = fill;
            p.style.stroke = innerStroke;
            p.style.strokeWidth = `${innerWidth}px`;
          });

          const diamondCfg = diamondProps.diamondIndicator || {};
          const dropDistance = diamondCfg.dropDistance !== undefined ? diamondCfg.dropDistance : 40;
          const liftDistance = diamondCfg.liftDistance !== undefined ? diamondCfg.liftDistance : 15;
          const focusScale = diamondCfg.focusScale !== undefined ? diamondCfg.focusScale : 0.5;
          const shrinkScale = diamondCfg.shrinkScale !== undefined ? diamondCfg.shrinkScale : 0.5;

          const activeFill = diamondCfg.activeFill || '#000000';
          const activeStroke = diamondCfg.activeStroke || '#ffffffff';

          const liftMotionDuration = diamondCfg.liftMotionDuration !== undefined ? diamondCfg.liftMotionDuration : (diamondCfg.focusDuration !== undefined ? diamondCfg.focusDuration : 0.14);
          const liftMotionEase = diamondCfg.liftMotionEase || 'power3.out';
          const liftScaleDuration = diamondCfg.liftScaleDuration !== undefined ? diamondCfg.liftScaleDuration : liftMotionDuration;
          const liftScaleEase = diamondCfg.liftScaleEase || 'power3.out';

          const settleMotionDuration = diamondCfg.settleMotionDuration !== undefined ? diamondCfg.settleMotionDuration : 0.18;
          const settleMotionEase = diamondCfg.settleMotionEase || 'power3.out';
          const settleScaleDuration = diamondCfg.settleScaleDuration !== undefined ? diamondCfg.settleScaleDuration : 0.18;
          const settleScaleEase = diamondCfg.settleScaleEase || 'power3.out';

          const restingFill = fill;
          const restingInnerStroke = innerStroke;
          const restingOuterStroke = outerStroke;

          // Configure Clip Line
          const clipLineEl = document.getElementById('heroDiamondClipLine');
          const clipLineCfg = diamondProps.clipLine || {};
          const clipOffset = clipLineCfg.offset !== undefined ? clipLineCfg.offset : 0;
          const activeClipPath = `polygon(-500px -500px, 500px -500px, 500px ${clipOffset}px, -500px ${clipOffset}px)`;

          if (clipLineEl) {
            if (clipLineCfg.enabled === false || clipLineCfg.visible === false) {
              clipLineEl.style.display = 'none';
            } else {
              clipLineEl.style.display = 'block';
              clipLineEl.style.top = `${clipOffset}px`;
              clipLineEl.style.height = `${clipLineCfg.height !== undefined ? clipLineCfg.height : 1}px`;
              clipLineEl.style.backgroundColor = clipLineCfg.color || 'rgba(255, 255, 255, 0.35)';
              clipLineEl.style.width = clipLineCfg.width || '100%';
            }
          }

          // Ensure normal diamonds have fixed resting size & centered margins
          const restingSize = diamondProps.size !== undefined ? diamondProps.size : 16;
          const halfSize = Math.round(restingSize / 2);
          const normalDiamonds = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-normal') : [];
          normalDiamonds.forEach(nd => {
            nd.style.width = `${restingSize}px`;
            nd.style.height = `${restingSize}px`;
            nd.style.marginLeft = `${-halfSize}px`;
            nd.style.marginTop = `${-halfSize}px`;
          });

          // Initialize clippers: active diamond is clipped below line; inactive diamonds are completely unclipped
          const clippers = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-clipper') : [];
          clippers.forEach((c, idx) => {
            const isAct = (idx === this.activeDiamondIndex);
            c.style.clipPath = isAct ? activeClipPath : 'none';
          });

          // Initialize button labels (Departure Mono text below buttons)
          const labelCfg = diamondProps.labelProps || {};
          const labelLabels = labelCfg.labels || ['01', '02', '03'];
          const restingLabelY = labelCfg.restingY !== undefined ? labelCfg.restingY : 26;
          const focusLabelY = labelCfg.focusY !== undefined ? labelCfg.focusY : 14;
          const activeLabelY = labelCfg.activeY !== undefined ? labelCfg.activeY : -25;
          const labelLiftDuration = labelCfg.liftDuration !== undefined ? labelCfg.liftDuration : liftMotionDuration;
          const labelLiftEase = labelCfg.liftEase || liftMotionEase;
          const labelSettleDuration = labelCfg.settleDuration !== undefined ? labelCfg.settleDuration : settleMotionDuration;
          const labelSettleEase = labelCfg.settleEase || settleMotionEase;
          const labelClippers = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-label-clipper') : [];
          labelClippers.forEach(lc => {
            if (labelCfg.enabled === false) {
              lc.style.display = 'none';
            } else {
              lc.style.display = 'flex';
              lc.style.top = `calc(50% + ${clipOffset}px)`;
            }
          });

          const labelEls = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-label') : [];
          labelEls.forEach((lbl, idx) => {
            const isAct = (idx === this.activeDiamondIndex);
            if (labelLabels[idx] !== undefined) lbl.textContent = labelLabels[idx];
            lbl.style.fontSize = `${labelCfg.fontSize !== undefined ? labelCfg.fontSize : 10}px`;
            lbl.style.color = labelCfg.color || '#000000';
            if (labelCfg.letterSpacing) lbl.style.letterSpacing = labelCfg.letterSpacing;
            if (labelCfg.textTransform) lbl.style.textTransform = labelCfg.textTransform;
            const targetY = isAct ? activeLabelY : restingLabelY;
            if (typeof gsap !== 'undefined') {
              gsap.set(lbl, { x: 0, xPercent: -50, y: targetY });
            } else {
              lbl.style.transform = `translate(-50%, ${targetY}px)`;
            }
          });

          // Initialize active flap text content (Bebas Neue sliding down from hero into white flap)
          const activeContentCfg = diamondProps.activeContentProps || {};
          const activeLabels = activeContentCfg.labels || ['ABOUT', 'WORK', 'CONTACT'];
          const activeXOffset = activeContentCfg.xOffset !== undefined ? activeContentCfg.xOffset : 0;
          const activeYOffset = activeContentCfg.yOffset !== undefined ? activeContentCfg.yOffset : 6;
          const activeStartY = activeContentCfg.startY !== undefined ? activeContentCfg.startY : -65;
          const contentClippers = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-content-clipper') : [];
          contentClippers.forEach((cc) => {
            if (typeof gsap !== 'undefined') {
              gsap.set(cc, { x: activeXOffset, y: activeYOffset, xPercent: -50, yPercent: -50 });
            } else {
              cc.style.transform = `translate(-50%, -50%) translate(${activeXOffset}px, ${activeYOffset}px)`;
            }
          });
          const contentEls = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond-content') : [];
          contentEls.forEach((ce, idx) => {
            const isAct = (idx === this.activeDiamondIndex);
            if (activeLabels[idx] !== undefined) ce.textContent = activeLabels[idx];
            if (activeContentCfg.fontFamily) ce.style.fontFamily = activeContentCfg.fontFamily;
            ce.style.fontSize = `${activeContentCfg.fontSize !== undefined ? activeContentCfg.fontSize : 16}px`;
            ce.style.color = activeContentCfg.color || '#000000';
            if (activeContentCfg.letterSpacing) ce.style.letterSpacing = activeContentCfg.letterSpacing;
            if (activeContentCfg.textTransform) ce.style.textTransform = activeContentCfg.textTransform;
            const targetY = isAct ? 0 : activeStartY;
            if (typeof gsap !== 'undefined') {
              gsap.set(ce, { y: targetY, yPercent: 0, opacity: 1 });
            } else {
              ce.style.transform = `translateY(${targetY}px)`;
            }
          });

          // Bind interactive focus (press) & release (click) listeners on all diamond slots
          const diamondElements = diamondsWrap.querySelectorAll ? diamondsWrap.querySelectorAll('.hero-diamond') : [];
          diamondElements.forEach((dEl, i) => {
            if (!dEl._diamondBound && dEl.addEventListener) {
              dEl._diamondBound = true;

              const onFocus = () => {
                if (this.activeDiamondIndex === i) return;
                if (dEl._tl) {
                  dEl._tl.kill();
                  dEl._tl = null;
                }
                dEl._isFocused = true;
                const clp = dEl.querySelector ? dEl.querySelector('.hero-diamond-clipper') : null;
                const nd = dEl.querySelector ? dEl.querySelector('.hero-diamond-normal') : null;
                const lbl = dEl.querySelector ? dEl.querySelector('.hero-diamond-label') : null;
                if (clp) clp.style.clipPath = 'none'; // Unclipped when focused
                if (lbl && labelCfg.enabled !== false) {
                  if (typeof gsap !== 'undefined') {
                    gsap.to(lbl, {
                      y: focusLabelY,
                      duration: labelLiftDuration,
                      ease: labelLiftEase,
                      overwrite: 'auto'
                    });
                  } else {
                    lbl.style.transform = `translate(-50%, ${focusLabelY}px)`;
                  }
                }
                if (nd) {
                  const innerP = nd.querySelector ? nd.querySelector('.hero-diamond-inner') : null;
                  const outerP = nd.querySelector ? nd.querySelector('.hero-diamond-outer') : null;
                  if (innerP) {
                    innerP.style.fill = activeFill;
                    innerP.style.stroke = activeFill;
                  }
                  if (outerP) {
                    outerP.style.stroke = activeStroke;
                  }
                  if (typeof gsap !== 'undefined') {
                    gsap.to(nd, {
                      y: -liftDistance,
                      duration: liftMotionDuration,
                      ease: liftMotionEase,
                      overwrite: 'auto'
                    });
                    gsap.to(nd, {
                      scale: focusScale,
                      duration: liftScaleDuration,
                      ease: liftScaleEase,
                      overwrite: 'auto'
                    });
                  } else {
                    nd.style.transform = `translateY(${-liftDistance}px) scale(${focusScale})`;
                  }
                }
              };

              const onBlur = () => {
                if (dEl._isFocused && this.activeDiamondIndex !== i) {
                  if (dEl._tl) {
                    dEl._tl.kill();
                    dEl._tl = null;
                  }
                  dEl._isFocused = false;
                  const clp = dEl.querySelector ? dEl.querySelector('.hero-diamond-clipper') : null;
                  const nd = dEl.querySelector ? dEl.querySelector('.hero-diamond-normal') : null;
                  const lbl = dEl.querySelector ? dEl.querySelector('.hero-diamond-label') : null;
                  if (clp) clp.style.clipPath = 'none';
                  if (lbl && labelCfg.enabled !== false) {
                    if (typeof gsap !== 'undefined') {
                      gsap.to(lbl, {
                        y: restingLabelY,
                        duration: labelSettleDuration,
                        ease: labelSettleEase,
                        overwrite: 'auto'
                      });
                    } else {
                      lbl.style.transform = `translate(-50%, ${restingLabelY}px)`;
                    }
                  }
                  if (nd) {
                    const innerP = nd.querySelector ? nd.querySelector('.hero-diamond-inner') : null;
                    const outerP = nd.querySelector ? nd.querySelector('.hero-diamond-outer') : null;
                    if (innerP) {
                      innerP.style.fill = restingFill;
                      innerP.style.stroke = restingInnerStroke;
                    }
                    if (outerP) {
                      outerP.style.stroke = restingOuterStroke;
                    }
                    if (typeof gsap !== 'undefined') {
                      gsap.to(nd, {
                        y: 0,
                        duration: settleMotionDuration,
                        ease: settleMotionEase,
                        overwrite: 'auto'
                      });
                      gsap.to(nd, {
                        scale: 1.0,
                        duration: settleScaleDuration,
                        ease: settleScaleEase,
                        overwrite: 'auto'
                      });
                    } else {
                      nd.style.transform = 'translateY(0px) scale(1)';
                    }
                  }
                }
              };

              dEl._onFocus = onFocus;
              dEl._onBlur = onBlur;

              // Press / Focus: lifts UP, shrinks, turns black
              dEl.addEventListener('pointerdown', onFocus);
              dEl.addEventListener('touchstart', onFocus, { passive: true });

              // Cancel if mouse/finger leaves without release
              dEl.addEventListener('pointerleave', onBlur);
              dEl.addEventListener('touchcancel', onBlur);

              // Release / Click: drops straight DOWN and activates
              dEl.addEventListener('click', () => {
                const prevIdx = this.activeDiamondIndex;
                this.setActiveDiamond(i, true);
                if (i !== prevIdx && typeof window !== 'undefined' && window.HeroWave && typeof window.HeroWave.travelToSlot === 'function') {
                  window.HeroWave.travelToSlot(prevIdx, i);
                }
              });
            }
          });

          // Default active diamond (Page 2 / Center = 1)
          const defaultActive = diamondProps.activePage !== undefined ? diamondProps.activePage : 1;
          this.setActiveDiamond(defaultActive, false);
        }
      }

      // 7. Initial Render
      this.renderAll(currentSeed);

      // 8. Manage 2 FPS Boil Lifecycle
      const boil = cfg.boil || {};
      if (boil.enabled !== false) {
        this.startBoil();
      } else {
        this.stopBoil();
      }
    },

    focusDiamond(index) {
      const wrap = document.getElementById('heroDiamondsWrap');
      if (!wrap || !wrap.querySelectorAll) return;
      const items = wrap.querySelectorAll('.hero-diamond');
      if (items[index] && typeof items[index]._onFocus === 'function') {
        items[index]._onFocus();
      }
    },

    blurDiamond(index) {
      const wrap = document.getElementById('heroDiamondsWrap');
      if (!wrap || !wrap.querySelectorAll) return;
      const items = wrap.querySelectorAll('.hero-diamond');
      if (items[index] && typeof items[index]._onBlur === 'function') {
        items[index]._onBlur();
      }
    },

    // 2-4 FPS Mathematical Cel Boil Engine
    startBoil() {
      this.stopBoil();

      const cfg = getProps();
      const boil = cfg.boil || {};
      if (boil.enabled === false) return;

      const fps = Math.max(0.5, boil.fps || 2);
      const intervalMs = Math.round(1000 / fps); // e.g. 3 fps = 333ms, 2 fps = 500ms
      const isRandom = boil.randomSeed !== false; // Default: true (never loops!)
      const step = boil.seedStep !== undefined ? boil.seedStep : 13.7;

      boilInterval = setInterval(() => {
        if (!isPageVisible) return; // 0% CPU when tab is hidden!
        if (isRandom) {
          // Jump to a fresh, non-repeating procedural seed every tick:
          currentSeed = (Math.random() * 20000) - 10000;
        } else {
          currentSeed += step;
        }
        this.renderAll(currentSeed);
      }, intervalMs);
    },

    stopBoil() {
      if (boilInterval) {
        clearInterval(boilInterval);
        boilInterval = null;
      }
    },

    init() {
      this.applyConfig();

      // Listen for window resize to smoothly re-calculate responsive scaling
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('resize', () => this.updateScale());
      }
      if (typeof ResizeObserver !== 'undefined' && typeof document !== 'undefined') {
        const rect = document.getElementById('heroRect');
        if (rect) {
          const ro = new ResizeObserver(() => this.updateScale());
          ro.observe(rect);
        }
      }

      // Freeze CPU usage when browser tab is inactive
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          isPageVisible = !document.hidden;
        });
      }
    }
  };

  // Expose globally
  if (typeof window !== 'undefined') {
    window.HeroLogo = HeroLogo;
  }

  // Auto-boot when DOM is ready
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => HeroLogo.init());
    } else {
      HeroLogo.init();
    }
  }
})();
