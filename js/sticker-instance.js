// ====================================================
// EXACT SIMULATION STICKER INSTANCE ENGINE
// Mirrors the exact rendering, physics, and animation of sticker-system-sim:
// - Dynamic unified squircle geometry (w, h, r)
// - Fold crease line & reflected peel flap with tactile drop shadow
// - Surface highlight Screen-blend layer (1:1 unscaled from highlight.svg)
// - Bebas Neue auto-fit typography
// - Snappy 150ms / 160ms cubic ease-out active toggle
// - Freeform dragging: can be placed anywhere (on cards, desk, or stickers)
// - Card attachment: stays locked to that card on window resize
// - Mobile hard boundary: zero horizontal (X) overflow
// ====================================================

(function() {
  'use strict';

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

  const EASING_FNS = {
    linear: (t) => t,
    easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeInOutCubic: (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    springPeel: (t) => {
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
    return `rgb(${r}, ${g}, ${b})`;
  }

  class StickerInstance {
    constructor(id, rootEl, config) {
      this.id = id;
      this.rootEl = rootEl;
      this.config = config || {};

      // Master / per-sticker scale multiplier (defaults to 1.0)
      const globalCfg = (typeof window !== 'undefined' && window.stickerProps) ? window.stickerProps : {};
      this.scale = this.config.scale != null ? this.config.scale : (globalCfg.scale != null ? globalCfg.scale : 1.0);

      // Active state (WORK is active by default; others inactive)
      this.isActive = this.config.initialActive === true;

      // Dynamic geometry parameters (0-modifier baseline: 120x120, radius: 78, textOffsetY: 5)
      const geom = this.isActive
        ? (this.config.activeGeometry || { width: 120, height: 120, radius: 78, textOffsetY: 5 })
        : (this.config.inactiveGeometry || { width: 120, height: 120, radius: 78, textOffsetY: 5 });

      this.width = Math.round(geom.width * this.scale);
      this.height = Math.round(geom.height * this.scale);
      this.radius = Math.round(geom.radius * this.scale);
      this.textOffsetY = Math.round(geom.textOffsetY * this.scale);

      // Crease & Color state
      const baseClipX = this.config.clipX != null ? this.config.clipX : 83;
      const baseClipY = this.config.clipY != null ? this.config.clipY : 26;
      this.clipX = this.isActive ? 0 : Math.round(baseClipX * this.scale);
      this.clipY = Math.round(baseClipY * this.scale);
      this.fillColor = this.isActive ? (this.config.activeColor || '#000000') : (this.config.fillColor || '#ababab');
      this.textStrokeColor = this.fillColor;

      // Page coordinates
      this.posX = 0;
      this.posY = 0;
      this.hasBeenMoved = false;
      this.isDraggingMode = false;
      this.animId = null;

      // Card attachment (stays on card when applied)
      this.attachedCard = null;
      this.cardOffsetX = 0;
      this.cardOffsetY = 0;

      this.init();
    }

    init() {
      this.buildSvgDom();

      // Calculate initial layout position above grid cards
      const initPos = this.calculateInitialPosition();
      this.posX = initPos.x;
      this.posY = initPos.y;

      // Perform initial render
      this.render();

      // Bind direct dragging and tap toggling
      this.bindPointerEvents();

      // Font loading safety
      if (typeof document !== 'undefined' && document.fonts) {
        document.fonts.ready.then(() => this.render());
      }
    }

    buildSvgDom() {
      const id = this.id;
      this.rootEl.innerHTML = `
        <svg class="sticker-svg" id="stickerSvg-${id}">
          <defs>
            <clipPath id="baseClip-${id}">
              <polygon id="baseClipPoly-${id}" points="0,0 0,0 0,0"/>
            </clipPath>
            <clipPath id="peelClip-${id}">
              <polygon id="peelClipPoly-${id}" points="0,0 0,0 0,0"/>
            </clipPath>
            <clipPath id="squircleClip-${id}">
              <path id="squircleClipPath-${id}" d=""/>
            </clipPath>
            <linearGradient id="highlightGrad0-${id}" x1="20.6995" y1="0" x2="20.6995" y2="179.841" gradientUnits="userSpaceOnUse">
              <stop offset="0.423077" stop-color="white"/>
              <stop offset="0.697115" stop-color="white" stop-opacity="0"/>
            </linearGradient>
            <linearGradient id="highlightGrad1-${id}" x1="8.65881" y1="0" x2="8.65881" y2="179.841" gradientUnits="userSpaceOnUse">
              <stop offset="0.423077" stop-color="white"/>
              <stop offset="0.697115" stop-color="white" stop-opacity="0"/>
            </linearGradient>
            <filter id="peelShadowFilter-${id}" x="-40%" y="-40%" width="180%" height="180%">
              <feDropShadow dx="-2" dy="3" stdDeviation="3.5" flood-color="#000000" flood-opacity="0.4"/>
            </filter>
          </defs>

          <!-- 1. BASE BODY GROUP: Clipped to fold line -->
          <g id="baseGroup-${id}" clip-path="url(#baseClip-${id})">
            <path id="stickerBody-${id}" stroke-linejoin="round"/>
            <!-- Surface Highlight Layer -->
            <g id="highlightLayer-${id}" clip-path="url(#squircleClip-${id})" style="mix-blend-mode: screen; pointer-events: none;">
              <g id="highlightBeams-${id}">
                <rect width="41.399" height="179.841" rx="20.6995" transform="matrix(0.894135 0.447798 -0.430999 0.902352 108.031 -19.7061)" fill="url(#highlightGrad0-${id})" fill-opacity="0.27"/>
                <rect width="17.3176" height="179.841" rx="8.65881" transform="matrix(0.894135 0.447798 -0.430999 0.902352 80.1445 -32.4292)" fill="url(#highlightGrad1-${id})" fill-opacity="0.27"/>
              </g>
            </g>
          </g>

          <!-- 2. Centered Bebas Neue Text -->
          <text id="stickerText-${id}" font-family="'Bebas Neue', sans-serif" text-anchor="middle" dominant-baseline="central"></text>

          <!-- 3. FOLD CREASE SHADOW -->
          <line id="stickerCreaseShadow-${id}" stroke="#000000" stroke-width="3" stroke-linecap="round" opacity="0.25"/>

          <!-- 4. THE PEEL FLAP LAYER -->
          <g id="peelGroup-${id}" clip-path="url(#peelClip-${id})">
            <path id="peelBody-${id}" stroke-linejoin="round"/>
          </g>

          <!-- 5. CRISP CREASE / FOLD LINE ACCENT -->
          <line id="stickerCreaseLine-${id}" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity="0.5"/>
        </svg>
      `;

      this.svg = this.rootEl.querySelector(`#stickerSvg-${id}`);
      this.baseGroup = this.rootEl.querySelector(`#baseGroup-${id}`);
      this.baseClipPoly = this.rootEl.querySelector(`#baseClipPoly-${id}`);
      this.bodyPath = this.rootEl.querySelector(`#stickerBody-${id}`);
      this.squircleClipPath = this.rootEl.querySelector(`#squircleClipPath-${id}`);
      this.highlightLayer = this.rootEl.querySelector(`#highlightLayer-${id}`);
      this.highlightBeams = this.rootEl.querySelector(`#highlightBeams-${id}`);
      this.textEl = this.rootEl.querySelector(`#stickerText-${id}`);
      this.creaseShadow = this.rootEl.querySelector(`#stickerCreaseShadow-${id}`);
      this.peelGroup = this.rootEl.querySelector(`#peelGroup-${id}`);
      this.peelClipPoly = this.rootEl.querySelector(`#peelClipPoly-${id}`);
      this.peelBody = this.rootEl.querySelector(`#peelBody-${id}`);
      this.creaseLine = this.rootEl.querySelector(`#stickerCreaseLine-${id}`);
    }

    render() {
      const w = this.width;
      const h = this.height;
      const r = Math.min(this.radius, w / 2, h / 2);
      const cx = this.clipX;
      const cy = this.clipY;

      // 1. Position on workspace desk (Pixel-perfect visual squircle bounding box)
      this.rootEl.style.width = `${w}px`;
      this.rootEl.style.height = `${h}px`;
      this.rootEl.style.left = `${Math.round(this.posX)}px`;
      this.rootEl.style.top = `${Math.round(this.posY)}px`;

      // 2. SVG Canvas ViewBox with padding for stroke and flap overhang
      const pad = Math.round(24 * this.scale);
      if (this.svg) {
        this.svg.style.top = `${-pad}px`;
        this.svg.style.left = `${-pad}px`;
        this.svg.setAttribute('width', w + pad * 2);
        this.svg.setAttribute('height', h + pad * 2);
        this.svg.setAttribute('viewBox', `-${pad} -${pad} ${w + pad * 2} ${h + pad * 2}`);
      }

      // 3. Generate Single Unified Squircle Path
      const squircleD = generateSquircle(w, h, r);

      // Base Sticker Body
      if (this.bodyPath) {
        this.bodyPath.setAttribute('d', squircleD);
        this.bodyPath.setAttribute('fill', this.fillColor);
        this.bodyPath.setAttribute('stroke', this.config.strokeColor || '#5c5c5c');
        this.bodyPath.setAttribute('stroke-width', (this.config.strokeWidth || 0) * this.scale);
      }

      // Squircle Inner Clip for Highlight Layer
      if (this.squircleClipPath) {
        this.squircleClipPath.setAttribute('d', squircleD);
      }

      // Highlight Layer: Locked to Top-Right Corner (proportional reflection)
      if (this.highlightLayer && this.highlightBeams) {
        if (this.config.highlightEnabled !== false) {
          this.highlightLayer.style.display = 'block';
          this.highlightLayer.style.mixBlendMode = this.config.highlightBlendMode || 'screen';
          this.highlightLayer.style.opacity = this.config.highlightOpacity != null ? this.config.highlightOpacity : 1.0;
          const hx = (w - Math.round(117 * this.scale)) + ((this.config.highlightOffsetX || 0) * this.scale);
          const hy = (this.config.highlightOffsetY || 0) * this.scale;
          this.highlightBeams.setAttribute('transform', `translate(${hx}, ${hy}) scale(${this.scale})`);
        } else {
          this.highlightLayer.style.display = 'none';
        }
      }

      // 4. Centered Bebas Neue Text
      const typo = this.config.typography || {};
      if (this.textEl) {
        this.textEl.textContent = this.config.text || '';
        this.textEl.setAttribute('letter-spacing', `${(typo.letterSpacing || 0) * this.scale}px`);

        let fontSize = Math.round((typo.fontSize || 60) * this.scale);
        if (typo.autoFitText && this.config.text && this.config.text.length > 0) {
          const isBebasLoaded = typeof document === 'undefined' || !document.fonts || document.fonts.check("20px 'Bebas Neue'");
          if (isBebasLoaded) {
            this.textEl.setAttribute('font-size', '50px');
            let measured = 0;
            try { measured = this.textEl.getComputedTextLength(); } catch(e) {}
            if (measured > 0) {
              const baseW = 120 * this.scale;
              const targetWidth = baseW * (typo.textWidthRatio || 1.10);
              fontSize = Math.min(Math.round(120 * this.scale), Math.max(12, Math.round(50 * (targetWidth / measured))));
            }
          }
        }

        this.textEl.setAttribute('font-size', `${fontSize}px`);
        this.textEl.setAttribute('x', (w / 2) + ((typo.textOffsetX || 0) * this.scale));
        this.textEl.setAttribute('y', (h / 2) + (this.textOffsetY || 0));
        this.textEl.setAttribute('fill', typo.textColor || '#ffffff');
        this.textEl.setAttribute('stroke', this.textStrokeColor);
        const textStrokeW = typo.textStrokeWidth != null ? typo.textStrokeWidth : 9;
        this.textEl.setAttribute('stroke-width', textStrokeW > 0 ? Math.max(1, Math.round(textStrokeW * this.scale)) : 0);
        this.textEl.setAttribute('stroke-linejoin', typo.textStrokeRounded !== false ? 'round' : 'miter');
        this.textEl.setAttribute('stroke-linecap', typo.textStrokeRounded !== false ? 'round' : 'butt');
        this.textEl.setAttribute('paint-order', textStrokeW > 0 ? 'stroke fill' : 'fill');
      }

      // 5. Fold Crease & Complementary Reflected Peel Flap
      const isFoldActive = cx > 0;

      if (isFoldActive) {
        const big = Math.max(w, h) * 4;
        const halfPlanePoints = `0,${cy} ${cx},0 ${big},0 ${big},${big} 0,${big}`;

        if (this.baseClipPoly) this.baseClipPoly.setAttribute('points', halfPlanePoints);
        if (this.baseGroup) this.baseGroup.setAttribute('clip-path', `url(#baseClip-${this.id})`);

        if (this.peelBody) {
          this.peelBody.setAttribute('d', squircleD);
          this.peelBody.setAttribute('fill', this.config.peelFillColor || '#c4c4c4');
          this.peelBody.setAttribute('stroke', this.config.peelStrokeColor || '#000000');
          this.peelBody.setAttribute('stroke-width', this.config.peelStrokeWidth || 0);
          this.peelBody.setAttribute('opacity', this.config.peelOpacity != null ? this.config.peelOpacity : 1.0);

          const angleDeg = Math.atan2(-cy, cx) * 180 / Math.PI;
          const reflectTransform = `translate(0, ${cy}) rotate(${angleDeg}) scale(1, -1) rotate(${-angleDeg}) translate(0, ${-cy})`;
          this.peelBody.setAttribute('transform', reflectTransform);
        }

        if (this.peelClipPoly) this.peelClipPoly.setAttribute('points', halfPlanePoints);
        if (this.peelGroup) {
          this.peelGroup.setAttribute('clip-path', `url(#peelClip-${this.id})`);

          if (this.config.peelShadow) {
            this.peelGroup.setAttribute('filter', `url(#peelShadowFilter-${this.id})`);
          } else {
            this.peelGroup.removeAttribute('filter');
          }

          this.peelGroup.style.display = 'block';
        }

        if (this.config.showCreaseLine && this.creaseLine) {
          this.creaseLine.setAttribute('x1', 0);
          this.creaseLine.setAttribute('y1', cy);
          this.creaseLine.setAttribute('x2', cx);
          this.creaseLine.setAttribute('y2', 0);
          this.creaseLine.style.display = 'block';
        } else if (this.creaseLine) {
          this.creaseLine.style.display = 'none';
        }

        if (this.config.showCreaseShadow && this.creaseShadow) {
          this.creaseShadow.setAttribute('x1', 0);
          this.creaseShadow.setAttribute('y1', cy);
          this.creaseShadow.setAttribute('x2', cx);
          this.creaseShadow.setAttribute('y2', 0);
          this.creaseShadow.style.display = 'block';
        } else if (this.creaseShadow) {
          this.creaseShadow.style.display = 'none';
        }
      } else {
        if (this.baseGroup) this.baseGroup.removeAttribute('clip-path');
        if (this.peelGroup) this.peelGroup.style.display = 'none';
        if (this.creaseLine) this.creaseLine.style.display = 'none';
        if (this.creaseShadow) this.creaseShadow.style.display = 'none';
      }
    }

    setActive(active, animate = true) {
      this.isActive = active;

      if (this.animId) {
        cancelAnimationFrame(this.animId);
        this.animId = null;
      }

      const baseClipX = this.config.clipX != null ? this.config.clipX : 83;
      const baseClipY = this.config.clipY != null ? this.config.clipY : 26;
      const targetClipX = active ? 0 : Math.round(baseClipX * this.scale);
      const targetClipY = Math.round(baseClipY * this.scale);
      const targetColor = active ? (this.config.activeColor || '#000000') : '#ababab';

      const morphTarget = active
        ? (this.config.activeGeometry || { width: 120, height: 120, radius: 78, textOffsetY: 5 })
        : (this.config.inactiveGeometry || { width: 120, height: 120, radius: 78, textOffsetY: 5 });

      const targetW = Math.round(morphTarget.width * this.scale);
      const targetH = Math.round(morphTarget.height * this.scale);
      const targetR = Math.round(morphTarget.radius * this.scale);
      const targetTextOffsetY = Math.round(morphTarget.textOffsetY * this.scale);

      const duration = active
        ? (this.config.durationOn || 150)
        : (this.config.durationOff || 160);

      if (!animate || duration <= 0) {
        this.clipX = targetClipX;
        this.clipY = targetClipY;
        this.fillColor = targetColor;
        this.textStrokeColor = targetColor;
        this.width = targetW;
        this.height = targetH;
        this.radius = targetR;
        this.textOffsetY = targetTextOffsetY;
        this.render();
        return;
      }

      const startClipX = this.clipX;
      const startFillColor = this.fillColor;
      const startW = this.width;
      const startH = this.height;
      const startR = this.radius;
      const startTextOffsetY = this.textOffsetY;

      const startTime = performance.now();
      const easeFn = EASING_FNS[this.config.easing] || EASING_FNS.easeOutCubic;

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const easeT = easeFn(progress);

        this.clipX = Math.round(Math.max(0, startClipX + (targetClipX - startClipX) * easeT));

        // Smooth color crossfade
        const colorT = Math.min(1, Math.max(0, easeT));
        this.fillColor = lerpColor(startFillColor, targetColor, colorT);
        this.textStrokeColor = this.fillColor;

        // Geometry morphology interpolation
        this.width = Math.round(startW + (targetW - startW) * easeT);
        this.height = Math.round(startH + (targetH - startH) * easeT);
        this.radius = Math.round(startR + (targetR - startR) * easeT);
        this.textOffsetY = Math.round(startTextOffsetY + (targetTextOffsetY - startTextOffsetY) * easeT);

        this.render();

        if (progress < 1) {
          this.animId = requestAnimationFrame(step);
        } else {
          this.clipX = targetClipX;
          this.fillColor = targetColor;
          this.textStrokeColor = targetColor;
          this.width = targetW;
          this.height = targetH;
          this.radius = targetR;
          this.textOffsetY = targetTextOffsetY;
          this.animId = null;
          this.render();
        }
      };

      this.animId = requestAnimationFrame(step);
    }

    calculateInitialPosition() {
      const pos = this.config.initialPosition || {};
      const w = this.width || Math.round(120 * (this.scale || 1.0));
      const minX = 8;
      const maxX = typeof window !== 'undefined' ? Math.max(minX, window.innerWidth - w - 8) : 300;

      let targetX = minX;
      let targetY = pos.offsetY != null ? pos.offsetY : 24;

      if (typeof document === 'undefined') return { x: targetX, y: targetY };

      const wraps = document.querySelectorAll('.grid .wrap');
      const firstCard = wraps[0];
      const secondCard = wraps[1];

      if (firstCard) {
        const firstInner = firstCard.querySelector('.inner-rect') || firstCard;
        const cardRect1 = firstInner.getBoundingClientRect();
        const scrollX = window.scrollX || window.pageXOffset || 0;
        const cardLeft1 = cardRect1.left + scrollX;
        const isTwoCol = window.innerWidth >= 768;

        if (isTwoCol && secondCard) {
          const secondInner = secondCard.querySelector('.inner-rect') || secondCard;
          const cardRect2 = secondInner.getBoundingClientRect();
          const cardLeft2 = cardRect2.left + scrollX;

          if (this.id === 'work') {
            targetX = cardLeft1;
          } else if (this.id === 'about') {
            targetX = cardLeft2 + cardRect2.width - w;
          } else if (this.id === 'contact') {
            const mid = (cardLeft1 + cardLeft2 + cardRect2.width) / 2;
            targetX = mid - (w / 2);
          }
        } else {
          // Mobile (1-column): Horizontally distributed across top header row with exact symmetric margins
          const available = Math.max(0, window.innerWidth - w - 16);
          if (this.id === 'work') {
            targetX = minX;
          } else if (this.id === 'contact') {
            targetX = minX + available * 0.5;
          } else if (this.id === 'about') {
            targetX = minX + available;
          }
        }
      }

      targetX = Math.max(minX, Math.min(targetX, maxX));
      return { x: targetX, y: targetY };
    }

    bindPointerEvents() {
      let startX = 0, startY = 0;
      let origX = 0, origY = 0;
      let isDragging = false;
      this.wasActiveBeforeDrag = false;

      this.rootEl.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        isDragging = true;
        this.isDraggingMode = false;
        this.wasActiveBeforeDrag = this.isActive;
        try { this.rootEl.setPointerCapture(e.pointerId); } catch(err) {}

        startX = e.clientX;
        startY = e.clientY;
        origX = this.posX;
        origY = this.posY;

        this.rootEl.style.zIndex = '1100';

        const onMove = (ev) => {
          if (!isDragging) return;
          const deltaX = ev.clientX - startX;
          const deltaY = ev.clientY - startY;

          if (!this.isDraggingMode && Math.hypot(deltaX, deltaY) >= 4) {
            this.isDraggingMode = true;
            this.hasBeenMoved = true;
            // Lift off page: while dragging, switch to inactive state (peeled flap in flight)
            if (this.isActive) {
              this.setActive(false, true);
            }
          }

          if (this.isDraggingMode) {
            let nextX = Math.round(origX + deltaX);
            let nextY = Math.round(origY + deltaY);

            // Hard boundary: on mobile (< 768px), clamp X so stickers cannot escape or cause horizontal overflow
            if (typeof window !== 'undefined' && window.innerWidth < 768) {
              const minX = 8;
              const maxX = Math.max(minX, window.innerWidth - this.width - 8);
              nextX = Math.max(minX, Math.min(nextX, maxX));
            }

            this.posX = nextX;
            this.posY = nextY;
            this.render();
          }
        };

        const onUp = (ev) => {
          isDragging = false;
          try { this.rootEl.releasePointerCapture(ev.pointerId); } catch(err) {}
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);

          this.rootEl.style.zIndex = '1000';

          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (dist < 5) {
            // Pure click / tap: Toggle active state!
            this.setActive(!this.wasActiveBeforeDrag, true);
          } else {
            // Drag dropped: restore active state if initially active, or remain inactive
            if (this.wasActiveBeforeDrag) {
              this.setActive(true, true);
            } else if (this.isActive) {
              this.setActive(false, false);
            }

            // Detect if applied on card (the black box) or desk
            if (typeof window !== 'undefined' && window.StickerEngine) {
              window.StickerEngine.onStickerDropped(this);
            }
          }
          this.isDraggingMode = false;
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
    }
  }

  if (typeof window !== 'undefined') {
    window.StickerInstance = StickerInstance;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { StickerInstance, generateSquircle, EASING_FNS, lerpColor };
  }
})();
