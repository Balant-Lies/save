// ====================================================
// UNIVERSAL TRAVELING MARQUEE SELECTOR ENGINE (LINE ONLY)
// - A single, universal dual-stream selector reticle
// - Resides on the "balant" header badge by default
// - Travels to any focused element on Tab navigation
// - Pure, crisp, transparent line-only outline (no color inversion)
// - Fully reactive to window.marqueeProps
// ====================================================

(function() {
  'use strict';

  function resolvePadding(cfg, target, isHome) {
    if (isHome) {
      if (typeof cfg.padding === 'number') {
        return { top: cfg.padding, right: cfg.padding, bottom: cfg.padding, left: cfg.padding };
      }
      const p = cfg.padding || {};
      return {
        top: p.top !== undefined ? p.top : 4,
        right: p.right !== undefined ? p.right : 4,
        bottom: p.bottom !== undefined ? p.bottom : 4,
        left: p.left !== undefined ? p.left : 4,
      };
    }

    // Dynamic padding for cards (.wrap)
    if (target && target.classList && target.classList.contains('wrap')) {
      if (typeof cfg.cardPadding === 'number') {
        return { top: cfg.cardPadding, right: cfg.cardPadding, bottom: cfg.cardPadding, left: cfg.cardPadding };
      }
      const cp = cfg.cardPadding || {};
      return {
        top: cp.top !== undefined ? cp.top : 8,
        right: cp.right !== undefined ? cp.right : 8,
        bottom: cp.bottom !== undefined ? cp.bottom : 8,
        left: cp.left !== undefined ? cp.left : 8,
      };
    }

    // Dynamic padding for buttons (sq-A, sq-B, sq-C, button, [role="button"])
    const isButton = (target && target.matches && (
      target.matches('.sq-A, .sq-B, .sq-C, g[tabindex], button, [role="button"], a.button, .btn, .sq-path')
    )) || (target && target.closest && (
      target.closest('.sq-A') || target.closest('.sq-B') || target.closest('.sq-C')
    ));

    if (isButton) {
      if (typeof cfg.buttonPadding === 'number') {
        return { top: cfg.buttonPadding, right: cfg.buttonPadding, bottom: cfg.buttonPadding, left: cfg.buttonPadding };
      }
      const bp = cfg.buttonPadding || {};
      return {
        top: bp.top !== undefined ? bp.top : 0,
        right: bp.right !== undefined ? bp.right : 0,
        bottom: bp.bottom !== undefined ? bp.bottom : 0,
        left: bp.left !== undefined ? bp.left : 0,
      };
    }

    // Default for any other target
    if (typeof cfg.padding === 'number') {
      return { top: cfg.padding, right: cfg.padding, bottom: cfg.padding, left: cfg.padding };
    }
    const p = cfg.padding || {};
    return {
      top: p.top !== undefined ? p.top : 2,
      right: p.right !== undefined ? p.right : 2,
      bottom: p.bottom !== undefined ? p.bottom : 2,
      left: p.left !== undefined ? p.left : 2,
    };
  }

  const MarqueeEngine = {
    sectionEl: null,
    homeBadgeEl: null,
    reticleEl: null,
    svgEl: null,
    branch1: null,
    branch2: null,

    currentTarget: null,
    badgePosX: 0,
    badgePosY: 0,
    isDraggingBadge: false,
    isKeyboardNav: false,
    animFrameId: null,

    showReticle() {
      if (this.reticleEl) {
        this.reticleEl.classList.remove('is-hidden');
      }
    },

    hideReticle() {
      if (this.reticleEl) {
        this.reticleEl.classList.add('is-hidden');
      }
    },

    init() {
      const cfg = (typeof window !== 'undefined' && window.marqueeProps) ? window.marqueeProps : {};
      this.sectionEl = document.getElementById('topSection') || document.querySelector('.top-section');
      this.homeBadgeEl = document.getElementById('marqueeBadge') || document.querySelector('.marquee-badge-box');

      // 1. If showBadge is false, hide the photo badge
      if (cfg.showBadge === false && this.homeBadgeEl) {
        if (this.homeBadgeEl.style) this.homeBadgeEl.style.display = 'none';
        if (this.homeBadgeEl.classList && this.homeBadgeEl.classList.add) this.homeBadgeEl.classList.add('is-hidden');
      }

      // 2. If both photo badge and typing text are disabled, collapse/hide the top section
      const isTypingEnabled = (typeof window !== 'undefined' && window.typingProps && window.typingProps.enabled !== false);
      if (cfg.showBadge === false && !isTypingEnabled && this.sectionEl) {
        if (this.sectionEl.style) this.sectionEl.style.display = 'none';
        if (this.sectionEl.classList && this.sectionEl.classList.add) this.sectionEl.classList.add('is-hidden');
      }

      this.createUniversalReticle(cfg);
      this.applyStyles(cfg);

      // Make all cards focusable for Tab navigation
      document.querySelectorAll('.wrap').forEach((wrap, index) => {
        if (!wrap.hasAttribute('tabindex')) {
          wrap.setAttribute('tabindex', '0');
          wrap.setAttribute('role', 'region');
          wrap.setAttribute('aria-label', `Project Card ${index + 1}`);
        }
      });

      // Check whether home badge should have the initial highlight on load
      const canHighlightHome = (cfg.initialHighlight !== false && cfg.showBadge !== false && this.homeBadgeEl && this.homeBadgeEl.style.display !== 'none');

      if (canHighlightHome) {
        this.currentTarget = this.homeBadgeEl;
        this.showReticle();
        this.moveToTarget(this.homeBadgeEl, true);

        // Ensure dimensions sync once image is loaded
        const img = this.homeBadgeEl.querySelector('.top-badge-img');
        if (img) {
          if (img.complete) {
            this.moveToTarget(this.homeBadgeEl, true);
          } else {
            img.addEventListener('load', () => this.moveToTarget(this.homeBadgeEl, true));
          }
        }
      } else {
        // Start completely unhighlighted and hidden by default
        this.currentTarget = null;
        this.hideReticle();
      }

      // Bind drag on home badge (only if draggable and badge is shown)
      if (cfg.draggable !== false && cfg.showBadge !== false && this.homeBadgeEl) {
        this.bindBadgeDrag(cfg);
      }

      // Bind universal focus traveling (always active for Tab keyboard nav)
      if (cfg.followFocus !== false) {
        this.bindFocusTravel(cfg);
      }

      this.bindWindowResize();
    },

    createUniversalReticle(cfg) {
      // Remove any existing reticle
      const existing = document.getElementById('marqueeUniversalReticle');
      if (existing) existing.remove();

      this.reticleEl = document.createElement('div');
      this.reticleEl.id = 'marqueeUniversalReticle';
      this.reticleEl.className = 'marquee-universal-reticle is-hidden';

      // SVG Container for Dual-Branch Marching Ants
      this.svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      this.svgEl.setAttribute('class', 'marquee-reticle-svg');

      this.branch1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      this.branch1.setAttribute('class', 'marquee-branch marquee-branch-1');

      this.branch2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      this.branch2.setAttribute('class', 'marquee-branch marquee-branch-2');

      this.svgEl.appendChild(this.branch1);
      this.svgEl.appendChild(this.branch2);
      this.reticleEl.appendChild(this.svgEl);

      document.body.appendChild(this.reticleEl);
    },

    applyStyles(cfg) {
      const root = document.documentElement;
      const dash = cfg.dashLength !== undefined ? cfg.dashLength : 6;
      const gap = cfg.dashGap !== undefined ? cfg.dashGap : 4;
      const width = cfg.strokeWidth !== undefined ? cfg.strokeWidth : 1.5;
      const color = cfg.strokeColor || '#111111';
      const speed = cfg.speed !== undefined ? cfg.speed : 0.35;
      const travelSpeed = cfg.travelSpeed !== undefined ? cfg.travelSpeed : 0.22;
      const cycle = -(dash + gap) * 2;

      root.style.setProperty('--marquee-dash-array', `${dash}px ${gap}px`);
      root.style.setProperty('--marquee-width', `${width}px`);
      root.style.setProperty('--marquee-stroke', color);
      root.style.setProperty('--marquee-speed', `${speed}s`);
      root.style.setProperty('--marquee-cycle', `${cycle}px`);
      root.style.setProperty('--marquee-travel-speed', `${travelSpeed}s`);

      if (this.reticleEl) {
        if (cfg.invertOutline === false) {
          this.reticleEl.classList.add('is-solid-stroke');
        } else {
          this.reticleEl.classList.remove('is-solid-stroke');
        }
      }
    },

    getMeasureElement(target) {
      if (!target || target === this.homeBadgeEl) return target;

      // Cards (.wrap) must ALWAYS be measured as the full card container,
      // NEVER descend into child action button paths!
      if (target.classList && target.classList.contains('wrap')) {
        return target;
      }

      // Strictly measure the diamond outline path (.sq-path) ONLY when the target itself
      // is an action button (sq-A, sq-B, sq-C, or has role="button" inside the SVG)
      // so the selector snugly hugs the button without swallowing attached label pills or icon containers
      if (target.matches && target.matches('g[tabindex], [role="button"], .sq-A, .sq-B, .sq-C')) {
        const sqPath = target.querySelector('.sq-path');
        if (sqPath) return sqPath;
      }
      if (target.classList && target.classList.contains('sq-path')) {
        return target;
      }
      return target;
    },

    moveToTarget(target, isInstant = false) {
      if (!this.reticleEl || !target) return;
      this.currentTarget = target;
      const cfg = window.marqueeProps || {};
      const isHome = (target === this.homeBadgeEl);
      const pad = resolvePadding(cfg, target, isHome);

      const measureEl = this.getMeasureElement(target);
      let r = measureEl.getBoundingClientRect();
      if ((!r.width || !r.height) && measureEl !== target) {
        r = target.getBoundingClientRect();
      }

      const scrollX = window.scrollX || window.pageXOffset || 0;
      const scrollY = window.scrollY || window.pageYOffset || 0;

      const boxW = Math.max(4, Math.round(r.width + pad.left + pad.right));
      const boxH = Math.max(4, Math.round(r.height + pad.top + pad.bottom));
      const targetX = Math.round(r.left + scrollX - pad.left);
      const targetY = Math.round(r.top + scrollY - pad.top);

      if (isInstant) {
        this.reticleEl.classList.add('is-dragging-fast');
      } else {
        this.reticleEl.classList.remove('is-dragging-fast');
      }

      this.reticleEl.style.width = `${boxW}px`;
      this.reticleEl.style.height = `${boxH}px`;
      this.reticleEl.style.transform = `translate(${targetX}px, ${targetY}px)`;

      this.svgEl.setAttribute('width', boxW);
      this.svgEl.setAttribute('height', boxH);
      this.svgEl.setAttribute('viewBox', `0 0 ${boxW} ${boxH}`);

      // Branch 1: Top-Left (0,0) -> Top-Right (boxW, 0) -> Bottom-Right (boxW, boxH)
      this.branch1.setAttribute('d', `M 0 0 L ${boxW} 0 L ${boxW} ${boxH}`);

      // Branch 2: Top-Left (0,0) -> Bottom-Left (0, boxH) -> Bottom-Right (boxW, boxH)
      this.branch2.setAttribute('d', `M 0 0 L 0 ${boxH} L ${boxW} ${boxH}`);
    },

    bindBadgeDrag(cfg) {
      if (!this.homeBadgeEl) return;
      let startX = 0, startY = 0;
      let origX = 0, origY = 0;

      const onPointerDown = (e) => {
        // Image is not movable on mobile screens (<= 768px)
        const isMobile = window.innerWidth <= 768 || (window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
        if (isMobile) return;

        this.isDraggingBadge = true;
        this.showReticle();
        startX = e.clientX;
        startY = e.clientY;
        origX = this.badgePosX;
        origY = this.badgePosY;

        this.homeBadgeEl.classList.add('is-dragging');
        try { this.homeBadgeEl.setPointerCapture(e.pointerId); } catch(err) {}

        // Snap reticle to badge instantly if it was elsewhere
        this.currentTarget = this.homeBadgeEl;
        this.moveToTarget(this.homeBadgeEl, true);

        if (window.TypingEngine && window.TypingEngine.react) {
          window.TypingEngine.react('draggingBadge');
        }

        const onPointerMove = (ev) => {
          if (!this.isDraggingBadge) return;
          const dx = ev.clientX - startX;
          const dy = ev.clientY - startY;

          let nextX = origX + dx;
          let nextY = origY + dy;

          if (this.sectionEl) {
            const sec = this.sectionEl.getBoundingClientRect();
            const badge = this.homeBadgeEl.getBoundingClientRect();
            const halfW = (sec.width - badge.width) / 2;
            const halfH = (sec.height - badge.height) / 2;

            nextX = Math.max(-halfW, Math.min(nextX, halfW));
            nextY = Math.max(-halfH, Math.min(nextY, halfH));
          }

          this.badgePosX = Math.round(nextX);
          this.badgePosY = Math.round(nextY);
          this.homeBadgeEl.style.transform = `translate(${this.badgePosX}px, ${this.badgePosY}px)`;

          // Pin the reticle 1:1 synchronously with zero lag
          this.moveToTarget(this.homeBadgeEl, true);
        };

        const onPointerUp = (ev) => {
          this.isDraggingBadge = false;
          this.homeBadgeEl.classList.remove('is-dragging');
          try { this.homeBadgeEl.releasePointerCapture(ev.pointerId); } catch(err) {}
          window.removeEventListener('pointermove', onPointerMove);
          window.removeEventListener('pointerup', onPointerUp);
          window.removeEventListener('pointercancel', onPointerUp);
          this.moveToTarget(this.homeBadgeEl, true);

          if (window.TypingEngine && window.TypingEngine.react) {
            window.TypingEngine.react('badgeReleased');
            window.TypingEngine.resetToDefaultAfter();
          }
        };

        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        window.addEventListener('pointercancel', onPointerUp);
      };

      this.homeBadgeEl.addEventListener('pointerdown', onPointerDown);
    },

    bindFocusTravel(cfg) {
      // 1. Detect keyboard navigation (Tab, Arrow keys)
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' || e.key.startsWith('Arrow')) {
          this.isKeyboardNav = true;
        }
      });

      // 2. Hide when clicking anywhere with mouse/touch, EXCEPT on the balant photo (on desktop if shown)
      window.addEventListener('pointerdown', (e) => {
        const isMobile = window.innerWidth <= 768 || (window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
        const isBadgeVisible = (cfg.showBadge !== false) && this.homeBadgeEl && this.homeBadgeEl.style.display !== 'none';
        const isBadgeClick = isBadgeVisible && e.target && (e.target === this.homeBadgeEl || (e.target.closest && e.target.closest('#marqueeBadge')));
        if (isBadgeClick && !isMobile) {
          // Clicked on balant photo: make it appear on balant photo (desktop only)
          this.showReticle();
          this.currentTarget = this.homeBadgeEl;
          this.moveToTarget(this.homeBadgeEl, false);
        } else {
          // Clicked anywhere else or on mobile: hide selector so it won't be visible during normal touch browsing
          this.isKeyboardNav = false;
          this.hideReticle();
        }
      });

      // 3. Travel to whatever element receives focus
      document.addEventListener('focusin', (e) => {
        const target = e.target;
        if (!target) return;

        // Check if target is interactive (card, button, badge, link, etc.)
        const isButton = target.matches && target.matches('g[tabindex], button, a, input, [role="button"], .sq-A, .sq-B, .sq-C');
        const isCard = target.classList && target.classList.contains('wrap');
        const isBadgeVisible = (cfg.showBadge !== false) && this.homeBadgeEl && this.homeBadgeEl.style.display !== 'none';
        const isBadge = isBadgeVisible && (target === this.homeBadgeEl || (target.closest && target.closest('#marqueeBadge')));

        if (isButton || isCard || isBadge) {
          this.currentTarget = isBadge ? this.homeBadgeEl : target;

          // Only show and glide if in keyboard navigation mode or if focusing the badge
          if (this.isKeyboardNav || isBadge) {
            this.showReticle();
            this.moveToTarget(this.currentTarget, false);
          }

          // If it's a card button, track position as the flap opens
          if (isButton && this.currentTarget.closest && this.currentTarget.closest('.wrap')) {
            this.trackMovingTarget(this.currentTarget);
          }
        }
      });

      // 4. When focus leaves, return smoothly to home badge (if shown) or hide
      document.addEventListener('focusout', () => {
        setTimeout(() => {
          const active = document.activeElement;
          if (!active || active === document.body) {
            const isBadgeVisible = (cfg.showBadge !== false) && this.homeBadgeEl && this.homeBadgeEl.style.display !== 'none';
            if (isBadgeVisible && cfg.initialHighlight !== false) {
              this.currentTarget = this.homeBadgeEl;
              this.moveToTarget(this.homeBadgeEl, false);
              if (!this.isKeyboardNav) {
                this.hideReticle();
              }
            } else {
              this.currentTarget = null;
              this.hideReticle();
            }
          }
        }, 80);
      });
    },

    trackMovingTarget(target) {
      if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
      let frames = 0;
      const track = () => {
        if (this.currentTarget === target && frames < 40) {
          this.moveToTarget(target, true);
          frames++;
          this.animFrameId = requestAnimationFrame(track);
        }
      };
      this.animFrameId = requestAnimationFrame(track);
    },

    bindWindowResize() {
      window.addEventListener('resize', () => {
        const isMobile = window.innerWidth <= 768 || (window.matchMedia && window.matchMedia('(max-width: 768px)').matches);
        if (isMobile) {
          this.badgePosX = 0;
          this.badgePosY = 0;
          if (this.homeBadgeEl) {
            this.homeBadgeEl.style.transform = 'translate(0px, 0px)';
          }
          if (!this.isKeyboardNav) {
            this.hideReticle();
          }
        }
        if (this.currentTarget) {
          this.moveToTarget(this.currentTarget, true);
        }
      });

      window.addEventListener('scroll', () => {
        if (this.currentTarget) {
          this.moveToTarget(this.currentTarget, true);
        }
      }, { passive: true });
    }
  };

  window.updateMarquee = function(newProps) {
    if (!window.marqueeProps) window.marqueeProps = {};
    Object.assign(window.marqueeProps, newProps);
    MarqueeEngine.applyStyles(window.marqueeProps);
    if (MarqueeEngine.currentTarget) {
      MarqueeEngine.moveToTarget(MarqueeEngine.currentTarget, false);
    }
  };

  window.MarqueeEngine = MarqueeEngine;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => MarqueeEngine.init());
  } else {
    MarqueeEngine.init();
  }
})();
