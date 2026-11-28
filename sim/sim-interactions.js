/**
 * sim-interactions.js
 * Desk Dragging, Stamp Drag & Drop, Panel Input Sync & Presets
 */

// ----------------------------------------------------
// DUAL SLIDER + NUMBER INPUT BINDINGS
// ----------------------------------------------------
function syncControl(sliderId, numId, labelId, stateKey, isFloat = false) {
  const slider = document.getElementById(sliderId);
  const num = document.getElementById(numId);
  const label = labelId ? document.getElementById(labelId) : null;

  const parse = isFloat ? parseFloat : parseInt;

  slider.addEventListener('input', () => {
    const val = parse(slider.value, 10);
    state[stateKey] = val;
    num.value = slider.value;
    if (label) {
      const suffix = sliderId.includes('Anim') ? 'ms' : (sliderId.includes('Size') || sliderId.includes('Offset') ? 'px' : '');
      label.textContent = slider.value + suffix;
    }
    render();
  });

  num.addEventListener('input', () => {
    const val = parse(num.value, 10);
    if (!isNaN(val)) {
      state[stateKey] = val;
      slider.value = num.value;
      if (label) {
        const suffix = sliderId.includes('Anim') ? 'ms' : (sliderId.includes('Size') || sliderId.includes('Offset') ? 'px' : '');
        label.textContent = num.value + suffix;
      }
      render();
    }
  });
}

// Position
syncControl('inputPosX', 'numPosX', 'valPosX', 'posX');
syncControl('inputPosY', 'numPosY', 'valPosY', 'posY');

// Base Shape
syncControl('inputW', 'numW', 'valW', 'width');
syncControl('inputH', 'numH', 'valH', 'height');
syncControl('inputR', 'numR', 'valR', 'radius');
syncControl('inputStrokeWidth', 'numStrokeWidth', 'valStrokeWidth', 'strokeWidth', true);

// User-customized geometry memory: slider changes update active morphology target profile so they never get clobbered
function saveCurrentGeometryToMorphology() {
  const modCount = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys().length : 0;
  if (!state.morphology) {
    state.morphology = {
      active3: { width: 144, height: 128, radius: 71, textOffsetY: -6 },
      activeDefault: { width: 120, height: 120, radius: 78, textOffsetY: -9 },
      inactiveDefault: { width: 120, height: 120, radius: 78, textOffsetY: 5 }
    };
  }
  if (state.isActive) {
    if (modCount === 3) {
      state.morphology.active3.width = state.width;
      state.morphology.active3.height = state.height;
      state.morphology.active3.radius = state.radius;
      state.morphology.active3.textOffsetY = state.textOffsetY;
    } else {
      state.morphology.activeDefault.width = state.width;
      state.morphology.activeDefault.height = state.height;
      state.morphology.activeDefault.radius = state.radius;
      state.morphology.activeDefault.textOffsetY = state.textOffsetY;
    }
  } else {
    state.morphology.inactiveDefault.width = state.width;
    state.morphology.inactiveDefault.height = state.height;
    state.morphology.inactiveDefault.radius = state.radius;
    state.morphology.inactiveDefault.textOffsetY = state.textOffsetY;
  }
}

['inputW', 'numW', 'inputH', 'numH', 'inputR', 'numR', 'inputTextOffsetY', 'numTextOffsetY'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', saveCurrentGeometryToMorphology);
});

// Fold Line
syncControl('inputClipX', 'numClipX', 'valClipX', 'clipX');
syncControl('inputClipY', 'numClipY', 'valClipY', 'clipY');

// Peel Layer
syncControl('inputPeelStrokeWidth', 'numPeelStrokeWidth', 'valPeelStrokeWidth', 'peelStrokeWidth', true);
syncControl('inputPeelOpacity', 'numPeelOpacity', 'valPeelOpacity', 'peelOpacity', true);

// Typography
syncControl('inputFontSize', 'numFontSize', 'valFontSize', 'fontSize');
syncControl('inputTextOffsetX', 'numTextOffsetX', 'valTextOffsetX', 'textOffsetX');
syncControl('inputTextOffsetY', 'numTextOffsetY', 'valTextOffsetY', 'textOffsetY');
syncControl('inputLetterSpacing', 'numLetterSpacing', 'valLetterSpacing', 'letterSpacing', true);
syncControl('inputTextStrokeWidth', 'numTextStrokeWidth', 'valTextStrokeWidth', 'textStrokeWidth', true);

