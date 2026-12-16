import React, { useEffect, useRef } from 'react';
import { useVihangaTheme } from '../theme/ThemeContext';
import { hexToRgb } from '../theme/colorUtils';

interface BackgroundGridProps {
  theme?: string;
}

const rgbTuple = (hex: string): [number, number, number] => {
  const { r, g, b } = hexToRgb(hex);
  return [r, g, b];
};

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ theme = 'dark' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { displayTheme } = useVihangaTheme();
  const dot1 = displayTheme.tokens.dotAccent1;
  const dot2 = displayTheme.tokens.dotAccent2;
  const dot3 = displayTheme.tokens.dotAccent3;
  const bgMain = displayTheme.tokens.bgMain;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const isDark = theme === 'dark';
    const c1 = rgbTuple(dot1);
    const c2 = rgbTuple(dot2);
    const c3 = rgbTuple(dot3);
    const dynamicPalette = [
      c1,
      c2,
      c3,
      isDark ? [236, 72, 153] : [219, 39, 119],
      isDark ? [16, 185, 129] : [5, 150, 105]
    ];
    const bgTuple = rgbTuple(bgMain);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Smooth interpolated mouse state for parallax and cursor glow
    const mouse = {
      targetX: width * 0.5,
      targetY: height * 0.35,
      currentX: width * 0.5,
      currentY: height * 0.35,
      active: false,
    };

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const spacing = 28;
    let animFrameId: number | null = null;
    let needsRedraw = true;

    const render = () => {
      // Smoothly interpolate cursor position
      const dx = mouse.targetX - mouse.currentX;
      const dy = mouse.targetY - mouse.currentY;
      if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
        mouse.currentX += dx * 0.08;
        mouse.currentY += dy * 0.08;
        needsRedraw = true;
      }

      if (needsRedraw) {
        ctx.clearRect(0, 0, width, height);

        // 1. Subtle ambient top-center and corner glows
        const ambientGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.12,
          10,
          width * 0.5,
          height * 0.12,
          Math.max(width, height) * 0.65
        );
        if (isDark) {
          ambientGrad.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, 0.06)`);
          ambientGrad.addColorStop(0.45, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.03)`);
          ambientGrad.addColorStop(1, `rgba(${bgTuple[0]}, ${bgTuple[1]}, ${bgTuple[2]}, 0)`);
        } else {
          ambientGrad.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.05)`);
          ambientGrad.addColorStop(0.5, `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, 0.025)`);
          ambientGrad.addColorStop(1, `rgba(${bgTuple[0]}, ${bgTuple[1]}, ${bgTuple[2]}, 0)`);
        }
        ctx.fillStyle = ambientGrad;
        ctx.fillRect(0, 0, width, height);

        // 2. Soft cursor-following radial glow behind content
        if (!prefersReducedMotion && mouse.active) {
          const cursorGlow = ctx.createRadialGradient(
            mouse.currentX,
            mouse.currentY,
            0,
            mouse.currentX,
            mouse.currentY,
            340
          );
          if (isDark) {
            cursorGlow.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, 0.09)`);
            cursorGlow.addColorStop(0.4, `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, 0.045)`);
            cursorGlow.addColorStop(1, `rgba(${bgTuple[0]}, ${bgTuple[1]}, ${bgTuple[2]}, 0)`);
          } else {
            cursorGlow.addColorStop(0, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.07)`);
            cursorGlow.addColorStop(0.45, `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, 0.035)`);
            cursorGlow.addColorStop(1, `rgba(${bgTuple[0]}, ${bgTuple[1]}, ${bgTuple[2]}, 0)`);
          }
          ctx.fillStyle = cursorGlow;
          ctx.fillRect(0, 0, width, height);
        }

        // 3. Subtle mouse-following parallax offset
        const parallaxX = prefersReducedMotion
          ? 0
          : ((mouse.currentX - width * 0.5) / Math.max(width, 1)) * -14;
        const parallaxY = prefersReducedMotion
          ? 0
          : ((mouse.currentY - height * 0.5) / Math.max(height, 1)) * -14;

        const cols = Math.ceil(width / spacing) + 2;
        const rows = Math.ceil(height / spacing) + 2;
        const palette = dynamicPalette;
        const baseRgb = isDark ? [148, 163, 184] : [100, 116, 139];
        const glowRadius = 220;
        const glowRadiusSq = glowRadius * glowRadius;

        for (let i = -1; i <= cols; i++) {
          for (let j = -1; j <= rows; j++) {
            const x = i * spacing + parallaxX;
            const y = j * spacing + parallaxY;

            // Deterministic spatial hash for organic color & opacity distribution
            const hash = Math.abs((i * 73856093) ^ (j * 19349663));
            const isColorAccent = hash % 7 === 0 || (i % 4 === 0 && j % 4 === 0);
            const colorIndex = hash % palette.length;
            const opacityVar = ((hash >> 3) % 100) / 100; // 0.0 .. 0.99

            // Distance to cursor for gentle interactive proximity highlight
            let proximityBoost = 0;
            if (!prefersReducedMotion && mouse.active) {
              const distX = x - mouse.currentX;
              const distY = y - mouse.currentY;
              const distSq = distX * distX + distY * distY;
              if (distSq < glowRadiusSq) {
                const factor = 1 - Math.sqrt(distSq) / glowRadius;
                proximityBoost = factor * factor;
              }
            }

            let r: number, g: number, b: number;
            let alpha: number;
            let radius: number;

            if (isColorAccent || proximityBoost > 0.15) {
              [r, g, b] = palette[colorIndex];
              const baseAccentAlpha = isDark
                ? 0.28 + opacityVar * 0.26
                : 0.22 + opacityVar * 0.22;
              alpha = Math.min(0.85, baseAccentAlpha + proximityBoost * 0.38);
              radius = (hash % 11 === 0 ? 1.85 : 1.45) + proximityBoost * 0.85;
            } else {
              [r, g, b] = baseRgb;
              const baseDotAlpha = isDark
                ? 0.15 + opacityVar * 0.14
                : 0.13 + opacityVar * 0.12;
              alpha = Math.min(0.6, baseDotAlpha + proximityBoost * 0.25);
              radius = 1.15 + proximityBoost * 0.5;
            }

            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
            ctx.fill();
          }
        }

        needsRedraw = false;
      }

      if (!prefersReducedMotion) {
        animFrameId = requestAnimationFrame(render);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.active = true;
      needsRedraw = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
      mouse.targetX = width * 0.5;
      mouse.targetY = height * 0.35;
      needsRedraw = true;
    };

    const handleResize = () => {
      resizeCanvas();
      needsRedraw = true;
      if (prefersReducedMotion) {
        render();
      }
    };

    window.addEventListener('resize', handleResize);
    if (!prefersReducedMotion) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      window.addEventListener('mouseleave', handleMouseLeave);
      animFrameId = requestAnimationFrame(render);
    } else {
      render();
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId);
      }
    };
  }, [theme, dot1, dot2, dot3, bgMain]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0 select-none"
      style={{ pointerEvents: 'none' }}
      aria-hidden="true"
    />
  );
};
