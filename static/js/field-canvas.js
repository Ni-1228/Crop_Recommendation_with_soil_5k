import { SOIL_PROFILES } from './crops-data.js';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  const r = Math.round(lerp(c1.r, c2.r, t));
  const g = Math.round(lerp(c1.g, c2.g, t));
  const b = Math.round(lerp(c1.b, c2.b, t));
  return `rgb(${r}, ${g}, ${b})`;
}

function getTargetSky(temp, rain) {
  const tNorm = Math.min(1, Math.max(0, (temp - 8) / (45 - 8)));
  const rNorm = Math.min(1, Math.max(0, rain / 300));

  if (rNorm > 0.62) {
    return {
      top: hexToRgb('#6E8594'),
      mid: hexToRgb('#9FB3BE'),
      bottom: hexToRgb('#D4DFE3'),
      sun: hexToRgb('#E5DEC5'),
      sunAlpha: 0.35,
    };
  }
  if (tNorm < 0.32) {
    return {
      top: hexToRgb('#A5C7DE'),
      mid: hexToRgb('#D0E4F0'),
      bottom: hexToRgb('#EDF5F7'),
      sun: hexToRgb('#FDE9A8'),
      sunAlpha: 0.85,
    };
  }
  if (tNorm > 0.72) {
    return {
      top: hexToRgb('#D49A6A'),
      mid: hexToRgb('#ECC799'),
      bottom: hexToRgb('#F8E9CF'),
      sun: hexToRgb('#F9B234'),
      sunAlpha: 0.96,
    };
  }
  return {
    top: hexToRgb('#8EBED4'),
    mid: hexToRgb('#C7E1EC'),
    bottom: hexToRgb('#EAF4F0'),
    sun: hexToRgb('#F8CF6A'),
    sunAlpha: 0.92,
  };
}

export class FieldCanvasAnimator {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 660;
    this.height = 360;
    this.paused = false;
    this.showNutrients = true;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.time = 0;
    this.lastTs = 0;
    this.rafId = null;

    this.targetInput = {
      N: 86, P: 46, K: 42, temperature: 24.5, humidity: 84, ph: 6.4, rainfall: 242, soil: 'Clay',
    };
    this.category = 'grains';
    this.growthProgress = 0;
    this.sweepProgress = 1.2;

    // Smoothly interpolated visual state
    const initSky = getTargetSky(24.5, 242);
    const initSoil = SOIL_PROFILES.Clay;
    this.curSky = {
      top: { ...initSky.top },
      mid: { ...initSky.mid },
      bottom: { ...initSky.bottom },
      sun: { ...initSky.sun },
      sunAlpha: initSky.sunAlpha,
    };
    this.curSoil = {
      top: hexToRgb(initSoil.topsoilHex),
      sub: hexToRgb(initSoil.subsoilHex),
      bed: hexToRgb(initSoil.bedrockHex),
      grain: hexToRgb(initSoil.grainHex),
    };
    this.curSunY = 66;
    this.curSunR = 22;
    this.curCanopyScale = 0.9;

    // Pre-seeded physics raindrops
    this.raindrops = Array.from({ length: 46 }, (_, i) => ({
      x: (i * 47.3) % 660,
      y: (i * 23.7) % 215,
      len: 9 + (i % 4) * 3,
      speed: 220 + (i % 5) * 42,
    }));

    // Pre-seeded soil mineral grains
    this.grains = Array.from({ length: 36 }, (_, i) => ({
      x: 16 + ((i * 61) % 630),
      y: 224 + ((i * 29) % 122),
      r: 1.3 + (i % 3) * 0.9,
    }));

    // Subsurface nutrient particles
    this.nutrients = Array.from({ length: 42 }, (_, i) => ({
      kind: i < 14 ? 'N' : i < 28 ? 'P' : 'K',
      idx: i % 14,
      x: 34 + ((i * 53) % 595),
      baseY: 230 + ((i * 31) % 74),
      r: 2.5 + (i % 2) * 1.1,
      phase: i * 0.65,
    }));

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.start();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  updateState(input, category, triggerSprout = false) {
    this.targetInput = { ...input };
    if (category !== this.category || triggerSprout) {
      this.category = category;
      this.growthProgress = 0.15;
    }
    if (this.paused || this.reducedMotion) {
      this.stepSimulation(0.016, true);
      this.render();
    }
  }

  triggerSweep() {
    this.sweepProgress = 0;
    this.growthProgress = Math.min(this.growthProgress, 0.35);
    if (this.paused || this.reducedMotion) {
      this.render();
    }
  }