document.getElementById('inputFontSize').addEventListener('input', () => {
  state.autoFitText = false;
  document.getElementById('checkAutoFitText').checked = false;
});
document.getElementById('numFontSize').addEventListener('input', () => {
  state.autoFitText = false;
  document.getElementById('checkAutoFitText').checked = false;
});

document.getElementById('checkAutoFitText').addEventListener('change', (e) => {
  state.autoFitText = e.target.checked;
  render();
});

const sliderRatio = document.getElementById('inputWidthRatio');
const numRatio = document.getElementById('numWidthRatio');
const valRatio = document.getElementById('valWidthRatio');
function updateRatio(v) {
  const val = parseInt(v, 10);
  state.textWidthRatio = val / 100;
  sliderRatio.value = val;
  numRatio.value = val;
  valRatio.textContent = `${val}%`;
  render();
}
sliderRatio.addEventListener('input', () => updateRatio(sliderRatio.value));
numRatio.addEventListener('input', () => updateRatio(numRatio.value));

// Text & Checkboxes
document.getElementById('inputText').addEventListener('input', (e) => {
  state.text = e.target.value;
  render();
});

document.getElementById('checkEnableClip').addEventListener('change', (e) => {
  state.clipEnabled = e.target.checked;
  render();
});

document.getElementById('checkCreaseLine').addEventListener('change', (e) => {
  state.showCreaseLine = e.target.checked;
  render();
});

document.getElementById('checkCreaseShadow').addEventListener('change', (e) => {
  state.showCreaseShadow = e.target.checked;
  render();
});

document.getElementById('checkEnablePeel').addEventListener('change', (e) => {
  state.peelEnabled = e.target.checked;
  render();
});

document.getElementById('checkPeelShadow').addEventListener('change', (e) => {
  state.peelShadow = e.target.checked;
  render();
});

document.getElementById('checkTextOnTop').addEventListener('change', (e) => {
  state.textOnTop = e.target.checked;
  render();
});

document.getElementById('checkTextRounded').addEventListener('change', (e) => {
  state.textStrokeRounded = e.target.checked;
  render();
});

// Highlight Controls
syncControl('inputHighlightOpacity', 'numHighlightOpacity', 'valHighlightOpacity', 'highlightOpacity', true);
syncControl('inputHighlightOffsetX', 'numHighlightOffsetX', 'valHighlightOffsetX', 'highlightOffsetX');
syncControl('inputHighlightOffsetY', 'numHighlightOffsetY', 'valHighlightOffsetY', 'highlightOffsetY');

document.getElementById('checkEnableHighlight').addEventListener('change', (e) => {
  state.highlightEnabled = e.target.checked;
  render();
});

document.getElementById('selectHighlightBlend').addEventListener('change', (e) => {
  state.highlightBlendMode = e.target.value;
  render();
});

// Color Pickers & Text Hex Sync
function syncColor(pickId, textId, stateKey) {
  const picker = document.getElementById(pickId);
  const text = document.getElementById(textId);

  picker.addEventListener('input', () => {
    state[stateKey] = picker.value;
    text.value = picker.value;
    render();
  });

  text.addEventListener('input', () => {
    state[stateKey] = text.value;
    if (/^#[0-9A-Fa-f]{6}$/.test(text.value)) {
      picker.value = text.value;
    }
    render();
  });
}

syncColor('pickFill', 'inputFill', 'fillColor');
syncColor('pickStroke', 'inputStroke', 'strokeColor');
syncColor('pickPeelFill', 'inputPeelFill', 'peelFillColor');
syncColor('pickPeelStroke', 'inputPeelStroke', 'peelStrokeColor');
syncColor('pickTextColor', 'inputTextColor', 'textColor');
syncColor('pickTextStrokeColor', 'inputTextStrokeColor', 'textStrokeColor');

document.getElementById('btnStateOff').addEventListener('click', () => setStickerActive(false, true));
document.getElementById('btnStateOn').addEventListener('click', () => setStickerActive(true, true));

// Animation Controls
syncControl('inputAnimOn', 'numAnimOn', 'valAnimOn', 'animDurationOn');
syncControl('inputAnimOff', 'numAnimOff', 'valAnimOff', 'animDurationOff');

