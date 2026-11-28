// ====================================================
// WIDESCREEN / BIG MONITOR ADAPTER
// When someone visits on a wide/large monitor:
// 1. Types: "quite wide monitor, give me a sec"
// 2. Waits ~1 second
// 3. Smoothly adjusts layout into a 4-column panoramic row
// 4. Types: " thats better."
// ====================================================

(function() {
  const WidescreenAdapter = {
    isWidescreenApplied: false,
    hasRunSequence: false,
    adjustTimerId: null,
    praiseTimerId: null,

    init() {
      const cfg = (typeof window !== 'undefined' && window.typingProps && window.typingProps.widescreenAdapter) || {};
      if (cfg.enabled === false) {
        if (typeof document !== 'undefined' && document.body) {
          document.body.classList.remove('is-widescreen');
        }
        return;
      }

      this.bindResizeListener(cfg);

      // Check on initial load
      this.checkAndTrigger(cfg, true);
    },

    isWidescreen(threshold) {
      if (typeof window === 'undefined') return false;
      const th = (typeof threshold === 'number') ? threshold : 1600;
      return window.innerWidth >= th;
    },

    // Distinguish between actual physical large screen vs someone zooming out in the browser
    isPhysicalLargeMonitor() {
      if (typeof window === 'undefined' || !window.screen) return false;
      // On real wide monitors, the hardware display width is >= 1680 (e.g. 1920, 2560, 3440, 4K)
      return window.screen.width >= 1680;
    },

    isBrowserZoomedOut() {
      if (typeof window === 'undefined' || !window.screen) return false;
      // If window.innerWidth is huge, but physical screen.width is smaller (< 1600),
      // the visitor simply zoomed out using Ctrl - !
      return window.innerWidth >= 1600 && window.screen.width < 1600;
    },

    hasMultipleMonitors() {
      if (typeof window === 'undefined') return false;
      // Modern Multi-Screen Window Placement API (supported in Chromium/Edge)
      if (window.screen && typeof window.screen.isExtended === 'boolean') {
        return window.screen.isExtended;
      }
      return false;
    },

    checkAndTrigger(cfg, isInitialLoad) {
      const threshold = (typeof cfg.threshold === 'number') ? cfg.threshold : 1600;

      if (this.isWidescreen(threshold)) {
        if (!this.hasRunSequence && !this.isWidescreenApplied) {
          this.triggerWidescreenSequence(cfg);
        }
      } else {
        // Interruption handling: if window is shrunk below threshold while sequence was pending, abort!
        if (this.adjustTimerId) {
          clearTimeout(this.adjustTimerId);
          this.adjustTimerId = null;
        }
        if (this.praiseTimerId) {
          clearTimeout(this.praiseTimerId);
          this.praiseTimerId = null;
        }

        // If widescreen was already applied, smoothly revert to standard 2-column layout
        if (this.isWidescreenApplied) {
          this.revertLayout();
        }
      }
    },

    triggerWidescreenSequence(cfg) {
      this.hasRunSequence = true;
      const threshold = (typeof cfg.threshold === 'number') ? cfg.threshold : 1600;

      const engine = (typeof window !== 'undefined') ? window.TypingEngine : null;
      const r = (window.typingProps && window.typingProps.reactions) || {};
      const noticePhrase = r.widescreenNotice || 'quite wide monitor, give me a sec';
      const adjustedPhrase = r.widescreenAdjusted || ' thats better.';

      const delayBeforeAdjust = (typeof cfg.delayBeforeAdjust === 'number') ? cfg.delayBeforeAdjust : 1000;
      const delayBeforeAdjustedPhrase = (typeof cfg.delayBeforeAdjustedPhrase === 'number') ? cfg.delayBeforeAdjustedPhrase : 500;

      const runAdjustment = () => {
        // Step 2: Wait "after a second and stuff" (~1000ms), then adjust layout
        this.adjustTimerId = setTimeout(() => {
          // If interrupted (e.g. resized back smaller before adjustment), abort!
          if (!this.isWidescreen(threshold)) return;

          // Step 3: Smoothly adjust the layout to widescreen!
          this.applyWidescreenLayout();

          // Step 4: Say " thats better."
          this.praiseTimerId = setTimeout(() => {
            if (!this.isWidescreen(threshold)) return;
            if (engine && typeof engine.reactDirect === 'function') {
              engine.reactDirect(adjustedPhrase, 'widescreenAdjusted');
            }
          }, delayBeforeAdjustedPhrase);
        }, delayBeforeAdjust);
      };

      // Step 1: Tell the user: "quite wide monitor, give me a sec"
      if (engine && typeof engine.reactDirect === 'function') {
        engine.reactDirect(noticePhrase, 'widescreenNotice', () => {
          runAdjustment();
        });
      } else {
        runAdjustment();
      }
    },

    applyWidescreenLayout() {
      this.isWidescreenApplied = true;
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.add('is-widescreen');
      }

      // Notify window & marquee selector that positions shifted
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('resize'));
        if (window.MarqueeSelection && typeof window.MarqueeSelection.sync === 'function') {
          window.MarqueeSelection.sync();
        }
      }
    },

    revertLayout() {
      this.isWidescreenApplied = false;
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('is-widescreen');
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('resize'));
      }
    },

    bindResizeListener(cfg) {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          this.checkAndTrigger(cfg, false);
        }, 200);
      }, { passive: true });
    }
  };

  if (typeof window !== 'undefined') {
    window.WidescreenAdapter = WidescreenAdapter;

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => WidescreenAdapter.init());
    } else {
      WidescreenAdapter.init();
    }
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { WidescreenAdapter };
  }
})();
