import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAROUSEL_PRODUCTS, POUR_STILL_HD_URL } from '../data/coffeeProducts';
import { Product3D } from '../types';
import { ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';

interface CarouselSectionProps {
  diveQ: number;
  reelTime: number;
  onLandingNavChange?: (op: number) => void;
  onAddToCart: (product: Product3D) => void;
  onExploreStore: () => void;
}

const CIRCLE_KNOTS: [number, number][] = [
  [8.30, 0],
  [8.38, 0.09],
  [8.50, 0.12],
  [8.62, 0.20],
  [8.74, 0.32],
  [8.86, 0.45],
  [9.00, 1.0],
];

const seg = (t: number, a: number, b: number) => Math.min(Math.max((t - a) / (b - a), 0), 1);
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const eout = (x: number) => 1 - Math.pow(1 - x, 3);
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function getCircleRadiusRatio(tr: number): number {
  if (tr <= CIRCLE_KNOTS[0][0]) return 0;
  if (tr >= CIRCLE_KNOTS[CIRCLE_KNOTS.length - 1][0]) return 1.0;
  for (let i = 0; i < CIRCLE_KNOTS.length - 1; i++) {
    const [t0, r0] = CIRCLE_KNOTS[i];
    const [t1, r1] = CIRCLE_KNOTS[i + 1];
    if (tr >= t0 && tr <= t1) {
      return lerp(r0, r1, (tr - t0) / (t1 - t0));
    }
  }
  return 1.0;
}

// Reusable colors and vectors outside RAF
const _colorDim = new THREE.Color('#D9CEC1');
const _colorWarm = new THREE.Color('#F2ECE4');
const _colorStage = new THREE.Color();
const _projVec = new THREE.Vector3();

function createBagLabelTexture(prod: Product3D): THREE.CanvasTexture {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 512;
  texCanvas.height = 640;
  const ctx = texCanvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(texCanvas);

  // Subtle parchment backing
  ctx.fillStyle = prod.bagColor;
  ctx.fillRect(0, 0, 512, 640);

  // Subtle cream header panel for legibility
  ctx.fillStyle = 'rgba(255, 250, 243, 0.08)';
  ctx.beginPath();
  ctx.roundRect(24, 24, 464, 592, 22);
  ctx.fill();

  ctx.strokeStyle = prod.inkColor;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Arabic Ruqaa Brand Logo "أبو عوف"
  ctx.fillStyle = prod.inkColor;
  ctx.font = '700 108px "Aref Ruqaa", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('أبو عوف', 256, 130);

  // English Roastery subtitle
  ctx.font = '800 38px "Fraunces", serif';
  ctx.fillText('OAT & EMBER', 256, 225);

  // Delicate divider line
  ctx.strokeStyle = prod.inkColor;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(116, 268);
  ctx.lineTo(396, 268);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Rounded label box in labelColor
  const bx = 46;
  const by = 304;
  const bw = 420;
  const bh = 216;
  ctx.fillStyle = prod.labelColor;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 18);
  ctx.fill();

  // Arabic product name & notes inside box
  ctx.fillStyle = prod.labelInkColor;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.font = '800 40px "Cairo", sans-serif';
  ctx.fillText(prod.arName, bx + bw - 28, by + 56);

  ctx.font = '600 26px "Cairo", sans-serif';
  ctx.fillText(prod.roast, bx + bw - 28, by + 106);

  ctx.font = '900 34px "Cairo", sans-serif';
  ctx.fillText(`${prod.price} ج.م · 250 جم`, bx + bw - 28, by + 166);

  // Stroked seal circle on the left of the box
  ctx.save();
  ctx.strokeStyle = prod.labelInkColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(bx + 68, by + 108, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bx + 68, by + 108, 19, 0.4 * Math.PI, 1.7 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // Origin bottom note
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = prod.inkColor;
  ctx.globalAlpha = 0.85;
  ctx.font = '600 22px "Cairo", sans-serif';
  ctx.fillText(prod.origin, 256, 570);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(texCanvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createShadowTexture(): THREE.CanvasTexture {
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sctx = shadowCanvas.getContext('2d');
  if (sctx) {
    const radGrad = sctx.createRadialGradient(128, 128, 16, 128, 128, 120);
    radGrad.addColorStop(0, 'rgba(35, 22, 14, 0.42)');
    radGrad.addColorStop(0.55, 'rgba(35, 22, 14, 0.16)');
    radGrad.addColorStop(1, 'rgba(35, 22, 14, 0)');
    sctx.fillStyle = radGrad;
    sctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(shadowCanvas);
}

function createCoffeeBagGroup(prod: Product3D, shadowTex: THREE.CanvasTexture): THREE.Group {
  const bagGroup = new THREE.Group();

  // 1. Main gusseted pouch body (tapered towards top heat-seal)
  const bodyGeom = new THREE.BoxGeometry(250, 405, 142, 12, 18, 8);
  const pos = bodyGeom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // Normalized height 0..1
    const hNorm = (y + 202.5) / 405;
    // Slight belly bulge near bottom-middle
    const belly = 1 + 0.14 * Math.sin(hNorm * Math.PI) * (1 - hNorm * 0.4);
    // Taper Z cleanly towards top seal
    const topTaper = hNorm > 0.65 ? 1 - Math.pow((hNorm - 0.65) / 0.35, 1.45) * 0.82 : 1.0;
    // Soften corners horizontally
    const cornerSoft = 1 - 0.06 * Math.pow(Math.abs(x) / 125, 3);

    pos.setX(i, x * (1 + 0.04 * (1 - hNorm)) * (hNorm > 0.72 ? 0.96 : 1));
    pos.setZ(i, z * belly * topTaper * cornerSoft);
  }
  bodyGeom.computeVertexNormals();

  const bagColorObj = new THREE.Color(prod.bagColor).multiplyScalar(1.08);
  const bagMat = new THREE.MeshStandardMaterial({
    color: bagColorObj,
    roughness: 0.72,
    metalness: 0.08,
    transparent: true,
    opacity: 1,
  });

  const bodyMesh = new THREE.Mesh(bodyGeom, bagMat);
  bodyMesh.position.y = 202.5;
  bagGroup.add(bodyMesh);

  // 2. Top heat-sealed crimp ridge
  const sealGeom = new THREE.BoxGeometry(244, 48, 18);
  const sealMat = new THREE.MeshStandardMaterial({
    color: bagColorObj.clone().multiplyScalar(0.86),
    roughness: 0.42,
    metalness: 0.25,
    transparent: true,
    opacity: 1,
  });
  const sealMesh = new THREE.Mesh(sealGeom, sealMat);
  sealMesh.position.y = 428;
  bagGroup.add(sealMesh);

  // 3. Subtle fold trim on seal edge
  const trimGeom = new THREE.BoxGeometry(246, 6, 22);
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(prod.labelColor),
    roughness: 0.35,
    metalness: 0.4,
    transparent: true,
    opacity: 1,
  });
  const trimMesh = new THREE.Mesh(trimGeom, trimMat);
  trimMesh.position.y = 404;
  bagGroup.add(trimMesh);

  // 4. Degassing valve button on upper front
  const valveGeom = new THREE.CylinderGeometry(11, 12, 6, 20);
  const valveMat = new THREE.MeshStandardMaterial({
    color: 0x2a1f18,
    roughness: 0.3,
    metalness: 0.5,
    transparent: true,
    opacity: 1,
  });
  const valveMesh = new THREE.Mesh(valveGeom, valveMat);
  valveMesh.rotation.x = Math.PI / 2;
  valveMesh.position.set(0, 355, 62);
  bagGroup.add(valveMesh);

  // 5. Front crisp Arabic decal label (slightly curved to hug the pouch front)
  const labelGeom = new THREE.PlaneGeometry(196, 245, 8, 8);
  const lPos = labelGeom.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const lx = lPos.getX(i);
    const ly = lPos.getY(i);
    const yWorld = ly + 190;
    const hNorm = Math.min(Math.max(yWorld / 405, 0), 1);
    const belly = 1 + 0.14 * Math.sin(hNorm * Math.PI) * (1 - hNorm * 0.4);
    const topTaper = hNorm > 0.65 ? 1 - Math.pow((hNorm - 0.65) / 0.35, 1.45) * 0.82 : 1.0;
    const cornerSoft = 1 - 0.06 * Math.pow(Math.abs(lx) / 125, 3);
    lPos.setZ(i, 71.5 * belly * topTaper * cornerSoft + 2.5);
  }
  labelGeom.computeVertexNormals();

  const labelTex = createBagLabelTexture(prod);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    roughness: 0.55,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    transparent: true,
    opacity: 1,
  });
  const labelMesh = new THREE.Mesh(labelGeom, labelMat);
  labelMesh.position.set(0, 190, 0);
  bagGroup.add(labelMesh);

  // 6. Soft grounded contact shadow beneath bag
  const shadowGeom = new THREE.PlaneGeometry(310, 190);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 1,
  });
  const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 2;
  bagGroup.add(shadowMesh);

  return bagGroup;
}

