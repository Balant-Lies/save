// ====================================================
// CARD MAIN INTERACTIVE CONTROLLER
// Orchestrates the modular card engine:
// - CardRender: SVG outlines & dynamic wobbly polygon clipping
// - CardButtons: Action buttons (sqA, sqB, sqC), Figma eye, proximity & highlights
// - CardTransitions: 1200px peel flyaway, loading bar hold, and page navigation
// - CardGestures: Drag physics, mobile hold delay, and tap-click emulation
// - CardAccessibility: Keyboard Tab nudges & Enter/Space selection
// ====================================================

function initCard(wrap, customConfig) {
  // Use custom config if provided, or default to global CardConfig
  const globalCfg = typeof CardConfig !== 'undefined' ? CardConfig : {};
  const config = customConfig || globalCfg;

  const strokeProps = config.strokeProps || globalCfg.strokeProps || { card: 2, flap: 0, innerPeel: 0, buttons: 0, wobble: true };
  const LINE_MODE = config.LINE_MODE !== undefined ? config.LINE_MODE : globalCfg.LINE_MODE;
  const transitionProps = config.transitionProps || globalCfg.transitionProps || { flyawayDuration: 0.45, loadingHoldDuration: 1.2, fadeDuration: 0.25 };
  const eyeProps = config.eyeProps || globalCfg.eyeProps || { width: 10, height: 5.8, x: -5, y: -3, rotation: 135 };
  const summaryProps = config.summaryProps || globalCfg.summaryProps || { scale: 1, x: 0, y: 0, rotation: 0 };
  const loveProps = config.loveProps || globalCfg.loveProps || (typeof window !== 'undefined' ? window.loveProps : null) || { scale: 1, x: 0, y: 0, rotation: 0 };
  const buttonProximityProps = config.buttonProximityProps || globalCfg.buttonProximityProps || { startDistance: 85, fullSizeDistance: 45, instantIcon: true, growthMode: 'gradual', iconAppearPercent: 0.5, maxScale: 4 };
  const cardProps = config.cardProps || globalCfg.cardProps || { width: 300, height: 250, clipX: 60, clipY: 56, freq: 0.15, amp: 0.9, smoothness: 5 };
  const flapClosedState = config.flapClosedState || globalCfg.flapClosedState || { p1x: 60, p1y: 0, p2x: 60, p2y: 20, p3x: 60, p3y: 40, p4x: 60, p4y: 60, p5x: 40, p5y: 60, p6x: 20, p6y: 60, p7x: 0, p7y: 60 };
  const greenPeelClosedState = config.greenPeelClosedState || globalCfg.greenPeelClosedState || { innerP1x: 60, innerP1y: 0, innerP2x: 60, innerP2y: 60, innerP3x: 0, innerP3y: 60 };
  const greenPeelOpenState = config.greenPeelOpenState || globalCfg.greenPeelOpenState || { innerP1x: 60, innerP1y: 0, innerP2x: 60, innerP2y: 60, innerP3x: 0, innerP3y: 60 };
  const innerTriProps = config.innerTriProps || globalCfg.innerTriProps || { p1Offset: { x: -2, y: 2 }, p2Offset: { x: -2, y: -2 }, p3Offset: { x: 2, y: -2 }, freq: 0.15, amp: 0.9, smoothness: 5 };
  const flapOpenState = config.flapOpenState || globalCfg.flapOpenState || { p1x: 0, p1y: -40, p2x: 160, p2y: 40, p3x: 104, p3y: 60, p4x: 140, p4y: 110, p5x: 55, p5y: 104, p6x: 65, p6y: 150, p7x: -500, p7y: 80 };
  const flapOpenState3 = config.flapOpenState3 || globalCfg.flapOpenState3;
  const flapOpenState2_AB = config.flapOpenState2_AB || globalCfg.flapOpenState2_AB;
  const flapOpenState2_BC = config.flapOpenState2_BC || globalCfg.flapOpenState2_BC;
  const flapOpenState2 = config.flapOpenState2 || globalCfg.flapOpenState2;
  const flapOpenState1 = config.flapOpenState1 || globalCfg.flapOpenState1;
  const sqProps = config.sqProps || globalCfg.sqProps || { sqA: { strokeWidth: 0.5, freq: 0.25, amp: 0.7, smoothness: 1.5 }, sqB: { strokeWidth: 0.5, freq: 0.25, amp: 0.7, smoothness: 1.5 }, sqC: { strokeWidth: 0.5, freq: 0.25, amp: 0.7, smoothness: 1.5 } };
  const sqCorners = config.sqCorners || globalCfg.sqCorners || [{ x: -8, y: 0 }, { x: 0, y: -8 }, { x: 8, y: 0 }, { x: 0, y: 8 }];
  const offsets = config.offsets || globalCfg.offsets || { sqA: { x: 0, y: 0, rotation: -10, origin: "0px 8px" }, sqB: { x: 0, y: 0, rotation: 25, origin: "6px 8px" }, sqC: { x: 0, y: 0, rotation: 35, origin: "6px 6px" } };
  const MOBILE_HOLD_DELAY = config.MOBILE_HOLD_DELAY !== undefined ? config.MOBILE_HOLD_DELAY : (globalCfg.MOBILE_HOLD_DELAY || 150);
  const CLICK_DRAG_X = config.CLICK_DRAG_X !== undefined ? config.CLICK_DRAG_X : (globalCfg.CLICK_DRAG_X || 100);
  const CLICK_DRAG_Y = config.CLICK_DRAG_Y !== undefined ? config.CLICK_DRAG_Y : (globalCfg.CLICK_DRAG_Y || 80);
  const routes = config.routes !== undefined ? config.routes : (globalCfg.routes || { sqA: 'summary.html', sqB: 'project1.html', sqC: 'media.html' });
  const focusNudge = config.focusNudge || globalCfg.focusNudge || { sqA: { x: -130, y: -40 }, sqB: { x: -CLICK_DRAG_X, y: -CLICK_DRAG_Y }, sqC: { x: -40, y: -140 } };
  const buttonLabels = config.buttonLabels || globalCfg.buttonLabels || { sqA: 'Summary', sqB: 'Project 1', sqC: 'Media' };

  const card = wrap.querySelector('.card');
  const path = card.querySelector('.triangle-path');
  const innerPath = card.querySelector('.inner-triangle-path');
  const innerOuterPath = card.querySelector('.inner-triangle-outer-path');
  const bgPath = wrap.querySelector('.card-bg-path');
  const clipPath = wrap.querySelector('.card-clip-path');

  // 0. Apply per-card theme / active color if specified
  const activeColor = config.activeColor || (config.theme && config.theme.activeColor) || null;
  if (activeColor) {
    wrap.style.setProperty('--card-peel', activeColor);
    wrap.style.setProperty('--btn-active', activeColor);
    wrap.style.setProperty('--eye-pupil', activeColor);
    wrap.style.setProperty('--behind-text', activeColor);
  }

  const effectiveSummaryProps = activeColor ? {
    ...summaryProps,
    colors: {
      ...summaryProps.colors,
      active: {
        ...(summaryProps.colors && summaryProps.colors.active),
        lines: activeColor,
        pupil: activeColor
      }
    }
  } : summaryProps;

  const effectiveEyeProps = activeColor ? {
    ...eyeProps,
    colors: {
      ...eyeProps.colors,
      active: {
        ...(eyeProps.colors && eyeProps.colors.active),
        pupil: activeColor,
        pupilFill: activeColor
      }
    }
  } : (config.eyeProps || eyeProps);

  const effectiveLoveProps = activeColor ? {
    ...(config.loveProps || loveProps),
    colors: {
      ...((config.loveProps || loveProps).colors || {}),
      active: {
        ...(((config.loveProps || loveProps).colors && (config.loveProps || loveProps).colors.active) || {}),
        eye: activeColor,
        flameInner: activeColor,
        handStroke: activeColor
      }
    }
  } : (config.loveProps || loveProps);

  // Update card title and revealed label if specified in config
  const titleEl = card.querySelector('.card-title');
  if (titleEl) {
    if (config.title) titleEl.textContent = config.title;
    const tp = config.titleProps || (typeof CardConfig !== 'undefined' ? CardConfig.titleProps : null);
    if (tp) {
      if (tp.font) titleEl.style.fontFamily = tp.font;
      if (tp.size) titleEl.style.fontSize = tp.size;
      if (tp.weight) titleEl.style.fontWeight = String(tp.weight);
      if (tp.spacing) titleEl.style.letterSpacing = tp.spacing;
      if (tp.color) titleEl.style.color = tp.color;
      if (tp.transform) titleEl.style.textTransform = tp.transform;
    }
  }

  // Text element revealed behind the card
  const behindTextEl = wrap.querySelector('.card-behind-text');
  if (behindTextEl && config.label) {
    behindTextEl.textContent = config.label;
  }
  const defaultBehindText = config.defaultBehindText || config.label || (behindTextEl ? behindTextEl.textContent.trim() : (buttonLabels.sqB || 'Project 1'));
  const defaultBehindFont = (config.titleProps && config.titleProps.font) || (typeof CardConfig !== 'undefined' && CardConfig.titleProps && CardConfig.titleProps.font) || "'Departure Mono', monospace";
  const defaultBehindSize = '1.85rem';
  const defaultBehindSpacing = '-0.01em';
  const textState = { 
    current: defaultBehindText, 
    currentFont: defaultBehindFont, 
    currentSize: defaultBehindSize,
    currentSpacing: defaultBehindSpacing
  };

  const setTextFn = (txt, font, size, spacing) => {
    CardTransitions.setBehindText(
      behindTextEl, 
      textState, 
      txt, 
      font || defaultBehindFont, 
      size || defaultBehindSize, 
      spacing || defaultBehindSpacing
    );
  };

  // 1. Initialize card SVG outline using CardRender module
  CardRender.renderCardOutline(bgPath, clipPath, cardProps);
  CardRender.applyLineMode({ bgPath, path, innerPath, innerOuterPath }, strokeProps || LINE_MODE);

  // 2. Initialize action buttons & Figma Eye / Summary icon using CardButtons module
  const buttons = CardButtons.setup(card, effectiveEyeProps, effectiveSummaryProps, sqProps, sqCorners, strokeProps || LINE_MODE, config.buttonTextProps, effectiveLoveProps);
  const { sqA, sqB, sqC } = buttons;

  // Determine active buttons from routes
  const availableKeys = ['sqA', 'sqB', 'sqC'];
  const activeKeys = routes ? availableKeys.filter(k => Boolean(routes[k])) : availableKeys;
  const buttonCount = activeKeys.length > 0 ? activeKeys.length : 3;

  const hasA = activeKeys.includes('sqA');
  const hasB = activeKeys.includes('sqB');
  const hasC = activeKeys.includes('sqC');

  let defaultFlap;
  if (buttonCount === 1) {
    defaultFlap = config.flapOpenState1 || flapOpenState1;
  } else if (buttonCount === 2) {
    if (hasB && hasC && !hasA) {
      defaultFlap = config.flapOpenState2_BC || flapOpenState2_BC || config.flapOpenState2 || flapOpenState2;
    } else {
      defaultFlap = config.flapOpenState2_AB || flapOpenState2_AB || config.flapOpenState2 || flapOpenState2;
    }
  } else {
    defaultFlap = config.flapOpenState3 || flapOpenState3;
  }

  // Determine active flap open coordinates (allows custom per-project override or picks matching flap state)
  const activeFlapOpenState = config.projectFlapOpenState || defaultFlap || flapOpenState;

  // Ensure keyboard Tab order follows: View (sqB) -> Tech (sqA) -> Art (sqC)
  if (sqB && sqA && sqC && sqB.parentNode) {
    const parent = sqB.parentNode;
    parent.appendChild(sqB);
    parent.appendChild(sqA);
    parent.appendChild(sqC);
  }

  // Hide buttons that are not present in routes, and update accessibility attributes
  [
    { sq: sqB, key: 'sqB' },
    { sq: sqA, key: 'sqA' },
    { sq: sqC, key: 'sqC' }
  ].forEach(({ sq, key }) => {
    if (!sq) return;
    if (activeKeys.length > 0 && !activeKeys.includes(key)) {
      sq.style.display = 'none';
      sq.setAttribute('aria-hidden', 'true');
      sq.setAttribute('tabindex', '-1');
    } else {
      sq.style.display = '';
      sq.removeAttribute('aria-hidden');
      sq.setAttribute('tabindex', '0');
    }
  });

  // 3. Card physics state
  const state = {
    ...flapClosedState,
    ...greenPeelClosedState,
    opacity: 0,
    clipX: cardProps.clipX,
    clipY: cardProps.clipY
  };

  // 4. Render loop
  function render() {
    // Update SVG clipping & flap polygons
    CardRender.renderCardPaths({ bgPath, clipPath, path, innerPath, innerOuterPath }, state, cardProps, innerTriProps, strokeProps || LINE_MODE);

    // Physically lock squares to flap vertices
    CardButtons.updatePositions(buttons, state, offsets);

    // Evaluate proximity on moving squares
    if (gestures) gestures.updateProximity();
  }

  // 5. Tactile Gestures & Mouse/Touch Drag Physics
  const gestures = CardGestures.setup(card, wrap, {
    state,
    cardProps,
    buttons,
    offsets,
    buttonLabels,
    defaultBehindText,
    setTextFn,
    buttonProximityProps,
    effectiveSummaryProps,
    buttonTextProps: config.buttonTextProps,
    effectiveEyeProps,
    effectiveLoveProps,
    greenPeelClosedState,
    greenPeelOpenState,
    activeFlapOpenState,
    flapClosedState,
    activeKeys,
    routes,
    focusNudge,
    CLICK_DRAG_X,
    CLICK_DRAG_Y,
    MOBILE_HOLD_DELAY,
    transitionProps,
    behindTextEl,
    textState,
    render
  });

  // Initial draw
  render();

  // 6. Accessibility & Keyboard Navigation
  CardAccessibility.setupKeyboardNavigation({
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
    buttonTextProps: config.buttonTextProps
  });

  // Expose an in-place instant reset method for this card (bfcache restoration)
  wrap._resetCard = () => {
    if (window.gsap) gsap.killTweensOf(state);
    Object.assign(state, flapClosedState, greenPeelClosedState, {
      opacity: 0,
      clipX: cardProps.clipX,
      clipY: cardProps.clipY
    });

    gestures.reset();

    const cardLoadingBar = wrap.querySelector('.card-loading-bar');
    if (cardLoadingBar && window.gsap) {
      gsap.killTweensOf(cardLoadingBar);
      gsap.set(cardLoadingBar, { opacity: 0 });
    }

    const cardLoadingProgress = wrap.querySelector('.card-loading-progress');
    if (cardLoadingProgress && window.gsap) {
      gsap.killTweensOf(cardLoadingProgress);
      gsap.set(cardLoadingProgress, { width: '0%' });
    }

    const behindContent = wrap.querySelector('.card-behind-content');
    if (behindContent && window.gsap) {
      gsap.killTweensOf(behindContent);
      gsap.set(behindContent, { opacity: 1 });
    }

    if (behindTextEl && window.gsap) {
      gsap.killTweensOf(behindTextEl);
      behindTextEl.textContent = defaultBehindText;
      behindTextEl.style.fontFamily = defaultBehindFont;
      behindTextEl.style.fontSize = defaultBehindSize;
      behindTextEl.style.letterSpacing = defaultBehindSpacing;
      textState.current = defaultBehindText;
      textState.currentFont = defaultBehindFont;
      textState.currentSize = defaultBehindSize;
      textState.currentSpacing = defaultBehindSpacing;
      gsap.set(behindTextEl, { opacity: 1, scale: 1 });
    }

    render();
    CardRender.applyLineMode({ bgPath, path, innerPath, innerOuterPath }, strokeProps || LINE_MODE);
    CardButtons.reset(buttons, effectiveSummaryProps, config.buttonTextProps, effectiveEyeProps, effectiveLoveProps);

    wrap.style.opacity = '1';
    wrap.style.pointerEvents = '';
    card.style.pointerEvents = '';
  };
}

// Expose globally
window.initCard = initCard;
