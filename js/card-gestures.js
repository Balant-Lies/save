// ====================================================
// CARD GESTURES & DRAG PHYSICS MODULE
// Manages tactile mouse & touch drag physics, mobile hold delay,
// natural click-to-view emulation, and release snap-back tweens.
// ====================================================

(function () {
  'use strict';

  const CardGestures = {
    setup(card, wrap, options) {
      const {
        state,
        cardProps,
        buttons,
        offsets,
        buttonLabels,
        defaultBehindText,
        setTextFn,
        buttonProximityProps,
        effectiveSummaryProps,
        buttonTextProps,
        effectiveEyeProps,
        effectiveLoveProps,
        greenPeelClosedState,
        greenPeelOpenState,
        activeFlapOpenState,
        flapClosedState,
        activeKeys,
        routes,
        focusNudge,
        CLICK_DRAG_X = 100,
        CLICK_DRAG_Y = 80,
        MOBILE_HOLD_DELAY = 150,
        transitionProps,
        behindTextEl,
        textState,
        render
      } = options;

      const { sqA, sqB, sqC } = buttons;

      let isDragging = false;
      let isFlyingAway = false;
      let currentMouseX = 0;
      let currentMouseY = 0;
      let startX = 0;
      let startY = 0;
      let lockedButton = null;
      let initialPressX = 0;
      let initialPressY = 0;
      let pointerDownTime = 0;
      let holdTimer = null;
      let isCardPress = false;
      let canPeel = true;
      let activeCardRect = null;
      let moveRafId = null;
      let moveIsTouch = false;

      const duration = 0.4;
      const customEase = "back.out(1.2)";
      const effectiveOpenPeel = {
        ...greenPeelClosedState,
        ...greenPeelOpenState,
        ...activeFlapOpenState
      };
      const baseP1x = effectiveOpenPeel.innerP1x !== undefined ? effectiveOpenPeel.innerP1x : 60;
      const baseP1y = effectiveOpenPeel.innerP1y !== undefined ? effectiveOpenPeel.innerP1y : 0;
      const baseP2x = effectiveOpenPeel.innerP2x !== undefined ? effectiveOpenPeel.innerP2x : 60;
      const baseP2y = effectiveOpenPeel.innerP2y !== undefined ? effectiveOpenPeel.innerP2y : 60;
      const baseP3x = effectiveOpenPeel.innerP3x !== undefined ? effectiveOpenPeel.innerP3x : 0;
      const baseP3y = effectiveOpenPeel.innerP3y !== undefined ? effectiveOpenPeel.innerP3y : 60;

      function updateProximity() {
        // If flyaway animation is running or card is not dragging, NEVER recompute proximity!
        if (!isDragging || isFlyingAway) return;
        if (isCardPress && !canPeel) return;

        lockedButton = CardButtons.evaluateProximity({
          buttons,
          state,
          mouse: { x: currentMouseX, y: currentMouseY },
          offsets,
          buttonLabels,
          defaultBehindText,
          setTextFn,
          proximityProps: buttonProximityProps,
          summaryProps: effectiveSummaryProps,
          buttonTextProps,
          eyeProps: effectiveEyeProps,
          loveProps: effectiveLoveProps,
          cardRect: activeCardRect
        });
      }

      function applyPeelFrame() {
        moveRafId = null;
        if (!isDragging || isFlyingAway) return;

        const rawDx = startX - currentMouseX;
        const rawDy = startY - currentMouseY;

        const dragMultiplier = moveIsTouch ? 1.6 : 1.0;
        const computedDx = rawDx > 0 ? rawDx * dragMultiplier : rawDx;
        const computedDy = rawDy > 0 ? rawDy * dragMultiplier : rawDy;

        const dragDistanceX = Math.max(-cardProps.clipX, computedDx);
        const dragDistanceY = Math.max(-cardProps.clipY, computedDy);

        const swayX = Math.sin(dragDistanceY * 0.05) * 12;
        const swayY = Math.sin(dragDistanceX * 0.05) * 12;

        if (window.gsap) {
          gsap.killTweensOf(state, 'clipX,clipY,innerP1x,innerP1y,innerP2x,innerP2y,innerP3x,innerP3y');
        }
        state.clipX = Math.max(0, cardProps.clipX + dragDistanceX + swayX);
        state.clipY = Math.max(0, cardProps.clipY + dragDistanceY + swayY);
        state.innerP1x = Math.max(0, baseP1x + dragDistanceX + swayX);
        state.innerP1y = Math.max(0, baseP1y);
        state.innerP3x = Math.max(0, baseP3x);
        state.innerP3y = Math.max(0, baseP3y + dragDistanceY + swayY);
        state.innerP2x = Math.max(0, baseP2x + dragDistanceX);
        state.innerP2y = Math.max(0, baseP2y + dragDistanceY);
        if (typeof render === 'function') render();
      }

      // THE PROXIMITY LOGIC (Mouse / Touch move)
      function handleMouseMove(e) {
        if (!isDragging) return;

        const isRealEvent = e && e.type && e.type !== 'fake';

        if (isRealEvent) {
          moveIsTouch = !!(e && e.touches);
          currentMouseX = moveIsTouch ? e.touches[0].clientX : e.clientX;
          currentMouseY = moveIsTouch ? e.touches[0].clientY : e.clientY;

          if (!canPeel) {
            const moveDist = Math.hypot(currentMouseX - initialPressX, currentMouseY - initialPressY);
            if (moveDist > 10) {
              isDragging = false;
              handleMouseUp({ isAbort: true });
              return;
            }
            return;
          }

          if (e.cancelable && e.preventDefault) e.preventDefault();
        } else {
          moveIsTouch = false;
          currentMouseX = e.clientX;
          currentMouseY = e.clientY;
        }

        if (e && e.isInstant) {
          applyPeelFrame();
          return;
        }

        if (!moveRafId && typeof requestAnimationFrame === 'function') {
          moveRafId = requestAnimationFrame(applyPeelFrame);
        } else if (typeof requestAnimationFrame !== 'function') {
          applyPeelFrame();
        }
      }

      // THE RELEASE LOGIC
      function handleMouseUp(e) {
        document.body.classList.remove('is-peeling');
        if (moveRafId && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(moveRafId);
          moveRafId = null;
        }
        if (!isDragging) return;
        isDragging = false;
        activeCardRect = null;

        clearTimeout(holdTimer);

        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('touchmove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('touchend', handleMouseUp);
        window.removeEventListener('touchcancel', handleMouseUp);

        const isAbort = e && e.isAbort;
        if (isAbort) lockedButton = null;

        const pressDuration = Date.now() - pointerDownTime;
        const endX = e && e.changedTouches ? e.changedTouches[0].clientX : (e ? e.clientX : currentMouseX);
        const endY = e && e.changedTouches ? e.changedTouches[0].clientY : (e ? e.clientY : currentMouseY);
        const physicalDragDist = Math.hypot(endX - initialPressX, endY - initialPressY);

        const startFlyaway = () => {
          isFlyingAway = true;
          isDragging = false;

          const dragDx = startX - currentMouseX;
          const dragDy = startY - currentMouseY;
          const dirX = Math.abs(dragDx) > 1 ? dragDx : 10;
          const dirY = Math.abs(dragDy) > 1 ? dragDy : 10;
          const mag = Math.hypot(dirX, dirY);

          CardTransitions.executeFlyaway({
            wrap, card, state, buttons,
            releaseBases: {
              clipX: state.clipX, clipY: state.clipY,
              innerP1x: state.innerP1x, innerP3y: state.innerP3y,
              innerP2x: state.innerP2x, innerP2y: state.innerP2y,
            },
            flapBases: {
              p1x: state.p1x, p1y: state.p1y,
              p2x: state.p2x, p2y: state.p2y,
              p3x: state.p3x, p3y: state.p3y,
              p4x: state.p4x, p4y: state.p4y,
              p5x: state.p5x, p5y: state.p5y,
              p6x: state.p6x, p6y: state.p6y,
              p7x: state.p7x, p7y: state.p7y,
            },
            normX: dirX / mag,
            normY: dirY / mag,
            routes, lockedButton, buttonLabels, defaultBehindText,
            transitionProps, behindTextEl, textState,
            renderFn: render
          });
        };

        // 1. TAP / CLICK ON MAIN CARD: Natural drag emulation over active button
        if (isCardPress && !isAbort && pressDuration < 250 && physicalDragDist < 10) {
          isDragging = true;
          canPeel = true;

          if (window.gsap) {
            gsap.to(state, {
              duration: 0.35,
              ease: customEase,
              overwrite: "auto",
              ...greenPeelOpenState,
              ...activeFlapOpenState,
              opacity: 1
            });
          }

          startX = 0;
          startY = 0;

          const defaultTargetKey = activeKeys.includes('sqB') ? 'sqB' : (activeKeys[0] || 'sqB');
          const defaultTargetSq = buttons[defaultTargetKey] || sqB;

          const fakeCursor = { x: 0, y: 0 };
          const targetX = focusNudge[defaultTargetKey] ? focusNudge[defaultTargetKey].x : -CLICK_DRAG_X;
          const targetY = focusNudge[defaultTargetKey] ? focusNudge[defaultTargetKey].y : -CLICK_DRAG_Y;

          if (window.gsap) {
            gsap.to(fakeCursor, {
              x: targetX,
              y: targetY,
              duration: 0.35,
              ease: "power2.inOut",
              onUpdate: () => {
                handleMouseMove({ clientX: fakeCursor.x, clientY: fakeCursor.y, type: 'fake', isInstant: true });
              },
              onComplete: () => {
                lockedButton = lockedButton || defaultTargetSq;
                startFlyaway();
              }
            });
          }
          return;
        }

        // 2. EXCESSIVE DRAG DETECTED: Default to view (sqB or active button) if dragged heavily towards opposite diagonal
        if (!lockedButton && (state.innerP2x > 160 && state.innerP2y > 160)) {
          const fallbackKey = activeKeys.includes('sqB') ? 'sqB' : (activeKeys[0] || 'sqB');
          lockedButton = buttons[fallbackKey] || sqB;
        }

        // Execute transition if a button was locked!
        if (lockedButton) {
          startFlyaway();
          return;
        }

        // Reset square scales & behind-card text on release
        CardButtons.reset(buttons, effectiveSummaryProps, buttonTextProps, effectiveEyeProps, effectiveLoveProps);
        setTextFn(defaultBehindText);

        const activeEyes = card.querySelectorAll('.eye-wrapper');
        if (activeEyes.length > 0 && window.gsap) {
          gsap.to(activeEyes, { opacity: 0, duration: 0.3, overwrite: "auto" });
        }

        // Snap physics state back
        if (window.gsap) {
          gsap.to(state, {
            duration,
            ease: "power3.out",
            overwrite: true,
            ...flapClosedState,
            ...greenPeelClosedState,
            opacity: 0,
            clipX: cardProps.clipX,
            clipY: cardProps.clipY,
            onUpdate: render
          });
        }
      }

      // THE PRESS LOGIC
      function handleMouseDown(e) {
        if (isDragging || isFlyingAway) return;
        isDragging = true;
        activeCardRect = wrap.getBoundingClientRect();
        lockedButton = null;

        isCardPress = !e.target.closest('.hitbox');
        if (!isCardPress) {
          document.body.classList.add('is-peeling');
        }
        const isTouch = !!e.touches;
        canPeel = !isTouch || !isCardPress;

        currentMouseX = isTouch ? e.touches[0].clientX : e.clientX;
        currentMouseY = isTouch ? e.touches[0].clientY : e.clientY;
        initialPressX = currentMouseX;
        initialPressY = currentMouseY;
        pointerDownTime = Date.now();
        startX = currentMouseX;
        startY = currentMouseY;

        const openWhiteFlap = () => {
          if (window.gsap) {
            gsap.to(state, {
              duration,
              ease: customEase,
              overwrite: "auto",
              ...greenPeelOpenState,
              ...activeFlapOpenState,
              opacity: 1,
              onUpdate: render
            });
          }
        };

        clearTimeout(holdTimer);
        if (!canPeel) {
          holdTimer = setTimeout(() => {
            if (!isDragging) return;
            canPeel = true;
            openWhiteFlap();
            startX = currentMouseX;
            startY = currentMouseY;
          }, MOBILE_HOLD_DELAY);
        } else {
          openWhiteFlap();
        }

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('touchmove', handleMouseMove, { passive: false });
        window.addEventListener('mouseup', handleMouseUp);
        window.addEventListener('touchend', handleMouseUp, { passive: true });
        window.addEventListener('touchcancel', handleMouseUp, { passive: true });
      }

      const innerRect = card.querySelector('.inner-rect');
      const hitbox = card.querySelector('.hitbox');
      const interactiveTargets = [innerRect, hitbox].filter(Boolean);
      const targets = interactiveTargets.length > 0 ? interactiveTargets : [card];

      targets.forEach((el) => {
        el.addEventListener('mousedown', handleMouseDown);
        el.addEventListener('touchstart', handleMouseDown, { passive: true });
      });

      return {
        updateProximity,
        handleMouseMove,
        handleMouseUp,
        setDragging: (val) => { isDragging = val; },
        setLockedButton: (btn) => { lockedButton = btn; },
        setStartCoords: (x, y) => { startX = x; startY = y; },
        reset: () => {
          isDragging = false;
          isFlyingAway = false;
          lockedButton = null;
          canPeel = true;
          currentMouseX = 0;
          currentMouseY = 0;
          startX = 0;
          startY = 0;
          clearTimeout(holdTimer);
        }
      };
    }
  };

  window.CardGestures = CardGestures;
})();
