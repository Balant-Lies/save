// ====================================================
// REACTIVE TYPING & VOICE CONFIGURATION
// Controls the conversational text in the top header:
// The text acts as "me" reacting in real time to what visitors are doing!
// ====================================================

const typingProps = {
  // Master switch to enable or disable typing text completely
  enabled: false,           // Set to false to turn off typing text and hide typing box

  // ----------------------------------------------------
  // TYPOGRAPHY & LAYOUT CONTROLS
  // ----------------------------------------------------
  fontSize: '21px',         // Font size (e.g. '24px', '28px', '32px')
  fontWeight: 400,          // 400 = regular (no bold weight)
  fontFamily: "'Departure Mono', monospace",
  lineHeight: 1.3,          // Line height ratio
  lines: 4,                 // Fixed height in lines (prevents vertical layout shifts/resizing)
  boxWidth: '380px',        // Horizontal width of text box on desktop (e.g. '340px', '380px', '450px')
  mobileBoxWidth: '300px',  // Horizontal width of text box on mobile (e.g. '300px')
  paddingLeft: '180px',     // Left padding for the text box on desktop (e.g. '24px', '32px', '48px')

  // ----------------------------------------------------
  // CONVERSATIONAL / REACTIVE PHRASES ("REACTING AS ME")
  // Edit these phrases to match your exact tone and voice!
  // Reacts when buttons are highlighted via the peel drag system or tab navigation!
  // ----------------------------------------------------
  reactions: {
    // Default resting phrase on initial page load (stays resting on screen, does not auto-erase)
    idle: 'welcome!',

    // When dragging the balant photo badge
    draggingBadge: 'drag me around!',
    badgeReleased: 'nice spot.',

    // When action buttons are highlighted via peel drag or tab navigation
    btnView: 'ready to view?',
    btnTech: 'the technology behind it',
    btnArt: 'the visual art & craft',

    // When repeatedly erased and forced to rewrite in quick succession (1st warning)
    rapidSwitch: 'stop!',
    stopFollowUp: ' make up your mind! dude',

    // When repeated again after the warning (final strike: typist gives up and actually stops)
    permanentStop: 'i guess i will stop',

    // --------------------------------------------------
    // TAB RETURN REACTION PHRASES (when visitor switches to another tab and comes back)
    // --------------------------------------------------
    tabReturnShort: 'take your time',
    tabReturnMedium: 'you had me worried there for a minute',
    tabReturnLong: 'almost lost hope dude, thought you wont even see what i got',
    tabReturnVeryLongClean: 'you are back',

    // --------------------------------------------------
    // ON-SCREEN INACTIVITY / WAIT PHRASES (when visitor sits idle on the page without moving)
    // --------------------------------------------------
    onscreenWaitShort: 'still looking?',
    onscreenWaitMedium: 'you have been staring for a while...',
    onscreenWaitLong: 'afk or just admiring the details?',
    onscreenWaitVeryLong: 'did you fall asleep on your keyboard?',

    // OS-aware & Apple-specific witty reactions (appended to welcome after a while, or sometimes)
    osMac: 'wait. you are on mac?',
    osMacChrome: ' chrome on a mac? fans spinning up yet?',
    osMacSafari: ' safari on a mac. pure battery efficiency.',
    osMacRetina: ' retina display p3 detected. sharp.',
    osMacForceTouch: ' whoa, easy on that trackpad! force click detected.',
    osMacFontSwitch: ' wait, you are on a mac? let me switch to sf mono for you.',
    osIos: ' oh this is Ios.',
    osWindows: ' windows? got no other choice huh. same',
    osLinux: ' havent figured out linux yet.',
    osAndroid: 'on android? not much to do?',
    osUnknown: ' man what OS is this!?',

    // Widescreen / Big monitor banter
    widescreenNotice: 'thats a lot of empty space, give me a sec',
    widescreenAdjusted: ' thats better.'
  },

  // ----------------------------------------------------
  // WIDESCREEN / BIG MONITOR ADAPTER
  // When visited on a large monitor:
  // 1. Types: "quite wide monitor, give me a sec"
  // 2. Waits ~1 second
  // 3. Smoothly stretches grid to 4-column panoramic row
  // 4. Types: " thats better."
  // ----------------------------------------------------
  widescreenAdapter: {
    enabled: false,              // Set to false to turn off widescreen layout shift and reactions
    threshold: 2000,             // Screen width in px to trigger widescreen mode (e.g. 1600, 1800)
    delayBeforeAdjust: 1000,     // Delay after typing notice before adjusting layout (ms)
    delayBeforeAdjustedPhrase: 500 // Delay after layout adjust before saying "thats better." (ms)
  },

  // ----------------------------------------------------
  // INITIAL WELCOME & IDLE RESET BEHAVIOR
  // - autoEraseWelcome: false keeps "welcome!" on screen until visitor interacts or onscreen wait kicks in
  // - Once visitor moves away from welcome, subsequent idle resets leave the box empty!
  // ----------------------------------------------------
  autoEraseWelcome: false,      // Do NOT auto-erase initial welcome
  idleResetDelay: 1800,         // How long a completed button/badge reaction sits before erasing to empty (ms)

  // ----------------------------------------------------
  // OCCASIONAL OS FOLLOW-UP APPEND TO "welcome!"
  // Appended after a while ("welcome! ..." -> appends " fellow mac user." or " man what?! OS is this??")
  // Only sometimes (controlled by osAppendChance)
  // ----------------------------------------------------
  enableOSAppend: true,         // Enable occasional OS greeting append
  osAppendChance: 0.5,          // Chance (0.0 to 1.0) of appending OS message (e.g. 50% = "only sometimes")
  osAppendDelay: 1800,          // Time in ms after "welcome!" before appending (after a while)

  // ----------------------------------------------------
  // APPLE / macOS / iOS DELIGHTFUL PERKS & QUIRKS
  // Fun features that put a grin on Apple visitors' faces!
  // ----------------------------------------------------
  applePerks: {
    enabled: true,
    fontSwitch: false,          // Dynamically morphs font to Apple's 'SF Mono' for macOS/iOS visitors
    appleFontFamily: "'SF Mono', -apple-system, BlinkMacSystemFont, 'Segoe UI', monospace",
    forceTouchEasterEgg: true,  // Reacts when a Mac user presses deep on their Force Touch trackpad
    browserBanter: true         // Witty remark if running Chrome vs Safari on a MacBook
  },

  // ----------------------------------------------------
  // BIOMECHANICAL TWO-HANDED TYPING & CADENCE CONTROLS
  // Simulates realistic two-handed QWERTY ergonomics:
  // - Alternating hands is fast (opposite hand is already hovering)
  // - Same hand/finger has travel delay
  // - Short cognitive pause after spacebar between words
  // ----------------------------------------------------
  typeSpeed: 50,                // Base ms per character
  jitter: 16,                   // Natural human cadence variation (+/- ms)
  spacePause: 120,              // Short natural pause after hitting spacebar (cognitive word burst)
  punctuationPause: 220,        // Natural pause on punctuation (!, ., ?)
  alternateHandMultiplier: 0.72, // Speedup when alternating hands (hand is pre-poised)
  sameHandMultiplier: 1.35,     // Small delay when consecutive letters use the same hand
  doubleLetterMultiplier: 0.6,  // Rapid rebound tap on double letters (e.g. 'oo', 'ee')

  // ----------------------------------------------------
  // HUMAN IMPERFECTIONS (MISTAKES, STUMBLES & LONG PAUSES)
  // Simulates real-life typos, fat-finger errors, accidental double keys,
  // realization delays, backspacing to fix, and natural thinking pauses!
  // ----------------------------------------------------
  enableMistakes: true,         // Enable occasional human typos and backspace corrections
  mistakeChance: 0.045,         // Chance per character of making a typo (~4.5%, not too high)
  hesitationChance: 0.075,      // Chance per character of an occasional thinking/hesitation pause (~7.5%)
  hesitationDuration: 360,      // Duration of occasional thinking pauses (ms)
  realizationPause: 180,        // Pause when typist notices the typo before backspacing (ms)
  backspaceSpeed: 65,           // Speed of deleting the mistaken key (ms)
  correctionPause: 110,         // Pause after backspacing before hitting the right key (ms)

  selectDuration: 220,          // How long text stays highlighted before hitting delete (ms)
  pauseBeforeNext: 140,         // Pause after deletion before typing the next response
  allowTextSelection: true,     // Allow visitors to highlight text with cursor

  // ----------------------------------------------------
  // RAPID ERASING / "STOP!" ESCALATION SYSTEM
  // 1st warning: "stop! make up your mind! dude" (holds, does not reset to welcome)
  // 2nd offense: "i guess i will stop" (engine halts permanently)
  // ----------------------------------------------------
  enableRapidSwitchReaction: true, // Toggle the Easter egg
  rapidSwitchMinErasures: 7,       // Random threshold min (increased to 7-9)
  rapidSwitchMaxErasures: 9,       // Random threshold max (increased to 7-9)
  rapidSwitchWindow: 6500,         // Window in ms (6.5s) to count erase-and-write cycles
  stopQuietDuration: 850,          // Quiet time after user stops before appending follow-up (ms)

  // ----------------------------------------------------
  // ON-SCREEN INACTIVITY / WAIT REACTIONS
  // Reacts when the visitor is staring at the page without moving:
  // - 30s-2 min: "still looking?"
  // - 2-5 min: "you have been staring for a while..."
  // - 6-10 min: "afk or just admiring the details?"
  // - 10+ min: "did you fall asleep on your keyboard?"
  // ----------------------------------------------------
  onscreenWaitReactions: {
    enabled: true,
    shortMinSec: 30,
    shortMaxSec: 120,
    mediumMinSec: 120,
    mediumMaxSec: 360,
    longMinSec: 360,
    longMaxSec: 600,
    veryLongMinSec: 600
  },

  // ----------------------------------------------------
  // TAB ABSENCE / RETURN REACTIONS
  // Reacts when visitors switch away to another tab and come back!
  // - 30s-60s (up to 2 min): "take your time"
  // - 2-5 min: "you had me worried there for a minute"
  // - 6-10 min: "almost lost hope dude, thought you wont even see what i got"
  // - 10+ min: "..." then sleepy gibberish then backspaces and types "you are back"
  // ----------------------------------------------------
  tabAbsenceReactions: {
    enabled: true,
    shortMinSec: 30,
    shortMaxSec: 120,
    mediumMinSec: 120,
    mediumMaxSec: 360,
    longMinSec: 360,
    longMaxSec: 600,
    veryLongMinSec: 600,
    veryLongDots: '...',
    veryLongGibberish: 'yoiu arfe bzck',
    veryLongCorrection: 'you are back'
  }
};

if (typeof window !== 'undefined') {
  window.typingProps = typingProps;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { typingProps };
}
