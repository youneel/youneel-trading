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
  cx: number;
  cy: number;
  w: number;
  h: number;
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

    let motes: DustMote[] = [];

    const seedDustMotes = (w: number, h: number) => {
      const count = w < 640 ? 26 : 44;
      motes = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 8.5,
        vy: -3.5 - Math.random() * 7.5,
        size: 0.7 + Math.random() * 1.35,
        phase: i * 0.73 + Math.random() * Math.PI * 2,
        depth: 0.45 + Math.random() * 0.55,
      }));
    };

    const measureGlyphs = () => {
      const stageRect = stage.getBoundingClientRect();
      if (stageRect.width < 10 || stageRect.height < 10) return;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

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
      measureGlyphs();
    };

    // Beam optical state machine
    let isHovered = false;
    let pointerX = textCenterX;
    let pointerY = textCenterY;

    let beamX = textCenterX;
    let beamY = textCenterY;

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
      beamX += (targetX - beamX) * Math.min(1, dt * followRate);
      beamY += (targetY - beamY) * Math.min(1, dt * followRate);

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
      // 2. BLACK LETTERS -> REVEAL CLEAN YELLOW-GOLD STRICTLY WHERE LIGHT TOUCHES
      // =========================================================================
      const sigma = poolRadius * 0.58;
      const twoSigmaSq = 2 * sigma * sigma;
      const nodes = glyphNodesRef.current;

      // Unlit black letter RGB -> clean yellow-gold RGB strictly where torch light touches
      const baseR = 18;
      const baseG = 18;
      const baseB = 22;
      const litR = 252;
      const litG = 211;
      const litB = 42;

      for (let i = 0; i < nodes.length; i++) {
        const g = nodes[i];
        if (!g || !g.baseEl) continue;

        const dx = beamX - g.cx;
        const dy = beamY - g.cy;
        const distSq = dx * dx + dy * dy;
        const dist = Math.sqrt(distSq);
        const invDist = dist > 0.5 ? 1 / dist : 0;

        // Direction pointing FROM letter edge TOWARD torch center
        const ux = dx * invDist;
        const uy = dy * invDist;

        const rawFalloff = Math.exp(-distSq / twoSigmaSq);
        const focusedLight = Math.pow(rawFalloff, 1.3);
        const localLit = Math.min(1, focusedLight * (0.96 + hoverMix * 0.25 + flare * 0.45));

        // Transition smoothly from black (outside torch) to clean yellow-gold (touched by torch)
        const rCol = Math.round(baseR + (litR - baseR) * localLit);
        const gCol = Math.round(baseG + (litG - baseG) * localLit);
        const bCol = Math.round(baseB + (litB - baseB) * localLit);
        g.baseEl.style.color = `rgb(${rCol}, ${gCol}, ${bCol})`;

        // Directional highlight facing the torch + cast shadow away from the torch + subtle ambient legibility outside
        const bevelDist = 0.9 + 0.45 * localLit;
        const hx = (ux * bevelDist).toFixed(2);
        const hy = (uy * bevelDist).toFixed(2);
        const sx = (-ux * (1.6 + 0.9 * localLit)).toFixed(2);
        const sy = (-uy * (1.6 + 0.9 * localLit)).toFixed(2);
        const sx2 = (-ux * (3.8 + 1.8 * localLit)).toFixed(2);
        const sy2 = (-uy * (3.8 + 1.8 * localLit)).toFixed(2);

        const rimAlpha = (0.65 * localLit).toFixed(3);
        const glowAlpha = (0.32 * localLit).toFixed(3);
        const castAlpha = isDarkDoc
          ? (0.55 + 0.35 * localLit).toFixed(3)
          : (0.14 + 0.24 * localLit).toFixed(3);

        g.baseEl.style.textShadow = isDarkDoc
          ? `${hx}px ${hy}px 0.85px rgba(254, 243, 180, ${rimAlpha}), ` +
            `0 0 ${(11 * localLit + 0.5).toFixed(1)}px rgba(250, 204, 21, ${glowAlpha}), ` +
            `${sx}px ${sy}px 2.1px rgba(0, 0, 0, ${castAlpha}), ` +
            `${sx2}px ${sy2}px 5.5px rgba(0, 0, 0, ${(Number(castAlpha) * 0.6).toFixed(3)}), ` +
            `-0.55px -0.65px 0.7px rgba(164, 188, 220, 0.16)`
          : `${hx}px ${hy}px 0.85px rgba(254, 243, 180, ${rimAlpha}), ` +
            `0 0 ${(10 * localLit + 0.5).toFixed(1)}px rgba(234, 179, 8, ${glowAlpha}), ` +
            `${sx}px ${sy}px 2px rgba(0, 0, 0, ${castAlpha})`;

        const litBright = (1 + localLit * 0.24).toFixed(2);
        g.baseEl.style.filter = localLit > 0.03 ? `brightness(${litBright})` : 'none';
      }

      // =========================================================================
      // 3. SOFT CIRCULAR TORCH BLOOM & SUBTLE FLOATING DUST MOTES
      // =========================================================================
      fxCtx.clearRect(0, 0, width, height);

      fxCtx.save();
      fxCtx.globalCompositeOperation = 'screen';

      // Soft feathered torch light wash across the letters
      const hotR = poolRadius * 1.15;
      const hotGrad = fxCtx.createRadialGradient(beamX, beamY, 0, beamX, beamY, hotR);
      hotGrad.addColorStop(0, `rgba(255, 244, 204, ${(0.18 * brightness).toFixed(3)})`);
      hotGrad.addColorStop(0.32, `rgba(250, 204, 21, ${(0.09 * brightness).toFixed(3)})`);
      hotGrad.addColorStop(0.68, `rgba(234, 179, 8, ${(0.03 * brightness).toFixed(3)})`);
      hotGrad.addColorStop(1, 'rgba(234, 179, 8, 0)');
      fxCtx.fillStyle = hotGrad;
      fxCtx.beginPath();
      fxCtx.arc(beamX, beamY, hotR, 0, Math.PI * 2);
      fxCtx.fill();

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
          measureGlyphs();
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
                    {/* Clean yellow-gold Roman capitals with subtle blind-emboss bevel */}
                    <span
                      ref={(el) => {
                        if (!glyphNodesRef.current[u.idx]) {
                          glyphNodesRef.current[u.idx] = {
                            char: u.text,
                            baseEl: el,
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
                      className="inline-block text-[#121216] transition-[filter] duration-100"
                      style={{
                        textShadow:
                          '-0.55px -0.65px 0.7px rgba(164, 188, 220, 0.16), 0.8px 1.2px 2px rgba(0, 0, 0, 0.85)',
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