document.getElementById('selectEasing').addEventListener('change', (e) => {
  state.easing = e.target.value;
  render();
});

document.getElementById('checkBlendColor').addEventListener('change', (e) => {
  state.blendColor = e.target.checked;
});

document.getElementById('btnPlayToggle').addEventListener('click', () => {
  setStickerActive(!state.isActive, true);
});

const pickActive = document.getElementById('pickActiveColor');
const inputActive = document.getElementById('inputActiveColor');
pickActive.addEventListener('input', () => {
  state.activeColor = pickActive.value;
  inputActive.value = pickActive.value;
  if (state.isActive) {
    setStickerActive(true, false);
  }
});
inputActive.addEventListener('input', () => {
  state.activeColor = inputActive.value;
  if (/^#[0-9A-Fa-f]{6}$/.test(inputActive.value)) {
    pickActive.value = inputActive.value;
  }
  if (state.isActive) {
    setStickerActive(true, false);
  }
});

// ----------------------------------------------------
// INTERACTIVE CANVAS DESK DRAGGING
// ----------------------------------------------------
let isDragging = false;
let startX = 0, startY = 0;
let origX = 0, origY = 0;

wrapper.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  isDragging = true;
  try { wrapper.setPointerCapture(e.pointerId); } catch(err) {}

  startX = e.clientX;
  startY = e.clientY;
  origX = state.posX;
  origY = state.posY;

  const onMove = (ev) => {
    if (!isDragging) return;
    state.posX = Math.round(origX + (ev.clientX - startX));
    state.posY = Math.round(origY + (ev.clientY - startY));

    document.getElementById('inputPosX').value = state.posX;
    document.getElementById('numPosX').value = state.posX;
    document.getElementById('valPosX').textContent = state.posX;

    document.getElementById('inputPosY').value = state.posY;
    document.getElementById('numPosY').value = state.posY;
    document.getElementById('valPosY').textContent = state.posY;

    render();
    updatePerimeterStamps(state.isActive ? 0 : 1);
  };

  const onUp = (ev) => {
    isDragging = false;
    try { wrapper.releasePointerCapture(ev.pointerId); } catch(err) {}
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);

    // Click detection: if moved less than 5px, toggle ON / OFF state!
    const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
    if (dist < 5) {
      setStickerActive(!state.isActive, true);
    }
  };

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
});

// Center in Workspace
document.getElementById('btnCenter').addEventListener('click', () => {
  const ws = document.getElementById('workspace');
  state.posX = Math.round((ws.clientWidth - state.width) / 2);
  state.posY = Math.round((ws.clientHeight - state.height) / 2);
  document.getElementById('inputPosX').value = state.posX;
  document.getElementById('numPosX').value = state.posX;
  document.getElementById('valPosX').textContent = state.posX;
  document.getElementById('inputPosY').value = state.posY;
  document.getElementById('numPosY').value = state.posY;
  document.getElementById('valPosY').textContent = state.posY;
  render();
});

// Copy JSON Button
document.getElementById('btnCopyJson').addEventListener('click', () => {
  navigator.clipboard.writeText(jsonOutput.textContent).then(() => {
    const btn = document.getElementById('btnCopyJson');
    const orig = btn.textContent;
    btn.textContent = '✓ Copied';
    setTimeout(() => btn.textContent = orig, 1200);
  });
});

