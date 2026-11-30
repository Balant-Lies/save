// ====================================================
// GEOMETRY & MATHEMATICAL UTILITIES
// Generates organic wobbly SVG polygon paths and calculates
// point-in-triangle collision detection for interactive buttons.
// ====================================================

// A generic function that takes ANY array of corner coordinates
// and generates a mathematical wobbly path between them!
function generateWobblyPolygon(corners, freq, amp, segmentLen, seedOffset = 0, forceStraight = false) {
  let d = "";

  // Check if wobble is disabled in CardConfig.strokeProps or via legacy LINE_MODE
  const config = (typeof CardConfig !== 'undefined') ? CardConfig : {};
  const sp = config.strokeProps || (typeof window !== 'undefined' ? window.strokeProps : null) || {};
  const isMobile = typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth <= 768;
  const isStraight = (sp.wobble === false) ||
                     (isMobile && sp.wobbleMobile === false) ||
                     (config.LINE_MODE === 1) ||
                     forceStraight;

  // Straight lines mode (no wobble)
  if (isStraight) {
    for (let i = 0; i < corners.length; i++) {
      if (i === 0) d += `M ${corners[i].x.toFixed(1)},${corners[i].y.toFixed(1)} `;
      else d += `L ${corners[i].x.toFixed(1)},${corners[i].y.toFixed(1)} `;
    }
    d += "Z";
    return d;
  }

  let noiseOffset = seedOffset;

  for (let i = 0; i < corners.length; i++) {
    const pStart = corners[i];
    const pEnd = corners[(i + 1) % corners.length];

    const dx = pEnd.x - pStart.x;
    const dy = pEnd.y - pStart.y;
    const dist = Math.hypot(dx, dy);

    // If points are extremely close together, skip displacement
    if (dist < 0.1) continue;

    const steps = Math.max(1, Math.floor(dist / segmentLen));

    const nx = -dy / dist;
    const ny = dx / dist;

    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      let bx = pStart.x + dx * t;
      let by = pStart.y + dy * t;

      // UNEVEN DISTRIBUTION: We modulate the amplitude using a slow, low-frequency wave!
      const ampMod = 0.5 + 0.5 * Math.sin(noiseOffset * freq * 0.3);

      // The high-frequency jagged noise
      const noise = (Math.sin(noiseOffset * freq) + Math.sin(noiseOffset * freq * 2.3 + 1.5)) * 0.5;

      // Multiply amplitude by the slow modulator for organic thickness variation
      bx += nx * noise * amp * ampMod;
      by += ny * noise * amp * ampMod;

      if (i === 0 && j === 0) {
        d += `M ${bx.toFixed(1)},${by.toFixed(1)} `;
      } else {
        d += `L ${bx.toFixed(1)},${by.toFixed(1)} `;
      }
      noiseOffset += segmentLen;
    }
  }
  d += "Z";
  return d;
}

// A generic function that takes an array of points and generates
// an open mathematical wobbly polyline path between them!
function generateWobblyPolyline(points, freq, amp, segmentLen, seedOffset = 0, forceStraight = false, pinEndpoints = false, boilOpts = {}) {
  if (!points || points.length < 2) return "";

  const power = boilOpts.power !== undefined ? boilOpts.power : 1.0;
  const threshold = boilOpts.threshold !== undefined ? boilOpts.threshold : 0.0;
  const snappiness = boilOpts.snappiness !== undefined ? boilOpts.snappiness : 1.0;

  if (forceStraight || amp <= 0 || power <= 0) {
    let d = `M ${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
    for (let i = 1; i < points.length; i++) {
      d += ` L ${points[i].x.toFixed(2)},${points[i].y.toFixed(2)}`;
    }
    return d;
  }

  let d = "";
  let noiseOffset = seedOffset;
  const totalPoints = points.length;

  for (let i = 0; i < totalPoints - 1; i++) {
    const pStart = points[i];
    const pEnd = points[i + 1];

    const dx = pEnd.x - pStart.x;
    const dy = pEnd.y - pStart.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.1) continue;

    const steps = Math.max(1, Math.floor(dist / segmentLen));
    const nx = -dy / dist;
    const ny = dx / dist;

    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      let bx = pStart.x + dx * t;
      let by = pStart.y + dy * t;

      // Multi-octave golden-ratio harmonics (never repeats in rational cycles):
      const ampMod = 0.5 + 0.5 * Math.sin(noiseOffset * freq * 0.382);
      let noise = (Math.sin(noiseOffset * freq) + Math.sin(noiseOffset * freq * 1.618 + 1.2) + Math.sin(noiseOffset * freq * 2.618 + 2.4)) / 2.5;

      // Boil Threshold Gate & Power Curve
      if (threshold > 0) {
        const sign = Math.sign(noise);
        let abs = Math.abs(noise);
        abs = abs < threshold ? 0 : (abs - threshold) / (1 - threshold);
        noise = sign * (snappiness === 1.0 ? abs : Math.pow(abs, snappiness));
      } else if (snappiness !== 1.0) {
        noise = Math.sign(noise) * Math.pow(Math.abs(noise), snappiness);
      }

      let effectiveAmp = amp * power * ampMod;

      // Optional endpoint pinning: taper noise to 0 at the very start and very end
      if (pinEndpoints) {
        if (i === 0 && j === 0) {
          effectiveAmp = 0;
        } else if (i === 0) {
          effectiveAmp *= Math.min(1, j / steps);
        } else if (i === totalPoints - 2) {
          effectiveAmp *= Math.min(1, (steps - j) / steps);
        }
      }

      bx += nx * noise * effectiveAmp;
      by += ny * noise * effectiveAmp;

      if (i === 0 && j === 0) {
        d += `M ${bx.toFixed(2)},${by.toFixed(2)}`;
      } else {
        d += ` L ${bx.toFixed(2)},${by.toFixed(2)}`;
      }

      noiseOffset += segmentLen;
    }
  }

  const pLast = points[totalPoints - 1];
  d += ` L ${pLast.x.toFixed(2)},${pLast.y.toFixed(2)}`;
  return d;
}

// Helper function for strict Point-in-Triangle mathematical bounding!
function isPointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const area = 0.5 * (-by * cx + ay * (-bx + cx) + ax * (by - cy) + bx * cy);
  if (Math.abs(area) < 0.1) return false;
  const s = 1 / (2 * area) * (ay * cx - ax * cy + (cy - ay) * px + (ax - cx) * py);
  const t = 1 / (2 * area) * (ax * by - ay * bx + (ay - by) * px + (bx - ax) * py);
  return s >= -0.05 && t >= -0.05 && 1 - s - t >= -0.05; // 5% tolerance margin
}

// Group into CardGeometry namespace
const CardGeometry = {
  generateWobblyPolygon,
  generateWobblyPolyline,
  isPointInTriangle
};

// Expose globally
window.CardGeometry = CardGeometry;
window.generateWobblyPolygon = generateWobblyPolygon;
window.generateWobblyPolyline = generateWobblyPolyline;
window.isPointInTriangle = isPointInTriangle;
