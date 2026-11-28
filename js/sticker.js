// ====================================================
// EXACT SIMULATION STICKER CONTROLLER
// Coordinates Work, Contact, and About navigation stickers:
// - Always on top layer of the site (z-index: 1000+)
// - Zero card auto-jumping or hitbox snapping
// - Freeform placement anywhere on the page (can overlap cards & stickers)
// - If applied on a card, stays locked to that card on window resize
// - Mobile hard boundary: pushed inside so there is zero horizontal (X) overflow
// ====================================================

(function() {
  'use strict';

  function getGlobalConfig() {
    return (typeof window !== 'undefined' && window.stickerProps) ? window.stickerProps : {};
  }

  const StickerEngine = {
    stickers: new Map(),

    init() {
      // Clear any card displacement transforms so grid remains 100% natural CSS
      if (typeof document !== 'undefined') {
        const wraps = document.querySelectorAll('.grid .wrap');
        wraps.forEach(wrap => {
          wrap.style.transform = '';
          wrap.style.transition = '';
          delete wrap._cardDisplacementY;
        });
      }

      const cfg = getGlobalConfig();

      // 1. WORK Sticker (Automatically applied / active by default)
      const workEl = document.getElementById('stickerRoot');
      if (workEl && window.StickerInstance) {
        const workInstance = new window.StickerInstance('work', workEl, cfg.work);
        this.stickers.set('work', workInstance);
      }

      // 2. CONTACT Sticker (Inactive by default)
      const contactEl = document.getElementById('contactStickerRoot');
      if (contactEl && window.StickerInstance) {
        const contactInstance = new window.StickerInstance('contact', contactEl, cfg.contact);
        this.stickers.set('contact', contactInstance);
      }

      // 3. ABOUT Sticker (Inactive by default)
      const aboutEl = document.getElementById('aboutStickerRoot');
      if (aboutEl && window.StickerInstance) {
        const aboutInstance = new window.StickerInstance('about', aboutEl, cfg.about);
        this.stickers.set('about', aboutInstance);
      }

      this.bindWindowResize();
    },

    // ----------------------------------------------------
    // GET CONTENT ORIGIN (The centered project card column)
    // ----------------------------------------------------
    getContentOrigin(scrollX = 0, scrollY = 0) {
      if (typeof document !== 'undefined') {
        const firstCard = document.querySelector('.grid .wrap .inner-rect, .grid .wrap');
        if (firstCard) {
          const r = firstCard.getBoundingClientRect();
          return {
            x: r.left + scrollX,
            y: r.top + scrollY
          };
        }
      }
      return {
        x: typeof window !== 'undefined' ? Math.round(window.innerWidth / 2) : 0,
        y: scrollY + 180
      };
    },

    // ----------------------------------------------------
    // DROP HANDLER: DETECT IF APPLIED ON A CARD (BLACK BOX) OR DESK
    // ----------------------------------------------------
    onStickerDropped(sticker) {
      sticker.hasBeenMoved = true;

      const scrollX = typeof window !== 'undefined' ? (window.scrollX || window.pageXOffset || 0) : 0;
      const scrollY = typeof window !== 'undefined' ? (window.scrollY || window.pageYOffset || 0) : 0;

      const stickerBox = {
        left: sticker.posX,
        top: sticker.posY,
        right: sticker.posX + sticker.width,
        bottom: sticker.posY + sticker.height
      };

      let maxOverlapArea = 0;
      let bestCard = null;
      let bestRect = null;

      // Card anchor area is strictly the black box part (.inner-rect)
      if (typeof document !== 'undefined') {
        const blackBoxes = document.querySelectorAll('.grid .wrap .inner-rect, .inner-rect[data-sticker-surface="card"]');
        for (const blackBox of blackBoxes) {
          const r = blackBox.getBoundingClientRect();
          const cardLeft = r.left + scrollX;
          const cardTop = r.top + scrollY;
          const cardRight = r.right + scrollX;
          const cardBottom = r.bottom + scrollY;

          const overlapX = Math.max(0, Math.min(stickerBox.right, cardRight) - Math.max(stickerBox.left, cardLeft));
          const overlapY = Math.max(0, Math.min(stickerBox.bottom, cardBottom) - Math.max(stickerBox.top, cardTop));
          const area = overlapX * overlapY;

          // If dropped on the black box part with significant overlap
          if (overlapX > 15 && overlapY > 15 && area > maxOverlapArea) {
            maxOverlapArea = area;
            bestCard = blackBox;
            bestRect = { left: cardLeft, top: cardTop };
          }
        }
      }

      if (bestCard && bestRect) {
        // Applied on card (black box): lock relative offset so it stays locked strictly to this card!
        sticker.attachedCard = bestCard;
        sticker.cardOffsetX = sticker.posX - bestRect.left;
        sticker.cardOffsetY = sticker.posY - bestRect.top;
        sticker.deskOffsetX = null;
        sticker.deskOffsetY = null;
      } else {
        // Dropped on page desk / background: lock relative to the centered content column!
        sticker.attachedCard = null;
        sticker.cardOffsetX = 0;
        sticker.cardOffsetY = 0;
        const origin = this.getContentOrigin(scrollX, scrollY);
        sticker.deskOffsetX = sticker.posX - origin.x;
        sticker.deskOffsetY = sticker.posY - origin.y;
      }

      // Hard boundary check on mobile screens (< 768px)
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        const minX = 8;
        const maxX = Math.max(minX, window.innerWidth - sticker.width - 8);
        sticker.posX = Math.max(minX, Math.min(sticker.posX, maxX));
        if (sticker.deskOffsetX != null) {
          const origin = this.getContentOrigin(scrollX, scrollY);
          sticker.deskOffsetX = sticker.posX - origin.x;
        }
        sticker.render();
      }
    },

    // ----------------------------------------------------
    // WINDOW RESIZE TRACKING: RELATIVE POSITIONING
    // ----------------------------------------------------
    bindWindowResize() {
      const handleResize = () => {
        const scrollX = typeof window !== 'undefined' ? (window.scrollX || window.pageXOffset || 0) : 0;
        const scrollY = typeof window !== 'undefined' ? (window.scrollY || window.pageYOffset || 0) : 0;

        for (const sticker of this.stickers.values()) {
          if (sticker.isDraggingMode) continue;

          if (sticker.attachedCard) {
            // Applied on a card: stays locked strictly to that card on resize!
            const r = sticker.attachedCard.getBoundingClientRect();
            sticker.posX = Math.round(r.left + scrollX + sticker.cardOffsetX);
            sticker.posY = Math.round(r.top + scrollY + sticker.cardOffsetY);
          } else if (sticker.hasBeenMoved) {
            // Moved on the desk: stays locked relative to the centered content column!
            const origin = this.getContentOrigin(scrollX, scrollY);
            sticker.posX = Math.round(origin.x + (sticker.deskOffsetX != null ? sticker.deskOffsetX : 0));
            sticker.posY = Math.round(origin.y + (sticker.deskOffsetY != null ? sticker.deskOffsetY : 0));
          } else {
            // Un-moved: maintain clean header column positioning
            const initPos = sticker.calculateInitialPosition();
            sticker.posX = initPos.x;
            sticker.posY = initPos.y;
          }

          // On mobile screens (< 768px): push inside so there is zero horizontal X overflow
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            const minX = 8;
            const maxX = Math.max(minX, window.innerWidth - sticker.width - 8);
            sticker.posX = Math.max(minX, Math.min(sticker.posX, maxX));
          }

          sticker.render();
        }
      };

      if (typeof window !== 'undefined') {
        window.addEventListener('resize', handleResize);
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', handleResize);
        }
      }
    }
  };

  if (typeof window !== 'undefined') {
    window.StickerEngine = StickerEngine;
    window.StickerController = StickerEngine;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => StickerEngine.init());
    } else {
      StickerEngine.init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { StickerEngine };
  }
})();
