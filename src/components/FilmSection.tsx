import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface FilmSectionProps {
  introActive: boolean;
  onReelTimeUpdate: (t: number, q: number) => void;
  onExploreStore: () => void;
}

const FILM_KNOTS: [number, number][] = [
  [3.94, 0.84],
  [4.50, 1.10],
  [5.30, 2.10],
  [5.60, 2.55],
  [5.80, 2.95],
  [6.05, 3.25],
  [6.94, 5.16],
];

const SPOKE_SPECS = [
  { text: 'كريمة ذهبية فاخرة', a: 17.7, rf: 113, rn: 226, dn: -400, w: 42 },
  { text: 'بن أحادي المصدر', a: 4.0, rf: 239, rn: 370, dn: -350, w: 36 },
  { text: 'معالجة طبيعية', a: -170.4, rf: 198, rn: 351, dn: -380, w: 40 },
  { text: 'تحميص طازج ٤٨س', a: -27.0, rf: 171, rn: 346, dn: -360, w: 40 },
  { text: '', a: 154, rf: 199, rn: 370, dn: -250, w: 9 },
  { text: '', a: -10, rf: 60, rn: 120, dn: -250, w: 8 },
  { text: '', a: 75, rf: 70, rn: 150, dn: -250, w: 7 },
];

const seg = (t: number, a: number, b: number) => Math.min(Math.max((t - a) / (b - a), 0), 1);
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const eout = (x: number) => 1 - Math.pow(1 - x, 3);

function getFilmSeconds(t: number): number {
  if (t <= FILM_KNOTS[0][0]) return FILM_KNOTS[0][1];
  if (t >= FILM_KNOTS[FILM_KNOTS.length - 1][0]) return FILM_KNOTS[FILM_KNOTS.length - 1][1];
  for (let i = 0; i < FILM_KNOTS.length - 1; i++) {
    const [t0, s0] = FILM_KNOTS[i];
    const [t1, s1] = FILM_KNOTS[i + 1];
    if (t >= t0 && t <= t1) {
      return lerp(s0, s1, (t - t0) / (t1 - t0));
    }
  }
  return 0.84;
}

// Reusable math vectors outside animation loop to avoid GC
const _A = new THREE.Vector3();
const _B = new THREE.Vector3();
const _D = new THREE.Vector3();
const _Mid = new THREE.Vector3();
const _N = new THREE.Vector3();
const _Wv = new THREE.Vector3();
const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _pTop = new THREE.Vector3();
const _pBot = new THREE.Vector3();
const _origin = new THREE.Vector3(0, 0, 0);

