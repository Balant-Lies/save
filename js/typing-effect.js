// ====================================================
// REACTIVE TYPING & SELECTION-DELETION ENGINE
// Acts as "me" reacting in real time to user actions:
// - Hovering/focusing cards and action buttons
// - Dragging the balant photo badge
// - Realistic human typing cadence and text-selection deletion
// - Allows user to highlight text with cursor
// ====================================================

(function() {
  'use strict';

  const TypingEngine = {
    textEl: null,
    cursorEl: null,
    containerEl: null,
    typeTimerId: null,
    resetTimerId: null,
    quietTimerId: null,
    currentDisplayedText: '',
    targetText: '',
    isSelecting: false,
    isDestroyed: false,
    isPermanentlyStopped: false,
    strikeCount: 0,
    lastReactionKey: null,
    eraseTimestamps: [],
    targetEraseThreshold: 5,
    stopState: null, // null | 'STOP_TYPING' | 'STOP_TYPED' | 'APPENDING' | 'HOLDING_MESSAGE' | 'PERMANENTLY_STOPPED'

    init() {
      const cfg = (typeof window !== 'undefined' && window.typingProps) ? window.typingProps : {};
      this.containerEl = document.getElementById('headerTypingBox');
      this.textEl = document.getElementById('typingText');
      this.cursorEl = document.getElementById('typingCursor');

      // Master switch: if typing text is disabled, hide container and skip all typing
      if (cfg.enabled === false) {
        if (this.containerEl && this.containerEl.style) {
          this.containerEl.style.display = 'none';
        }
        return;
      }

      if (!this.containerEl || !this.textEl) return;
      this.targetEraseThreshold = this.getRandomThreshold(cfg);
      this.strikeCount = 0;
      this.isPermanentlyStopped = false;
      this.stopState = null;
      this.eraseTimestamps = [];
      this.hasLeftWelcome = false;
      this.isTyping = false;
      this.pendingResetToEmpty = false;
      this.pendingResetDelay = 0;
      this.isInactivityShowing = false;
      this.lastFiredInactivityTier = 0;
      this.lastUserActivityTimestamp = Date.now();
      this.initialWelcomeTimerId = null;
      this.osIntroTimerId = null;
      this.osAppendTimerId = null;
      this.inactivityIntervalId = null;

      this.applyStyles(cfg);
      this.bindVisibilityTracker();
      this.bindUserActivityTracker();
      this.startInactivityLoop();
      this.bindApplePerks(cfg);

      // Start with initial resting phrase ('welcome!'): stays on screen until interaction or onscreen wait
      const initialPhrase = (cfg.reactions && cfg.reactions.idle) || 'welcome!';
      this.lastReactionKey = 'idle';
      this.setPhrase(initialPhrase, true, () => {
        // Once initial phrase has completely finished typing:
        this.scheduleOccasionalOSAppend(cfg);

        // Only run auto-erase if explicitly enabled (default is false: welcome stays resting on screen)
        if (cfg.autoEraseWelcome === true) {
          this.scheduleInitialSequence(cfg);
        }
      });
    },

    // ----------------------------------------------------
    // OCCASIONAL OS FOLLOW-UP APPEND TO "welcome!"
    // Appended only sometimes after a while ("welcome! ..." -> appends " fellow mac user." or " man what?! OS is this??")
    // If visitor clicks or starts dragging, this is immediately aborted!
    // ----------------------------------------------------
    scheduleOccasionalOSAppend(cfg) {
      if (cfg.enableOSAppend === false) return;

      const chance = (typeof cfg.osAppendChance === 'number') ? cfg.osAppendChance : 0.5;
      if (Math.random() > chance) return;

      const delay = (typeof cfg.osAppendDelay === 'number') ? cfg.osAppendDelay : 1800;

      this.osAppendTimerId = setTimeout(() => {
        if (this.hasLeftWelcome || this.isDestroyed || this.isPermanentlyStopped || this.isTyping) return;

        const os = (typeof cfg.testOS === 'string') ? cfg.testOS : this.getVisitorOS();
        const r = (cfg && cfg.reactions) || {};

        let appendText = '';
        if (os === 'mac') {
          appendText = r.osMac || ' fellow mac user.';
        } else if (os === 'windows') {
          appendText = r.osWindows || ' windows user.';
        } else if (os === 'linux') {
          appendText = r.osLinux || ' linux user.';
        } else if (os === 'ios') {
          appendText = r.osIos || ' scrolling with your thumb?';
        } else if (os === 'android') {
          appendText = r.osAndroid || ' android user.';
        } else {
          // If no recognisable OS is detected: "man what?! OS is this??"
          appendText = r.osUnknown || ' man what?! OS is this??';
        }

        if (!appendText) return;
        if (!appendText.startsWith(' ')) appendText = ' ' + appendText;

        this.typeOutAppend(appendText, cfg, () => {
          this.currentDisplayedText = this.textEl.textContent;
          this.targetText = this.textEl.textContent;
        });
      }, delay);
    },

    // ----------------------------------------------------
    // INITIAL WELCOME & OS GREETING SEQUENCE
    // Types 'welcome!' -> pauses -> (optional OS greeting) -> auto-erases to empty
    // If the visitor touches or hovers anything, this intro aborts immediately!
    // ----------------------------------------------------
    scheduleInitialSequence(cfg) {
      const initialPhrase = (cfg.reactions && cfg.reactions.idle) || 'welcome!';
      this.setPhrase(initialPhrase, true);

      const welcomeHold = (typeof cfg.welcomeHoldDelay === 'number') ? cfg.welcomeHoldDelay : 2600;

      this.initialWelcomeTimerId = setTimeout(() => {
        if (this.hasLeftWelcome || this.isDestroyed || this.isPermanentlyStopped) return;

        const osMode = cfg.osGreetingMode || 'intro';
        const osPhrase = this.getOSPhrase(cfg);

        if (osMode === 'intro' && osPhrase) {
          // Transition from welcome -> visitor OS greeting
          this.setPhrase(osPhrase, true);

          const osHold = (typeof cfg.osHoldDelay === 'number') ? cfg.osHoldDelay : 2400;
          this.osIntroTimerId = setTimeout(() => {
            if (this.hasLeftWelcome || this.isDestroyed || this.isPermanentlyStopped) return;
            this.eraseToEmpty();
          }, osHold);
        } else {
          // Erase welcome directly to empty
          this.eraseToEmpty();
        }
      }, welcomeHold);
    },

    // Get visitor's OS greeting phrase from config
    getOSPhrase(cfg) {
      const os = this.getVisitorOS();
      const r = (cfg && cfg.reactions) || {};
      if (os === 'mac') return r.osMac || 'fellow mac user.';
      if (os === 'windows') return r.osWindows || 'windows user.';
      if (os === 'linux') return r.osLinux || 'linux user.';
      if (os === 'ios') return r.osIos || 'ios user.';
      if (os === 'android') return r.osAndroid || 'android user.';
      return null;
    },

    // Erase text completely and leave text box empty
    eraseToEmpty(onComplete) {
      if (this.isDestroyed || this.isPermanentlyStopped) return;

      if (this.resetTimerId) {
        clearTimeout(this.resetTimerId);
        this.resetTimerId = null;
      }
      this.hasLeftWelcome = true;
      this.pendingResetToEmpty = false;

      if (!this.textEl || !this.textEl.textContent) {
        this.targetText = '';
        this.currentDisplayedText = '';
        this.lastReactionKey = 'empty';
        if (typeof onComplete === 'function') onComplete();
        return;
      }

      const cfg = window.typingProps || {};
      this.targetText = '';
      this.triggerSelectionDelete(() => {
        this.currentDisplayedText = '';
        this.lastReactionKey = 'empty';
        if (typeof onComplete === 'function') onComplete();
      }, cfg);
    },

    getRandomThreshold(cfg) {
      const min = (cfg && typeof cfg.rapidSwitchMinErasures === 'number') ? cfg.rapidSwitchMinErasures : 7;
      const max = (cfg && typeof cfg.rapidSwitchMaxErasures === 'number') ? cfg.rapidSwitchMaxErasures : 9;
      return Math.floor(Math.random() * (max - min + 1)) + min;
    },

    applyStyles(cfg) {
      const root = document.documentElement;
      if (cfg.fontSize) root.style.setProperty('--typing-font-size', cfg.fontSize);
      if (cfg.fontWeight !== undefined) root.style.setProperty('--typing-font-weight', String(cfg.fontWeight));
      if (cfg.fontFamily) root.style.setProperty('--typing-font-family', cfg.fontFamily);
      if (cfg.lineHeight !== undefined) root.style.setProperty('--typing-line-height', String(cfg.lineHeight));
      if (cfg.lines !== undefined) root.style.setProperty('--typing-lines', String(cfg.lines));
      if (cfg.boxWidth !== undefined) {
        const bw = typeof cfg.boxWidth === 'number' ? `${cfg.boxWidth}px` : cfg.boxWidth;
        root.style.setProperty('--typing-box-width', bw);
      }
      if (cfg.mobileBoxWidth !== undefined) {
        const mbw = typeof cfg.mobileBoxWidth === 'number' ? `${cfg.mobileBoxWidth}px` : cfg.mobileBoxWidth;
        root.style.setProperty('--typing-mobile-box-width', mbw);
      }
      if (cfg.paddingLeft !== undefined) {
        const pl = typeof cfg.paddingLeft === 'number' ? `${cfg.paddingLeft}px` : cfg.paddingLeft;
        root.style.setProperty('--typing-padding-left', pl);
      }
    },

    // ----------------------------------------------------
    // TAB VISIBILITY & DURATION TRACKER
    // Detects when the user switches away from the tab and returns:
    // - 30s - 2min: "take your time"
    // - 2 - 5min: "you had me worried there for a minute"
    // - 6 - 10min: "almost lost hope dude, thought you wont even see what i got"
    // - 10+ min: "..." then sleepy gibberish then backspaces and types "you are back"
    // ----------------------------------------------------
    bindVisibilityTracker() {
      if (typeof document === 'undefined') return;
      let tabHiddenTimestamp = 0;

      const onHidden = () => {
        tabHiddenTimestamp = Date.now();
      };

      const onVisible = () => {
        if (!tabHiddenTimestamp) return;
        const awayMs = Date.now() - tabHiddenTimestamp;
        tabHiddenTimestamp = 0;
        const awaySec = Math.round(awayMs / 1000);

        this.handleTabReturn(awaySec);
      };

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          onHidden();
        } else {
          onVisible();
        }
      });

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('blur', () => {
          if (!tabHiddenTimestamp) onHidden();
        });

        window.addEventListener('focus', () => {
          if (tabHiddenTimestamp && !document.hidden) onVisible();
        });
      }
    },

    // ----------------------------------------------------
    // IN-WINDOW USER ACTIVITY & INACTIVITY TRACKER
    // Tracks when visitors are on the page but idle/inactive for a bit
    // - 30s - 2min: "take your time"
    // - 2 - 5min: "you had me worried there for a minute"
    // - 6 - 10min: "almost lost hope dude, thought you wont even see what i got"
    // - 10+ min: "..." then sleepy gibberish then backspaces and types "you are back"
    // When the visitor moves their cursor or touches, any inactivity text erases back to empty!
    // ----------------------------------------------------
    bindUserActivityTracker() {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;

      // Mouse moving only keeps activity timestamp alive so inactivity timer doesn't fire while reading.
      // Moving mouse NEVER erases text!
      const onPassiveMove = () => {
        this.lastUserActivityTimestamp = Date.now();
      };

      // Real user action (clicking, tapping, starting to drag):
      const onAction = () => {
        this.lastUserActivityTimestamp = Date.now();

        // Clear inactivity reaction if one was showing on screen
        if (this.isInactivityShowing) {
          this.isInactivityShowing = false;
          this.lastFiredInactivityTier = 0;
          this.eraseToEmpty();
        }
      };

      window.addEventListener('pointermove', onPassiveMove, { passive: true });
      ['pointerdown', 'click', 'keydown', 'touchstart'].forEach(evt => {
        window.addEventListener(evt, onAction, { passive: true });
      });
    },

    startInactivityLoop() {
      if (typeof window === 'undefined') return;

      this.inactivityIntervalId = setInterval(() => {
        if (this.isDestroyed || this.isPermanentlyStopped || this.stopState || this.isTyping) return;

        // Don't trigger if user is actively holding a button/badge reaction
        // (Allows triggering when resting on initial 'idle' welcome or when 'empty')
        const currentText = (this.textEl && this.textEl.textContent) || '';
        const isHoldingInteractiveReaction = currentText && !this.isInactivityShowing && this.lastReactionKey !== 'empty' && this.lastReactionKey !== 'idle';
        if (isHoldingInteractiveReaction) return;

        const cfg = window.typingProps || {};
        const onscreenCfg = cfg.onscreenWaitReactions || cfg.inactivityReactions || cfg.tabAbsenceReactions || {};
        if (onscreenCfg.enabled === false) return;

        const idleSec = Math.floor((Date.now() - this.lastUserActivityTimestamp) / 1000);
        const r = (cfg && cfg.reactions) || {};

        // Tier 4: 10+ minutes (>= 600s)
        const veryLongMin = (typeof onscreenCfg.veryLongMinSec === 'number') ? onscreenCfg.veryLongMinSec : 600;
        if (idleSec >= veryLongMin) {
          if (this.lastFiredInactivityTier < 4) {
            this.lastFiredInactivityTier = 4;
            this.isInactivityShowing = true;
            this.reactDirect(r.onscreenWaitVeryLong || 'did you fall asleep on your keyboard?', 'inactivity');
          }
          return;
        }

        // Tier 3: 6 - 10 minutes (360s - 599s)
        const longMin = (typeof onscreenCfg.longMinSec === 'number') ? onscreenCfg.longMinSec : 360;
        if (idleSec >= longMin) {
          if (this.lastFiredInactivityTier < 3) {
            this.lastFiredInactivityTier = 3;
            this.isInactivityShowing = true;
            this.reactDirect(r.onscreenWaitLong || 'afk or just admiring the details?', 'inactivity');
          }
          return;
        }

        // Tier 2: 2 - 5 minutes (120s - 359s)
        const mediumMin = (typeof onscreenCfg.mediumMinSec === 'number') ? onscreenCfg.mediumMinSec : 120;
        if (idleSec >= mediumMin) {
          if (this.lastFiredInactivityTier < 2) {
            this.lastFiredInactivityTier = 2;
            this.isInactivityShowing = true;
            this.reactDirect(r.onscreenWaitMedium || 'you have been staring for a while...', 'inactivity');
          }
          return;
        }

        // Tier 1: 30s - 2 minutes (30s - 119s)
        const shortMin = (typeof onscreenCfg.shortMinSec === 'number') ? onscreenCfg.shortMinSec : 30;
        if (idleSec >= shortMin) {
          if (this.lastFiredInactivityTier < 1) {
            this.lastFiredInactivityTier = 1;
            this.isInactivityShowing = true;
            this.reactDirect(r.onscreenWaitShort || 'still looking?', 'inactivity');
          }
          return;
        }
      }, 1000);
    },

    // ----------------------------------------------------
    // APPLE macOS & iOS DELIGHTFUL CAPABILITIES
    // - Font morphing to Apple's 'SF Mono'
    // - Force Touch trackpad click detection
    // - Chrome vs Safari browser detection on Mac
    // ----------------------------------------------------
    switchFont(fontFamily) {
      if (typeof document === 'undefined') return;
      document.documentElement.style.setProperty('--typing-font-family', fontFamily);
    },

    getVisitorBrowser() {
      if (typeof navigator === 'undefined') return 'unknown';
      const ua = navigator.userAgent || '';
      if (/Edg/i.test(ua)) return 'edge';
      if (/Chrome|CriOS/i.test(ua)) return 'chrome';
      if (/Firefox|FxiOS/i.test(ua)) return 'firefox';
      if (/Safari/i.test(ua)) return 'safari';
      return 'unknown';
    },

    isAppleDevice() {
      const os = this.getVisitorOS();
      return os === 'mac' || os === 'ios';
    },

    bindApplePerks(cfg) {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;

      const appleCfg = (cfg && cfg.applePerks) || {};
      if (appleCfg.enabled === false) return;

      const os = this.getVisitorOS();
      const r = (cfg && cfg.reactions) || {};

      // 1. Dynamic Font Switch to SF Mono if enabled
      if (appleCfg.fontSwitch && (os === 'mac' || os === 'ios')) {
        const appleFont = appleCfg.appleFontFamily || "'SF Mono', -apple-system, BlinkMacSystemFont, monospace";
        this.switchFont(appleFont);
      }

      // 2. Mac Force Touch Trackpad Easter Egg (WebKit Force Click on MacBooks)
      if (appleCfg.forceTouchEasterEgg !== false && os === 'mac') {
        window.addEventListener('webkitmouseforcedown', () => {
          if (this.isPermanentlyStopped || this.stopState || this.isTyping) return;
          const phrase = r.osMacForceTouch || 'whoa, easy on that trackpad! force click detected.';
          this.reactDirect(phrase, 'appleForceTouch');
        }, { passive: true });
      }
    },

    handleTabReturn(awaySec) {
      if (this.isPermanentlyStopped || this.isDestroyed) return;

      const cfg = window.typingProps || {};
      const tabCfg = cfg.tabAbsenceReactions;
      if (tabCfg && tabCfg.enabled === false) return;

      const r = (cfg && cfg.reactions) || {};

      // Tier 4: 10+ minutes (>= 600s)
      const veryLongMin = (tabCfg && typeof tabCfg.veryLongMinSec === 'number') ? tabCfg.veryLongMinSec : 600;
      if (awaySec >= veryLongMin) {
        this.triggerSleepyGibberishSequence(cfg);
        return;
      }

      // Tier 3: 6 - 10 minutes (360s - 599s)
      const longMin = (tabCfg && typeof tabCfg.longMinSec === 'number') ? tabCfg.longMinSec : 360;
      if (awaySec >= longMin) {
        const text = r.tabReturnLong || 'almost lost hope dude, thought you wont even see what i got';
        this.reactDirect(text, 'tabReturn');
        return;
      }

      // Tier 2: 2 - 5 minutes (120s - 359s)
      const mediumMin = (tabCfg && typeof tabCfg.mediumMinSec === 'number') ? tabCfg.mediumMinSec : 120;
      if (awaySec >= mediumMin) {
        const text = r.tabReturnMedium || 'you had me worried there for a minute';
        this.reactDirect(text, 'tabReturn');
        return;
      }

      // Tier 1: 30s - 2 minutes (30s - 119s)
      const shortMin = (tabCfg && typeof tabCfg.shortMinSec === 'number') ? tabCfg.shortMinSec : 30;
      if (awaySec >= shortMin) {
        const text = r.tabReturnShort || 'take your time';
        this.reactDirect(text, 'tabReturn');
        return;
      }
    },

    // Direct reaction that cleanly updates text without counting as user spam
    reactDirect(text, key, onComplete) {
      const cfg = window.typingProps || {};
      if (cfg.enabled === false) {
        if (typeof onComplete === 'function') onComplete();
        return;
      }

      if (this.isPermanentlyStopped || this.isDestroyed) return;

      this.hasLeftWelcome = true;
      if (this.initialWelcomeTimerId) {
        clearTimeout(this.initialWelcomeTimerId);
        this.initialWelcomeTimerId = null;
      }
      if (this.osIntroTimerId) {
        clearTimeout(this.osIntroTimerId);
        this.osIntroTimerId = null;
      }

      if (this.resetTimerId) {
        clearTimeout(this.resetTimerId);
        this.resetTimerId = null;
      }

      this.stopState = null;
      this.lastReactionKey = key || 'tabReturn';
      this.setPhrase(text, true, onComplete); // true = internal, not counted as user erasure spam
    },

    // Tier 4: Sleepy gibberish stumble then backspace and correct
    triggerSleepyGibberishSequence(cfg) {
      if (this.isPermanentlyStopped || this.isDestroyed) return;

      this.hasLeftWelcome = true;
      if (this.initialWelcomeTimerId) {
        clearTimeout(this.initialWelcomeTimerId);
        this.initialWelcomeTimerId = null;
      }
      if (this.osIntroTimerId) {
        clearTimeout(this.osIntroTimerId);
        this.osIntroTimerId = null;
      }

      if (this.resetTimerId) {
        clearTimeout(this.resetTimerId);
        this.resetTimerId = null;
      }

      this.stopState = null;
      this.lastReactionKey = 'tabReturnVeryLong';

      const tabCfg = (cfg && cfg.tabAbsenceReactions) || {};
      const dots = tabCfg.veryLongDots || '...';
      const gibberish = tabCfg.veryLongGibberish || 'yoiu arfe bzck';
      const cleanCorrection = (cfg && cfg.reactions && cfg.reactions.tabReturnVeryLongClean) ||
                              tabCfg.veryLongCorrection ||
                              'you are back';

      // Step 1: Type "..."
      this.setPhrase(dots, true);

      // Step 2: After dots are typed, wait 650ms, then type gibberish
      setTimeout(() => {
        if (this.isPermanentlyStopped || this.isDestroyed) return;

        this.triggerSelectionDelete(() => {
          this.typeOutPhrase(gibberish, { ...cfg, typeSpeed: 40, enableMistakes: false, hesitationChance: 0 }, () => {
            // Step 3: Gibberish is typed! Realization pause (300ms)
            setTimeout(() => {
              if (this.isPermanentlyStopped || this.isDestroyed) return;

              // Step 4: Rapid backspace of the gibberish letters
              this.rapidBackspaceAll(() => {
                // Step 5: Pause before typing clean correction
                setTimeout(() => {
                  if (this.isPermanentlyStopped || this.isDestroyed) return;
                  // Step 6: Type clean correction
                  this.typeOutPhrase(cleanCorrection, cfg);
                }, 180);
              });
            }, 320);
          });
        }, { ...cfg, selectDuration: 100, pauseBeforeNext: 60 });
      }, 700);
    },

    // Rapidly backspaces all characters one-by-one (feels like holding physical backspace key)
    rapidBackspaceAll(onDone) {
      if (this.typeTimerId) clearTimeout(this.typeTimerId);

      const step = () => {
        if (this.isDestroyed) return;

        if (this.textEl.textContent.length > 0) {
          this.textEl.textContent = this.textEl.textContent.slice(0, -1);
          this.currentDisplayedText = this.textEl.textContent;
          this.typeTimerId = setTimeout(step, 45); // 45ms per backspace tap
        } else {
          if (typeof onDone === 'function') onDone();
        }
      };

      step();
    },

    // Detect visitor OS (Mac, Windows, Linux, iOS, Android)
    getVisitorOS() {
      if (typeof navigator === 'undefined') return 'unknown';
      const platform = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
      const ua = navigator.userAgent || '';

      if (/Mac|Macintosh|MacIntel|macOS/i.test(platform) || /Macintosh|Mac OS X/i.test(ua)) {
        return 'mac';
      }
      if (/Win|Windows/i.test(platform) || /Windows/i.test(ua)) {
        return 'windows';
      }
      if (/Linux/i.test(platform) || /Linux/i.test(ua)) {
        return 'linux';
      }
      if (/iPhone|iPad|iPod/i.test(ua)) {
        return 'ios';
      }
      if (/Android/i.test(ua)) {
        return 'android';
      }
      return 'unknown';
    },

    // Trigger a reaction based on user action
    react(keyOrText, context) {
      const cfg = window.typingProps || {};
      if (cfg.enabled === false) return;

      // If permanently stopped, the typist has officially quit!
      if (this.isPermanentlyStopped) return;

      // While "stop!" or permanent stop is typing out, block interruptions:
      if (this.stopState === 'STOP_TYPING' || this.stopState === 'PERMANENT_TYPING') {
        return;
      }

      // If currently waiting for user to stop after "stop!" was typed:
      if (this.stopState === 'STOP_TYPED') {
        // User is still moving/clicking! Reset the quiet timer so "stop!" holds
        this.scheduleFollowUpAppendIfQuiet(cfg);
        return;
      }

      // If currently typing the append phrase, don't interrupt it:
      if (this.stopState === 'APPENDING') {
        return;
      }

      // If holding the "stop! make up your mind! dude" message, a new user action clears the hold:
      if (this.stopState === 'HOLDING_MESSAGE') {
        this.stopState = null;
      }

      // User interaction occurred: cancel initial intro & mark welcome as past
      this.hasLeftWelcome = true;
      if (this.initialWelcomeTimerId) {
        clearTimeout(this.initialWelcomeTimerId);
        this.initialWelcomeTimerId = null;
      }
      if (this.osIntroTimerId) {
        clearTimeout(this.osIntroTimerId);
        this.osIntroTimerId = null;
      }
      if (this.osAppendTimerId) {
        clearTimeout(this.osAppendTimerId);
        this.osAppendTimerId = null;
      }

      this.pendingResetToEmpty = false;
      this.isInactivityShowing = false;
      this.lastFiredInactivityTier = 0;
      this.lastUserActivityTimestamp = Date.now();

      // Don't react if repeating the exact same key without change
      if (keyOrText && keyOrText === this.lastReactionKey) {
        return;
      }
      this.lastReactionKey = keyOrText;

      let phrase = '';
      if (cfg.reactions && cfg.reactions[keyOrText]) {
        phrase = cfg.reactions[keyOrText];
      } else {
        phrase = String(keyOrText || '');
      }

      if (context && context.title && phrase.includes('{title}')) {
        phrase = phrase.replace('{title}', context.title);
      }

      if (this.resetTimerId) {
        clearTimeout(this.resetTimerId);
        this.resetTimerId = null;
      }

      this.setPhrase(phrase, false);
    },

    // Trigger "stop!" sequence or permanent stop if they repeat
    triggerStopSequence(cfg) {
      this.eraseTimestamps = [];
      this.targetEraseThreshold = this.getRandomThreshold(cfg);

      if (this.resetTimerId) {
        clearTimeout(this.resetTimerId);
        this.resetTimerId = null;
      }
      if (this.quietTimerId) {
        clearTimeout(this.quietTimerId);
        this.quietTimerId = null;
      }

      // Check if this is the SECOND time (repeated spam after warning):
      if (this.strikeCount >= 1) {
        // FINAL STRIKE: "i guess i will stop" and ACTUALLY stop!
        this.triggerPermanentStop(cfg);
        return;
      }

      // FIRST STRIKE: "stop!" and append " make up your mind! dude"
      this.strikeCount = 1;
      this.stopState = 'STOP_TYPING';
      this.lastReactionKey = 'rapidSwitch';

      const stopPhrase = (cfg.reactions && cfg.reactions.rapidSwitch) || 'stop!';
      this.targetText = stopPhrase;

      // Snappy dramatic erase of whatever was on screen
      const fastCfg = { ...cfg, selectDuration: 110, pauseBeforeNext: 70 };
      this.triggerSelectionDelete(() => {
        const stopTypeCfg = {
          ...cfg,
          typeSpeed: 40,
          enableMistakes: false,
          hesitationChance: 0
        };
        this.typeOutPhrase(stopPhrase, stopTypeCfg, () => {
          // Finished typing "stop!"
          this.stopState = 'STOP_TYPED';
          // Now wait for the user to stop interacting before appending follow-up
          this.scheduleFollowUpAppendIfQuiet(cfg);
        });
      }, fastCfg);
    },

    // Final Strike: "i guess i will stop" and permanently shut down
    triggerPermanentStop(cfg) {
      this.isPermanentlyStopped = true;
      this.stopState = 'PERMANENT_TYPING';
      this.lastReactionKey = 'permanentStop';

      const finalPhrase = (cfg.reactions && cfg.reactions.permanentStop) || 'i guess i will stop';
      this.targetText = finalPhrase;

      const fastCfg = { ...cfg, selectDuration: 120, pauseBeforeNext: 80 };
      this.triggerSelectionDelete(() => {
        const typeCfg = {
          ...cfg,
          typeSpeed: 45,
          enableMistakes: false,
          hesitationChance: 0
        };
        this.typeOutPhrase(finalPhrase, typeCfg, () => {
          // ACTUALLY STOP:
          // The typist has officially quit. Disable all future operations.
          this.isPermanentlyStopped = true;
          this.destroy();
        });
      }, fastCfg);
    },

    // Wait for the user to stop interacting before continuing
    scheduleFollowUpAppendIfQuiet(cfg) {
      if (this.stopState !== 'STOP_TYPED' || this.isDestroyed || this.isPermanentlyStopped) return;

      if (this.quietTimerId) clearTimeout(this.quietTimerId);
      const quietTime = typeof cfg.stopQuietDuration === 'number' ? cfg.stopQuietDuration : 850;

      this.quietTimerId = setTimeout(() => {
        // The user has actually stopped! Now append " make up your mind! dude"
        this.appendFollowUp(cfg);
      }, quietTime);
    },

    // When the user finally stops interacting, append " make up your mind! dude"
    appendFollowUp(cfg) {
      if (this.stopState !== 'STOP_TYPED' || this.isDestroyed || this.isPermanentlyStopped) return;
      this.stopState = 'APPENDING';

      const followUp = (cfg.reactions && cfg.reactions.stopFollowUp) ||
                       (typeof cfg.rapidSwitchFollowUp === 'string' ? cfg.rapidSwitchFollowUp : ' make up your mind! dude');

      const fullPhrase = this.textEl.textContent + followUp;
      this.targetText = fullPhrase;

      // Type the follow-up text directly appended to "stop!"
      this.typeOutAppend(followUp, cfg, () => {
        // Finished typing the follow-up!
        // "and no need to go back to welcome again,," -> hold on screen forever until user interacts!
        this.stopState = 'HOLDING_MESSAGE';
        this.eraseTimestamps = [];
      });
    },

    // Type out appended text directly without clearing the preceding text
    typeOutAppend(textToAppend, cfg, onComplete) {
      if (this.typeTimerId) clearTimeout(this.typeTimerId);
      let charIndex = 0;

      const appendChar = () => {
        if (this.isDestroyed) return;

        if (charIndex < textToAppend.length) {
          const char = textToAppend[charIndex];
          this.textEl.textContent += char;
          charIndex++;
          this.currentDisplayedText = this.textEl.textContent;

          const baseSpeed = typeof cfg.typeSpeed === 'number' ? cfg.typeSpeed : 48;
          let delay = baseSpeed + (Math.random() * 12);

          if (char === ' ') {
            delay += (typeof cfg.spacePause === 'number' ? cfg.spacePause : 120);
          }
          if (['!', '.', '?', ',', ';'].includes(char)) {
            delay += (typeof cfg.punctuationPause === 'number' ? cfg.punctuationPause : 220);
          }

          this.typeTimerId = setTimeout(appendChar, Math.round(delay));
        } else {
          this.currentDisplayedText = this.textEl.textContent;
          if (typeof onComplete === 'function') {
            onComplete();
          }
        }
      };

      appendChar();
    },

    // Schedule a return to idle state after an interaction ends
    // Requirements:
    // 1. "dont make it return to welcome just leave it empty after going away from welcome first time"
    // 2. "like finishing whatever message is being typed if its not overwritten by another state"
    resetToDefaultAfter(delayMs) {
      const cfg = window.typingProps || {};
      if (cfg.enabled === false) return;

      // If we haven't even had a user interaction yet (still resting on initial welcome), do NOT reset or erase!
      if (!this.hasLeftWelcome) return;

      // If holding the "make up your mind" message or permanently stopped, do NOT reset!
      if (this.isPermanentlyStopped || this.stopState === 'STOP_TYPING' || this.stopState === 'STOP_TYPED' || this.stopState === 'APPENDING' || this.stopState === 'HOLDING_MESSAGE') {
        return;
      }

      const delay = (typeof delayMs === 'number') ? delayMs : (cfg.idleResetDelay || 1800);

      // If currently typing a message, DO NOT kill or truncate the text mid-phrase!
      // Let the message finish typing completely first, then schedule erasing to empty!
      if (this.isTyping) {
        this.pendingResetToEmpty = true;
        this.pendingResetDelay = delay;
        return;
      }

      if (this.resetTimerId) clearTimeout(this.resetTimerId);
      this.resetTimerId = setTimeout(() => {
        if (this.isPermanentlyStopped || this.stopState === 'STOP_TYPING' || this.stopState === 'STOP_TYPED' || this.stopState === 'APPENDING' || this.stopState === 'HOLDING_MESSAGE') return;
        this.stopState = null;
        this.lastReactionKey = 'empty';
        this.eraseToEmpty();
      }, delay);
    },

    // Transition to a new target phrase
    setPhrase(newText, isInternal, onComplete) {
      if (this.isDestroyed || this.isPermanentlyStopped || !newText) return;
      if (newText === this.targetText && newText === this.currentDisplayedText) return;

      const cfg = window.typingProps || {};

      // If text is currently visible on screen, perform the selection-highlight delete first
      if (this.textEl.textContent.length > 0) {
        // Count ONLY true user erasures:
        // - Must not be internal (like idle resets, typo backspacing, stop sequences)
        // - Text on screen must actually have content (e.g. >= 2 chars)
        if (!isInternal && cfg.enableRapidSwitchReaction !== false && this.textEl.textContent.length >= 2) {
          const now = Date.now();
          const windowMs = cfg.rapidSwitchWindow || 6500;
          this.eraseTimestamps = this.eraseTimestamps.filter(t => (now - t) < windowMs);
          this.eraseTimestamps.push(now);

          // Check if we hit the random 7-9 erase threshold
          if (this.eraseTimestamps.length >= this.targetEraseThreshold) {
            this.triggerStopSequence(cfg);
            return;
          }
        }

        this.targetText = newText;
        this.triggerSelectionDelete(() => {
          this.typeOutPhrase(newText, cfg, onComplete);
        }, cfg);
      } else {
        // If empty, type directly
        this.targetText = newText;
        this.typeOutPhrase(newText, cfg, onComplete);
      }
    },

    // 1. Text Selection Highlight -> Instant Delete
    triggerSelectionDelete(onDeleted, cfg) {
      if (this.typeTimerId) clearTimeout(this.typeTimerId);

      this.isSelecting = true;
      if (this.textEl) this.textEl.classList.add('is-selected');
      if (this.cursorEl) this.cursorEl.classList.add('is-hidden');

      const selectTime = typeof cfg.selectDuration === 'number' ? cfg.selectDuration : 220;

      this.typeTimerId = setTimeout(() => {
        if (this.isDestroyed) return;

        if (this.textEl) {
          this.textEl.textContent = '';
          this.textEl.classList.remove('is-selected');
        }
        if (this.cursorEl) {
          this.cursorEl.classList.remove('is-hidden');
        }

        this.currentDisplayedText = '';
        this.isSelecting = false;

        const pauseTime = typeof cfg.pauseBeforeNext === 'number' ? cfg.pauseBeforeNext : 140;
        this.typeTimerId = setTimeout(() => {
          if (!this.isDestroyed && typeof onDeleted === 'function') {
            onDeleted();
          }
        }, pauseTime);
      }, selectTime);
    },

    // 2. Realistic Biomechanical Two-Handed Typing with Mistakes & Stumbling Corrections
    typeOutPhrase(phrase, cfg, onComplete) {
      if (this.typeTimerId) clearTimeout(this.typeTimerId);
      this.isTyping = true;
      let charIndex = 0;
      let prevChar = null;
      let prevHand = null;
      let lastMistakeIndex = -10;

      // QWERTY keyboard hand assignment sets
      const LEFT_HAND = new Set(['q','w','e','r','t','a','s','d','f','g','z','x','c','v','b','1','2','3','4','5','!','@','#','$','%']);
      const RIGHT_HAND = new Set(['y','u','i','o','p','h','j','k','l',';',':','"',"'",'n','m',',','.','/','?','<','>','6','7','8','9','0','^','&','*','(',')','-','_','=','+']);

      // QWERTY physical adjacent keys for fat-finger typos
      const ADJACENT_KEYS = {
        a: ['q','w','s','z'],
        b: ['v','g','h','n'],
        c: ['x','d','f','v'],
        d: ['s','e','r','f','c','x'],
        e: ['w','s','d','r'],
        f: ['d','r','t','g','v','c'],
        g: ['f','t','y','h','b','v'],
        h: ['g','y','u','j','n','b'],
        i: ['u','j','k','o'],
        j: ['h','u','i','k','m','n'],
        k: ['j','i','o','l','m'],
        l: ['k','o','p',';'],
        m: ['n','j','k'],
        n: ['b','h','j','m'],
        o: ['i','k','l','p'],
        p: ['o','l'],
        q: ['w','a'],
        r: ['e','d','f','t'],
        s: ['a','w','e','d','x','z'],
        t: ['r','f','g','y'],
        u: ['y','h','j','i'],
        v: ['c','f','g','b'],
        w: ['q','a','s','e'],
        x: ['z','s','d','c'],
        y: ['t','g','h','u'],
        z: ['a','s','x']
      };

      const getHand = (c) => {
        if (!c) return null;
        const low = c.toLowerCase();
        if (LEFT_HAND.has(low)) return 'L';
        if (RIGHT_HAND.has(low)) return 'R';
        if (c === ' ') return 'SPACE';
        return null;
      };

      const typeChar = () => {
        if (this.isDestroyed) return;

        if (charIndex < phrase.length) {
          const char = phrase[charIndex];

          // --------------------------------------------------
          // A. CHECK FOR MISTAKE / TYPO & STUMBLE CORRECTION
          // --------------------------------------------------
          const canMistake = (cfg.enableMistakes !== false) &&
                             charIndex > 0 &&
                             charIndex < phrase.length &&
                             char !== ' ' &&
                             !['!', '.', '?', ',', ';', ':', '-', '_'].includes(char) &&
                             (charIndex - lastMistakeIndex > 4);

          const mistakeChance = typeof cfg.mistakeChance === 'number' ? cfg.mistakeChance : 0.045;

          if (canMistake && Math.random() < mistakeChance) {
            lastMistakeIndex = charIndex;
            const low = char.toLowerCase();
            const adj = ADJACENT_KEYS[low];

            // Pick a wrong adjacent key or double key
            let wrongChar = '';
            if (adj && adj.length > 0 && Math.random() < 0.75) {
              const pick = adj[Math.floor(Math.random() * adj.length)];
              wrongChar = (char === char.toUpperCase()) ? pick.toUpperCase() : pick;
            } else if (prevChar && prevChar !== ' ') {
              wrongChar = prevChar; // Accidental double tap of previous key
            } else {
              wrongChar = (adj && adj[0]) || 'e';
            }

            // 1. Type the wrong key
            this.textEl.textContent += wrongChar;
            this.currentDisplayedText = this.textEl.textContent;

            // 2. Realization pause (typist registers the mistake)
            const realizeTime = typeof cfg.realizationPause === 'number' ? cfg.realizationPause : 180;
            this.typeTimerId = setTimeout(() => {
              if (this.isDestroyed) return;

              // 3. Backspace the wrong key
              this.textEl.textContent = this.textEl.textContent.slice(0, -1);
              this.currentDisplayedText = this.textEl.textContent;

              // 4. Correction pause before typing the right key
              const correctTime = typeof cfg.correctionPause === 'number' ? cfg.correctionPause : 110;
              this.typeTimerId = setTimeout(() => {
                if (this.isDestroyed) return;
                // Now type the actual correct character
                typeChar();
              }, correctTime);
            }, realizeTime);

            return; // Exit and wait for correction chain
          }

          // --------------------------------------------------
          // B. NORMAL ACCURATE KEYSTROKE
          // --------------------------------------------------
          this.textEl.textContent += char;
          charIndex++;
          this.currentDisplayedText = this.textEl.textContent;

          const curHand = getHand(char);
          const baseSpeed = typeof cfg.typeSpeed === 'number' ? cfg.typeSpeed : 50;
          const jitter = typeof cfg.jitter === 'number' ? cfg.jitter : 16;
          let delay = Math.max(18, baseSpeed + (Math.random() * jitter * 2 - jitter));

          // 1. Double letter rapid rebound tap (e.g. 'oo', 'ee', 'll')
          if (prevChar && prevChar.toLowerCase() === char.toLowerCase() && char !== ' ') {
            const doubleMul = typeof cfg.doubleLetterMultiplier === 'number' ? cfg.doubleLetterMultiplier : 0.6;
            delay = Math.max(22, baseSpeed * doubleMul + (Math.random() * 8));
          }
          // 2. Hand alternation vs same hand reach
          else if (prevHand && curHand && prevHand !== 'SPACE' && curHand !== 'SPACE') {
            if (prevHand !== curHand) {
              // Alternating hands (L <-> R): snappier because opposing hand is already hovering
              const altMul = typeof cfg.alternateHandMultiplier === 'number' ? cfg.alternateHandMultiplier : 0.72;
              delay *= altMul;
            } else {
              // Same hand: slight delay for finger repositioning
              const sameMul = typeof cfg.sameHandMultiplier === 'number' ? cfg.sameHandMultiplier : 1.35;
              delay *= sameMul;
            }
          }

          // 3. Spacebar micro-pause (natural cognitive pause between words)
          if (char === ' ') {
            delay += (typeof cfg.spacePause === 'number' ? cfg.spacePause : 120);
          }

          // 4. Occasional thinking / hesitation pause mid-phrase
          const hesitationChance = typeof cfg.hesitationChance === 'number' ? cfg.hesitationChance : 0.075;
          if (charIndex > 1 && char !== ' ' && Math.random() < hesitationChance) {
            const hesitateBase = typeof cfg.hesitationDuration === 'number' ? cfg.hesitationDuration : 360;
            delay += hesitateBase + (Math.random() * 140);
          }

          // 5. Punctuation cadence pause
          if (['!', '.', '?', ',', ';'].includes(char)) {
            delay += (typeof cfg.punctuationPause === 'number' ? cfg.punctuationPause : 220);
          }

          prevChar = char;
          prevHand = curHand;

          this.typeTimerId = setTimeout(typeChar, Math.round(delay));
        } else {
          // Finished typing!
          this.isTyping = false;
          this.currentDisplayedText = phrase;
          if (typeof onComplete === 'function') {
            onComplete();
          }

          // If reset was scheduled while typing, now wait the idle delay and erase to empty
          if (this.pendingResetToEmpty) {
            this.pendingResetToEmpty = false;
            const delay = (typeof this.pendingResetDelay === 'number') ? this.pendingResetDelay : (cfg.idleResetDelay || 1800);
            if (this.resetTimerId) clearTimeout(this.resetTimerId);
            this.resetTimerId = setTimeout(() => {
              if (this.isPermanentlyStopped || this.stopState) return;
              this.eraseToEmpty();
            }, delay);
          }
        }
      };

      typeChar();
    },

    destroy() {
      this.isDestroyed = true;
      if (this.typeTimerId) clearTimeout(this.typeTimerId);
      if (this.resetTimerId) clearTimeout(this.resetTimerId);
      if (this.quietTimerId) clearTimeout(this.quietTimerId);
      if (this.initialWelcomeTimerId) clearTimeout(this.initialWelcomeTimerId);
      if (this.osIntroTimerId) clearTimeout(this.osIntroTimerId);
      if (this.osAppendTimerId) clearTimeout(this.osAppendTimerId);
      if (this.inactivityIntervalId) clearInterval(this.inactivityIntervalId);
    }
  };

  window.updateTyping = function(newProps) {
    if (!window.typingProps) window.typingProps = {};
    Object.assign(window.typingProps, newProps);
    TypingEngine.applyStyles(window.typingProps);
  };

  window.TypingEngine = TypingEngine;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => TypingEngine.init());
  } else {
    TypingEngine.init();
  }
})();