// ----------------------------------------------------
// PRESET APPLICATION HELPER
// ----------------------------------------------------
function applyPreset(patch) {
  Object.assign(state, patch);

  const syncMap = {
    width: ['inputW', 'numW', 'valW'],
    height: ['inputH', 'numH', 'valH'],
    radius: ['inputR', 'numR', 'valR'],
    strokeWidth: ['inputStrokeWidth', 'numStrokeWidth', 'valStrokeWidth'],
    clipX: ['inputClipX', 'numClipX', 'valClipX'],
    clipY: ['inputClipY', 'numClipY', 'valClipY'],
    peelStrokeWidth: ['inputPeelStrokeWidth', 'numPeelStrokeWidth', 'valPeelStrokeWidth'],
    fontSize: ['inputFontSize', 'numFontSize', 'valFontSize'],
    textOffsetX: ['inputTextOffsetX', 'numTextOffsetX', 'valTextOffsetX'],
    textOffsetY: ['inputTextOffsetY', 'numTextOffsetY', 'valTextOffsetY'],
    letterSpacing: ['inputLetterSpacing', 'numLetterSpacing', 'valLetterSpacing'],
    textStrokeWidth: ['inputTextStrokeWidth', 'numTextStrokeWidth', 'valTextStrokeWidth'],
    highlightOffsetX: ['inputHighlightOffsetX', 'numHighlightOffsetX', 'valHighlightOffsetX'],
    highlightOffsetY: ['inputHighlightOffsetY', 'numHighlightOffsetY', 'valHighlightOffsetY'],
    animDurationOn: ['inputAnimOn', 'numAnimOn', 'valAnimOn'],
    animDurationOff: ['inputAnimOff', 'numAnimOff', 'valAnimOff']
  };

  for (const [key, [slider, num, label]] of Object.entries(syncMap)) {
    if (patch[key] !== undefined) {
      if (document.getElementById(slider)) document.getElementById(slider).value = patch[key];
      if (document.getElementById(num)) document.getElementById(num).value = patch[key];
      if (document.getElementById(label)) document.getElementById(label).textContent = patch[key] + (key.startsWith('animDuration') ? 'ms' : '');
    }
  }

  render();
}

// ----------------------------------------------------
// STICKER NAV PRESETS (WORK, CONTACT, ABOUT)
// ----------------------------------------------------
function applyNavPreset(conf) {
  state.posX = conf.x;
  state.posY = conf.y;
  state.text = conf.text;
  state.fontSize = conf.fontSize;
  state.activeColor = conf.activeColor;
  state.animDurationOn = conf.durationOn;
  state.animDurationOff = conf.durationOff;
  state.easing = conf.easing;
  state.autoFitText = true;

  document.getElementById('inputPosX').value = conf.x;
  document.getElementById('numPosX').value = conf.x;
  document.getElementById('valPosX').textContent = conf.x;
  document.getElementById('inputPosY').value = conf.y;
  document.getElementById('numPosY').value = conf.y;
  document.getElementById('valPosY').textContent = conf.y;
  document.getElementById('inputText').value = conf.text;
  document.getElementById('checkAutoFitText').checked = true;
  document.getElementById('pickActiveColor').value = conf.activeColor;
  document.getElementById('inputActiveColor').value = conf.activeColor;
  document.getElementById('inputAnimOn').value = conf.durationOn;
  document.getElementById('numAnimOn').value = conf.durationOn;
  document.getElementById('valAnimOn').textContent = `${conf.durationOn}ms`;
  document.getElementById('inputAnimOff').value = conf.durationOff;
  document.getElementById('numAnimOff').value = conf.durationOff;
  document.getElementById('valAnimOff').textContent = `${conf.durationOff}ms`;
  document.getElementById('selectEasing').value = conf.easing;

  setStickerActive(true, false);
}

document.getElementById('preWork').addEventListener('click', () => {
  applyNavPreset({
    x: 320, y: 237, text: "WORK", fontSize: 74, activeColor: "#000000",
    durationOn: 520, durationOff: 510, easing: "springPeel"
  });
});

document.getElementById('preContact').addEventListener('click', () => {
  applyNavPreset({
    x: 486, y: 224, text: "contact", fontSize: 49, activeColor: "#000000",
    durationOn: 520, durationOff: 510, easing: "springPeel"
  });
});

document.getElementById('preAbout').addEventListener('click', () => {
  applyNavPreset({
    x: 450, y: 237, text: "About", fontSize: 60, activeColor: "#000000",
    durationOn: 520, durationOff: 510, easing: "springPeel"
  });
});

