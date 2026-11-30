import React, { useEffect, useMemo, useRef } from 'react';
import { Language } from '../lib/i18n';

interface EngravedGoldHeroProps {
  text: string;
  lang: Language;
  tagline?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

interface GlyphNodeData {
  char: string;
  baseEl: HTMLSpanElement | null;
  foilEl: HTMLSpanElement | null;
  cx: number;
  cy: number;
  w: number;
  h: number;
}

interface FoilFlake {
  x: number;
  y: number;
  glyphIdx: number;
  facetAngle: number;
  phase: number;
  size: number;
  freq: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  depth: number;
}

/**
 * Generates a tileable 256x256 cotton/rag fine-grain paper texture on an offscreen canvas.
 * Micro-fibers & pressed paper tooth appear dark charcoal/warm-obsidian when lit and vanish in darkness.
 */
function createFinePaperGrainCanvas(): HTMLCanvasElement {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Deterministic PRNG so paper tooth never flickers across mounts
  let seed = 133791;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = rand();
      const n2 = rand();
      // Fine cotton tooth: mix micro-pits and warm specular fibers
      const tooth = (n1 * 0.65 + n2 * 0.35);
      if (tooth > 0.62) {
        const lift = Math.floor((tooth - 0.62) * 145);
        data[idx] = Math.min(255, 22 + lift);
        data[idx + 1] = Math.min(255, 19 + Math.floor(lift * 0.9));
        data[idx + 2] = Math.min(255, 15 + Math.floor(lift * 0.72));
        data[idx + 3] = 210;
      } else if (tooth < 0.28) {
        data[idx] = 3;
        data[idx + 1] = 3;
        data[idx + 2] = 4;
        data[idx + 3] = 225;
      } else {
        data[idx] = 11;
        data[idx + 1] = 10;
        data[idx + 2] = 10;
        data[idx + 3] = 160;
      }
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle interlocking microscopic rag fibers
  ctx.lineWidth = 0.65;
  for (let i = 0; i < 340; i++) {
    const fx = rand() * size;
    const fy = rand() * size;
    const angle = rand() * Math.PI * 2;
    const len = 3 + rand() * 7;
    const bright = rand() > 0.45;
    ctx.strokeStyle = bright
      ? `rgba(74, 62, 46, ${(0.12 + rand() * 0.16).toFixed(3)})`
      : `rgba(0, 0, 0, ${(0.28 + rand() * 0.25).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(angle) * len, fy + Math.sin(angle) * len);
    ctx.stroke();
  }

  return c;
}

export const EngravedGoldHero: React.FC<EngravedGoldHeroProps> = ({
  text,
  lang,
  tagline,
  subtitle,
  actions,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const paperCanvasRef = useRef<HTMLCanvasElement>(null);
  const fxCanvasRef = useRef<HTMLCanvasElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);

  const isArabic = lang === 'ar';

  // Split English text into words -> characters (preserving Roman capital kerning cleanly);
  // keep Arabic connected inside word spans so ligatures/joining never break.
  const wordTokens = useMemo(() => {
    const words = text.trim().split(/\s+/);
    let globalIdx = 0;
    return words.map((word, wIdx) => {
      if (isArabic) {
        const idx = globalIdx++;
        return {
          key: `w-${wIdx}`,
          word,
          units: [{ key: `u-${idx}`, text: word, idx }],
        };
      }
      const chars = Array.from(word).map((ch) => {
        const idx = globalIdx++;
        return { key: `c-${idx}`, text: ch, idx };
      });
      return {
        key: `w-${wIdx}`,
        word,
        units: chars,
      };
    });
  }, [text, isArabic]);

  const totalUnits = useMemo(
    () => wordTokens.reduce((sum, w) => sum + w.units.length, 0),
    [wordTokens]
  );

  const glyphNodesRef = useRef<GlyphNodeData[]>([]);

  // Reset glyph refs array cleanly when text/lang changes
  glyphNodesRef.current.length = totalUnits;

  useEffect(() => {
    const stage = stageRef.current;
    const paperCanvas = paperCanvasRef.current;
    const fxCanvas = fxCanvasRef.current;
    const headline = headlineRef.current;
    if (!stage || !paperCanvas || !fxCanvas || !headline) return;

    const paperCtx = paperCanvas.getContext('2d');
    const fxCtx = fxCanvas.getContext('2d');
    if (!paperCtx || !fxCtx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    const grainTile = createFinePaperGrainCanvas();
    const grainScratch = document.createElement('canvas');
    const grainScratchCtx = grainScratch.getContext('2d');
    let grainPattern = paperCtx.createPattern(grainTile, 'repeat');

    let width = 800;
    let height = 420;
    let dpr = 1;

    // Measured headline bounds (used to keep the resting beam gliding across the engraving)
    let textMinX = 160;
    let textMaxX = 640;
    let textMinY = 120;
    let textMaxY = 280;
    let textCenterX = 400;
    let textCenterY = 200;

    let flakes: FoilFlake[] = [];
    let motes: DustMote[] = [];

    const seedDustMotes = (w: number, h: number) => {
      const count = w < 640 ? 34 : 58;
      motes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 8.5,
        vy: -3.5 - Math.random() * 7.5,
        size: 0.7 + Math.random() * 1.45,
        phase: i * 0.73 + Math.random() * Math.PI * 2,
        depth: 0.45 + Math.random() * 0.55,
      }));
    };

    /**
     * Measures exact DOM character positions and samples pixel-accurate gold foil flake
     * anchors exclusively inside the rendered letter faces.
     */
    const measureGlyphsAndSeedFlakes = () => {
      const stageRect = stage.getBoundingClientRect();
      if (stageRect.width < 10 || stageRect.height < 10) return;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.max(1, Math.floor(stageRect.width));
      offscreen.height = Math.max(1, Math.floor(stageRect.height));
      const octx = offscreen.getContext('2d', { willReadFrequently: true });

      const computedH1 = window.getComputedStyle(headline);
      const fontSizePx = parseFloat(computedH1.fontSize) || 48;
      const fontWeight = computedH1.fontWeight || '700';
      const fontFamily = computedH1.fontFamily || 'Cinzel, serif';

      if (octx) {
        octx.clearRect(0, 0, offscreen.width, offscreen.height);
        octx.fillStyle = '#ffffff';
        octx.textBaseline = 'middle';
        octx.textAlign = 'center';
        octx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;
      }

      const nodes = glyphNodesRef.current;
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        if (!node || !node.baseEl) continue;
        const r = node.baseEl.getBoundingClientRect();
        const relLeft = r.left - stageRect.left;
        const relTop = r.top - stageRect.top;
        node.cx = relLeft + r.width * 0.5;
        node.cy = relTop + r.height * 0.5;
        node.w = r.width;
        node.h = r.height;

        if (r.width > 0 && r.height > 0) {
          minX = Math.min(minX, relLeft);
          maxX = Math.max(maxX, relLeft + r.width);
          minY = Math.min(minY, relTop);
          maxY = Math.max(maxY, relTop + r.height);

          if (octx) {
            const drawChar = isArabic ? node.char : node.char.toUpperCase();
            octx.fillText(drawChar, node.cx, node.cy + fontSizePx * 0.03);
          }
        }
      }

      if (Number.isFinite(minX) && maxX > minX) {
        textMinX = minX;
        textMaxX = maxX;
        textMinY = minY;
        textMaxY = maxY;
        textCenterX = (minX + maxX) * 0.5;
        textCenterY = (minY + maxY) * 0.5;
      } else {
        textMinX = stageRect.width * 0.15;
        textMaxX = stageRect.width * 0.85;
        textMinY = stageRect.height * 0.25;
        textMaxY = stageRect.height * 0.72;
        textCenterX = stageRect.width * 0.5;
        textCenterY = stageRect.height * 0.48;
      }

      // Sample real letter-face pixels so foil flakes sparkle strictly on the gold glyphs
      const nextFlakes: FoilFlake[] = [];
      if (octx) {
        const imgData = octx.getImageData(0, 0, offscreen.width, offscreen.height).data;
        const maxFlakes = stageRect.width < 640 ? 85 : 155;
        let attempts = 0;

        while (nextFlakes.length < maxFlakes && attempts < 4500 && nodes.length > 0) {
          attempts++;
          const gIdx = Math.floor(Math.random() * nodes.length);
          const g = nodes[gIdx];
          if (!g || g.w < 2 || g.h < 4) continue;

          const px = Math.floor(g.cx - g.w * 0.45 + Math.random() * g.w * 0.9);
          const py = Math.floor(g.cy - g.h * 0.36 + Math.random() * g.h * 0.72);
          if (px < 0 || py < 0 || px >= offscreen.width || py >= offscreen.height) continue;

          const alpha = imgData[(py * offscreen.width + px) * 4 + 3];
          if (alpha > 145) {
            nextFlakes.push({
              x: px + (Math.random() - 0.5) * 0.8,
              y: py + (Math.random() - 0.5) * 0.8,
              glyphIdx: gIdx,
              facetAngle: Math.random() * Math.PI * 2,
              phase: Math.random() * Math.PI * 2,
              size: 0.75 + Math.random() * 1.45,
              freq: 3.5 + Math.random() * 6.5,
            });
          }
        }
      }
      flakes = nextFlakes;
    };

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(260, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      paperCanvas.width = Math.floor(width * dpr);
      paperCanvas.height = Math.floor(height * dpr);
      paperCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      fxCanvas.width = Math.floor(width * dpr);
      fxCanvas.height = Math.floor(height * dpr);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      grainScratch.width = width;
      grainScratch.height = height;
      grainPattern = paperCtx.createPattern(grainTile, 'repeat');

      seedDustMotes(width, height);
      measureGlyphsAndSeedFlakes();
    };

    // Beam optical state machine
    let isHovered = false;
    let pointerX = textCenterX;
    let pointerY = textCenterY;

    let beamX = textCenterX;
    let beamY = textCenterY;
    let prevBeamX = beamX;
    let prevBeamY = beamY;
    let beamVx = 0;
    let beamVy = 0;

    let hoverMix = 0; // 0 = narrow resting drift, 1 = wide bright pointer follow
    let flare = 0; // 0..1 brief surge on pointer press
    let driftTime = 0.6;
    let lastTs = 0;
    let rafId = 0;
    let isPageVisible = !document.hidden;

    const handlePointerEnter = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      isHovered = true;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      if (!isHovered) isHovered = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      isHovered = true;
      flare = 1.0;
    };

    const handlePointerLeave = () => {
      isHovered = false;
    };

    const renderFrame = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!reducedMotion) {
        driftTime += dt;
      }

      // Smoothly ease hover state & press flare
      const hoverTarget = isHovered ? 1 : 0;
      hoverMix += (hoverTarget - hoverMix) * Math.min(1, dt * (isHovered ? 7.5 : 4.2));
      flare *= Math.pow(0.012, dt);
      if (flare < 0.003) flare = 0;

      // Autonomous slow narrow idle path gliding across the engraving
      const spanX = Math.max(120, (textMaxX - textMinX) * 0.48);
      const spanY = Math.max(24, (textMaxY - textMinY) * 0.34);
      const idleX = textCenterX + Math.sin(driftTime * 0.42) * spanX;
      const idleY = textCenterY + Math.sin(driftTime * 0.84 + 0.5) * spanY;

      // Smooth target blend (pointer when hovered -> idle drift when left)
      const targetX = idleX * (1 - hoverMix) + pointerX * hoverMix;
      const targetY = idleY * (1 - hoverMix) + pointerY * hoverMix;

      const followRate = isHovered ? 12 : 4.5;
      prevBeamX = beamX;
      prevBeamY = beamY;
      beamX += (targetX - beamX) * Math.min(1, dt * followRate);
      beamY += (targetY - beamY) * Math.min(1, dt * followRate);
      beamVx = (beamX - prevBeamX) / Math.max(dt, 0.008);
      beamVy = (beamY - prevBeamY) / Math.max(dt, 0.008);

      const moveSpeed = Math.min(1.8, Math.hypot(beamVx, beamVy) / 380);
      const moveAngle = Math.atan2(beamVy, beamVx);

      // Physical beam radius & brightness (compact focused torch pool)
      const narrowRadius = Math.max(64, Math.min(width * 0.1, 96));
      const wideRadius = narrowRadius * 1.68;
      const poolRadius =
        narrowRadius + (wideRadius - narrowRadius) * hoverMix + flare * narrowRadius * 0.42;
      const brightness = 0.84 + hoverMix * 0.38 + flare * 0.58;

      // =========================================================================
      // 1. TRANSPARENT STAGE + ULTRA-SOFT TORCH LIGHT POOL & FEATHERED PAPER GRAIN
      // =========================================================================
      paperCtx.clearRect(0, 0, width, height);

      const isDarkDoc = document.documentElement.classList.contains('dark');
      const torchOuterR = poolRadius * 1.48;

      // Ultra-soft Gaussian penumbra (wide feathered warm scatter, zero hard edge)
      paperCtx.save();
      paperCtx.globalCompositeOperation = isDarkDoc ? 'screen' : 'source-over';
      const penumbra = paperCtx.createRadialGradient(
        beamX,
        beamY,
        0,
        beamX,
        beamY,
        torchOuterR
      );
      if (isDarkDoc) {
        penumbra.addColorStop(0, `rgba(255, 224, 152, ${(0.22 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.16, `rgba(246, 198, 108, ${(0.16 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.34, `rgba(210, 146, 58, ${(0.095 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.54, `rgba(155, 98, 34, ${(0.045 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.76, `rgba(95, 56, 18, ${(0.015 * brightness).toFixed(3)})`);
        penumbra.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        penumbra.addColorStop(0, `rgba(255, 214, 128, ${(0.26 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.24, `rgba(232, 174, 78, ${(0.14 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.52, `rgba(184, 124, 42, ${(0.055 * brightness).toFixed(3)})`);
        penumbra.addColorStop(0.8, `rgba(140, 88, 28, ${(0.015 * brightness).toFixed(3)})`);
        penumbra.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      paperCtx.fillStyle = penumbra;
      paperCtx.beginPath();
      paperCtx.arc(beamX, beamY, torchOuterR, 0, Math.PI * 2);
      paperCtx.fill();

      // Inner warm incandescent torch core (softly concentrated center)
      const innerR = poolRadius * 0.88;
      const coreGlow = paperCtx.createRadialGradient(beamX, beamY, 0, beamX, beamY, innerR);
      coreGlow.addColorStop(0, `rgba(255, 244, 210, ${(0.14 * brightness).toFixed(3)})`);
      coreGlow.addColorStop(0.32, `rgba(255, 218, 140, ${(0.08 * brightness).toFixed(3)})`);
      coreGlow.addColorStop(0.68, `rgba(225, 160, 68, ${(0.025 * brightness).toFixed(3)})`);
      coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      paperCtx.fillStyle = coreGlow;
      paperCtx.beginPath();
      paperCtx.arc(beamX, beamY, innerR, 0, Math.PI * 2);
      paperCtx.fill();
      paperCtx.restore();

      // Paper grain revealed softly inside the torch light pool
      if (grainScratchCtx && grainPattern) {
        const grainR = poolRadius * 1.24;
        grainScratchCtx.globalCompositeOperation = 'source-over';
        grainScratchCtx.clearRect(0, 0, width, height);
        grainScratchCtx.fillStyle = grainPattern;
        grainScratchCtx.fillRect(0, 0, width, height);

        grainScratchCtx.globalCompositeOperation = 'destination-in';
        const grainMask = grainScratchCtx.createRadialGradient(
          beamX,
          beamY,
          0,
          beamX,
          beamY,
          grainR
        );
        const grainPeak = Math.min(0.68, 0.42 + hoverMix * 0.16 + flare * 0.1);
        grainMask.addColorStop(0, `rgba(255, 255, 255, ${grainPeak.toFixed(3)})`);
        grainMask.addColorStop(0.28, `rgba(255, 255, 255, ${(grainPeak * 0.65).toFixed(3)})`);
        grainMask.addColorStop(0.56, `rgba(255, 255, 255, ${(grainPeak * 0.25).toFixed(3)})`);
        grainMask.addColorStop(0.82, `rgba(255, 255, 255, ${(grainPeak * 0.06).toFixed(3)})`);
        grainMask.addColorStop(1, 'rgba(255, 255, 255, 0)');
        grainScratchCtx.fillStyle = grainMask;
        grainScratchCtx.fillRect(0, 0, width, height);

        paperCtx.save();
        paperCtx.globalCompositeOperation = 'screen';
        paperCtx.drawImage(grainScratch, 0, 0);
        paperCtx.restore();
      }

      // =========================================================================
      // 2. PER-LETTER BLIND-EMBOSS BEVEL LIGHTING & GOLD FOIL FACE GLINT
      // =========================================================================
      const sigma = poolRadius * 0.62;
      const twoSigmaSq = 2 * sigma * sigma;
      const nodes = glyphNodesRef.current;

      for (let i = 0; i < nodes.length; i++) {
        const g = nodes[i];
        if (!g || !g.baseEl || !g.foilEl) continue;

        const dx = beamX - g.cx;
        const dy = beamY - g.cy;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq);
        const invDist = dist > 0.5 ? 1 / dist : 0;

        // Direction pointing FROM letter edge TOWARD flashlight beam
        const ux = dx * invDist;
        const uy = dy * invDist;

        const rawFalloff = Math.exp(-distSq / twoSigmaSq);
        const localLit = Math.min(1.45, rawFalloff * brightness);
        const glint = Math.pow(Math.min(1, rawFalloff * 1.08), 2.1) * (0.85 + hoverMix * 0.35 + flare * 0.7);

        // Raised bevel catches warm light on the side facing the beam, shadow on the opposite side
        const bevelReach = 1.25 + 0.45 * Math.min(1, localLit);
        const hx = (ux * bevelReach).toFixed(2);
        const hy = (uy * bevelReach).toFixed(2);
        const hx2 = (ux * bevelReach * 2.2).toFixed(2);
        const hy2 = (uy * bevelReach * 2.2).toFixed(2);
        const sx = (-ux * 1.95).toFixed(2);
        const sy = (-uy * 1.95).toFixed(2);
        const sx2 = (-ux * 4.4).toFixed(2);
        const sy2 = (-uy * 4.4).toFixed(2);

        const warmRimAlpha = Math.min(0.95, 0.9 * localLit).toFixed(3);
        const warmBloomAlpha = Math.min(0.65, 0.45 * localLit).toFixed(3);
        const castShadowAlpha = Math.min(0.98, 0.58 + 0.4 * localLit).toFixed(3);

        // Base glyph keeps faint cool ambient legibility outside beam + dynamic directional bevels inside beam
        g.baseEl.style.textShadow =
          `${hx}px ${hy}px 0.85px rgba(255, 238, 184, ${warmRimAlpha}), ` +
          `${hx2}px ${hy2}px 3.2px rgba(240, 174, 62, ${warmBloomAlpha}), ` +
          `${sx}px ${sy}px 2.1px rgba(0, 0, 0, ${castShadowAlpha}), ` +
          `${sx2}px ${sy2}px 7.5px rgba(0, 0, 0, ${castShadowAlpha}), ` +
          `-0.6px -0.75px 0.7px rgba(172, 198, 232, 0.16), ` +
          `0.85px 1.1px 1.6px rgba(0, 0, 0, 0.94)`;

        // Gold foil face opacity & specular glint intensity
        const foilOpacity = Math.min(1, 0.04 + 0.96 * Math.min(1, localLit * 1.05));
        const foilBright = (0.78 + glint * 0.82).toFixed(2);
        const foilGlow = (glint * 9).toFixed(1);
        g.foilEl.style.opacity = foilOpacity.toFixed(3);
        g.foilEl.style.filter =
          glint > 0.04
            ? `brightness(${foilBright}) drop-shadow(0 0 ${foilGlow}px rgba(255, 214, 118, ${(
                glint * 0.48
              ).toFixed(3)}))`
            : 'brightness(0.78)';
      }

      // =========================================================================
      // 3. CIRCULAR LIGHT POOL, SPARKLING FOIL FLAKES & FLOATING DUST MOTES
      // =========================================================================
      fxCtx.clearRect(0, 0, width, height);

      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';

      // Soft feathered torch hotspot bloom over letters
      const hotR = poolRadius * 1.08;
      const hotGrad = fxCtx.createRadialGradient(beamX, beamY, 0, beamX, beamY, hotR);
      hotGrad.addColorStop(0, `rgba(255, 245, 216, ${(0.14 * brightness).toFixed(3)})`);
      hotGrad.addColorStop(0.28, `rgba(255, 214, 132, ${(0.075 * brightness).toFixed(3)})`);
      hotGrad.addColorStop(0.62, `rgba(235, 168, 72, ${(0.024 * brightness).toFixed(3)})`);
      hotGrad.addColorStop(1, 'rgba(255, 195, 95, 0)');
      fxCtx.fillStyle = hotGrad;
      fxCtx.beginPath();
      fxCtx.arc(beamX, beamY, hotR, 0, Math.PI * 2);
      fxCtx.fill();

      // Gold foil flakes sparkling strictly on the letter faces
      // Strongest on hover & press flare, plus gentle micro-glints in resting sweep
      const flakeEnable = Math.max(0.18, hoverMix * 1.0 + flare * 0.85);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const fdx = f.x - beamX;
        const fdy = f.y - beamY;
        const fDistSq = fdx * fdx + fdy * fdy;
        if (fDistSq > poolRadius * poolRadius * 1.1) continue;

        const distNorm = Math.exp(-fDistSq / (twoSigmaSq * 0.75));
        const motionFacet =
          0.5 + 0.5 * Math.cos(f.facetAngle - moveAngle * (0.5 + moveSpeed) + driftTime * f.freq);
        const sparkleWave = Math.pow(
          Math.max(0, Math.sin(driftTime * f.freq + f.phase + moveSpeed * 2.2) * motionFacet),
          6
        );
        const intensity = distNorm * flakeEnable * (0.14 + sparkleWave * 1.15 + flare * 0.75);
        if (intensity < 0.08) continue;

        const r = f.size * (0.9 + sparkleWave * 2.2 + flare * 1.3);
        fxCtx.fillStyle = `rgba(255, 243, 196, ${Math.min(0.95, intensity).toFixed(3)})`;
        fxCtx.beginPath();
        fxCtx.arc(f.x, f.y, r * 0.42, 0, Math.PI * 2);
        fxCtx.fill();

        if (sparkleWave > 0.45 || flare > 0.25) {
          const arm = r * 2.4;
          fxCtx.strokeStyle = `rgba(255, 232, 160, ${Math.min(0.85, intensity * 0.85).toFixed(3)})`;
          fxCtx.lineWidth = 0.75;
          fxCtx.beginPath();
          fxCtx.moveTo(f.x - arm, f.y);
          fxCtx.lineTo(f.x + arm, f.y);
          fxCtx.moveTo(f.x, f.y - arm);
          fxCtx.lineTo(f.x, f.y + arm);
          fxCtx.stroke();
        }
      }

      // Volumetric dust motes floating inside the warm flashlight cone (brighter & richer on hover)
      const dustActivity = 0.16 + hoverMix * 0.92 + flare * 0.65;
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!reducedMotion) {
          m.x += (m.vx + Math.sin(driftTime * 0.7 + m.phase) * 4.5) * dt * m.depth;
          m.y += (m.vy + Math.cos(driftTime * 0.55 + m.phase) * 2.5) * dt * m.depth;
          if (m.y < -12) m.y = height + 10;
          if (m.y > height + 12) m.y = -10;
          if (m.x < -12) m.x = width + 10;
          if (m.x > width + 12) m.x = -10;
        }

        const mdx = m.x - beamX;
        const mdy = m.y - beamY;
        const mDistSq = mdx * mdx + mdy * mdy;
        const inPool = Math.exp(-mDistSq / (poolRadius * poolRadius * 0.88));
        if (inPool < 0.04) continue;

        const twinkle = 0.55 + 0.45 * Math.sin(driftTime * 1.9 + m.phase);
        const alpha = Math.min(0.82, inPool * dustActivity * twinkle * m.depth * 0.72);
        if (alpha < 0.025) continue;

        const moteRadius = m.size * (0.85 + inPool * 0.45);
        fxCtx.fillStyle = `rgba(255, 228, 168, ${alpha.toFixed(3)})`;
        fxCtx.beginPath();
        fxCtx.arc(m.x, m.y, moteRadius, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();

      if (isPageVisible && !reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const startLoop = () => {
      cancelAnimationFrame(rafId);
      lastTs = 0;
      if (reducedMotion) {
        renderFrame(performance.now());
      } else if (isPageVisible) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibility = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) {
        startLoop();
      } else {
        cancelAnimationFrame(rafId);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startLoop();
    };

    resize();
    startLoop();

    let fontsCancelled = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!fontsCancelled) {
          measureGlyphsAndSeedFlakes();
          if (reducedMotion) renderFrame(performance.now());
        }
      });
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            resize();
            if (reducedMotion) renderFrame(performance.now());
          })
        : null;
    resizeObserver?.observe(stage);
    resizeObserver?.observe(headline);

    stage.addEventListener('pointerenter', handlePointerEnter);
    stage.addEventListener('pointermove', handlePointerMove);
    stage.addEventListener('pointerdown', handlePointerDown);
    stage.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('visibilitychange', handleVisibility);
    motionQuery.addEventListener?.('change', handleMotionChange);

    return () => {
      fontsCancelled = true;
      cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      stage.removeEventListener('pointerenter', handlePointerEnter);
      stage.removeEventListener('pointermove', handlePointerMove);
      stage.removeEventListener('pointerdown', handlePointerDown);
      stage.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
      motionQuery.removeEventListener?.('change', handleMotionChange);
    };
  }, [text, lang, isArabic]);

  return (
    <section
      ref={stageRef}
      aria-label={text}
      className="relative isolate w-full overflow-hidden bg-transparent select-none"
    >
      {/* Back Canvas: Transparent background with circular warm pool & paper grain strictly inside the circle */}
      <canvas
        ref={paperCanvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
      />

      {/* Front FX Canvas: Circular warm hotspot, sparkling gold foil flakes & floating dust motes */}
      <canvas
        ref={fxCanvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none z-[3]"
      />

      {/* Main Content Stage */}
      <div className="relative z-[2] max-w-5xl mx-auto px-4 py-8 sm:py-12 text-center flex flex-col items-center gap-6">
        {tagline && (
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            {tagline}
          </p>
        )}

        <h1
          ref={headlineRef}
          className={`max-w-4xl mx-auto font-bold leading-[1.18] text-balance ${
            isArabic
              ? 'text-3xl sm:text-5xl lg:text-6xl'
              : 'text-3xl sm:text-5xl lg:text-[3.75rem] uppercase tracking-[0.075em]'
          }`}
          style={{
            fontFamily: isArabic
              ? "'IBM Plex Sans Arabic', 'Cairo', serif"
              : "'Cinzel', 'Playfair Display', Georgia, serif",
          }}
        >
          {wordTokens.map((token, wIdx) => (
            <React.Fragment key={token.key}>
              <span className="inline-block whitespace-nowrap">
                {token.units.map((u) => (
                  <span
                    key={u.key}
                    className="relative inline-block"
                  >
                    {/* Base blind-embossed bevel & cool ambient rim */}
                    <span
                      ref={(el) => {
                        if (!glyphNodesRef.current[u.idx]) {
                          glyphNodesRef.current[u.idx] = {
                            char: u.text,
                            baseEl: el,
                            foilEl: null,
                            cx: 0,
                            cy: 0,
                            w: 0,
                            h: 0,
                          };
                        } else {
                          glyphNodesRef.current[u.idx].char = u.text;
                          glyphNodesRef.current[u.idx].baseEl = el;
                        }
                      }}
                      className="inline-block text-zinc-800/35 dark:text-[#93accb]/25"
                      style={{
                        textShadow:
                          '-0.6px -0.75px 0.7px rgba(172, 198, 232, 0.16), 0.85px 1.1px 1.6px rgba(0, 0, 0, 0.94)',
                      }}
                    >
                      {u.text}
                    </span>

                    {/* Brushed Gold Foil Face Layer (glints in warm beam) */}
                    <span
                      aria-hidden="true"
                      ref={(el) => {
                        if (!glyphNodesRef.current[u.idx]) {
                          glyphNodesRef.current[u.idx] = {
                            char: u.text,
                            baseEl: null,
                            foilEl: el,
                            cx: 0,
                            cy: 0,
                            w: 0,
                            h: 0,
                          };
                        } else {
                          glyphNodesRef.current[u.idx].foilEl = el;
                        }
                      }}
                      className="absolute inset-0 inline-block pointer-events-none bg-clip-text text-transparent"
                      style={{
                        opacity: 0.08,
                        backgroundImage:
                          'linear-gradient(135deg, #5d4008 0%, #bf9028 20%, #fff0a8 43%, #9e6f18 62%, #f4cf63 82%, #4c3305 100%)',
                        WebkitBackgroundClip: 'text',
                      }}
                    >
                      {u.text}
                    </span>
                  </span>
                ))}
              </span>
              {wIdx < wordTokens.length - 1 && ' '}
            </React.Fragment>
          ))}
        </h1>

        {subtitle && (
          <p className="text-lg sm:text-xl text-zinc-600 dark:text-zinc-400 font-normal max-w-2xl mx-auto leading-relaxed text-balance">
            {subtitle}
          </p>
        )}

        {actions && (
          <div className="relative z-[4] flex flex-wrap items-center justify-center gap-3 pt-2">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
};
