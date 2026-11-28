// ====================================================
// CARD ACCESSIBILITY & KEYBOARD NAVIGATION MODULE
// Manages Tab focus nudging, Enter/Space activation,
// and screen-reader accessibility for diamond action buttons.
// ====================================================

(function() {
  'use strict';

  const CardAccessibility = {
    setupKeyboardNavigation(options) {
      const {
        buttons,
        activeKeys,
        focusNudge,
        buttonLabels,
        defaultBehindText,
        setTextFn,
        state,
        greenPeelOpenState,
        activeFlapOpenState,
        render,
        gestures,
        buttonTextProps
      } = options;

      const { sqA, sqB, sqC } = buttons;
      const fakeCursor = { x: 0, y: 0 };

      const textProps = buttonTextProps || (typeof CardConfig !== 'undefined' ? CardConfig.buttonTextProps : null) || {};
      const btnCfgA = textProps.buttons && textProps.buttons.sqA;
      const btnCfgB = textProps.buttons && textProps.buttons.sqB;
      const btnCfgC = textProps.buttons && textProps.buttons.sqC;
      const fontA = (btnCfgA && (btnCfgA.behindFont || btnCfgA.font || btnCfgA.fontFamily)) || null;
      const fontB = (btnCfgB && (btnCfgB.behindFont || btnCfgB.font || btnCfgB.fontFamily)) || null;
      const fontC = (btnCfgC && (btnCfgC.behindFont || btnCfgC.font || btnCfgC.fontFamily)) || null;
      const sizeA = (btnCfgA && btnCfgA.behindSize) || null;
      const sizeB = (btnCfgB && btnCfgB.behindSize) || null;
      const sizeC = (btnCfgC && btnCfgC.behindSize) || null;
      const spaceA = (btnCfgA && btnCfgA.behindSpacing) || null;
      const spaceB = (btnCfgB && btnCfgB.behindSpacing) || null;
      const spaceC = (btnCfgC && btnCfgC.behindSpacing) || null;

      // Keyboard Tab order: View (sqB) -> Magic (sqA) -> Love (sqC)
      [sqB, sqA, sqC].forEach(sq => {
        if (!sq) return;
        const key = sq === sqA ? 'sqA' : sq === sqB ? 'sqB' : 'sqC';
        if (!activeKeys.includes(key)) return;

        sq.addEventListener('focus', () => {
          let targetX = 0, targetY = 0;
          if (sq === sqA && focusNudge.sqA) { targetX = focusNudge.sqA.x; targetY = focusNudge.sqA.y; }
          if (sq === sqB && focusNudge.sqB) { targetX = focusNudge.sqB.x; targetY = focusNudge.sqB.y; }
          if (sq === sqC && focusNudge.sqC) { targetX = focusNudge.sqC.x; targetY = focusNudge.sqC.y; }

          if (sq === sqA) {
            setTextFn(buttonLabels.sqA || 'Magic', fontA, sizeA, spaceA);
            if (window.TypingEngine && window.TypingEngine.react) window.TypingEngine.react('btnTech');
          }
          if (sq === sqB) {
            setTextFn(defaultBehindText || buttonLabels.sqB || 'Project 1', fontB, sizeB, spaceB);
            if (window.TypingEngine && window.TypingEngine.react) window.TypingEngine.react('btnView');
          }
          if (sq === sqC) {
            setTextFn(buttonLabels.sqC || 'Love', fontC, sizeC, spaceC);
            if (window.TypingEngine && window.TypingEngine.react) window.TypingEngine.react('btnArt');
          }

          // If the flap was closed or returning to resting position,
          // ensure fakeCursor starts cleanly from (0, 0) instead of stale coordinates
          // from the previously selected button on an earlier pass!
          if (!state.opacity || state.opacity < 0.2) {
            fakeCursor.x = 0;
            fakeCursor.y = 0;
          }

          gestures.setDragging(true);
          gestures.setStartCoords(0, 0);

          if (window.gsap) {
            gsap.killTweensOf(fakeCursor);
            gsap.killTweensOf(state);

            gsap.to(state, {
              duration: 0.3,
              ...greenPeelOpenState,
              ...activeFlapOpenState,
              opacity: 1,
              onUpdate: render
            });

            gsap.to(fakeCursor, {
              x: targetX,
              y: targetY,
              duration: 0.35,
              ease: "power2.out",
              onUpdate: () => {
                gestures.handleMouseMove({ clientX: fakeCursor.x, clientY: fakeCursor.y, type: 'fake', isInstant: true });
              },
              onComplete: () => {
                gestures.setLockedButton(sq);
              }
            });
          }
        });

        sq.addEventListener('blur', () => {
          gestures.setLockedButton(null);
          gestures.setDragging(true);
          setTextFn(defaultBehindText);
          if (window.gsap) gsap.killTweensOf(fakeCursor);
          gestures.handleMouseUp({ type: 'fake', isAbort: true });

          // When focus leaves the card buttons, cleanly reset fakeCursor to (0, 0)
          // so returning to this card starts with a smooth, jank-free peel
          setTimeout(() => {
            const active = document.activeElement;
            const isButton = active && (active === sqA || active === sqB || active === sqC);
            if (!isButton) {
              fakeCursor.x = 0;
              fakeCursor.y = 0;
              if (gestures.reset) gestures.reset();
              if (window.TypingEngine && window.TypingEngine.react) window.TypingEngine.resetToDefaultAfter(300);
            }
          }, 40);
        });

        sq.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            gestures.setLockedButton(sq);
            gestures.setDragging(true);
            gestures.handleMouseUp({ type: 'fake' });
          }
        });
      });
    }
  };

  window.CardAccessibility = CardAccessibility;
})();