document.getElementById('preDefault').addEventListener('click', () => {
  applyPreset({
    width: 120, height: 120, radius: 78, strokeWidth: 0,
    clipX: 83, clipY: 26, peelStrokeWidth: 0,
    fontSize: 74, textOffsetX: 0, textOffsetY: 5, letterSpacing: 0, textStrokeWidth: 9
  });
  state.posX = 320;
  state.posY = 237;
  state.fillColor = "#ababab";
  state.strokeColor = "#5c5c5c";
  state.peelFillColor = "#c4c4c4";
  state.peelStrokeColor = "#000000";
  state.textColor = "#ffffff";
  state.textStrokeColor = "#ababab";
  state.showCreaseLine = false;
  state.showCreaseShadow = false;
  state.peelShadow = false;
  state.textStrokeRounded = true;
  state.highlightEnabled = true;
  state.highlightOpacity = 1.0;
  state.highlightBlendMode = "screen";
  state.highlightOffsetX = 0;
  state.highlightOffsetY = 0;
  document.getElementById('inputPosX').value = 320;
  document.getElementById('numPosX').value = 320;
  document.getElementById('valPosX').textContent = 320;
  document.getElementById('inputPosY').value = 237;
  document.getElementById('numPosY').value = 237;
  document.getElementById('valPosY').textContent = 237;
  document.getElementById('pickFill').value = "#ababab";
  document.getElementById('inputFill').value = "#ababab";
  document.getElementById('pickStroke').value = "#5c5c5c";
  document.getElementById('inputStroke').value = "#5c5c5c";
  document.getElementById('pickPeelFill').value = "#c4c4c4";
  document.getElementById('inputPeelFill').value = "#c4c4c4";
  document.getElementById('pickPeelStroke').value = "#000000";
  document.getElementById('inputPeelStroke').value = "#000000";
  document.getElementById('pickTextColor').value = "#ffffff";
  document.getElementById('inputTextColor').value = "#ffffff";
  document.getElementById('pickTextStrokeColor').value = "#ababab";
  document.getElementById('inputTextStrokeColor').value = "#ababab";
  document.getElementById('checkCreaseLine').checked = false;
  document.getElementById('checkCreaseShadow').checked = false;
  document.getElementById('checkPeelShadow').checked = false;
  document.getElementById('checkTextRounded').checked = true;
  document.getElementById('checkEnableHighlight').checked = true;
  document.getElementById('inputHighlightOpacity').value = 1.0;
  document.getElementById('numHighlightOpacity').value = 1.0;
  document.getElementById('valHighlightOpacity').textContent = 1.0;
  document.getElementById('inputHighlightOffsetX').value = 0;
  document.getElementById('numHighlightOffsetX').value = 0;
  document.getElementById('valHighlightOffsetX').textContent = 0;
  document.getElementById('inputHighlightOffsetY').value = 0;
  document.getElementById('numHighlightOffsetY').value = 0;
  document.getElementById('valHighlightOffsetY').textContent = 0;
  document.getElementById('selectHighlightBlend').value = "screen";
  state.animDurationOn = 520;
  state.animDurationOff = 510;
  state.easing = "springPeel";
  state.blendColor = true;
  state.textWidthRatio = 1.10;
  state.autoFitText = true;
  document.getElementById('inputAnimOn').value = 520;
  document.getElementById('numAnimOn').value = 520;
  document.getElementById('valAnimOn').textContent = '520ms';
  document.getElementById('inputAnimOff').value = 510;
  document.getElementById('numAnimOff').value = 510;
  document.getElementById('valAnimOff').textContent = '510ms';
  document.getElementById('selectEasing').value = "springPeel";
  document.getElementById('checkBlendColor').checked = true;
  document.getElementById('checkAutoFitText').checked = true;
  document.getElementById('inputWidthRatio').value = 110;
  document.getElementById('numWidthRatio').value = 110;
  document.getElementById('valWidthRatio').textContent = '110%';
  state.activeIconSize = 22;
  state.iconTextGap = 0;
  state.stampSize = 44;
  state.perimeterRadiusOffset = -3;
  const inActSize = document.getElementById('inputActiveIconSize');
  if (inActSize) inActSize.value = 22;
  const numActSize = document.getElementById('numActiveIconSize');
  if (numActSize) numActSize.value = 22;
  const valActSize = document.getElementById('valActiveIconSize');
  if (valActSize) valActSize.textContent = '22px';
  const inGap = document.getElementById('inputIconTextGap');
  if (inGap) inGap.value = 0;
  const numGap = document.getElementById('numIconTextGap');
  if (numGap) numGap.value = 0;
  const valGap = document.getElementById('valIconTextGap');
  if (valGap) valGap.textContent = '0px';
  const inStSize = document.getElementById('inputStampSize');
  if (inStSize) inStSize.value = 44;
  const numStSize = document.getElementById('numStampSize');
  if (numStSize) numStSize.value = 44;
  const valStSize = document.getElementById('valStampSize');
  if (valStSize) valStSize.textContent = '44px';
  const inPeriOff = document.getElementById('inputPerimeterOffset');
  if (inPeriOff) inPeriOff.value = 4;
  const numPeriOff = document.getElementById('numPerimeterOffset');
  if (numPeriOff) numPeriOff.value = 4;
  const valPeriOff = document.getElementById('valPerimeterOffset');
  if (valPeriOff) valPeriOff.textContent = '4px';
  state.appliedStampsGap = -10;
  const inAppGap = document.getElementById('inputAppliedStampsGap');
  if (inAppGap) inAppGap.value = -10;
  const numAppGap = document.getElementById('numAppliedStampsGap');
  if (numAppGap) numAppGap.value = -10;
  const valAppGap = document.getElementById('valAppliedStampsGap');
  if (valAppGap) valAppGap.textContent = '-10px';
  render();
});