export const FilmSection: React.FC<FilmSectionProps> = ({
  introActive,
  onReelTimeUpdate,
  onExploreStore,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ribCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);
  const cremaRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLDivElement | null>(null);

  const introActiveRef = useRef(introActive);
  introActiveRef.current = introActive;

  const onReelTimeUpdateRef = useRef(onReelTimeUpdate);
  onReelTimeUpdateRef.current = onReelTimeUpdate;

  // Shared refs between film loop and 3D spoke tags loop
  const reelTimeRef = useRef(3.94);
  const trRef = useRef(3.94);
  const vortexShiftRef = useRef(0);

  // Entrance WAAPI animations once introActive becomes true
  const entrancePlayedRef = useRef(false);
  useEffect(() => {
    if (!introActive || entrancePlayedRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    entrancePlayedRef.current = true;

    const headlineEl = headlineRef.current;
    if (headlineEl) {
      const items = headlineEl.querySelectorAll<HTMLElement>('[data-enter]');
      items.forEach((el, idx) => {
        el.animate(
          [
            { opacity: 0, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 1000,
            delay: 220 + idx * 120,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'backwards',
          }
        );
      });
    }
  }, [introActive]);

  // Set up WebGL chroma key film renderer (ONCE)
  useEffect(() => {
    const glCanvas = webglCanvasRef.current;
    const streamCanvas = streamCanvasRef.current;
    if (!glCanvas || !streamCanvas) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const gl = glCanvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
      antialias: false,
    });
    if (!gl) return;

    const streamCtx = streamCanvas.getContext('2d');

    const vsSource = `
      attribute vec2 pos;
      attribute vec2 uv;
      uniform vec2 uvScale;
      uniform vec2 uvOffset;
      varying vec2 v;
      void main() {
        v = uv * uvScale + uvOffset;
        gl_Position = vec4(pos, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision mediump float;
      varying vec2 v;
      uniform sampler2D tex;
      void main() {
        vec3 c = texture2D(tex, v).rgb;
        float m = max(c.r, c.b);
        float a = 1.0 - smoothstep(0.06, 0.32, c.g - m);
        c.g = min(c.g, min(m * 0.96, (c.r + c.b) * 0.5 + 0.05));
        gl_FragColor = vec4(c * a, a);
      }
    `;

    const createShader = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const vs = createShader(gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const uvScaleLoc = gl.getUniformLocation(program, 'uvScale');
    const uvOffsetLoc = gl.getUniformLocation(program, 'uvOffset');

    const quadVertices = new Float32Array([
      -1, -1, 0, 1,
       1, -1, 1, 1,
      -1,  1, 0, 0,
       1,  1, 1, 0,
    ]);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'pos');
    const uvLoc = gl.getAttribLocation(program, 'uv');
    gl.enableVertexAttribArray(posLoc);
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.BLEND);

    // Load start still
    const stillImg = new Image();
    stillImg.crossOrigin = 'anonymous';
    stillImg.src =
      'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261219_061538_39776c38-ded0-41e8-b47f-e588d8ae75c7.png&w=1920&q=85';

    // Frame cache (LRU up to 14 bitmaps, plus video blob capture)
    const blobCache = new Map<number, Blob>();
    const bitmapLRU = new Map<number, ImageBitmap>();
    let loadingBitmapIdx = new Set<number>();

    const getLRU = (idx: number): ImageBitmap | null => {
      if (bitmapLRU.has(idx)) {
        const bmp = bitmapLRU.get(idx)!;
        bitmapLRU.delete(idx);
        bitmapLRU.set(idx, bmp);
        return bmp;
      }
      if (blobCache.has(idx) && !loadingBitmapIdx.has(idx)) {
        loadingBitmapIdx.add(idx);
        createImageBitmap(blobCache.get(idx)!)
          .then((bmp) => {
            loadingBitmapIdx.delete(idx);
            bitmapLRU.set(idx, bmp);
            if (bitmapLRU.size > 14) {
              const oldestKey = bitmapLRU.keys().next().value;
              if (oldestKey !== undefined) {
                bitmapLRU.get(oldestKey)?.close();
                bitmapLRU.delete(oldestKey);
              }
            }
          })
          .catch(() => loadingBitmapIdx.delete(idx));
      }
      return null;
    };

    const getNearestBitmap = (wanted: number): ImageBitmap | null => {
      const exact = getLRU(wanted);
      if (exact) return exact;
      let bestKey: number | null = null;
      let bestDist = Infinity;
      bitmapLRU.forEach((_, k) => {
        const dist = Math.abs(k - wanted);
        if (dist < bestDist) {
          bestDist = dist;
          bestKey = k;
        }
      });
      // Kick off nearest blob decode and warm neighbors for smooth scrubbing
      let nearestBlob: number | null = null;
      let nearestBlobDist = Infinity;
      blobCache.forEach((_, k) => {
        const dist = Math.abs(k - wanted);
        if (dist < nearestBlobDist) {
          nearestBlobDist = dist;
          nearestBlob = k;
        }
      });
      if (nearestBlob !== null) {
        getLRU(nearestBlob);
        if (blobCache.has(nearestBlob + 1)) getLRU(nearestBlob + 1);
        if (blobCache.has(nearestBlob - 1)) getLRU(nearestBlob - 1);
      }
      if (bestKey !== null) return bitmapLRU.get(bestKey) || null;
      return null;
    };

    let video: HTMLVideoElement | null = null;
    const captureCanvas = document.createElement('canvas');
    const captureCtx = captureCanvas.getContext('2d');
    let capturing = false;
    let backfilling = false;
    let captureFailed = false;
    let isDisposed = false;
    const introReadyFrame = Math.round(0.84 * 25);

    const grabVideoFrame = (mediaTime: number, explicitIdx?: number): Promise<boolean> => {
      return new Promise((resolve) => {
        if (!video || !captureCtx || video.videoWidth === 0 || isDisposed) {
          resolve(false);
          return;
        }
        const idx = explicitIdx !== undefined ? explicitIdx : Math.floor(mediaTime * 25);
        if (blobCache.has(idx)) {
          resolve(true);
          return;
        }
        const scale = Math.min(1, 1600 / video.videoWidth);
        const tw = Math.round(video.videoWidth * scale);
        const th = Math.round(video.videoHeight * scale);
        if (captureCanvas.width !== tw || captureCanvas.height !== th) {
          captureCanvas.width = tw;
          captureCanvas.height = th;
        }
        try {
          captureCtx.drawImage(video, 0, 0, tw, th);
          captureCanvas.toBlob(
            (blob) => {
              if (blob && !isDisposed && !blobCache.has(idx)) {
                blobCache.set(idx, blob);
                if (bitmapLRU.size < 6 || idx === 0 || idx === introReadyFrame) {
                  getLRU(idx);
                }
                resolve(true);
              } else {
                resolve(false);
              }
            },
            'image/jpeg',
            0.9
          );
        } catch {
          captureFailed = true;
          resolve(false);
        }
      });
    };

    const seekFrameOnce = (idx: number): Promise<void> => {
      return new Promise((resolve) => {
        if (!video || isDisposed || blobCache.has(idx)) {
          resolve();
          return;
        }
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5.2;
        const targetTime = Math.min(Math.max(0, (idx + 0.35) / 25), Math.max(0, duration - 0.02));
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          video?.removeEventListener('seeked', onSeeked);
          resolve();
        };
        const onSeeked = () => {
          grabVideoFrame(targetTime, idx).finally(finish);
        };
        const timer = window.setTimeout(finish, 1500);
        video.addEventListener('seeked', onSeeked, { once: true });
        try {
          video.currentTime = targetTime;
        } catch {
          finish();
        }
      });
    };

    const backfillMissingFrames = async () => {
      if (!video || backfilling || captureFailed || isDisposed) return;
      backfilling = true;
      try {
        video.pause();
      } catch {
        // ignore
      }
      const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 5.2;
      const totalFrames = Math.max(1, Math.round(duration * 25));

      // First ensure key intro frames (0..22) exist immediately
      for (let i = 0; i <= Math.min(introReadyFrame + 1, totalFrames - 1); i++) {
        if (isDisposed || captureFailed) return;
        if (!blobCache.has(i)) {
          await seekFrameOnce(i);
        }
      }
      // Then backfill every remaining missed frame
      for (let i = 0; i < totalFrames; i++) {
        if (isDisposed || captureFailed) return;
        if (!blobCache.has(i)) {
          await seekFrameOnce(i);
        }
      }
    };

    if (!prefersReduced) {
      video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.playsInline = true;
      video.muted = true;
      video.preload = 'auto';
      video.style.position = 'fixed';
      video.style.width = '2px';
      video.style.height = '2px';
      video.style.opacity = '0';
      video.style.pointerEvents = 'none';
      video.style.left = '-10px';
      video.style.top = '-10px';
      video.src =
        'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261219_061652_a83848ad-f985-4d9f-a404-dc7ef760ee03.mp4';
      document.body.appendChild(video);

      const startPlaybackCapture = () => {
        if (!video || capturing || isDisposed) return;
        capturing = true;
        // Grab frame 0 right away if available
        if (video.readyState >= 2) {
          void grabVideoFrame(0, 0);
        }
        const vAny = video as HTMLVideoElement & {
          requestVideoFrameCallback?: (
            cb: (now: number, meta: { mediaTime: number }) => void
          ) => number;
        };
        if (typeof vAny.requestVideoFrameCallback === 'function') {
          const onFrame = (_now: number, meta: { mediaTime: number }) => {
            if (isDisposed || backfilling) return;
            void grabVideoFrame(meta.mediaTime);
            if (video && !video.ended && !video.paused) {
              vAny.requestVideoFrameCallback?.(onFrame);
            }
          };
          vAny.requestVideoFrameCallback(onFrame);
          video.addEventListener('ended', () => {
            void backfillMissingFrames();
          }, { once: true });
          video.play().catch(() => {
            // Autoplay blocked -> immediately fall back to seek backfill
            void backfillMissingFrames();
          });
        } else {
          // No requestVideoFrameCallback support -> backfill directly via seeking
          void backfillMissingFrames();
        }
      };

      video.addEventListener('loadeddata', startPlaybackCapture, { once: true });
    }

    let introWaitStartTime = 0;
    let introStartTime = 0;
    let introCompleted = false;
    let lastNotifiedReel = -1;
    let lastNotifiedQ = -1;
    let animId = 0;
    let mediaW = 1920;
    let mediaH = 1080;
    let lastUploadedSource: ImageBitmap | HTMLImageElement | HTMLVideoElement | null = null;

    const renderFrame = (now: number) => {
      if (isDisposed) return;
      const container = containerRef.current;
      if (!container) {
        animId = requestAnimationFrame(renderFrame);
        return;
      }

      const W = window.innerWidth;
      const H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Resize canvases only when needed
      const targetW = Math.round(W * dpr);
      const targetH = Math.round(H * dpr);
      if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
        glCanvas.width = targetW;
        glCanvas.height = targetH;
        gl.viewport(0, 0, targetW, targetH);
      }

      const navEl = document.getElementById('main-nav');
      const navH = navEl ? navEl.offsetHeight + 6 : 96;
      const targetNavH = Math.round(navH * dpr);
      if (streamCanvas.width !== targetW || streamCanvas.height !== targetNavH) {
        streamCanvas.width = targetW;
        streamCanvas.height = targetNavH;
        streamCanvas.style.height = `${navH}px`;
      }

      // Scroll math
      const rect = container.getBoundingClientRect();
      const sc = -rect.top;
      const vh = window.innerHeight || 1;
      const p = Math.min(Math.max(sc / (3 * vh), 0), 1);
      const q = Math.min(Math.max((sc - 3 * vh) / vh, 0), 1);

      const currentReelTime = 3.94 + 3.0 * p;
      const tr = q < 0.3 ? 6.94 + (1.36 * q) / 0.3 : 8.30 + (0.70 * (q - 0.3)) / 0.7;
      let ft = getFilmSeconds(currentReelTime);

      // Intro playback (0 -> 0.84s) right after splash handoff:
      // Wait until frame round(0.84 * 25) is cached (max 4s), showing the keyed still cup before that.
      if (!prefersReduced && introActiveRef.current && sc <= 20 && !introCompleted) {
        if (!introWaitStartTime) introWaitStartTime = now;
        const waitElapsed = (now - introWaitStartTime) / 1000;
        const readyToPlay = blobCache.has(introReadyFrame) || waitElapsed >= 4.0;
        if (readyToPlay) {
          if (!introStartTime) introStartTime = now;
          const elapsed = (now - introStartTime) / 1000;
          if (elapsed < 0.84) {
            ft = elapsed;
          } else {
            introCompleted = true;
            ft = 0.84;
          }
        } else {
          ft = 0;
        }
      }

      reelTimeRef.current = currentReelTime;
      trRef.current = q > 0 ? tr : currentReelTime;

      // Notify parent only when changed meaningfully to avoid 60fps React re-renders
      if (
        Math.abs(currentReelTime - lastNotifiedReel) > 0.008 ||
        Math.abs(q - lastNotifiedQ) > 0.004
      ) {
        lastNotifiedReel = currentReelTime;
        lastNotifiedQ = q;
        onReelTimeUpdateRef.current(currentReelTime, q);
      }

      // Update DOM text layers directly for 60fps smoothness
      const headlineOpacity = 1 - smooth(seg(currentReelTime, 4.55, 4.90));
      if (headlineRef.current) {
        headlineRef.current.style.opacity = `${headlineOpacity}`;
        headlineRef.current.style.pointerEvents = headlineOpacity > 0.15 ? 'auto' : 'none';
      }

      const cremaOpacity =
        smooth(seg(currentReelTime, 4.57, 4.90)) * (1 - smooth(seg(currentReelTime, 5.80, 6.00)));
      const cremaScale = 1 + 0.07 * seg(currentReelTime, 4.57, 5.38);
      if (cremaRef.current) {
        cremaRef.current.style.opacity = `${cremaOpacity}`;
        cremaRef.current.style.transform = `scale(${cremaScale})`;
      }

      if (scrollHintRef.current) {
        const hintOp = 1 - smooth(seg(currentReelTime, 4.02, 4.35));
        scrollHintRef.current.style.opacity = `${hintOp}`;
      }

      // Dive zoom/grade transform on film canvas
      const dv = smooth(seg(tr, 6.94, 8.30));
      glCanvas.style.transform = dv > 0.001 ? `scale(${1 + 0.22 * dv})` : 'none';
      glCanvas.style.filter =
        dv > 0.001 ? `brightness(${1 - 0.38 * dv}) saturate(${1 + 0.25 * dv})` : 'none';

      // Skip texture work if far below section 1
      const isVisibleOnScreen = rect.bottom > -100 && rect.top < vh + 100;
      if (isVisibleOnScreen) {
        const wantedFrame = Math.round(ft * 25);
        let sourceToDraw: ImageBitmap | HTMLImageElement | HTMLVideoElement | null = null;

        if (!prefersReduced) {
          const cachedBmp = getNearestBitmap(wantedFrame);
          if (cachedBmp) {
            sourceToDraw = cachedBmp;
            mediaW = cachedBmp.width;
            mediaH = cachedBmp.height;
          } else if (captureFailed && video && video.readyState >= 2) {
            if (!video.seeking && Math.abs(video.currentTime - ft) > 0.1) {
              try {
                video.currentTime = ft;
              } catch {
                // ignore
              }
            }
            sourceToDraw = video;
            mediaW = video.videoWidth || 1920;
            mediaH = video.videoHeight || 1080;
          }
        }

        if (!sourceToDraw && stillImg.complete && stillImg.naturalWidth > 0) {
          sourceToDraw = stillImg;
          mediaW = stillImg.naturalWidth;
          mediaH = stillImg.naturalHeight;
        }

        if (sourceToDraw) {
          // Exact COVER crop math
          const stageAspect = W / H;
          const mediaAspect = mediaW / mediaH;
          let uvScaleX = 1;
          let uvScaleY = 1;

          if (stageAspect > mediaAspect) {
            uvScaleY = mediaAspect / stageAspect;
          } else {
            uvScaleX = stageAspect / mediaAspect;
          }

          const isPortrait = W < H * 0.9;
          let focusX = 0.5;
          let focusY = 0.5;
          if (isPortrait) {
            // Slide from cup (0.345) to vortex (0.5) over ft 1.1 -> 2.1
            focusX = lerp(0.345, 0.5, smooth(seg(ft, 1.1, 2.1)));
            focusY = 0.62;
          }

          const uvOffX = Math.min(Math.max(focusX - uvScaleX / 2, 0), Math.max(0, 1 - uvScaleX));
          const uvOffY = Math.min(Math.max(focusY - uvScaleY / 2, 0), Math.max(0, 1 - uvScaleY));

          // Vortex shift for 3D spokes alignment on portrait
          const actualCenterX = uvOffX + uvScaleX / 2;
          vortexShiftRef.current = (0.5 - actualCenterX) / uvScaleX;

          gl.uniform2f(uvScaleLoc, uvScaleX, uvScaleY);
          gl.uniform2f(uvOffsetLoc, uvOffX, uvOffY);

          // Upload texture only when source changes (or live video fallback)
          const shouldUpload =
            sourceToDraw !== lastUploadedSource ||
            sourceToDraw instanceof HTMLVideoElement;

          if (shouldUpload) {
            try {
              gl.bindTexture(gl.TEXTURE_2D, texture);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceToDraw);
              lastUploadedSource = sourceToDraw;
            } catch {
              // ignore tainted or unready frame
            }
          }

          // Stream alpha above nav (fade out before crema reaches top edge)
          const streamA = prefersReduced || q > 0 ? 0 : 1 - smooth(seg(ft, 1.60, 1.85));

          // PASS 1: transparent draw -> copy top band to #streamCanvas
          if (streamCtx) {
            streamCtx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
            if (streamA > 0.01) {
              gl.clearColor(0, 0, 0, 0);
              gl.clear(gl.COLOR_BUFFER_BIT);
              gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
              streamCtx.save();
              streamCtx.globalAlpha = streamA;
              streamCtx.drawImage(
                glCanvas,
                0,
                0,
                glCanvas.width,
                streamCanvas.height,
                0,
                0,
                streamCanvas.width,
                streamCanvas.height
              );
              streamCtx.restore();
            }
          }

          // PASS 2: linen background draw (#F2ECE4)
          gl.clearColor(0.949, 0.925, 0.894, 1.0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      } else if (streamCtx) {
        streamCtx.clearRect(0, 0, streamCanvas.width, streamCanvas.height);
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      bitmapLRU.forEach((bmp) => bmp.close());
      bitmapLRU.clear();
      blobCache.clear();
      if (video && video.parentNode) {
        video.pause();
        video.src = '';
        video.parentNode.removeChild(video);
      }
      gl.deleteTexture(texture);
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, []);

  // Set up Three.js 3D Spokes Tags Canvas (#ribCanvas) — INITIALIZED ONCE
  useEffect(() => {
    const canvas = ribCanvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 1, 20000);
    camera.position.set(0, 0, 0);
    camera.lookAt(0, 0, -1);

    const scene = new THREE.Scene();
    const meshes: {
      mesh: THREE.Mesh;
      spec: (typeof SPOKE_SPECS)[0];
      geom: THREE.BufferGeometry;
      tex: THREE.CanvasTexture;
    }[] = [];

    let isDisposed = false;

    const buildMeshes = () => {
      if (isDisposed) return;
      SPOKE_SPECS.forEach((spec) => {
        const len = Math.hypot(spec.rn - spec.rf, spec.dn);
        const texW = 2048;
        const texH = Math.max(24, Math.round((texW * spec.w) / len));

        const texCanvas = document.createElement('canvas');
        texCanvas.width = texW;
        texCanvas.height = texH;
        const ctx = texCanvas.getContext('2d');

        if (ctx) {
          const grad = ctx.createLinearGradient(0, 0, texW, 0);
          grad.addColorStop(0, 'rgba(62,43,31,0)');
          grad.addColorStop(0.05, 'rgba(62,43,31,0.95)');
          grad.addColorStop(0.95, 'rgba(58,40,29,0.95)');
          grad.addColorStop(1, 'rgba(58,40,29,0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, texW, texH);

          // Subtle top sheen
          ctx.fillStyle = 'rgba(255,240,220,0.12)';
          ctx.fillRect(0, 0, texW, Math.max(2, 0.05 * texH));

          if (spec.text) {
            ctx.save();
            ctx.direction = 'rtl';
            ctx.fillStyle = '#F5E8D5';
            const fontSize = Math.round(0.68 * texH);
            ctx.font = `700 ${fontSize}px "Cairo", "Aref Ruqaa", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const measured = ctx.measureText(spec.text).width;
            const maxW = texW * 0.86;
            ctx.translate(texW / 2, texH * 0.52);
            if (measured > maxW) {
              ctx.scale(maxW / measured, 1);
            }
            ctx.fillText(spec.text, 0, 0);
            ctx.restore();
          }
        }

        const texture = new THREE.CanvasTexture(texCanvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;

        const geom = new THREE.BufferGeometry();
        geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
        geom.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 1, 1, 0]), 2));
        geom.setIndex(new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 1, 3, 2]), 1));

        const mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        });

        const mesh = new THREE.Mesh(geom, mat);
        mesh.frustumCulled = false;
        scene.add(mesh);
        meshes.push({ mesh, spec, geom, tex: texture });
      });
    };

    document.fonts
      .load('700 40px "Cairo"')
      .then(buildMeshes)
      .catch(buildMeshes);

    let lastW = 0;
    let lastH = 0;
    let animId = 0;

    const renderRibbons = () => {
      if (isDisposed) return;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const isPortrait = W < 0.9 * H;
      const ribSq = isPortrait ? 0.62 : 1.0;

      if (W !== lastW || H !== lastH) {
        lastW = W;
        lastH = H;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.fov = isPortrait ? 50 : 34;
        camera.updateProjectionMatrix();
      }

      const t = trRef.current;
      const isVisible = t > 6.30 && t < 7.30;
      const op = smooth(seg(t, 6.30, 6.42)) * (1 - smooth(seg(t, 6.94, 7.25)));

      canvas.style.opacity = isVisible ? `${op}` : '0';

      if (isVisible && meshes.length > 0) {
        camera.setViewOffset(W, H, -vortexShiftRef.current * W, 0, W, H);

        let Z = 2600;
        if (t <= 6.62) {
          Z = lerp(2600, 1150, eout(seg(t, 6.32, 6.62)));
        } else if (t <= 6.94) {
          Z = lerp(1150, 700, seg(t, 6.62, 6.94));
        } else {
          Z = lerp(700, 380, seg(t, 6.94, 7.30));
        }

        const spin = (t - 6.6) * 0.35;

        meshes.forEach(({ geom, spec, tex }) => {
          const alpha = (spec.a * Math.PI) / 180 + spin;

          _A.set(Math.cos(alpha) * ribSq * spec.rf, Math.sin(alpha) * spec.rf, -Z);
          _B.set(Math.cos(alpha) * ribSq * spec.rn, Math.sin(alpha) * spec.rn, -(Z + spec.dn));

          _D.subVectors(_B, _A).normalize();
          _Mid.addVectors(_A, _B).multiplyScalar(0.5);
          _N.subVectors(_origin, _Mid).normalize();
          _Wv.crossVectors(_D, _N).normalize().multiplyScalar(spec.w / 2);

          _v0.addVectors(_A, _Wv);
          _v1.subVectors(_A, _Wv);
          _v2.addVectors(_B, _Wv);
          _v3.subVectors(_B, _Wv);

          // Reading direction check (keep text upright and readable left-to-right / right-to-left)
          _pA.copy(_A).project(camera);
          _pB.copy(_B).project(camera);
          _pTop.copy(_v0).project(camera);
          _pBot.copy(_v1).project(camera);

          const flipU = _pB.x < _pA.x;
          const flipV = _pTop.y < _pBot.y;

          tex.repeat.set(flipU ? -1 : 1, flipV ? -1 : 1);
          tex.offset.set(flipU ? 1 : 0, flipV ? 1 : 0);

          const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
          posAttr.setXYZ(0, _v0.x, _v0.y, _v0.z);
          posAttr.setXYZ(1, _v1.x, _v1.y, _v1.z);
          posAttr.setXYZ(2, _v2.x, _v2.y, _v2.z);
          posAttr.setXYZ(3, _v3.x, _v3.y, _v3.z);
          posAttr.needsUpdate = true;
        });

        renderer.render(scene, camera);
      }

      animId = requestAnimationFrame(renderRibbons);
    };

    animId = requestAnimationFrame(renderRibbons);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      meshes.forEach((m) => {
        m.geom.dispose();
        m.tex.dispose();
        (m.mesh.material as THREE.Material).dispose();
      });
      renderer.dispose();
    };
  }, []);

  return (
    <section ref={containerRef} className="relative h-[500vh] w-full film select-none">
      {/* Fixed Stream Layer above Nav */}
      <canvas
        id="streamCanvas"
        ref={streamCanvasRef}
        className="fixed left-0 top-0 z-[21] w-full pointer-events-none"
      />

      {/* Sticky Stage (100vh) */}
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#F2ECE4] film-stage">
        {/* WebGL Chroma-Keyed Film Canvas */}
        <canvas
          ref={webglCanvasRef}
          className="absolute inset-0 w-full h-full z-0"
        />

        {/* Outline Word "CREMA" */}
        <div
          ref={cremaRef}
          style={{
            opacity: 0,
            transformOrigin: '30% 50%',
            WebkitTextStroke: 'calc(1.3 * var(--u)) rgba(139,94,60,0.72)',
          }}
          className="absolute left-[3.1%] top-[36.7%] max-md:left-[4%] max-md:top-[24%] pointer-events-none z-[1] select-none text-transparent font-manrope font-medium text-[calc(236*var(--u))] max-md:text-[calc(250*var(--u))] leading-[0.75] tracking-tight uppercase"
        >
          CREMA
        </div>

        {/* Hero Headline (Arabic Ruqaa + Fraunces editorial blend) */}
        <div
          ref={headlineRef}
          dir="rtl"
          className="absolute left-[calc(50%+120*var(--u))] max-xl:left-auto max-xl:right-[5%] top-[calc(50%-185*var(--u))] max-md:left-auto max-md:right-[6%] max-md:top-[max(115px,15vh)] z-[2] flex flex-col items-start text-right max-w-[92vw]"
        >
          <div
            data-enter
            className="inline-flex items-center gap-2 px-3.5 py-1 mb-3 rounded-full bg-[#3B2719]/10 border border-[#8B5E3C]/30 text-[#8B5E3C] text-xs md:text-sm font-bold"
          >
            <span>محمصة أبو عوف الرسمية · منذ ٢٠١٠</span>
          </div>

          <h1
            data-enter
            className="font-ruqaa font-bold text-[calc(86*var(--u))] max-md:text-[clamp(42px,13vw,64px)] leading-[1.08] text-[#3B2719] drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]"
          >
            <span className="block">صَبٌّ</span>
            <span className="block text-[#8B5E3C]">فِي حَلَزُونَات.</span>
          </h1>

          {/* Spec line */}
          <div
            data-enter
            className="mt-[calc(24*var(--u))] text-[#2F2219]/90 font-semibold text-[calc(24*var(--u))] max-md:text-[clamp(13px,3.6vw,17px)] tracking-[0.02em] flex flex-wrap items-center gap-2.5"
          >
            <span>93° مئوية</span>
            <span className="text-[#8B5E3C]">·</span>
            <span>9 بار</span>
            <span className="text-[#8B5E3C]">·</span>
            <span>28 ثانية</span>
          </div>

          <div data-enter className="mt-6 flex flex-wrap items-center gap-3 pointer-events-auto">
            <button
              onClick={onExploreStore}
              className="px-7 py-3 bg-[#8B5E3C] text-[#F2ECE4] text-sm md:text-base font-bold rounded-full shadow-lg hover:bg-[#3B2719] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span>تسوق خلطات أبو عوف</span>
              <span>↓</span>
            </button>
          </div>
        </div>

        {/* Bottom Scroll Cue */}
        <div
          ref={scrollHintRef}
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-[2] pointer-events-none flex flex-col items-center gap-2 text-[#3B2719]/75"
        >
          <span className="text-xs font-bold tracking-wide">مرّر للأسفل لمشاهدة السكب</span>
          <div className="w-5 h-8 rounded-full border-2 border-[#3B2719]/40 flex justify-center pt-1.5">
            <div className="w-1 h-2 rounded-full bg-[#8B5E3C] animate-bounce" />
          </div>
        </div>

        {/* 3D Tags Spokes Canvas */}
        <canvas
          id="ribCanvas"
          ref={ribCanvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none z-[3]"
        />
      </div>
    </section>
  );
};