function createCoffeeCup(shadowTex: THREE.CanvasTexture): THREE.Group {
  const cupGroup = new THREE.Group();

  // Saucer
  const saucerPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(38, 0),
    new THREE.Vector2(56, 8),
    new THREE.Vector2(58, 12),
    new THREE.Vector2(40, 6),
    new THREE.Vector2(0, 5),
  ];
  const saucerGeom = new THREE.LatheGeometry(saucerPts, 32);
  const ceramicMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6efe7,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 1,
  });
  const saucerMesh = new THREE.Mesh(saucerGeom, ceramicMat);
  cupGroup.add(saucerMesh);

  // Cup body
  const points = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const y = 6 + t * 98;
    const radius = 25 + Math.pow(t, 0.72) * 20;
    points.push(new THREE.Vector2(radius, y));
  }
  const cupGeom = new THREE.LatheGeometry(points, 32);
  const cupMesh = new THREE.Mesh(cupGeom, ceramicMat);
  cupGroup.add(cupMesh);

  // Cup handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(38, 82, 0),
    new THREE.Vector3(60, 76, 0),
    new THREE.Vector3(58, 42, 0),
    new THREE.Vector3(32, 32, 0),
  ]);
  const handleGeom = new THREE.TubeGeometry(handleCurve, 20, 4.5, 10, false);
  const handleMesh = new THREE.Mesh(handleGeom, ceramicMat);
  cupGroup.add(handleMesh);

  // Gold rim accent
  const rimGeom = new THREE.TorusGeometry(45, 1.4, 8, 36);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xc9a27e,
    metalness: 0.85,
    roughness: 0.25,
    transparent: true,
    opacity: 1,
  });
  const rimMesh = new THREE.Mesh(rimGeom, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 104;
  cupGroup.add(rimMesh);

  // Crema surface
  const liquidGeom = new THREE.CircleGeometry(43, 32);
  const liquidMat = new THREE.MeshStandardMaterial({
    color: 0xb97132,
    roughness: 0.24,
    metalness: 0.05,
    transparent: true,
    opacity: 1,
  });
  const liquidMesh = new THREE.Mesh(liquidGeom, liquidMat);
  liquidMesh.rotation.x = -Math.PI / 2;
  liquidMesh.position.y = 96;
  cupGroup.add(liquidMesh);

  // Cup shadow
  const cShadowGeom = new THREE.PlaneGeometry(140, 140);
  const cShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.85,
  });
  const cShadow = new THREE.Mesh(cShadowGeom, cShadowMat);
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.y = 1;
  cupGroup.add(cShadow);

  return cupGroup;
}