document.getElementById('preCircle').addEventListener('click', () => {
  applyPreset({ width: 120, height: 120, radius: 60, clipX: 42, clipY: 42, fontSize: 46 });
});

document.getElementById('prePill').addEventListener('click', () => {
  applyPreset({ width: 160, height: 90, radius: 45, clipX: 32, clipY: 32, fontSize: 38 });
});

document.getElementById('preGentle').addEventListener('click', () => {
  applyPreset({ width: 120, height: 120, radius: 28, clipX: 24, clipY: 24, fontSize: 46 });
});

// ----------------------------------------------------
// TIER 1 MODIFIER STAMPS ENGINE
// ----------------------------------------------------
function checkStampOverlap(stampEl, targetEl) {
  const r1 = stampEl.getBoundingClientRect();
  const r2 = targetEl.getBoundingClientRect();
  const cx = r1.left + r1.width / 2;
  const cy = r1.top + r1.height / 2;
  return (cx >= r2.left && cx <= r2.right && cy >= r2.top && cy <= r2.bottom) ||
         !(r1.right < r2.left || r1.left > r2.right || r1.bottom < r2.top || r1.top > r2.bottom);
}

function makeStampDraggable(type, stampEl) {
  if (!stampEl) return;
  let isDraggingStamp = false;
  let startMouseX = 0, startMouseY = 0;
  let origLeft = 0, origTop = 0;

  stampEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    isDraggingStamp = true;
    try { stampEl.setPointerCapture(e.pointerId); } catch(err) {}

    startMouseX = e.clientX;
    startMouseY = e.clientY;

    const stampRect = stampEl.getBoundingClientRect();
    const wsRect = workspaceEl.getBoundingClientRect();

    if (stampEl.parentElement === dockTrayEl) {
      origLeft = stampRect.left - wsRect.left;
      origTop = stampRect.top - wsRect.top;
      workspaceEl.appendChild(stampEl);
      stampEl.style.position = 'absolute';
      stampEl.style.left = `${origLeft}px`;
      stampEl.style.top = `${origTop}px`;
    } else {
      origLeft = parseFloat(stampEl.style.left) || (stampRect.left - wsRect.left);
      origTop = parseFloat(stampEl.style.top) || (stampRect.top - wsRect.top);
    }

    stampEl.classList.add('is-dragging');
    stampEl.style.transform = 'scale(1.08)';
    stampEl.style.opacity = '1';

    const onMove = (ev) => {
      if (!isDraggingStamp) return;
      const newLeft = Math.round(origLeft + (ev.clientX - startMouseX));
      const newTop = Math.round(origTop + (ev.clientY - startMouseY));
      stampEl.style.left = `${newLeft}px`;
      stampEl.style.top = `${newTop}px`;

      // Live visual reaction during drag!
      const isOver = checkStampOverlap(stampEl, wrapper);
      updateStampVisual(stampEl, isOver || state.stamps[type].applied);
    };

    const onUp = (ev) => {
      isDraggingStamp = false;
      stampEl.classList.remove('is-dragging');
      stampEl.style.transform = '';
      try { stampEl.releasePointerCapture(ev.pointerId); } catch(err) {}
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);

      const isOver = checkStampOverlap(stampEl, wrapper);
      const wsRect = workspaceEl.getBoundingClientRect();
      const pad = 24;
      const S = state.stampSize || 44;
      const cx = state.posX + pad + 120 / 2;
      const cy = state.posY + pad + 120 / 2;
      const stampCenterX = (parseFloat(stampEl.style.left) || 0) + S / 2;
      const stampCenterY = (parseFloat(stampEl.style.top) || 0) + S / 2;
      const distToCenter = Math.hypot(stampCenterX - cx, stampCenterY - cy);
      // Perimeter snap threshold: within rim + 50px
      const rimDist = (state.width / 2) + (S / 2) + (state.perimeterRadiusOffset || 4);
      const isNearPerimeter = distToCenter <= (rimDist + 50);

      const wasApplied = state.stamps[type].applied;
      const shouldBeApplied = isOver || (!state.isActive && isNearPerimeter);

      if (shouldBeApplied) {
        state.stamps[type].applied = true;
        state.stamps[type].inDock = false;

        if (!Array.isArray(state.appliedOrder)) {
          state.appliedOrder = ['copy', 'invis', 'unmovable'];
        }
        if (!state.appliedOrder.includes(type)) {
          state.appliedOrder.push(type);
        }

        // Live tactile re-ordering: ONLY allowed in INACTIVE state
        // In active state: order is strictly locked (first applied is leftmost, next after that, etc.)
        if (!state.isActive) {
          const currentApplied = typeof getAppliedStampKeys === 'function' ? getAppliedStampKeys() : [];
          if (currentApplied.length > 1) {
            currentApplied.sort((a, b) => {
              const elA = stampElements[a];
              const elB = stampElements[b];
              const leftA = (elA === stampEl) ? (parseFloat(stampEl.style.left) || 0) : (parseFloat(elA.style.left) || elA.getBoundingClientRect().left - wsRect.left);
              const leftB = (elB === stampEl) ? (parseFloat(stampEl.style.left) || 0) : (parseFloat(elB.style.left) || elB.getBoundingClientRect().left - wsRect.left);
              return leftA - leftB;
            });
            state.appliedOrder = currentApplied;
          }
        }

        updateModifierBadges();

        if (!wasApplied && state.isActive) {
          animateStampAbsorption(type, stampEl);
        } else {
          animateModifierChange();
        }
      } else {
        // Dropped outside sticker and perimeter orbit: sits undisturbed where released!
        state.stamps[type].applied = false;
        state.stamps[type].inDock = false;
        stampEl.classList.remove('is-applied');
        updateStampVisual(stampEl, false);
        state.appliedOrder = state.appliedOrder.filter(k => k !== type);
        updateModifierBadges();
        if (wasApplied) {
          animateModifierChange();
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
}

makeStampDraggable('copy', stampElements.copy);
makeStampDraggable('invis', stampElements.invis);
makeStampDraggable('unmovable', stampElements.unmovable);

function resetAllStampsToDock() {
  for (const type of ['copy', 'invis', 'unmovable']) {
    state.stamps[type].applied = false;
    state.stamps[type].inDock = true;
  }
  state.appliedOrder = ['copy', 'invis', 'unmovable'];
  updateModifierBadges();
  animateModifierChange();
}

function applyAllStamps() {
  for (const type of ['copy', 'invis', 'unmovable']) {
    state.stamps[type].applied = true;
    state.stamps[type].inDock = false;
  }
  state.appliedOrder = ['copy', 'invis', 'unmovable'];
  updateModifierBadges();
  animateModifierChange();
}

const btnReset = document.getElementById('btnResetStamps');
if (btnReset) btnReset.addEventListener('click', resetAllStampsToDock);

const btnApplyAll = document.getElementById('btnApplyAllStamps');
if (btnApplyAll) btnApplyAll.addEventListener('click', applyAllStamps);

function toggleStampApplied(type) {
  state.stamps[type].applied = !state.stamps[type].applied;
  if (!state.stamps[type].applied) {
    state.stamps[type].inDock = true;
    state.appliedOrder = (state.appliedOrder || []).filter(k => k !== type);
  } else {
    state.stamps[type].inDock = false;
    if (!state.appliedOrder) state.appliedOrder = [];
    if (!state.appliedOrder.includes(type)) {
      state.appliedOrder.push(type);
    }
  }
  updateModifierBadges();
  animateModifierChange();
}

document.getElementById('btnToggleCopy').addEventListener('click', () => toggleStampApplied('copy'));
document.getElementById('btnToggleInvis').addEventListener('click', () => toggleStampApplied('invis'));
document.getElementById('btnToggleUnmovable').addEventListener('click', () => toggleStampApplied('unmovable'));

// Controls sync
syncControl('inputActiveIconSize', 'numActiveIconSize', 'valActiveIconSize', 'activeIconSize');
document.getElementById('inputActiveIconSize').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});
document.getElementById('numActiveIconSize').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});

