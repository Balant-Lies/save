// ====================================================
// HERO LOGO & MATHEMATICAL LINE BOIL CONFIGURATION
// Controls the sizing, positioning, colors, and the
// unique procedural wobbly outline system with 2 FPS boil.
// ====================================================

const heroLogoProps = {
  // ----------------------------------------------------
  // 1. SIZING & PLACEMENT INSIDE HERO RECTANGLE
  // ----------------------------------------------------
  sectionHeight: 225,        // Hero black rectangle height on PC / desktop (>= 768px) in px
  sectionHeightMobile: 225,  // Hero black rectangle height on mobile (< 768px) in px
  height: 96,           // Base logo height in pixels (SVG aspect ratio ~0.95 is preserved)
  scale: 1.8,           // Fine scale multiplier (e.g. 0.8, 1.0, 1.2)
  x: 0,                 // Horizontal offset (+ right, - left)
  y: 0,                 // Vertical offset (+ down, - up)
  rotation: 0,          // Rotation in degrees
  opacity: 1.0,         // Overall opacity (0.0 to 1.0)

  // ----------------------------------------------------
  // 2. THE 2 CIRCLE / CRESCENT SHAPES (SOLID BODY WINGS)
  // ----------------------------------------------------
  // Dedicated mathematical wobbly controls for the 2 circular shapes!
  circleProps: {
    fill: '#ffffff',          // Solid fill color for the 2 circular wings
    opacity: 1.0,             // Circles opacity
    wobble: true,             // true = mathematical organic waves, false = crisp static curves
    freq: 0.3,               // Wave frequency for the curves
    amp: 1.8                  // Wiggle amplitude (height of displacement in px)
  },

  // ----------------------------------------------------
  // 3. BASE LINE CONTROLS (MATHEMATICAL WOBBLY OUTLINE)
  // ----------------------------------------------------
  // Dedicated controls for the central lightning line, matching
  // the mathematical wobbly system used on card peel & fold outlines.
  baseLineProps: {
    strokeWidth: 4.7,         // Line thickness (original SVG is ~4.7)
    strokeColor: '#ffffff',   // Line stroke color
    strokeLinecap: 'round',   // 'round' | 'square' | 'butt'
    strokeLinejoin: 'round',  // 'round' | 'bevel' | 'miter'
    opacity: 1.0,             // Line opacity

    // Mathematical Wobbly Controls (matches cardProps & innerTriProps):
    wobble: true,             // true = organic wavy curves, false = straight geometric line
    freq: 0.08,               // Wave frequency (higher = denser oscillations)
    amp: 1.2,                 // Wave amplitude (wiggle height in pixels)
    smoothness: 4,            // Segment length (lower = higher resolution curves)
    pinEndpoints: true       // true = keep ends anchored, false = full organic wobble
  },

  // ----------------------------------------------------
  // 4. PROCEDURAL CEL BOIL ANIMATION (PURE MATH)
  // ----------------------------------------------------
  // Advances the mathematical seed offset at your chosen FPS.
  // Hand-drawn cel animation feel with zero layout thrashing (~0% CPU).
  boil: {
    enabled: true,            // Toggle boil animation on/off
    fps: 3,                   // Frame rate (2 to 4 FPS is the sweet spot!)
    randomSeed: true,         // true = authentic non-repeating hand-drawn boil (never loops!)
    // false = predictable arithmetic sliding wave
    seedStep: 13.7,           // Used only when randomSeed is false

    // --- Master Power & Threshold Controls ---
    power: 1.0,               // Master boil power (0.0 = static, 0.5 = subtle jitter, 1.0 = normal, 2.0 = strong punch)
    threshold: 0.0,           // Noise gate (0.0 to 0.6). Filters out micro-jitters, letting only strong peaks snap!
    snappiness: 1.0,          // Curve punchiness (1.0 = smooth sine, 2.0 = snappy, ink-like pop)

    // Target modes:
    // 'all'     -> Boils BOTH the 2 circles and the central line
    // 'line'    -> Boils ONLY the central base line (circles stay static)
    // 'circles' -> Boils ONLY the 2 circle shapes (line stays static)
    target: 'all'
  },

  // ----------------------------------------------------
  // 5. RESPONSIVE SCALING (LOCKED ASPECT RATIO)
  // ----------------------------------------------------
  // Automatically scales the entire icon & text group based on the
  // hero rectangle width, keeping the exact visual ratio on mobile and desktop!
  responsiveScale: {
    enabled: true,            // true = scale proportionally with hero box width
    baseWidth: 632,           // Desktop baseline width (2 columns * 300px + 32px gap)
    minScale: 0.45,           // Minimum scale floor on small mobile
    maxScale: 1.0             // Maximum scale ceiling (prevents over-stretching on huge monitors)
  },

  // ----------------------------------------------------
  // 6. TEXT BOX BELOW ICON (GROUPED AT SHARED CENTER)
  // ----------------------------------------------------
  textProps: {
    enabled: true,            // Toggle text visibility on/off
    text: 'Balant L.',  // Text string to display below the icon
    fontSize: 12,            // Normal font size in px (Departure Mono, decoupled from logo scale)
    color: '#ffffff',         // Text color
    gap: -4,                  // Distance between icon and text in px
    letterSpacing: '0.08em',  // Monospace tracking
    textTransform: 'uppercase', // 'none' | 'uppercase' | 'lowercase'
    opacity: 1             // Text opacity (0.0 to 1.0)
  },

  // ----------------------------------------------------
  // 7. BOTTOM EDGE DIAMONDS & INTERACTIVE PAGE TABS
  // ----------------------------------------------------
  // 3 diamonds attached to the bottom edge.
  // 1. Diamond Flap (behind shape): expands, scales, and rises UP into active badge.
  // 2. Diamond (above shape): drops straight DOWN with back.inOut curve & clips out at line.
  diamondProps: {
    enabled: true,               // Toggle diamonds on/off
    count: 3,                    // Number of diamonds attached to bottom edge
    activePage: 1,               // Default active diamond (0 = left, 1 = center, 2 = right)
    size: 32,                    // Resting diamond size in px
    siblingPushDistance: 0,      // Sibling push distance in px (0 = straight down with zero diagonal drift)

    // CUSTOM EDGE SPACING & INDIVIDUAL SLOT PLACEMENT:
    // Controls the exact (x, y) anchor point of each diamond along the bottom edge!
    // Center of hero box is x = 0. Negative = left, Positive = right.
    slots: [
      { x: -260, y: 0 },         // Diamond 0 (Page 1) - Left slot position
      { x: -100, y: 0 },            // Diamond 1 (Page 2) - Center slot position
      { x: 260, y: 0 }           // Diamond 2 (Page 3) - Right slot position
    ],

    // ----------------------------------------------------
    // 1. DIAMOND FLAP CONTROLS (Behind Shape: morphs & rises UP)
    // ----------------------------------------------------
    flapProps: {
      scale: 1,                // Master scale multiplier for the active diamond flap (e.g. 1.0, 1.2, 0.85)
      activeWidth: 180,          // Base active width in px
      activeHeight: 80,          // Base active height in px (proportional 180x80 matches flapshape.svg 351x157)
      activeY: 0,                // Up position when active in px (0 = centered on edge, negative = higher up)
      inactiveY: 0,             // Down position when inactive in px (pushed down below the edge)
      duration: 0.4,             // Flap morph & rise animation speed in seconds
      ease: 'power3.out'         // Flap motion curve
    },

    // ----------------------------------------------------
    // 2. THE DIAMOND CONTROLS (Above Shape: lifts UP, turns black, plunges into clip, emerges on deactivate)
    // ----------------------------------------------------
    diamondIndicator: {
      dropDistance: 40,          // Distance diamond plunges DOWN when active/released (in px)
      liftDistance: 15,          // Distance diamond lifts UP to peak during focus/anticipation (in px)
      focusScale: 0.5,           // Scale at peak of upward lift (e.g. 0.5 = shrinks)
      shrinkScale: 0.5,          // Final scale when dropping down below line

      activeFill: '#000000',     // Focused/active color (black)
      activeStroke: '#ffffffff', // Outline color when active

      // --- INDEPENDENT MOTION (Y) & SCALE EASING & TIMING CONTROLS ---
      // 1. Activation Phase 1: Lift UP & Focus (Unclipped)
      liftMotionDuration: 0.14,  // Upward Y travel duration (seconds)
      liftMotionEase: 'back.out', // Ease out back on Y travel
      liftScaleDuration: 0.14,   // Scale duration to focusScale (seconds)
      liftScaleEase: 'power2.out',  // Ease out back on scale

      // 2. Activation Phase 2: Plunge DOWN into Clip (Clipped once plunge starts)
      dropMotionDuration: 0.38,  // Downward plunge Y duration (seconds)
      dropMotionEase: 'back.out',  // Downward plunge Y ease
      dropScaleDuration: 0.38,   // Scale duration to shrinkScale (seconds)
      dropScaleEase: 'back.out',   // Scale plunge ease

      // 3. Deactivation Phase 1: Emerge UP from Clip (Clipped until peak is reached)
      riseMotionDuration: 0.14,  // Y rise from clip to peak duration (seconds)
      riseMotionEase: 'back.out', // Y rise ease
      riseScaleDuration: 0.14,   // Scale from shrinkScale to focusScale duration (seconds)
      riseScaleEase: 'power2.out',  // Scale rise ease

      // 4. Deactivation Phase 2: Settle DOWN to Normal Position (Unclipped over the clip line)
      settleMotionDuration: 0.25,// Y settle from peak to resting baseline duration (seconds)
      settleMotionEase: 'back.out', // Settle Y ease
      settleScaleDuration: 0.14, // Scale from focusScale to 1.0 duration (seconds)
      settleScaleEase: 'power3.out'  // Settle scale ease
    },

    // ----------------------------------------------------
    // 3. CLIP LINE CONTROLS (Below edge of hero section)
    // ----------------------------------------------------
    clipLine: {
      enabled: true,             // Enable clipping boundary & visual line
      offset: 0,                // Offset distance in px below the bottom edge of hero section
      visible: true,             // Show visual line across the bottom
      color: 'rgba(255, 255, 255, 0.35)', // Line color
      height: 1,                 // Line thickness in px
      width: '100%'              // Line width ('100%' or px)
    },

    // ----------------------------------------------------
    // 4. BUTTON LABELS (Departure Mono text below buttons)
    // ----------------------------------------------------
    labelProps: {
      enabled: true,             // Toggle button labels on/off
      labels: ['About', 'Work', 'Contact'],// Label text per slot (e.g. ['01', '02', '03'] or ['PAGE 1', 'PAGE 2', 'PAGE 3'])
      fontSize: 10,              // Font size in px (Departure Mono)
      color: '#000000',          // Label text color (black below hero section)
      letterSpacing: '0.08em',   // Monospace tracking
      textTransform: 'uppercase',// Text casing: 'none' | 'uppercase' | 'lowercase'

      // Vertical positions (relative to button center / bottom edge)
      restingY: 26,              // Resting distance below button in px (inactive state)
      focusY: 14,                // Raised distance below button in px (when button is focused/pressed)
      activeY: -25,              // Upward hidden position in px (slides up behind hero rectangle)

      // Independent timings & easing
      liftDuration: 0.14,        // Upward raise duration on focus (seconds)
      liftEase: 'back.out',      // Raise ease curve
      dropDuration: 0.38,        // Upward hide duration on active (seconds)
      dropEase: 'power2.in',     // Upward hide ease curve
      riseDuration: 0.15,        // Downward emerge duration on deactive (seconds)
      riseEase: 'power2.out',    // Downward emerge ease curve
      settleDuration: 0.25,      // Settle to resting position duration (seconds)
      settleEase: 'back.out'     // Settle ease curve
    },

    // ----------------------------------------------------
    // 5. MOBILE CONTROLS & PER-STATE SCALE OVERRIDES (Option B)
    // ----------------------------------------------------
    // Controls for all bottom buttons & labels on mobile screens (< 632px)
    mobile: {
      scale: 1.0,                // Master scale multiplier for all button states on mobile (1.0 = normal label size)
      // Mobile-specific button slot positions (exact px from center; set to undefined to auto-scale desktop slots):
      slots: [
        { x: -125, y: 0 },       // Mobile Diamond 0 ("About")
        { x: -35, y: 0 },        // Mobile Diamond 1 ("Work")
        { x: 125, y: 0 }         // Mobile Diamond 2 ("Contact")
      ],
      // Optional per-state granular overrides (set to null/undefined to inherit master scale):
      diamondSize: undefined,    // Custom resting diamond size in px on mobile (e.g. 24)
      flapScale: undefined,      // Custom flap scale multiplier on mobile (e.g. 0.85)
      focusScale: undefined,     // Custom focused diamond scale on mobile (e.g. 0.45)
      shrinkScale: undefined     // Custom submerged diamond scale on mobile (e.g. 0.45)
    },

    fill: '#ffffff',             // Diamond & flap fill color (white)
    innerStrokeColor: '#000000', // Diamond inner outline color (black)
    innerStrokeWidth: 1.5,       // Diamond inner outline thickness in px
    outerStrokeColor: '#ffffff', // Diamond outer outline color over the black outline (white)
    outerStrokeWidth: 4.5,       // Diamond outer outline thickness in px
    showActiveContent: true,     // Toggle active state text ("WORK", etc.) inside the white flap
    activeContentProps: {
      labels: ['ABOUT', 'WORK', 'CONTACT'], // Active text inside each white flap
      fontFamily: "'Bebas Neue', sans-serif", // Active text font
      fontSize: 35,              // Font size in px (Bebas Neue)
      color: '#000000',          // Text color inside the white flap
      letterSpacing: '0',   // Tracking
      textTransform: 'uppercase',// Text casing
      xOffset: 0,                // Horizontal offset inside the flap (px)
      yOffset: -3,                // Final vertical resting offset inside the flap (px, higher = further down)
      startY: -65,               // Starting Y offset above clipper when hidden (px, drops down to 0)
      revealDuration: 0.32,      // Downward slide-in reveal duration (seconds)
      revealDelay: 0.12,         // Delay before text drops down into the flap (seconds)
      revealEase: 'power3.out'   // Smooth downward settle ease curve
    }
  },

  // ----------------------------------------------------
  // LIQUID BRIDGE WAVE SELECTOR (Inside bottom of Hero)
  // Triggered by horizontal drag anywhere outside cards
  // ----------------------------------------------------
  waveProps: {
    enabled: true,               // Toggle liquid-bridge drag selector on/off
    fill: '#ffffffff',             // Wave fill color (matches white page liquid below)
    svgHeight: 64,               // Height of wave canvas inside bottom of hero (px)
    restingLift: 0,              // Resting height at bottom edge when idle (0 = flush)
    dragLift: 24,                // Low ball/wave peek height at bottom edge when dragging (px)
    upwardPullRatio: 0.05,       // Damped upward pull (100px upward drag = +5px wave rise)
    maxExtraLift: 12,            // Soft cap on extra upward pull (px)
    crestRadius: 24,             // Top rounded crest smoothness/width (px)
    baseHalfWidth: 102,          // Half-width of the bottom wave meniscus (px, ~wave.svg)
    focusRadius: 42,             // Center-proximity radius (px) to trigger button focus state
    dragThreshold: 10,           // Horizontal px before drag engages (preserves mobile scroll)
    dragSensitivity: 1.0,        // 1.0 = 1:1 horizontal cursor/finger travel
    swipeEnabled: true,          // Also allow quick left/right flicks/swipes to step -1 / +1 page
    swipeMinDistance: 28,        // Minimum horizontal px for a quick swipe
    swipeVelocity: 0.35,         // Minimum horizontal velocity (px/ms) to count as a swipe
    swipeMaxTime: 260,           // Max gesture duration (ms) for a quick swipe without velocity
    magnetStrength: 0.18,        // Subtle magnetic pull toward slot centers when close
    travelLift: 20,              // Wave height when traveling on click or load intro (px)
    introOnLoad: true,           // Sweep wave on page load to select default page ("WORK")
    introDelayMs: 250,           // Delay after load before intro wave sweeps in (ms)
    edgeGuardPx: 20,             // Ignore touchstart within 20px of screen edges (OS back-swipe safe)
    springStiffness: 0.16,       // Drag & snap-back glide speed (0.1–0.25, zero bounce)
    autoTravelStiffness: 0.10,   // Page-load intro & click travel glide speed (zero bounce)
    retractSpeed: 0.06,          // Speed at which the wave sinks down after selection (lower = slower)
    baseLagStiffness: 0.35,      // Base follow speed (higher = stiffer paper, lower = more lean)
    damping: 0.85,               // Reserved / legacy damping parameter

    // Mobile Off-Screen Top-Edge Dock (when scrolled past Hero on mobile)
    mobileTopDock: {
      enabled: true,             // Enable top-edge peeking wave + diamonds when hero is off-screen
      dragLift: 40,              // How low the top-dock wave hangs down by default during drag (px)
      maxExtraLift: 14,          // Extra downward pull cap when dragging finger down (px)
      pullRatio: 0.05,           // Damped downward pull ratio (100px down = +5px)
      crestRadius: 40,           // Top-dock wave crest width/roundness during drag (px)
      baseHalfWidth: 102,        // Top-dock wave base meniscus half-width during drag (px)
      retractSpeed: 0.16,        // How fast the top-dock wave retracts back up into the top edge (ease-out)
      scale: 1.0,                // Scale multiplier for top-dock diamonds & labels
      spread: 1.25,              // Horizontal spread multiplier on top edge (> 1 spreads them wider)
      diamondSize: undefined,    // Optional custom diamond size in px (inherits mobile/resting size if undefined)
      focusScale: undefined,     // Optional custom focused diamond scale (inherits mobile/focusScale if undefined)
      focusDuration: 0.16,       // Smooth shrink/focus transition duration in seconds
      focusEase: 'power2.out',     // Focus transition ease curve
      selectHoldMs: 280,         // Stage 3: How long the selected Bebas title & halo hold before retracting (ms)
      selectScaleDuration: 0.18, // Stage 3: Duration for diamond exit & Bebas title rise (seconds)
      selectShrinkDuration: 0.08,// Stage 3: Initial gentle tuck-in before bubble blooms (seconds)
      selectShrinkLift: 30,      // Stage 3: Gentle shrink dip depth before swelling to selectLift (px)
      selectWaveDuration: 0.20,  // Stage 3: Duration for wave bubble to swell around title (seconds)
      selectWaveEase: 'power3.out', // Stage 3: Smooth fluid bloom after the gentle tuck-in
      selectBebasEase: 'power3.out', // Stage 3: Bebas title overshoots slightly upward before settling
      otherRetractDuration: 0.20, // Stage 3: Duration for non-selected diamonds to exit up first (seconds)
      otherRetractEase: 'back.in(1.4)', // Stage 3: Non-selected diamonds dip slightly then zip up first
      retractDuration: 0.26,     // Stage 3 exit: Smooth ease-out time for wave to flatten into top edge (seconds)
      retractEase: 'power3.out', // Stage 3 exit: Ease-out curve as wave flattens into straight line
      retractCrestRadius: 90,    // Stage 3 exit: Wider crest radius so wave flattens into a straight line as it rises
      retractBaseHalfWidth: 210, // Stage 3 exit: Wider base spread so wave resolves flat into top edge
      selectScale: 0.5,          // Stage 3: Diamond scale as it pulls up out of the circle
      selectOffsetY: -22,        // Stage 3: Diamond pulls UP out of the circle (px)
      selectLift: 40,            // Stage 3: Deeper wave depth forming a circle around selected title (px)
      selectCrestRadius: 80,     // Stage 3: Wider crest radius for the bigger circle around selected title (px)
      selectBaseHalfWidth: 120,  // Stage 3: Wider shoulders around selected title (px)
      innerStrokeColor: '#000000', // Black outline along the white wave (matches peel/diamonds)
      innerStrokeWidth: 1.5,     // Black outline thickness in px
      outerStrokeColor: '#ffffff', // White outer outline around black outline
      outerStrokeWidth: 4.5,     // White outer outline thickness in px
      hiddenY: -56,              // Resting Y above top edge when hidden (px, 0 = center at edge)
      peekY: 0,                  // Peeking Y during drag (0 = diamond center sits right on top edge)
      waveOffsetY: -6,           // Vertical wave position (negative = higher up so extremes clip above screen)
      focusOffsetY: 5,           // Extra downward/focus nudge when wave center focuses a diamond (px)
      labelY: 20,                // Label Y distance below top edge (px, revealed only when wave passes over it)
      labelFocusY: 16,           // Label Y distance when focused (px)
      labelSelectY: -22,         // Stage 3: Mono label pulls UP out of the way with the diamond (px)
      labelSelectScale: 1.0,     // Stage 3: Keep mono label unscaled
      selectBebasFontSize: 24,   // Stage 3: Bebas Neue active title font size (px)
      selectBebasStartY: 72,     // Stage 3: Bebas Neue starting Y below wave edge before rising in (px)
      selectBebasY: 5           // Stage 3: Bebas Neue resting Y inside the Stage 3 wave circle (px)
    }
  }
};

// Expose globally to window
if (typeof window !== 'undefined') {
  window.heroLogoProps = heroLogoProps;
}