export const CarouselSection: React.FC<CarouselSectionProps> = ({
  diveQ,
  onLandingNavChange,
  onAddToCart,
  onExploreStore,
}) => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelsSvgRef = useRef<SVGSVGElement | null>(null);
  const pagerRef = useRef<HTMLDivElement | null>(null);
  const ctaWrapRef = useRef<HTMLDivElement | null>(null);
  const ctaBtnRef = useRef<HTMLButtonElement | null>(null);
  const infoCardRef = useRef<HTMLDivElement | null>(null);
  const prevBtnRef = useRef<HTMLButtonElement | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement | null>(null);
  const exploreBtnRef = useRef<HTMLButtonElement | null>(null);
  const bean1Ref = useRef<HTMLDivElement | null>(null);
  const bean2Ref = useRef<HTMLDivElement | null>(null);
  const bean3Ref = useRef<HTMLDivElement | null>(null);
  const onLandingNavChangeRef = useRef(onLandingNavChange);
  onLandingNavChangeRef.current = onLandingNavChange;
  const lastNavSentRef = useRef(-1);

  const [activeIndex, setActiveIndex] = useState(2); // Antioquia active at start
  const activeIndexRef = useRef(2);
  const diveQRef = useRef(diveQ);
  diveQRef.current = diveQ;

  // Animation & switching state
  const ringOffsetRef = useRef(-2 * (Math.PI / 3));
  const isSwitchingRef = useRef(false);
  const switchStartRef = useRef(0);
  const switchDurationRef = useRef(600);
  const switchFromRef = useRef(0);
  const switchToRef = useRef(0);
  const switchTargetIdxRef = useRef(2);
  const switchMidUpdatedRef = useRef(false);
  const queuedSwitchRef = useRef<number | null>(null);
  const switchLabelsOpacityRef = useRef(1);

  // Landing animation state (0 -> 1.53s)
  const landingTimeRef = useRef(0);

  const switchIndex = useCallback((newIdx: number) => {
    const total = CAROUSEL_PRODUCTS.length;
    const normalizedNew = ((newIdx % total) + total) % total;
    if (normalizedNew === activeIndexRef.current && !isSwitchingRef.current) return;

    if (isSwitchingRef.current) {
      queuedSwitchRef.current = normalizedNew;
      return;
    }

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let diff = normalizedNew - activeIndexRef.current;
    if (diff > 3) diff -= total;
    if (diff < -3) diff += total;

    const angleDiff = -diff * (Math.PI / 3);

    if (prefersReduced) {
      ringOffsetRef.current += angleDiff;
      activeIndexRef.current = normalizedNew;
      setActiveIndex(normalizedNew);
      return;
    }

    switchFromRef.current = ringOffsetRef.current;
    switchToRef.current = ringOffsetRef.current + angleDiff;
    switchDurationRef.current = Math.max(420, Math.round(600 * Math.sqrt(Math.abs(diff))));
    switchStartRef.current = performance.now();
    switchTargetIdxRef.current = normalizedNew;
    switchMidUpdatedRef.current = false;
    isSwitchingRef.current = true;
  }, []);

  // Keyboard arrow navigation once circle reveal completes
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (diveQRef.current < 0.995) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        switchIndex(activeIndexRef.current + 1);
      } else if (e.key === 'ArrowRight') {
        switchIndex(activeIndexRef.current - 1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [switchIndex]);

  // Initialize Three.js scene ONCE
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.62;

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    pmremGenerator.dispose();

    const keyLight = new THREE.DirectionalLight(0xfff3e4, 1.65);
    keyLight.position.set(-300, 600, 700);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xfff7ee, 0xd4c2b2, 0.72);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xffe1be, 0.6);
    rimLight.position.set(400, 300, -500);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(24, window.innerWidth / window.innerHeight, 10, 10000);

    const carouselGroup = new THREE.Group();
    carouselGroup.position.y = -560;
    scene.add(carouselGroup);

    const shadowTex = createShadowTexture();
    const items: THREE.Group[] = [];

    CAROUSEL_PRODUCTS.forEach((prod) => {
      const itemGroup = new THREE.Group();

      const bag = createCoffeeBagGroup(prod, shadowTex);
      itemGroup.add(bag);

      // Left cups pair
      const leftCups = new THREE.Group();
      leftCups.name = 'leftCups';
      const cup1 = createCoffeeCup(shadowTex);
      cup1.position.set(80, 0, 320);
      cup1.scale.setScalar(1.0);
      cup1.rotation.y = 0.3;
      leftCups.add(cup1);

      const cup2 = createCoffeeCup(shadowTex);
      cup2.position.set(225, 0, 260);
      cup2.scale.setScalar(1.04);
      cup2.rotation.y = -0.15;
      leftCups.add(cup2);
      itemGroup.add(leftCups);

      // Right single cup
      const rightCups = new THREE.Group();
      rightCups.name = 'rightCups';
      const cup3 = createCoffeeCup(shadowTex);
      cup3.position.set(-140, 0, 240);
      cup3.scale.setScalar(1.06);
      cup3.rotation.y = -0.5;
      rightCups.add(cup3);
      itemGroup.add(rightCups);

      carouselGroup.add(itemGroup);
      items.push(itemGroup);
    });

    // Glowing Orbit Catmull-Rom Line (3 TubeGeometry layers)
    const orbitPoints: THREE.Vector3[] = [
      new THREE.Vector3(-1000, 72, -600),
      new THREE.Vector3(-720, 64, -320),
      new THREE.Vector3(-440, 42, -100),
      new THREE.Vector3(-235, 56, 10),
    ];

    const loopEuler = new THREE.Euler(0.98, 0, -0.20);
    const loopPos = new THREE.Vector3(-30, -112, 0);
    const _loopPt = new THREE.Vector3();
    for (let a = -0.62 * Math.PI; a >= -2.56 * Math.PI; a -= 0.1) {
      _loopPt.set(285 * Math.cos(a), 0, 200 * Math.sin(a));
      _loopPt.applyEuler(loopEuler).add(loopPos);
      orbitPoints.push(_loopPt.clone());
    }

    orbitPoints.push(
      new THREE.Vector3(250, 34, -30),
      new THREE.Vector3(430, -22, -130),
      new THREE.Vector3(660, -120, -390),
      new THREE.Vector3(960, -200, -640)
    );

    const orbitCurve = new THREE.CatmullRomCurve3(orbitPoints, false, 'centripetal');

    const orbitVS = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const orbitFS = `
      precision mediump float;
      varying vec2 vUv;
      uniform vec3 baseColor;
      uniform float baseOp;
      uniform float warmMul;
      uniform float lo;
      uniform float hi;
      uniform float time;

      void main() {
        float u = vUv.x;
        float vis = smoothstep(lo, lo + 0.02, u) * (1.0 - smoothstep(hi - 0.004, hi, u));
        float ends = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.9, 1.0, u));
        float flow = 0.62 + 0.38 * pow(0.5 + 0.5 * sin((3.0 * u - 0.32 * time) * 6.28318), 5.0);
        float head = exp(-pow((hi - u) * 70.0, 2.0));

        vec3 col = baseColor + vec3(0.4) * head;
        float a = baseOp * warmMul * (vis * ends * flow + 1.6 * head);
        gl_FragColor = vec4(col, a);
      }
    `;

    const orbitUniformsList: {
      baseOp: { value: number };
      warmMul: { value: number };
      lo: { value: number };
      hi: { value: number };
      time: { value: number };
    }[] = [];

    const orbitLayers = [
      { radius: 2.4, color: new THREE.Color('#FFF7EC'), op: 1.0 },
      { radius: 6.0, color: new THREE.Color('#F4BE86'), op: 0.45 },
      { radius: 13.0, color: new THREE.Color('#E9A867'), op: 0.16 },
    ];

    orbitLayers.forEach((layer) => {
      const tubeGeom = new THREE.TubeGeometry(orbitCurve, 900, layer.radius, 10, false);
      const uniforms = {
        baseColor: { value: layer.color },
        baseOp: { value: layer.op },
        warmMul: { value: 0.7 },
        lo: { value: 0.0 },
        hi: { value: 0.0 },
        time: { value: 0.0 },
      };
      orbitUniformsList.push(uniforms);

      const tubeMat = new THREE.ShaderMaterial({
        vertexShader: orbitVS,
        fragmentShader: orbitFS,
        uniforms,
        transparent: true,
        depthWrite: false,
      });

      const tubeMesh = new THREE.Mesh(tubeGeom, tubeMat);
      tubeMesh.renderOrder = 3;
      carouselGroup.add(tubeMesh);
    });

    let lastW = 0;
    let lastH = 0;
    let lastTime = performance.now();
    let animId = 0;
    let isDisposed = false;

    const animate = (now: number) => {
      if (isDisposed) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const W = window.innerWidth;
      const H = window.innerHeight;
      const isSmall = W < 820 || (W < 1024 && H > W);

      const RU = isSmall ? Math.min(W / 620, H / 960) : Math.min(W / 1440, H / 728);
      const OX = (W - 1440 * RU) / 2;
      const OY = isSmall ? Math.max(H / 2 - 440 * RU, 88 - 52 * RU) : (H - 728 * RU) / 2;

      const d = (H / RU / 2) / Math.tan((12 * Math.PI) / 180);
      const fcx = (W / 2 - OX) / RU - 720;
      const fcy = 364 - (H / 2 - OY) / RU;

      camera.position.set(fcx, fcy + 40, d);
      camera.lookAt(fcx, fcy, 0);

      if (W !== lastW || H !== lastH) {
        lastW = W;
        lastH = H;
        document.documentElement.style.setProperty('--r', `${RU}px`);
        document.documentElement.style.setProperty('--ox', `${OX}px`);
        document.documentElement.style.setProperty('--oy', `${OY}px`);
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        camera.updateProjectionMatrix();
      }

      const q = diveQRef.current;
      const tr = q < 0.3 ? 6.94 + (1.36 * q) / 0.3 : 8.30 + (0.70 * (q - 0.3)) / 0.7;

      // Landing timeline advances smoothly in RAF (forward +1, rewind x4.12)
      if (prefersReduced) {
        landingTimeRef.current = q >= 0.5 ? 1.53 : 0;
      } else if (q >= 0.995) {
        landingTimeRef.current = Math.min(1.53, landingTimeRef.current + dt);
      } else {
        landingTimeRef.current = Math.max(0, landingTimeRef.current - dt * 4.12);
      }

      const L = landingTimeRef.current;
      const landingSpin = eio(seg(L, 0, 0.6));
      const landingLabels = smooth(seg(L, 0.4, 0.7));
      const landingNav = smooth(seg(L, 0.6, 0.8));
      const landingCtaLine = smooth(seg(L, 0.7, 0.83));
      const warm = eio(seg(L, 1.17, 1.53));

      if (Math.abs(landingNav - lastNavSentRef.current) > 0.01) {
        lastNavSentRef.current = landingNav;
        onLandingNavChangeRef.current?.(landingNav);
      }

      // Bag rise during circle reveal
      const curBaseY = -266;
      const riseProgress = prefersReduced ? 1 : eout(seg(tr, 8.3, 8.66));
      carouselGroup.position.y = -560 * (1 - riseProgress);

      // Update circle reveal clip-path projecting resting center bag middle (0, base + 235, 0)
      const ringEl = ringRef.current;
      if (ringEl) {
        _colorStage.lerpColors(_colorDim, _colorWarm, warm);
        ringEl.style.backgroundColor = `#${_colorStage.getHexString()}`;

        _projVec.set(0, curBaseY + 235, 0).project(camera);
        const cx = (_projVec.x * 0.5 + 0.5) * W;
        const cy = (-_projVec.y * 0.5 + 0.5) * H;
        const fullRadius = Math.hypot(W, H) / 2 + 40;
        const ratio = getCircleRadiusRatio(tr);
        const radiusPx =
          tr >= 8.86
            ? lerp(0.45 * W, fullRadius, seg(tr, 8.86, 9.0))
            : ratio * W;

        if (q >= 0.995 || (prefersReduced && q > 0.5)) {
          ringEl.style.clipPath = 'none';
        } else {
          ringEl.style.clipPath = `circle(${Math.max(0, radiusPx)}px at ${cx}px ${cy}px)`;
        }
      }

      renderer.toneMappingExposure = lerp(0.62, 1.0, warm);

      // Handle switching interpolation & orbit line sweep
      let switchLineLo = 0;
      let switchLineHi = 1;
      let switchExtraYaw = 0;

      if (isSwitchingRef.current) {
        const elapsed = now - switchStartRef.current;
        const dur = switchDurationRef.current;
        const k = Math.min(elapsed / dur, 1);

        ringOffsetRef.current = lerp(switchFromRef.current, switchToRef.current, eio(k));
        switchExtraYaw = Math.sin(Math.PI * eio(k)) * (Math.PI / 2);

        // Mid-switch index swap at k >= 0.45
        if (k >= 0.45 && !switchMidUpdatedRef.current) {
          switchMidUpdatedRef.current = true;
          activeIndexRef.current = switchTargetIdxRef.current;
          setActiveIndex(switchTargetIdxRef.current);
        }

        // Labels fade out over 0..0.3, back in over 0.55..0.85
        if (k < 0.3) {
          switchLabelsOpacityRef.current = 1 - smooth(seg(k, 0, 0.3));
        } else if (k < 0.55) {
          switchLabelsOpacityRef.current = 0;
        } else {
          switchLabelsOpacityRef.current = smooth(seg(k, 0.55, 0.85));
        }

        // Line release / redraw around arriving bag
        if (k < 0.45) {
          switchLineLo = eio(k / 0.45);
          switchLineHi = 1.0;
        } else {
          switchLineLo = 0.0;
          switchLineHi = eio((k - 0.45) / 0.55);
        }

        if (k >= 1.0) {
          isSwitchingRef.current = false;
          switchLabelsOpacityRef.current = 1;
          if (queuedSwitchRef.current !== null) {
            const nextIdx = queuedSwitchRef.current;
            queuedSwitchRef.current = null;
            switchIndex(nextIdx);
          }
        }
      }

      // Compute final orbit line lo/hi
      let finalLo = 0;
      let finalHi = 1;
      if (prefersReduced) {
        finalLo = 0;
        finalHi = 1;
      } else if (isSwitchingRef.current) {
        finalLo = switchLineLo;
        finalHi = switchLineHi;
      } else if (q < 0.995) {
        finalHi = 0.3 * smooth(seg(tr, 8.7, 9.0));
      } else {
        finalHi = lerp(0.3, 1.0, eio(seg(L, 0, 0.55)));
      }

      orbitUniformsList.forEach((u) => {
        u.lo.value = finalLo;
        u.hi.value = finalHi;
        u.warmMul.value = lerp(0.7, 1.0, warm);
        u.time.value += dt;
      });

      // Update DOM UI opacities directly for buttery 60fps
      const totalLabelOp = landingLabels * switchLabelsOpacityRef.current;
      if (labelsSvgRef.current) labelsSvgRef.current.style.opacity = `${totalLabelOp}`;
      if (pagerRef.current) {
        pagerRef.current.style.opacity = `${landingLabels}`;
        pagerRef.current.style.pointerEvents = landingLabels > 0.4 ? 'auto' : 'none';
      }
      if (prevBtnRef.current) {
        prevBtnRef.current.style.opacity = `${landingLabels}`;
        prevBtnRef.current.style.pointerEvents = landingLabels > 0.4 ? 'auto' : 'none';
      }
      if (nextBtnRef.current) {
        nextBtnRef.current.style.opacity = `${landingLabels}`;
        nextBtnRef.current.style.pointerEvents = landingLabels > 0.4 ? 'auto' : 'none';
      }
      if (exploreBtnRef.current) {
        exploreBtnRef.current.style.opacity = `${landingCtaLine}`;
        exploreBtnRef.current.style.pointerEvents = landingCtaLine > 0.4 ? 'auto' : 'none';
      }
      if (infoCardRef.current) infoCardRef.current.style.opacity = `${totalLabelOp}`;
      if (ctaWrapRef.current) {
        ctaWrapRef.current.style.opacity = `${landingCtaLine}`;
        ctaWrapRef.current.style.pointerEvents = landingCtaLine > 0.4 ? 'auto' : 'none';
      }
      if (ctaBtnRef.current) {
        ctaBtnRef.current.style.setProperty('--fill', `${warm}`);
        ctaBtnRef.current.style.backgroundColor =
          warm > 0.01 ? `rgba(139, 94, 60, ${warm})` : 'transparent';
        ctaBtnRef.current.style.color = warm > 0.45 ? '#F2ECE4' : '#8B5E3C';
      }

      const beanOp = lerp(0.55, 1.0, warm);
      if (bean1Ref.current) bean1Ref.current.style.opacity = `${beanOp}`;
      if (bean2Ref.current) bean2Ref.current.style.opacity = `${beanOp}`;
      if (bean3Ref.current) bean3Ref.current.style.opacity = `${beanOp}`;

      // Landing subtle spin (-60 deg -> 0 deg)
      const landingOffsetShift = prefersReduced ? 0 : -(1 - landingSpin) * (Math.PI / 3);
      const landingBagYaw = prefersReduced ? 0 : Math.sin(Math.PI * landingSpin) * (Math.PI / 2);

      // Update 6 bags & cups on the 3D ring
      const curRx = isSmall ? 520 : 720;
      const curRz = 1190;

      items.forEach((item, idx) => {
        const theta = idx * (Math.PI / 3) + ringOffsetRef.current + landingOffsetShift;
        const wrappedTheta = Math.atan2(Math.sin(theta), Math.cos(theta));
        const cosT = Math.cos(wrappedTheta);
        const sinT = Math.sin(wrappedTheta);

        item.position.set(curRx * sinT, curBaseY, curRz * (cosT - 1));
        const isCenter = Math.abs(wrappedTheta) < 0.7;
        item.rotation.y =
          -wrappedTheta * 0.22 + (isCenter ? landingBagYaw + switchExtraYaw : 0);

        const vis = smooth(seg(cosT, -0.35, 0.2));
        item.visible = vis > 0.01;
        if (!item.visible) return;

        // Cups side factor
        const centreAmount = 1 - smooth(seg(Math.abs(wrappedTheta), 0.35, 0.85));
        const sideFactor = 1 - centreAmount;

        item.traverse((child) => {
          if (child instanceof THREE.Mesh && child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            const inLeftCups = child.parent?.parent?.name === 'leftCups';
            const inRightCups = child.parent?.parent?.name === 'rightCups';

            let targetOp = vis;
            if (inLeftCups) {
              targetOp = vis * sideFactor * (sinT < -0.05 ? 1 : 0);
            } else if (inRightCups) {
              targetOp = vis * sideFactor * (sinT > 0.05 ? 1 : 0);
            }

            mats.forEach((m) => {
              m.opacity = targetOp;
              if (m instanceof THREE.MeshStandardMaterial || m instanceof THREE.MeshPhysicalMaterial) {
                m.depthWrite = targetOp > 0.5;
              }
            });
            child.visible = targetOp > 0.02;
          }
        });
      });

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
    };
  }, [switchIndex]);

  // Pointer drag / click third triggers
  const dragStartX = useRef<number | null>(null);
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStartX.current === null) return;
    const diff = e.clientX - dragStartX.current;
    dragStartX.current = null;

    if (Math.abs(diff) > 60) {
      if (diff < 0) switchIndex(activeIndexRef.current + 1);
      else switchIndex(activeIndexRef.current - 1);
    } else if (Math.abs(diff) < 10) {
      const W = window.innerWidth;
      if (e.clientX < W / 3) switchIndex(activeIndexRef.current - 1);
      else if (e.clientX > (2 * W) / 3) switchIndex(activeIndexRef.current + 1);
    }
  };

  const currentProduct = CAROUSEL_PRODUCTS[activeIndex];
  const prevProduct = CAROUSEL_PRODUCTS[(activeIndex - 1 + CAROUSEL_PRODUCTS.length) % CAROUSEL_PRODUCTS.length];
  const nextProduct = CAROUSEL_PRODUCTS[(activeIndex + 1) % CAROUSEL_PRODUCTS.length];

  // Properly scaled crop background style helper (source 2688 x 1520)
  const makeBeanStyle = (cropX: number, cropY: number, cropW: number, cropH: number) => {
    const aspect = cropH / cropW;
    return {
      backgroundImage: `url("${POUR_STILL_HD_URL}")`,
      backgroundSize: `${(2688 / cropW) * 100}% ${(1520 / cropH) * 100}%`,
      backgroundPosition: `${(cropX / (2688 - cropW)) * 100}% ${(cropY / (1520 - cropH)) * 100}%`,
      aspectRatio: `1 / ${aspect}`,
      maskImage: 'radial-gradient(ellipse 68% 68% at 50% 50%, #000 55%, transparent 100%)',
      WebkitMaskImage: 'radial-gradient(ellipse 68% 68% at 50% 50%, #000 55%, transparent 100%)',
    };
  };

  return (
    <div className="relative w-full h-[200vh] -mt-[200vh] z-[2] ringwrap select-none">
      {/* Sticky Stage Container with Circle Reveal clip-path */}
      <div
        ref={ringRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="sticky top-0 h-screen min-h-[560px] w-full overflow-hidden ring bg-[#D9CEC1] flex items-center justify-center cursor-grab active:cursor-grabbing"
      >
        {/* Three.js 3D Ring Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />

        {/* Real Roasted Coffee Beans (properly cropped & masked from pour still) */}
        <div
          ref={bean1Ref}
          style={makeBeanStyle(71, 120, 186, 168)}
          className="absolute left-[calc(310*var(--r)+var(--ox))] top-[calc(122*var(--r)+var(--oy))] w-[calc(76*var(--r))] min-w-[36px] mix-blend-multiply pointer-events-none"
        />
        <div
          ref={bean2Ref}
          style={makeBeanStyle(2333, 898, 246, 184)}
          className="absolute left-[calc(962*var(--r)+var(--ox))] top-[calc(170*var(--r)+var(--oy))] w-[calc(64*var(--r))] min-w-[32px] mix-blend-multiply pointer-events-none"
        />
        <div
          ref={bean3Ref}
          style={{ ...makeBeanStyle(71, 120, 186, 168), filter: 'blur(calc(5*var(--r)))' }}
          className="hidden md:block absolute left-[calc(900*var(--r)+var(--ox))] top-[calc(612*var(--r)+var(--oy))] w-[calc(138*var(--r))] mix-blend-multiply pointer-events-none"
        />

        {/* Curved Labels (SVG with 1440×728 viewBox aligned to Three.js contained frame) */}
        <svg
          ref={labelsSvgRef}
          viewBox="0 0 1440 728"
          preserveAspectRatio="xMidYMid meet"
          style={{ opacity: 0 }}
          className="absolute inset-0 w-full h-full pointer-events-none z-10 transition-opacity duration-200"
        >
          <defs>
            <path id="leftArcDesktop" d="M 394 352 Q 484 288 612 278" fill="none" />
            <path id="rightArcDesktop" d="M 892 306 Q 1012 310 1106 398" fill="none" />
          </defs>

          <text
            fill="#2F2219"
            fontFamily="Cairo, sans-serif"
            fontWeight="800"
            fontSize="23"
          >
            <textPath href="#leftArcDesktop" startOffset="50%" textAnchor="middle">
              {prevProduct.arNotes}
            </textPath>
          </text>

          <text
            fill="#2F2219"
            fontFamily="Cairo, sans-serif"
            fontWeight="800"
            fontSize="23"
          >
            <textPath href="#rightArcDesktop" startOffset="50%" textAnchor="middle">
              {nextProduct.arNotes}
            </textPath>
          </text>
        </svg>

        {/* Pager Dots (Column on desktop left, row on mobile) */}
        <div
          ref={pagerRef}
          style={{ opacity: 0 }}
          className="absolute left-[max(14px,calc(38*var(--r)-6px))] top-[calc(var(--oy)+342*var(--r))] -translate-y-1/2 flex flex-col gap-[max(6px,calc(6*var(--r)))] max-md:top-auto max-md:bottom-[156px] max-md:left-1/2 max-md:-translate-x-1/2 max-md:translate-y-0 max-md:flex-row z-20 pointer-events-auto transition-opacity duration-200"
        >
          {CAROUSEL_PRODUCTS.map((p, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={p.id}
                onClick={() => switchIndex(idx)}
                aria-label={p.arName}
                className="w-[max(24px,calc(26*var(--r)))] h-[max(24px,calc(26*var(--r)))] flex items-center justify-center cursor-pointer transition-transform active:scale-90"
              >
                {isActive ? (
                  <div className="w-[22px] h-[22px] rounded-full border-2 border-[#8B5E3C] bg-[#F2ECE4] flex items-center justify-center p-[3px]">
                    <div className="w-full h-full rounded-full bg-[#8B5E3C]" />
                  </div>
                ) : (
                  <div className="w-[10px] h-[10px] rounded-full border-[1.5px] border-[#2F2219] hover:bg-[#8B5E3C] hover:border-[#8B5E3C] transition-colors" />
                )}
              </button>
            );
          })}
        </div>

        {/* Left / Right Subtle Carousel Arrow Controls */}
        <button
          ref={prevBtnRef}
          style={{ opacity: 0 }}
          onClick={() => switchIndex(activeIndex - 1)}
          aria-label="المنتج السابق"
          className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#F2ECE4]/90 border border-[#C8B8A9] text-[#2F2219] items-center justify-center hover:bg-[#8B5E3C] hover:text-[#F2ECE4] hover:border-[#8B5E3C] transition-all cursor-pointer shadow-sm active:scale-95"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
        <button
          ref={nextBtnRef}
          style={{ opacity: 0 }}
          onClick={() => switchIndex(activeIndex + 1)}
          aria-label="المنتج التالي"
          className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#F2ECE4]/90 border border-[#C8B8A9] text-[#2F2219] items-center justify-center hover:bg-[#8B5E3C] hover:text-[#F2ECE4] hover:border-[#8B5E3C] transition-all cursor-pointer shadow-sm active:scale-95"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Active Bag Editorial Badge (Bottom-right, unobtrusive) */}
        <div
          ref={infoCardRef}
          style={{ opacity: 0 }}
          className="absolute bottom-20 md:bottom-10 right-6 md:right-14 max-md:left-1/2 max-md:right-auto max-md:-translate-x-1/2 max-md:w-[90vw] max-md:text-center z-20 pointer-events-none transition-opacity duration-200"
        >
          <div className="font-ruqaa text-2xl md:text-3xl font-bold text-[#3B2719] leading-tight">
            {currentProduct.arName}
          </div>
          <div className="text-xs md:text-sm font-semibold text-[#8B5E3C] mt-0.5">
            {currentProduct.origin} · تحميص {currentProduct.roast}
          </div>
        </div>

        {/* CTA Button ("أضف للسلة") */}
        <div
          ref={ctaWrapRef}
          style={{ opacity: 0 }}
          className="absolute bottom-10 left-14 max-md:bottom-4 max-md:left-1/2 max-md:-translate-x-1/2 z-20 pointer-events-auto transition-opacity duration-200 flex items-center gap-3"
        >
          <button
            ref={ctaBtnRef}
            onClick={() => onAddToCart(currentProduct)}
            className="px-7 h-[52px] min-w-[220px] border-[1.6px] border-[#8B5E3C] rounded-full font-bold text-base tracking-wide shadow-md hover:ring-4 hover:ring-[#C9A27E]/30 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>أضف للسلة · {currentProduct.price} ج.م</span>
          </button>
        </div>

        {/* Explore Full Store Button */}
        <button
          ref={exploreBtnRef}
          style={{ opacity: 0 }}
          onClick={onExploreStore}
          className="hidden md:flex absolute bottom-10 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 bg-[#2F2219] text-[#F2ECE4] hover:bg-[#8B5E3C] text-xs font-bold rounded-full shadow-lg transition-all cursor-pointer items-center gap-2 active:scale-95 whitespace-nowrap"
        >
          <span>تصفح متجر أبو عوف الكامل (15 منتج)</span>
          <span>↓</span>
        </button>
      </div>
    </div>
  );
};