  setPaused(paused) {
    this.paused = paused;
    if (!paused && !this.rafId) {
      this.lastTs = performance.now();
      this.start();
    }
  }

  setShowNutrients(show) {
    this.showNutrients = show;
    if (this.paused || this.reducedMotion) {
      this.render();
    }
  }

  start() {
    const tick = (ts) => {
      if (!this.lastTs) this.lastTs = ts;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;

      if (!this.paused) {
        this.stepSimulation(dt, false);
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stepSimulation(dt, instant) {
    const k = instant ? 1 : Math.min(1, dt * 5.5);
    if (!this.reducedMotion) {
      this.time += dt;
    }

    // Interpolate sky colors
    const tSky = getTargetSky(this.targetInput.temperature, this.targetInput.rainfall);
    for (const part of ['top', 'mid', 'bottom', 'sun']) {
      this.curSky[part].r = lerp(this.curSky[part].r, tSky[part].r, k);
      this.curSky[part].g = lerp(this.curSky[part].g, tSky[part].g, k);
      this.curSky[part].b = lerp(this.curSky[part].b, tSky[part].b, k);
    }
    this.curSky.sunAlpha = lerp(this.curSky.sunAlpha, tSky.sunAlpha, k);

    // Interpolate soil colors
    const soil = SOIL_PROFILES[this.targetInput.soil] || SOIL_PROFILES.Loamy;
    const tSoil = {
      top: hexToRgb(soil.topsoilHex),
      sub: hexToRgb(soil.subsoilHex),
      bed: hexToRgb(soil.bedrockHex),
      grain: hexToRgb(soil.grainHex),
    };
    for (const part of ['top', 'sub', 'bed', 'grain']) {
      this.curSoil[part].r = lerp(this.curSoil[part].r, tSoil[part].r, k);
      this.curSoil[part].g = lerp(this.curSoil[part].g, tSoil[part].g, k);
      this.curSoil[part].b = lerp(this.curSoil[part].b, tSoil[part].b, k);
    }

    // Sun position & canopy vigor
    const tNorm = Math.min(1, Math.max(0, (this.targetInput.temperature - 8) / (45 - 8)));
    this.curSunY = lerp(this.curSunY, 92 - tNorm * 46, k);
    this.curSunR = lerp(this.curSunR, 18 + tNorm * 10, k);
    const targetScale = 0.78 + Math.min(0.32, (this.targetInput.N + this.targetInput.P + this.targetInput.K) / 1400);
    this.curCanopyScale = lerp(this.curCanopyScale, targetScale, k);

    // Spring-like sprout reveal
    this.growthProgress = instant ? 1 : lerp(this.growthProgress, 1, Math.min(1, dt * 6));

    // Calibration sweep beam
    if (this.sweepProgress < 1.2) {
      this.sweepProgress += dt * 2.2;
    }

    // Raindrop physics
    if (!this.reducedMotion) {
      const rainBoost = 1 + (this.targetInput.rainfall / 300) * 0.85;
      for (const drop of this.raindrops) {
        drop.y += drop.speed * rainBoost * dt;
        drop.x -= 32 * dt;
        if (drop.y > 214) {
          drop.y = -14;
          drop.x = (drop.x + 690) % 660;
        }
        if (drop.x < 0) drop.x += 660;
      }
    }
  }

  render() {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    ctx.clearRect(0, 0, W, H);

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 218);
    skyGrad.addColorStop(0, lerpColor(this.curSky.top, this.curSky.top, 0));
    skyGrad.addColorStop(0.58, lerpColor(this.curSky.mid, this.curSky.mid, 0));
    skyGrad.addColorStop(1, lerpColor(this.curSky.bottom, this.curSky.bottom, 0));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, 218);

    // 2. Solar disc & warm corona
    const pulse = this.reducedMotion ? 1 : 1 + Math.sin(this.time * 1.6) * 0.04;
    const sunX = 556;
    const sunY = this.curSunY;
    const sunR = this.curSunR * pulse;
    const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.4, sunX, sunY, sunR * 2.8);
    halo.addColorStop(0, `rgba(${Math.round(this.curSky.sun.r)}, ${Math.round(this.curSky.sun.g)}, ${Math.round(this.curSky.sun.b)}, ${this.curSky.sunAlpha})`);
    halo.addColorStop(1, `rgba(${Math.round(this.curSky.sun.r)}, ${Math.round(this.curSky.sun.g)}, ${Math.round(this.curSky.sun.b)}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${Math.round(this.curSky.sun.r)}, ${Math.round(this.curSky.sun.g)}, ${Math.round(this.curSky.sun.b)}, ${this.curSky.sunAlpha})`;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Distant topographic contour hills
    ctx.fillStyle = 'rgba(105, 139, 114, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 194);
    ctx.quadraticCurveTo(135, 152, 285, 182);
    ctx.quadraticCurveTo(475, 206, 660, 176);
    ctx.lineTo(660, 220);
    ctx.lineTo(0, 220);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(71, 109, 82, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 202);
    ctx.quadraticCurveTo(190, 176, 370, 194);
    ctx.quadraticCurveTo(515, 206, 660, 188);
    ctx.lineTo(660, 220);
    ctx.lineTo(0, 220);
    ctx.closePath();
    ctx.fill();

    // 4. Atmospheric humidity mist
    const humidAlpha = Math.min(0.55, Math.max(0.04, (this.targetInput.humidity - 14) / 155));
    const mistWave = this.reducedMotion ? 1 : 0.92 + Math.sin(this.time * 1.1) * 0.08;
    const mistGrad = ctx.createLinearGradient(0, 112, 0, 214);
    mistGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    mistGrad.addColorStop(1, `rgba(255, 255, 255, ${(humidAlpha * mistWave).toFixed(3)})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 112, W, 104);

    // 5. Rainfall streaks
    const activeRainCount =
      this.targetInput.rainfall < 12
        ? 0
        : Math.min(this.raindrops.length, Math.max(4, Math.round((this.targetInput.rainfall / 300) * this.raindrops.length)));

    if (activeRainCount > 0) {
      ctx.strokeStyle = 'rgba(63, 110, 136, 0.48)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < activeRainCount; i++) {
        const d = this.raindrops[i];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 3.5, d.y + d.len);
      }
      ctx.stroke();
    }

    // 6. Swaying Botanical Crop Canopy
    const plantPositions = [110, 215, 325, 435, 540];
    plantPositions.forEach((px, idx) => {
      const swayAngle = this.reducedMotion
        ? 0
        : Math.sin(this.time * (1.8 + idx * 0.14) + idx * 1.1) * 0.045;
      const scaleY = (idx % 2 === 0 ? 1 : 0.88) * this.curCanopyScale * this.growthProgress;

      ctx.save();
      ctx.translate(px, 214);
      ctx.rotate(swayAngle);
      ctx.scale(1, scaleY);
      this.drawPlant(ctx, this.category);
      ctx.restore();
    });

    // 7. Soil horizon & subsoil strata
    const soilGrad = ctx.createLinearGradient(0, 210, 0, 305);
    soilGrad.addColorStop(0, lerpColor(this.curSoil.top, this.curSoil.top, 0));
    soilGrad.addColorStop(1, lerpColor(this.curSoil.sub, this.curSoil.sub, 0));
    ctx.fillStyle = soilGrad;
    ctx.beginPath();
    ctx.moveTo(0, 212);
    ctx.quadraticCurveTo(165, 207, 330, 213);
    ctx.quadraticCurveTo(495, 218, 660, 210);
    ctx.lineTo(660, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Bedrock strata
    ctx.fillStyle = `rgba(${Math.round(this.curSoil.bed.r)}, ${Math.round(this.curSoil.bed.g)}, ${Math.round(this.curSoil.bed.b)}, 0.9)`;
    ctx.beginPath();
    ctx.moveTo(0, 296);
    ctx.quadraticCurveTo(180, 288, 360, 298);
    ctx.quadraticCurveTo(510, 305, 660, 292);
    ctx.lineTo(660, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Soil mineral granules
    ctx.fillStyle = `rgba(${Math.round(this.curSoil.grain.r)}, ${Math.round(this.curSoil.grain.g)}, ${Math.round(this.curSoil.grain.b)}, 0.34)`;
    for (const g of this.grains) {
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subsurface root network
    ctx.strokeStyle = 'rgba(217, 203, 182, 0.44)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    plantPositions.forEach((px, i) => {
      ctx.beginPath();
      ctx.moveTo(px, 214);
      ctx.quadraticCurveTo(px - 8, 244, px - 18, 274);
      ctx.moveTo(px, 214);
      ctx.quadraticCurveTo(px + 6, 248, px + 16, 278);
      ctx.moveTo(px, 214);
      ctx.quadraticCurveTo(px + (i % 2 === 0 ? -2 : 3), 252, px, 288);
      ctx.stroke();
    });

    // 8. Subsurface NPK nutrient ions
    if (this.showNutrients) {
      const nMax = Math.max(2, Math.round((this.targetInput.N / 140) * 14));
      const pMax = Math.max(2, Math.round((this.targetInput.P / 145) * 14));
      const kMax = Math.max(2, Math.round((this.targetInput.K / 205) * 14));

      for (const p of this.nutrients) {
        if (p.kind === 'N' && p.idx >= nMax) continue;
        if (p.kind === 'P' && p.idx >= pMax) continue;
        if (p.kind === 'K' && p.idx >= kMax) continue;

        const bob = this.reducedMotion ? 0 : Math.sin(this.time * 2.1 + p.phase) * 4.5;
        const alpha = this.reducedMotion ? 0.78 : 0.56 + Math.sin(this.time * 2.1 + p.phase) * 0.32;
        const color =
          p.kind === 'N'
            ? `rgba(123, 228, 149, ${alpha.toFixed(2)})`
            : p.kind === 'P'
              ? `rgba(244, 201, 122, ${alpha.toFixed(2)})`
              : `rgba(140, 199, 247, ${alpha.toFixed(2)})`;

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x, p.baseY + bob, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 9. Calibration sweep overlay
    if (this.sweepProgress < 1.15 && !this.reducedMotion) {
      const beamX = -140 + this.sweepProgress * (W + 260);
      const beam = ctx.createLinearGradient(beamX, 0, beamX + 130, 0);
      beam.addColorStop(0, 'rgba(255, 255, 255, 0)');
      beam.addColorStop(0.5, 'rgba(255, 255, 255, 0.28)');
      beam.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = beam;
      ctx.fillRect(beamX, 0, 130, H);
    }
  }

  drawPlant(ctx, category) {
    ctx.lineCap = 'round';
    if (category === 'grains') {
      ctx.strokeStyle = '#2E6F40';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-4, -42, -10, -72);
      ctx.stroke();

      ctx.strokeStyle = '#245B34';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3, -46, 12, -78);
      ctx.stroke();

      ctx.strokeStyle = '#3F8451';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0, -36, 2, -66);
      ctx.moveTo(-2, -26);
      ctx.quadraticCurveTo(-22, -38, -30, -28);
      ctx.moveTo(2, -30);
      ctx.quadraticCurveTo(22, -42, 30, -32);
      ctx.stroke();

      // Golden panicles
      ctx.save();
      ctx.translate(-12, -76);
      ctx.rotate(-0.3);
      ctx.fillStyle = '#C9A243';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(14, -82);
      ctx.rotate(0.35);
      ctx.fillStyle = '#D4AE4E';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (category === 'legumes') {
      ctx.strokeStyle = '#2B673C';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -58);
      ctx.stroke();

      ctx.strokeStyle = '#367A49';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(-16, -34, -24, -46);
      ctx.moveTo(0, -30);
      ctx.quadraticCurveTo(18, -42, 24, -52);
      ctx.stroke();

      ctx.fillStyle = '#468B59';
      ctx.beginPath();
      ctx.ellipse(-22, -48, 9, 5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(22, -54, 9, 5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2E6F40';
      ctx.beginPath();
      ctx.ellipse(0, -64, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Pods
      ctx.strokeStyle = '#6CA75B';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-10, -36);
      ctx.quadraticCurveTo(-14, -24, -8, -18);
      ctx.moveTo(11, -40);
      ctx.quadraticCurveTo(15, -28, 9, -22);
      ctx.stroke();
    } else if (category === 'fruits') {
      ctx.strokeStyle = '#5C4433';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -52);
      ctx.stroke();

      ctx.fillStyle = '#2B6B3D';
      ctx.beginPath();
      ctx.arc(0, -70, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#377D4B';
      ctx.beginPath();
      ctx.arc(-15, -60, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#235A32';
      ctx.beginPath();
      ctx.arc(15, -62, 17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#D96B43';
      ctx.beginPath();
      ctx.arc(-9, -67, 4.5, 0, Math.PI * 2);
      ctx.arc(3, -58, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E39A3B';
      ctx.beginPath();
      ctx.arc(10, -74, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Fiber & plantation
      ctx.strokeStyle = '#3E5C3E';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -64);
      ctx.stroke();

      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(-20, -46);
      ctx.moveTo(0, -38);
      ctx.lineTo(20, -56);
      ctx.stroke();

      ctx.fillStyle = '#357446';
      ctx.beginPath();
      ctx.ellipse(-15, -32, 10, 6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B653B';
      ctx.beginPath();
      ctx.ellipse(15, -42, 10, 6, 0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#CBD6CE';
      ctx.lineWidth = 1;
      [[-21, -48, 6], [21, -58, 6.5], [0, -68, 7]].forEach(([bx, by, br]) => {
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
  }
}