syncControl('inputIconTextGap', 'numIconTextGap', 'valIconTextGap', 'iconTextGap');
document.getElementById('inputIconTextGap').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});
document.getElementById('numIconTextGap').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});

syncControl('inputStampSize', 'numStampSize', 'valStampSize', 'stampSize');
document.getElementById('inputStampSize').addEventListener('input', () => {
  updateStampColors();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});
document.getElementById('numStampSize').addEventListener('input', () => {
  updateStampColors();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});

syncControl('inputPerimeterOffset', 'numPerimeterOffset', 'valPerimeterOffset', 'perimeterRadiusOffset');
document.getElementById('inputPerimeterOffset').addEventListener('input', () => {
  updatePerimeterStamps(state.isActive ? 0 : 1);
});
document.getElementById('numPerimeterOffset').addEventListener('input', () => {
  updatePerimeterStamps(state.isActive ? 0 : 1);
});

syncControl('inputAppliedStampsGap', 'numAppliedStampsGap', 'valAppliedStampsGap', 'appliedStampsGap');
document.getElementById('inputAppliedStampsGap').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});
document.getElementById('numAppliedStampsGap').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});

syncControl('inputIconClipBottomOffset', 'numIconClipBottomOffset', 'valIconClipBottomOffset', 'iconClipBottomOffset');
document.getElementById('inputIconClipBottomOffset').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});
document.getElementById('numIconClipBottomOffset').addEventListener('input', () => {
  render();
  updatePerimeterStamps(state.isActive ? 0 : 1);
});

