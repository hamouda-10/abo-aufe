import React, { useEffect, useRef } from 'react';

interface SplashCanvasProps {
  onHandoff: () => void;
  onComplete: () => void;
}

export const SplashCanvas: React.FC<SplashCanvasProps> = ({ onHandoff, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    // Check reduced motion or if user already scrolled down
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || window.scrollY > 20) {
      onHandoff();
      onComplete();
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Lock html scroll while splash is active
    document.documentElement.style.overflow = 'hidden';

    // Load pour still for the drop reflection
    const pourImg = new Image();
    pourImg.crossOrigin = 'anonymous';
    pourImg.src = 'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261218_120031_f4dd9b2e-b4fd-4cba-a27c-e4a0f8d06a8d.png&w=1280&q=85';

    let startTime = 0;
    let animId = 0;
    let handoffTriggered = false;

    // Helpers
    const seg = (t: number, a: number, b: number) => Math.min(Math.max((t - a) / (b - a), 0), 1);
    const smooth = (x: number) => x * x * (3 - 2 * x);
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

    // Seeded random
    let lcgSeed = 7;
    const rnd = () => {
      lcgSeed = (lcgSeed * 16807) % 2147483647;
      return lcgSeed / 2147483647;
    };

    // Precompute 12 tail drops
    lcgSeed = 7;
    const tailDrops = Array.from({ length: 12 }, () => ({
      u: rnd() * 1.4,
      v: 0.3 + rnd() * 0.7,
      s: 0.05 + rnd() * 0.08,
      j: rnd() - 0.5,
    }));

    // Precompute 34 ring drops
    const ringDrops = Array.from({ length: 34 }, () => ({
      a: rnd() * 2 * Math.PI,
      v: 0.25 + rnd() * 0.6,
      s: 0.06 + rnd() * 0.12,
      d: rnd() * 0.25,
    }));

    const knotKnots: [number, number][] = [
      [1.16, 0.157],
      [1.24, 0.383],
      [1.32, 0.436],
      [1.40, 0.523],
      [1.48, 0.575],
      [1.56, 0.784],
      [1.64, 0.871],
      [1.80, 1.08],
      [2.05, 1.40],
    ];

    const getKnotVal = (t: number) => {
      if (t <= knotKnots[0][0]) return knotKnots[0][1];
      if (t >= knotKnots[knotKnots.length - 1][0]) return knotKnots[knotKnots.length - 1][1];
      for (let i = 0; i < knotKnots.length - 1; i++) {
        const [t0, v0] = knotKnots[i];
        const [t1, v1] = knotKnots[i + 1];
        if (t >= t0 && t <= t1) {
          const k = (t - t0) / (t1 - t0);
          return lerp(v0, v1, k);
        }
      }
      return 1.4;
    };

    // Draw single blob (drop)
    const drawBlob = (x: number, y: number, size: number, angle: number) => {
      if (size <= 0.1) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = '#C98340';
      ctx.beginPath();
      ctx.ellipse(0, 0, 1.35 * size, size, 0, 0, 2 * Math.PI);
      ctx.fill();

      // Highlight dot
      ctx.fillStyle = 'rgba(255,236,206,0.85)';
      ctx.beginPath();
      ctx.arc(-0.3 * size, -0.32 * size, 0.28 * size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      if (!startTime) {
        startTime = now;
        canvas.style.backgroundColor = 'transparent';
      }
      const t = (now - startTime) / 1000;

      // Handoff to page entrance once t > 1.16s
      if (t > 1.16 && !handoffTriggered) {
        handoffTriggered = true;
        onHandoff();
      }

      // Finish splash at t >= 2.05s
      if (t >= 2.05) {
        document.documentElement.style.overflow = '';
        onComplete();
        return;
      }

      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H / 2;
      const diag = Math.hypot(W, H) / 2;
      const Rd = Math.min(Math.max(W * 0.06, Math.min(W, H) * 0.09), Math.min(W, H) * 0.11);

      // Ring geometry
      let R = 1.5 * Rd;
      if (t > 1.16) {
        R = Math.max(1.5 * Rd, getKnotVal(t) * diag);
      }
      const S = R / (1.5 * Rd);

      let ringW = 0;
      if (t > 1.16) {
        ringW = lerp(0.5 * Rd, diag * lerp(0.12, 0.19, seg(t, 1.24, 1.9)), seg(t, 1.16, 1.24));
      }

      // 1. Dark Screen Background Layer
      const bgA = 1 - smooth(seg(t, 1.22, 1.55));
      if (bgA > 0.001) {
        ctx.fillStyle = '#1C130E';
        ctx.fillRect(0, 0, W, H);

        // Radial Vignette
        const vig = ctx.createRadialGradient(cx, cy, 0.3 * diag, cx, cy, diag);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.35)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        // Cutout circle from 1.16s so page shows inside
        if (t > 1.16 && R > 0) {
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(0, R - ringW * 0.3), 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        }

        // Fade out whole dark layer
        if (bgA < 0.999) {
          ctx.save();
          ctx.globalCompositeOperation = 'destination-out';
          ctx.fillStyle = `rgba(0,0,0,${1 - bgA})`;
          ctx.fillRect(0, 0, W, H);
          ctx.restore();
        }
      }

      // 2. Center Drop (0.00 - 1.26s)
      const dropAlpha = smooth(seg(t, 0, 0.25)) * (1 - smooth(seg(t, 1.16, 1.26)));
      if (dropAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = dropAlpha;

        if (t < 0.25) {
          ctx.filter = `blur(${(1 - t / 0.25) * 10}px)`;
        } else {
          ctx.filter = 'none';
        }

        // Clipped circle of radius Rd
        ctx.beginPath();
        ctx.arc(cx, cy, Rd, 0, 2 * Math.PI);
        ctx.clip();

        // Base fill
        ctx.fillStyle = '#D98A3E';
        ctx.fill();

        // Pour still texture reflection
        if (pourImg.complete && pourImg.naturalWidth > 0) {
          ctx.save();
          ctx.globalAlpha = dropAlpha * 0.7;
          const imgH = 2.5 * Rd;
          const imgW = (imgH * pourImg.naturalWidth) / pourImg.naturalHeight;
          ctx.drawImage(pourImg, cx - 0.25 * imgW, cy - 0.5 * imgH, imgW, imgH);
          ctx.restore();
        }

        // Shading on top
        const dropShade = ctx.createRadialGradient(cx - 0.3 * Rd, cy - 0.35 * Rd, 0.1 * Rd, cx, cy, Rd);
        dropShade.addColorStop(0, 'rgba(255,205,140,0.25)');
        dropShade.addColorStop(0.75, 'rgba(214,138,62,0.35)');
        dropShade.addColorStop(1, 'rgba(150,80,30,0.75)');
        ctx.fillStyle = dropShade;
        ctx.beginPath();
        ctx.arc(cx, cy, Rd, 0, 2 * Math.PI);
        ctx.fill();

        // Thin rim highlight
        ctx.restore(); // reset clip & blur

        ctx.save();
        ctx.globalAlpha = dropAlpha * 0.8;
        ctx.strokeStyle = 'rgba(255,226,180,0.7)';
        ctx.lineWidth = Math.max(1, 0.04 * Rd);
        ctx.beginPath();
        ctx.arc(cx, cy, Rd - ctx.lineWidth / 2, 0.95 * Math.PI, 1.6 * Math.PI);
        ctx.stroke();
        ctx.restore();
      }

      // 3. The Stream (Spiral band)
      const streamAlpha = 1 - smooth(seg(t, 1.24, 1.5));
      if (streamAlpha > 0.01) {
        const PHI0 = -Math.PI / 2 - 0.7;
        let U0 = -1.2;
        if (t >= 0.42 && t <= 0.52) {
          U0 = lerp(-1.2, 0, (t - 0.42) / 0.1);
        } else if (t > 0.52) {
          U0 = 0;
        }

        const UEND = 3.05 * Math.PI + 0.4;
        let headU = U0;
        if (t >= 0.52) {
          headU = UEND * Math.pow(seg(t, 0.52, 1.18), 1.1);
        }

        const tailU = lerp(U0, 1.1 * Math.PI + 0.4, smooth(seg(t, 0.95, 1.35)));

        if (headU > tailU) {
          const spR = (u: number) => Rd * (1.45 + 3.4 * Math.exp(-u / 1.5)) * S;
          const thick = 1 + 0.55 * seg(t, 1.0, 1.2);
          const spW = (u: number) => {
            let w = Rd * (0.16 + 0.4 * smooth((u - 0.8 * Math.PI - 0.4) / (1.6 * Math.PI))) * thick * Math.pow(S, 0.55);
            if (t > 0.95) {
              const tailTaper = smooth((u - tailU) / 0.5);
              w *= Math.max(0.35, tailTaper);
            }
            const headTaper = 0.75 + 0.25 * smooth((headU - u) / 0.25);
            w *= Math.max(0.35, headTaper);
            return w;
          };

          // Generate samples along the spiral
          const step = 0.03;
          const sampleCount = Math.max(10, Math.ceil((headU - tailU) / step));
          const pathPoints: { x: number; y: number; nx: number; ny: number; w: number; angle: number }[] = [];

          for (let i = 0; i <= sampleCount; i++) {
            const u = tailU + (headU - tailU) * (i / sampleCount);
            const phi = PHI0 - u;
            const r = spR(u);
            const px = cx + Math.cos(phi) * r;
            const py = cy + Math.sin(phi) * r;
            const w = spW(u);
            pathPoints.push({ x: px, y: py, nx: 0, ny: 0, w, angle: phi });
          }

          // Compute normals
          for (let i = 0; i < pathPoints.length; i++) {
            let dx = 0;
            let dy = 0;
            if (i === 0 && pathPoints.length > 1) {
              dx = pathPoints[1].x - pathPoints[0].x;
              dy = pathPoints[1].y - pathPoints[0].y;
            } else if (i === pathPoints.length - 1) {
              dx = pathPoints[i].x - pathPoints[i - 1].x;
              dy = pathPoints[i].y - pathPoints[i - 1].y;
            } else {
              dx = pathPoints[i + 1].x - pathPoints[i - 1].x;
              dy = pathPoints[i + 1].y - pathPoints[i - 1].y;
            }
            const len = Math.hypot(dx, dy) || 1;
            pathPoints[i].nx = -dy / len;
            pathPoints[i].ny = dx / len;
          }

          // 4 Filled offset bands along path
          const bands = [
            { scale: 1.0, shift: 0, color: '#8A4F22', shadow: true },
            { scale: 0.86, shift: -0.03, color: '#C98340', shadow: false },
            { scale: 0.5, shift: -0.1, color: '#E3A764', shadow: false },
            { scale: 0.14, shift: -0.24, color: 'rgba(255,236,206,0.92)', shadow: false },
          ];

          ctx.save();
          ctx.globalAlpha = streamAlpha;

          const maxStreamW = pathPoints.reduce((m, p) => (p.w > m ? p.w : m), 0);

          bands.forEach((b) => {
            ctx.beginPath();
            if (b.shadow) {
              ctx.shadowColor = 'rgba(0,0,0,0.35)';
              ctx.shadowBlur = 0.35 * maxStreamW;
            } else {
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
            }

            // Left edge
            for (let i = 0; i < pathPoints.length; i++) {
              const p = pathPoints[i];
              const off = (p.w / 2) * b.scale + b.shift * p.w;
              const x = p.x + p.nx * off;
              const y = p.y + p.ny * off;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            // Right edge backwards
            for (let i = pathPoints.length - 1; i >= 0; i--) {
              const p = pathPoints[i];
              const off = (-p.w / 2) * b.scale + b.shift * p.w;
              const x = p.x + p.nx * off;
              const y = p.y + p.ny * off;
              ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fillStyle = b.color;
            ctx.fill();
          });

          // Head rounded blob cap
          if (pathPoints.length > 0) {
            const headP = pathPoints[pathPoints.length - 1];
            drawBlob(headP.x, headP.y, 0.55 * headP.w, headP.angle + Math.PI / 2);
          }

          ctx.restore();
        }
      }

      // 4. Bursting Ring (from 1.12s)
      if (t >= 1.12) {
        const ringAlpha = seg(t, 1.12, 1.16) * (1 - smooth(seg(t, 1.8, 2.05)));
        if (ringAlpha > 0.01) {
          ctx.save();
          ctx.globalAlpha = ringAlpha;

          const ringPoints: { x: number; y: number; nx: number; ny: number; w: number }[] = [];
          const count = 140;

          for (let i = 0; i < count; i++) {
            const phi = (i / count) * 2 * Math.PI;
            const modR = R * (1 + 0.05 * Math.sin(3 * phi + 5 * t) + 0.025 * Math.sin(5 * phi - 3.2 * t));
            const px = cx + Math.cos(phi) * modR;
            const py = cy + Math.sin(phi) * modR;
            const w = Math.max(0.5 * Rd, ringW) * (1 + 0.22 * Math.sin(2 * phi + 1.3 + 2 * t));
            const nx = Math.cos(phi);
            const ny = Math.sin(phi);
            ringPoints.push({ x: px, y: py, nx, ny, w });
          }

          const ringBands = [
            { scale: 1.0, shift: 0, color: '#8A4F22', shadow: true },
            { scale: 0.86, shift: -0.03, color: '#C98340', shadow: false },
            { scale: 0.5, shift: -0.1, color: '#E3A764', shadow: false },
            { scale: 0.14, shift: -0.24, color: 'rgba(255,236,206,0.92)', shadow: false },
          ];

          const maxRingW = ringPoints.reduce((m, p) => (p.w > m ? p.w : m), 0);

          ringBands.forEach((b) => {
            ctx.beginPath();
            if (b.shadow) {
              ctx.shadowColor = 'rgba(0,0,0,0.35)';
              ctx.shadowBlur = 0.35 * maxRingW;
            } else {
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
            }

            // Outer loop
            for (let i = 0; i <= count; i++) {
              const p = ringPoints[i % count];
              const off = (p.w / 2) * b.scale + b.shift * p.w;
              const x = p.x + p.nx * off;
              const y = p.y + p.ny * off;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            // Inner loop backwards
            for (let i = count; i >= 0; i--) {
              const p = ringPoints[i % count];
              const off = (-p.w / 2) * b.scale + b.shift * p.w;
              const x = p.x + p.nx * off;
              const y = p.y + p.ny * off;
              ctx.lineTo(x, y);
            }
            ctx.fillStyle = b.color;
            ctx.fill('evenodd');
          });

          ctx.restore();
        }
      }

      // 5. Tail Drops (12 drops)
      if (t >= 0.95 && t <= 1.5) {
        const k = seg(t, 0.95, 1.5);
        ctx.save();
        tailDrops.forEach((td) => {
          const PHI0 = -Math.PI / 2 - 0.7;
          const ang = PHI0 - td.u + 0.3 * td.j;
          const spR_val = Rd * (1.45 + 3.4 * Math.exp(-td.u / 1.5)) * S;
          const rad = spR_val + Rd * td.v * 2.5 * k;
          const fallY = 1.6 * Rd * k * k;
          const px = cx + Math.cos(ang) * rad;
          const py = cy + Math.sin(ang) * rad + fallY;
          const sz = Rd * td.s * (1 - 0.6 * k);
          drawBlob(px, py, sz, ang);
        });
        ctx.restore();
      }

      // 6. Ring Drops (34 drops)
      if (t >= 1.2) {
        ctx.save();
        ringDrops.forEach((rd) => {
          const k = Math.min(Math.max((t - 1.2 - 0.5 * rd.d) / 0.7, 0), 1);
          if (k > 0) {
            const startR = R + ringW / 2;
            const curR = startR + diag * rd.v * k * 0.6;
            const px = cx + Math.cos(rd.a) * curR;
            const py = cy + Math.sin(rd.a) * curR;
            const sz = Rd * rd.s * (1 - 0.5 * k) * Math.pow(S, 0.3);
            drawBlob(px, py, sz, rd.a);
          }
        });
        ctx.restore();
      }

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      document.documentElement.style.overflow = '';
    };
  }, [onHandoff, onComplete]);

  return (
    <canvas
      id="splash"
      ref={canvasRef}
      className="fixed inset-0 z-[100] pointer-events-none bg-[#1C130E]"
    />
  );
};
