// ====================================================
// LOVE ICON MODULE (Button sqC)
// Responsible for:
// 1. Initializing the 3-track Love Icon SVG structure inside sqC
// 2. Multi-track intro animation (Hand position glide + 22-vertex finger morph + Eye downward glance)
// 3. Continuous 60fps procedural vertex flame noise (outer flame + inner flame core)
// 4. Clean lifecycle management via GSAP timeline & ticker (0% CPU when dormant)
// 5. Configurable offsets (x, y), scale, rotation, and colors
// ====================================================

(function() {
  // 1. Hand Vertices (22 points matching original SVGs)
  const handStartCoords = [
    [48.9999, 26.5], [47.0929, 41.6867], [42.7167, 57.4033], [21.3538, 68.039],
    [15.0116, 59.6643], [11, 47.5707], [2.5, 49], [3.50083, 61.5],
    [20.1898, 83.4935], [57.1299, 80.4789], [83.5001, 54.5001], [82.0001, 42.5001],
    [64.1451, 47.5707], [73.5002, 29.6411], [71.0011, 15], [62.4997, 16.4997],
    [64.1451, 25.5001], [54.2136, 44.7434], [57.9999, 21], [50.9996, 13.4998],
    [43.9997, 18.4993], [48.9999, 26.5]
  ];

  const handEndCoords = [
    [46.1097, 29.641], [47.0928, 41.6866], [42.7166, 57.4032], [21.3537, 68.0389],
    [15.0115, 59.6641], [17.5684, 51.3716], [8.94813, 44.7995], [5.37501, 60.4506],
    [20.1897, 83.4934], [57.1298, 80.4788], [79.498, 47.5706], [75.498, 36.3594],
    [64.145, 47.5706], [71.0041, 27.6094], [63.4329, 14.0804], [55.7301, 18.751],
    [60.2369, 24.4461], [54.2135, 44.7433], [49.7073, 19.2425], [39.6692, 20.0616],
    [38.3497, 28.6574], [46.1097, 29.641]
  ];

  // 2. Flame Vertices (7 points)
  const flameStartBlack = [
    [35.0312, 65.4595], [35.0312, 69.027], [43.5614, 72], [46.5, 65.4595],
    [42.563, 61], [38.626, 65.4595], [35.0312, 65.4595]
  ];
  const flameUpBlack = [
    [20.0215, 50.5], [29.0215, 67], [42.0215, 72], [50.0117, 50.5],
    [35.5215, 30], [29.0215, 50.5], [20.0215, 50.5]
  ];

  const flameStartWhite = [
    [37.3145, 67.8375], [38.2474, 69.1824], [42.9002, 70.8104], [44.2036, 66.6483],
    [42.9002, 63.8096], [39.9385, 67.8375], [37.3145, 67.8375]
  ];
  const flameUpWhite = [
    [29.0137, 58.2262], [33.9228, 67.2619], [41.0137, 70], [44.0137, 58.2262],
    [37.4682, 47], [33.9228, 58.2262], [29.0137, 58.2262]
  ];

  // 3. Static Leaf & Eye Paths
  const topLeafPath = "M25.8652 29.4748C32.2891 27.9109 38.9732 9.97009 38.9732 9.97009C38.9732 9.97009 21.3803 6.03203 14.9402 10.6122C8.50021 15.1925 5.77439 29.1984 5.77439 29.1984C5.77439 29.1984 19.4412 31.0388 25.8652 29.4748Z";
  const eyeStartPath = "M 28.2509 23.5945 C 30.2069 26.9718 29.0548 31.2952 25.6776 33.2513 C 22.3004 35.2073 17.9769 34.0552 16.0209 30.678 C 14.0649 27.3008 15.217 22.9773 18.5942 21.0213 C 21.9714 19.0652 26.2949 20.2173 28.2509 23.5945 Z";

  function round(n) {
    return Math.round(n * 100) / 100;
  }

  function coordsToPathD(coords) {
    let d = `M ${round(coords[0][0])} ${round(coords[0][1])}`;
    for (let i = 1; i < coords.length; i++) {
      d += ` L ${round(coords[i][0])} ${round(coords[i][1])}`;
    }
    d += ' Z';
    return d;
  }

  function buildHandPathD(t) {
    t = Math.max(0, Math.min(1, t));
    let d = `M ${round(handStartCoords[0][0] + (handEndCoords[0][0] - handStartCoords[0][0]) * t)} ${round(handStartCoords[0][1] + (handEndCoords[0][1] - handStartCoords[0][1]) * t)}`;
    for (let i = 1; i < handStartCoords.length; i++) {
      const x = round(handStartCoords[i][0] + (handEndCoords[i][0] - handStartCoords[i][0]) * t);
      const y = round(handStartCoords[i][1] + (handEndCoords[i][1] - handStartCoords[i][1]) * t);
      d += ` L ${x} ${y}`;
    }
    d += ' Z';
    return d;
  }

  const handStartPath = buildHandPathD(0);
  const handEndPath = buildHandPathD(1);
  const flameStartOuterPath = coordsToPathD(flameStartBlack);
  const flameStartInnerPath = coordsToPathD(flameStartWhite);
  const flameEndOuterPath = coordsToPathD(flameUpBlack);
  const flameEndInnerPath = coordsToPathD(flameUpWhite);

  function interpolateCoords(coordsA, coordsB, t) {
    t = Math.max(0, Math.min(1, t));
    return coordsA.map((pt, i) => [
      pt[0] + (coordsB[i][0] - pt[0]) * t,
      pt[1] + (coordsB[i][1] - pt[1]) * t
    ]);
  }

  function applyFlameNoise(coords, time, power = 3.6, speed = 0.4, turb = 1.0, isInner = false) {
    const baseY = 72, maxH = 42;
    const p = isInner ? power * 0.75 : power;
    const sOff = isInner ? 0.35 : 0.0;
    let firstX = 0, firstY = 0;
    let d = '';
    for (let i = 0; i < 6; i++) {
      const pt = coords[i];
      const h = Math.max(0, baseY - pt[1]);
      const hF = Math.pow(h / maxH, 0.85);
      const nx = (Math.sin(time * speed * 2.5 + i * 1.73 + sOff) * (1 - turb) + Math.sin(time * speed * 5.3 + i * 2.89) * turb) * p * hF;
      const ny = (Math.sin(time * speed * 3.1 + i * 2.41 + 5.2 + sOff) * (1 - turb) + Math.sin(time * speed * 6.2 + i * 4.15) * turb) * (p * 0.75) * hF;
      const x = round(pt[0] + nx);
      const y = round(pt[1] + ny);
      if (i === 0) {
        firstX = x;
        firstY = y;
        d = `M ${x} ${y}`;
      } else {
        d += ` L ${x} ${y}`;
      }
    }
    return `${d} L ${firstX} ${firstY} Z`;
  }

  let loveMaskCount = 0;

  const LoveIcon = {
    // Resolve default and active colors
    getColors(loveProps, activeColor) {
      const cfg = loveProps || (typeof CardConfig !== 'undefined' ? CardConfig.loveProps : null) || {};
      const def = (cfg.colors && cfg.colors.default) || {
        leaf: '#282828ff',
        leafStroke: '#282828ff',
        eye: '#ffffff',
        flameOuter: '#282828ff',
        flameInner: '#ffffff',
        hand: '#282828ff',
        handStroke: '#ffffff'
      };
      const act = (cfg.colors && cfg.colors.active) || {
        leaf: '#ffffff',
        leafStroke: '#ffffff',
        eye: '#1A885C',
        flameOuter: '#ffffff',
        flameInner: '#1A885C',
        hand: '#ffffff',
        handStroke: '#1A885C'
      };

      const resolvedActiveEye = activeColor || act.eye || '#1A885C';
      const resolvedActiveFlameInner = activeColor || act.flameInner || '#1A885C';
      const resolvedActiveHandStroke = activeColor || act.handStroke || '#1A885C';

      return {
        default: {
          leaf: def.leaf || '#282828ff',
          leafStroke: def.leafStroke || def.leaf || '#282828ff',
          eye: def.eye || '#ffffff',
          flameOuter: def.flameOuter || '#282828ff',
          flameInner: def.flameInner || '#ffffff',
          hand: def.hand || '#282828ff',
          handStroke: def.handStroke || '#ffffff'
        },
        active: {
          leaf: act.leaf || '#ffffff',
          leafStroke: act.leafStroke || act.leaf || '#ffffff',
          eye: resolvedActiveEye,
          flameOuter: act.flameOuter || '#ffffff',
          flameInner: resolvedActiveFlameInner,
          hand: act.hand || '#ffffff',
          handStroke: resolvedActiveHandStroke
        }
      };
    },

    // Inject SVG markup into sqC
    inject(sqC, loveProps = {}, dSqC = '') {
      if (!sqC || sqC.querySelector('.love-container')) return;

      const cfg = loveProps || (typeof CardConfig !== 'undefined' ? CardConfig.loveProps : null) || {};
      const scale = typeof cfg.scale === 'number' ? cfg.scale : 1;
      const x = typeof cfg.x === 'number' ? cfg.x : 0;
      const y = typeof cfg.y === 'number' ? cfg.y : 0;
      const rot = typeof cfg.rotation === 'number' ? cfg.rotation : 0;
      const w = typeof cfg.width === 'number' ? cfg.width : 12;
      const h = typeof cfg.height === 'number' ? cfg.height : (w * 120 / 115);
      const shouldClip = Boolean(cfg.clip);

      const colorSets = LoveIcon.getColors(cfg);
      const col = colorSets.default;
      const btnClipId = `love_btn_clip_${++loveMaskCount}`;

      const loveSVG = `
        <g class="love-container" style="pointer-events: none;">
          ${shouldClip && dSqC ? `
          <defs>
            <clipPath id="${btnClipId}">
              <path d="${dSqC}" />
            </clipPath>
          </defs>` : ''}
          <rect class="love-anchor" x="-8" y="-8" width="16" height="16" fill="none" stroke="none" opacity="0" />
          <g class="love-clip-wrap"${shouldClip && dSqC ? ` clip-path="url(#${btnClipId})"` : ''}>
            <svg class="love-icon-wrapper" viewBox="0 0 115 120" x="${-w / 2 + x}" y="${-h / 2 + y}" width="${w}" height="${h}" shape-rendering="geometricPrecision" text-rendering="geometricPrecision" style="overflow: visible; opacity: 0;">
              <g class="love-transform-group" transform="translate(57.5, 60) rotate(${rot}) scale(${scale}) translate(-57.5, -60)">
                <!-- 1. Top Leaf (Static) -->
                <path class="love-leaf" d="${topLeafPath}" fill="${col.leaf}" stroke="${col.leafStroke}" stroke-width="1.2" />

                <!-- 2. Dynamic Eye Track -->
                <g class="love-eye-group" transform="translate(0, -7)">
                  <path class="love-eye-path" d="${eyeStartPath}" stroke="${col.eye}" stroke-width="3.62843" fill="none" />
                </g>

                <!-- 3. Dynamic Flame (Outer & Inner) -->
                <path class="love-flame-outer" d="${coordsToPathD(flameStartBlack)}" fill="${col.flameOuter}" stroke="${col.flameOuter}" stroke-width="1" />
                <path class="love-flame-inner" d="${coordsToPathD(flameStartWhite)}" fill="${col.flameInner}" stroke="${col.flameInner}" stroke-width="1" />

                <!-- 4. Dynamic Hand -->
                <g class="love-hand-group" transform="translate(23, 26)">
                  <path class="love-hand-path" d="${handStartPath}" fill="${col.hand}" stroke="${col.handStroke}" stroke-width="8" paint-order="stroke fill" stroke-linejoin="round" stroke-linecap="round" />
                </g>
              </g>
            </svg>
          </g>
        </g>
      `;

      const parser = new DOMParser();
      const doc = parser.parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${loveSVG}</svg>`, "image/svg+xml");
      const loveNode = (doc.documentElement && (doc.documentElement.firstElementChild || doc.documentElement.querySelector('.love-container'))) || doc.querySelector('.love-container');
      if (loveNode) sqC.appendChild(loveNode);

      // Re-enforce bounding box lock on sqC
      const p = sqC.querySelector('.sq-path') || sqC.querySelector('path');
      if (p) sqC.getBBox = () => p.getBBox();
    },

    // Apply offset, scale, and rotation transforms dynamically
    applyTransforms(sqC, loveProps) {
      if (!sqC) return;
      const svg = sqC.querySelector('.love-icon-wrapper');
      if (!svg) return;
      const cfg = loveProps || (typeof CardConfig !== 'undefined' ? CardConfig.loveProps : null) || {};
      const scale = typeof cfg.scale === 'number' ? cfg.scale : 1;
      const x = typeof cfg.x === 'number' ? cfg.x : 0;
      const y = typeof cfg.y === 'number' ? cfg.y : 0;
      const rot = typeof cfg.rotation === 'number' ? cfg.rotation : 0;
      const w = typeof cfg.width === 'number' ? cfg.width : 12;
      const h = typeof cfg.height === 'number' ? cfg.height : (w * 120 / 115);

      svg.setAttribute('x', String(-w / 2 + x));
      svg.setAttribute('y', String(-h / 2 + y));
      svg.setAttribute('width', String(w));
      svg.setAttribute('height', String(h));

      const g = svg.querySelector('.love-transform-group');
      if (g) {
        g.setAttribute('transform', `translate(57.5, 60) rotate(${rot}) scale(${scale}) translate(-57.5, -60)`);
      }
    },

    // Snap Love icon directly to final completed frame (used when icon animation is disabled)
    setCompletedPose(sqC) {
      LoveIcon.stop(sqC);
      const handGroup = sqC.querySelector('.love-hand-group');
      const handPath = sqC.querySelector('.love-hand-path');
      const eyeGroup = sqC.querySelector('.love-eye-group');
      const flameOuter = sqC.querySelector('.love-flame-outer');
      const flameInner = sqC.querySelector('.love-flame-inner');

      if (handGroup) gsap.set(handGroup, { x: 0, y: 0 });
      if (handPath) handPath.setAttribute('d', handEndPath);
      if (eyeGroup) gsap.set(eyeGroup, { y: 0 });
      if (flameOuter) flameOuter.setAttribute('d', flameEndOuterPath);
      if (flameInner) flameInner.setAttribute('d', flameEndInnerPath);
    },

    // Play animation (intro timeline + continuous procedural flame noise)
    play(sqC, loveProps) {
      if (!sqC) return;
      const wrapper = sqC.querySelector('.love-container');
      if (!wrapper) return;

      const cfg = loveProps || (typeof CardConfig !== 'undefined' ? CardConfig.loveProps : null) || (typeof window !== 'undefined' ? window.loveProps : null) || {};
      const isMobile = typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth <= 768;
      if (cfg.animate === false || (isMobile && cfg.animateMobile === false)) {
        LoveIcon.setCompletedPose(sqC);
        return;
      }

      if (!sqC._loveState) {
        sqC._loveState = {
          isPlaying: false,
          flameTime: 0,
          introTl: null,
          tickerFn: null,
          morphProxy: { t: 0 }
        };
      }
      const state = sqC._loveState;
      if (state.isPlaying) return;
      state.isPlaying = true;

      const handGroup = sqC.querySelector('.love-hand-group');
      const handPath = sqC.querySelector('.love-hand-path');
      const eyeGroup = sqC.querySelector('.love-eye-group');
      const flameOuter = sqC.querySelector('.love-flame-outer');
      const flameInner = sqC.querySelector('.love-flame-inner');

      const flameCfg = (cfg && cfg.flame) || {};
      const flameNoiseEnabled = flameCfg.animate !== false && !(isMobile && flameCfg.animateMobile === false);
      const noisePower = typeof flameCfg.noisePower === 'number' ? flameCfg.noisePower : 3.6;
      const noiseSpeed = typeof flameCfg.noiseSpeed === 'number' ? flameCfg.noiseSpeed : 0.4;
      const turb = typeof flameCfg.turbulence === 'number' ? flameCfg.turbulence : 1.0;

      // Build or restart Master Intro Timeline
      if (!state.introTl) {
        state.introTl = gsap.timeline({
          paused: true
        });

        // Track 1A: Hand Position Shift (starts at 23, 26 -> glides to 0, 0)
        state.introTl.fromTo(handGroup, 
          { x: 23, y: 26 },
          { x: 0, y: 0, duration: 0.75, ease: "power3.out" },
          0.10
        );

        // Track 1B: Finger Morph Track
        state.introTl.fromTo(state.morphProxy,
          { t: 0 },
          {
            t: 1,
            duration: 0.40,
            ease: "sine.inOut",
            onUpdate: () => {
              if (handPath) handPath.setAttribute('d', buildHandPathD(state.morphProxy.t));
            }
          },
          0.15
        );

        // Track 2: Eye Downward Glance Track (starts high at y: -7 -> glides down to 0)
        state.introTl.fromTo(eyeGroup,
          { y: -7 },
          { y: 0, duration: 0.45, ease: "power3.out" },
          0.25
        );
      }

      state.introTl.restart();

      // Track 3: Procedural Flame Noise via GSAP Ticker (throttled ~30fps to cut mobile SVG clip repaints)
      const flareStart = 0.15;
      const flareDur = 0.45;
      state.flameAccum = 0.034; // render immediately on first frame

      if (!state.tickerFn) {
        state.tickerFn = (time, deltaTime) => {
          if (!state.isPlaying) return;
          const dt = (deltaTime || 16.6) / 1000;
          state.flameTime += dt;
          state.flameAccum += dt;
          if (state.flameAccum < 0.033) return;
          state.flameAccum = 0;

          const elapsed = state.introTl ? state.introTl.time() : 0;

          if (!flameNoiseEnabled && elapsed >= flareStart + flareDur) {
            if (flameOuter) flameOuter.setAttribute('d', flameEndOuterPath);
            if (flameInner) flameInner.setAttribute('d', flameEndInnerPath);
            gsap.ticker.remove(state.tickerFn);
            state.tickerFn = null;
            return;
          }

          let baseOuter, baseInner;

          if (elapsed < flareStart) {
            baseOuter = flameStartBlack;
            baseInner = flameStartWhite;
          } else if (elapsed < flareStart + flareDur) {
            const rawT = (elapsed - flareStart) / flareDur;
            const easedT = 1 - Math.pow(1 - rawT, 2); // power2.out
            baseOuter = interpolateCoords(flameStartBlack, flameUpBlack, easedT);
            baseInner = interpolateCoords(flameStartWhite, flameUpWhite, easedT);
          } else {
            baseOuter = flameUpBlack;
            baseInner = flameUpWhite;
          }

          if (flameNoiseEnabled) {
            if (flameOuter) {
              flameOuter.setAttribute('d', applyFlameNoise(baseOuter, state.flameTime, noisePower, noiseSpeed, turb, false));
            }
            if (flameInner) {
              flameInner.setAttribute('d', applyFlameNoise(baseInner, state.flameTime, noisePower, noiseSpeed, turb, true));
            }
          } else {
            if (flameOuter) flameOuter.setAttribute('d', coordsToPathD(baseOuter));
            if (flameInner) flameInner.setAttribute('d', coordsToPathD(baseInner));
          }
        };
        gsap.ticker.add(state.tickerFn);
      }
    },

    // Stop animation and reset to resting starting pose (0% CPU)
    stop(sqC) {
      if (!sqC || !sqC._loveState) return;
      const state = sqC._loveState;
      if (!state.isPlaying) return;
      state.isPlaying = false;

      if (state.tickerFn) {
        gsap.ticker.remove(state.tickerFn);
        state.tickerFn = null;
      }

      if (state.introTl) {
        state.introTl.pause(0);
      }
      state.morphProxy.t = 0;

      const handGroup = sqC.querySelector('.love-hand-group');
      const handPath = sqC.querySelector('.love-hand-path');
      const eyeGroup = sqC.querySelector('.love-eye-group');
      const flameOuter = sqC.querySelector('.love-flame-outer');
      const flameInner = sqC.querySelector('.love-flame-inner');

      if (handGroup) gsap.set(handGroup, { x: 23, y: 26 });
      if (handPath) handPath.setAttribute('d', handStartPath);
      if (eyeGroup) gsap.set(eyeGroup, { y: -7 });
      if (flameOuter) flameOuter.setAttribute('d', coordsToPathD(flameStartBlack));
      if (flameInner) flameInner.setAttribute('d', coordsToPathD(flameStartWhite));
    },

    getRefs(sq) {
      if (!sq) return null;
      if (sq._loveRefs) return sq._loveRefs;
      const iconWrapper = sq.querySelector('.love-icon-wrapper');
      if (!iconWrapper) return null;
      sq._loveRefs = {
        iconWrapper,
        leaf: iconWrapper.querySelector('.love-leaf'),
        eye: iconWrapper.querySelector('.love-eye-path'),
        flameOuter: iconWrapper.querySelector('.love-flame-outer'),
        flameInner: iconWrapper.querySelector('.love-flame-inner'),
        hand: iconWrapper.querySelector('.love-hand-path')
      };
      return sq._loveRefs;
    },

    // Update opacity & color styling
    updateVisuals(sq, isLocked, iconOpacity, loveProps) {
      const refs = LoveIcon.getRefs(sq);
      if (!refs) return;
      const st = sq._loveVis || (sq._loveVis = { isLocked: null, opacity: null });
      const lockChanged = st.isLocked !== isLocked;
      const opChanged = st.opacity !== iconOpacity;
      if (!lockChanged && !opChanged) return;
      st.isLocked = isLocked;
      st.opacity = iconOpacity;

      if (opChanged) {
        gsap.to(refs.iconWrapper, { opacity: iconOpacity, duration: 0.15, overwrite: "auto" });
      }

      if (lockChanged) {
        const colorSets = LoveIcon.getColors(loveProps);
        const col = isLocked ? colorSets.active : colorSets.default;
        if (refs.leaf) gsap.to(refs.leaf, { fill: col.leaf, stroke: col.leafStroke, duration: 0.15, overwrite: "auto" });
        if (refs.eye) gsap.to(refs.eye, { stroke: col.eye, duration: 0.15, overwrite: "auto" });
        if (refs.flameOuter) gsap.to(refs.flameOuter, { fill: col.flameOuter, stroke: col.flameOuter, duration: 0.15, overwrite: "auto" });
        if (refs.flameInner) gsap.to(refs.flameInner, { fill: col.flameInner, stroke: col.flameInner, duration: 0.15, overwrite: "auto" });
        if (refs.hand) gsap.to(refs.hand, { fill: col.hand, stroke: col.handStroke, duration: 0.15, overwrite: "auto" });
      }
    },

    // Reset to initial dormant state
    reset(sq, loveProps) {
      if (!sq) return;
      LoveIcon.stop(sq);

      const refs = LoveIcon.getRefs(sq);
      if (!refs) return;
      sq._loveVis = { isLocked: false, opacity: 0 };

      if (typeof gsap.killTweensOf === 'function') {
        gsap.killTweensOf([refs.iconWrapper, refs.leaf, refs.eye, refs.flameOuter, refs.flameInner, refs.hand].filter(Boolean));
      }
      gsap.set(refs.iconWrapper, { opacity: 0 });

      const colorSets = LoveIcon.getColors(loveProps);
      const col = colorSets.default;

      if (refs.leaf) gsap.set(refs.leaf, { fill: col.leaf, stroke: col.leafStroke });
      if (refs.eye) gsap.set(refs.eye, { stroke: col.eye });
      if (refs.flameOuter) gsap.set(refs.flameOuter, { fill: col.flameOuter, stroke: col.flameOuter });
      if (refs.flameInner) gsap.set(refs.flameInner, { fill: col.flameInner, stroke: col.flameInner });
      if (refs.hand) gsap.set(refs.hand, { fill: col.hand, stroke: col.handStroke });
    }
  };

  window.LoveIcon = LoveIcon;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = LoveIcon;
  }
})();