const checkClipGuide = document.getElementById('checkShowClipGuide');
if (checkClipGuide) {
  checkClipGuide.addEventListener('change', (e) => {
    state.showClipGuide = e.target.checked;
    render();
  });
}

const inputClip = document.getElementById('inputIconClipBottomOffset');
if (inputClip) {
  inputClip.addEventListener('pointerdown', () => {
    state._isScrubbingClipGuide = true;
    render();
  });
  window.addEventListener('pointerup', () => {
    if (state._isScrubbingClipGuide) {
      state._isScrubbingClipGuide = false;
      render();
    }
  });
}

syncControl('inputModAnimActive', 'numModAnimActive', 'valModAnimActive', 'modAnimDurationActive');
syncControl('inputModAnimInactive', 'numModAnimInactive', 'valModAnimInactive', 'modAnimDurationInactive');

syncColor('pickStampIdleBase', 'inputStampIdleBase', 'stampIdleBase');
syncColor('pickStampIdleIcon', 'inputStampIdleIcon', 'stampIdleIcon');
syncColor('pickStampActiveBase', 'inputStampActiveBase', 'stampActiveBase');
syncColor('pickStampActiveIcon', 'inputStampActiveIcon', 'stampActiveIcon');

document.getElementById('pickStampIdleBase').addEventListener('input', updateStampColors);
document.getElementById('inputStampIdleBase').addEventListener('input', updateStampColors);
document.getElementById('pickStampIdleIcon').addEventListener('input', updateStampColors);
document.getElementById('inputStampIdleIcon').addEventListener('input', updateStampColors);
document.getElementById('pickStampActiveBase').addEventListener('input', updateStampColors);
document.getElementById('inputStampActiveBase').addEventListener('input', updateStampColors);
document.getElementById('pickStampActiveIcon').addEventListener('input', updateStampColors);
document.getElementById('inputStampActiveIcon').addEventListener('input', updateStampColors);

document.getElementById('checkSyncStampColor').addEventListener('change', (e) => {
  state.syncStampWithSticker = e.target.checked;
  updateStampColors();
});

// Initial state: OFF (peeled, immediate without animation)
setStickerActive(false, false);
updateStampColors();

// Re-render when Bebas Neue font finishes loading to guarantee exact 74px font size
if (document.fonts) {
  document.fonts.ready.then(() => {
    render();
  });
}

