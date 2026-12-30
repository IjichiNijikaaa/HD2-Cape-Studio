import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Maximize2, Minimize2, Pause, Play, Sun } from 'lucide-react';
import type { HemType } from '../data/capes';
import { renderCutoutMaskCanvas } from '../data/cutoutPresets';
import type { BaseLayer, CutoutShape, Layer } from '../types/editor';
import type { Translations } from '../i18n/translations';
import {
  loadCachedImage,
  preloadAllLayerAssets,
  renderPreviewPbrCanvases,
} from '../engine/canvasRenderer';

interface CapePreview3DProps {
  t: Translations;
  hemType: HemType;
  vanillaMask: string | null;
  cutout: CutoutShape;
  base: BaseLayer;
  layers: Layer[];
  height: number;
  expanded: boolean;
  onToggleExpand: () => void;
}

type LightMode = 'day' | 'studio' | 'dusk' | 'night';

interface EnvStripSpec {
  color: string;
  pos: [number, number, number];
  size?: [number, number];
}

interface EnvPresetSpec {
  bg: string;
  strips: EnvStripSpec[];
}

function buildEnvTexture(
  pmrem: THREE.PMREMGenerator,
  spec: EnvPresetSpec
): THREE.WebGLRenderTarget {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(spec.bg);
  for (const strip of spec.strips) {
    const [w, h] = strip.size ?? [6, 1.8];
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: strip.color,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(strip.pos[0], strip.pos[1], strip.pos[2]);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  }
  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
  return rt;
}

/**
 * Generates a seamless procedural diagonal twill / canvas fabric normal map
 * so cape folds catch realistic woven cloth micro-highlights.
 */
function createFabricNormalTexture(): THREE.CanvasTexture {
  const size = 128;
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const warp = Math.sin((x / size) * Math.PI * 2 * 16) * 0.5;
      const weft = Math.sin((y / size) * Math.PI * 2 * 16) * 0.5;
      const twill = Math.sin(((x + y) / size) * Math.PI * 2 * 8) * 0.35;
      h[y * size + x] = warp * weft + twill;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const strength = 1.65;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * strength;
      const dy = (h[yp * size + x] - h[ym * size + x]) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(18, 24);
  tex.anisotropy = 4;
  return tex;
}

function buildCapeGeometry(): {
  geo: THREE.BufferGeometry;
  baseZ: Float32Array;
  vCoords: Float32Array;
} {
  const segX = 48;
  const segY = 56;
  const geo = new THREE.PlaneGeometry(1, 1.38, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  const baseZ = new Float32Array(pos.count);
  const vCoords = new Float32Array(pos.count);

  for (let i = 0; i < pos.count; i++) {
    const u01 = uv.getX(i);
    const vTopDown = 1 - uv.getY(i);
    const s = (u01 - 0.5) * 2;

    const vUv = 0.02 + vTopDown * 0.972;
    const span =
      vUv <= 0.125
        ? 0.28
        : 0.28 + 0.704 * Math.pow(Math.min(1, (vUv - 0.125) / 0.74), 1.08);
    const uUv = 0.5 + (u01 - 0.5) * span;

    const halfW = (span / 2) * 0.98;
    const x = s * halfW;

    const collarDip = vTopDown < 0.08 ? (1 - Math.abs(s)) * 0.045 * (1 - vTopDown / 0.08) : 0;
    const y = 0.68 - vTopDown * 1.36 - collarDip;

    const shoulderCurve = -0.11 * (1 - Math.min(1, vTopDown * 2.2)) * (s * s);
    const backArch = Math.sin(vTopDown * Math.PI * 0.65) * 0.06;
    const foldAmp = 0.008 + 0.032 * Math.pow(vTopDown, 1.1);
    const folds =
      Math.sin(s * Math.PI * 2.2) * foldAmp +
      Math.sin(s * Math.PI * 4.5 + vTopDown * 1.2) * foldAmp * 0.35;
    const z = shoulderCurve + backArch + folds;

    pos.setXYZ(i, x, y, z);
    uv.setXY(i, uUv, 1 - vUv);
    baseZ[i] = z;
    vCoords[i] = vTopDown;
  }

  geo.computeVertexNormals();
  return { geo, baseZ, vCoords };
}

export function CapePreview3D({
  t,
  hemType,
  vanillaMask,
  cutout,
  base,
  layers,
  height,
  expanded,
  onToggleExpand,
}: CapePreview3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [wind, setWind] = useState(true);
  const [lightMode, setLightMode] = useState<LightMode>('studio');

  const windRef = useRef(wind);
  windRef.current = wind;

  const lastUpdateRef = useRef(0);
  const pendingTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef({ base, layers, cutout, hemType, vanillaMask });
  latestDataRef.current = { base, layers, cutout, hemType, vanillaMask };

  const sceneRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    mat: THREE.MeshPhysicalMaterial;
    backMat: THREE.MeshPhysicalMaterial;
    mesh: THREE.Mesh;
    backMesh: THREE.Mesh;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
    envTargets: Record<LightMode, THREE.WebGLRenderTarget>;
    baseZ: Float32Array;
    vCoords: Float32Array;
    canvases: {
      albedo: HTMLCanvasElement;
      metalness: HTMLCanvasElement;
      roughness: HTMLCanvasElement;
      clearcoat: HTMLCanvasElement;
      alpha: HTMLCanvasElement;
    };
    textures: {
      albedo: THREE.CanvasTexture;
      metalness: THREE.CanvasTexture;
      roughness: THREE.CanvasTexture;
      clearcoat: THREE.CanvasTexture;
      alpha: THREE.CanvasTexture;
      normal: THREE.CanvasTexture;
    };
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e8ecf1');

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      20
    );
    camera.position.set(0.36, 0.04, 2.38);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.96;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 1.1;
    controls.maxDistance = 4.0;
    controls.target.set(0, -0.02, 0);

    const hemi = new THREE.HemisphereLight('#ffffff', '#94a3b8', 0.55);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#fffbf5', 1.35);
    keyLight.position.set(1.8, 2.3, 2.6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#dbeafe', 0.48);
    fillLight.position.set(-2.2, 0.9, 1.5);
    scene.add(fillLight);
    const rimLight = new THREE.DirectionalLight('#fef3c7', 0.85);
    rimLight.position.set(0.3, 1.7, -2.5);
    scene.add(rimLight);

    // Pre-build 4 distinct atmospheric PMREM environment maps once on mount
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTargets: Record<LightMode, THREE.WebGLRenderTarget> = {
      day: buildEnvTexture(pmrem, {
        bg: '#b6cce4',
        strips: [
          { color: '#fffdf5', pos: [2.2, 4.0, 2.4], size: [6.5, 2.6] },
          { color: '#dbeafe', pos: [-3.2, 2.2, 1.8], size: [7.0, 3.0] },
          { color: '#e2e8f0', pos: [0, -2.8, 0.5], size: [8.0, 4.0] },
        ],
      }),
      studio: buildEnvTexture(pmrem, {
        bg: '#262f3f',
        strips: [
          { color: '#fff7ed', pos: [2.8, 2.6, 2.0], size: [6.0, 1.6] },
          { color: '#e0f2fe', pos: [-3.0, 1.5, 2.0], size: [6.0, 1.8] },
          { color: '#fef3c7', pos: [0.0, 3.6, -2.5], size: [6.5, 1.8] },
        ],
      }),
      dusk: buildEnvTexture(pmrem, {
        bg: '#2a223a',
        strips: [
          { color: '#ffb067', pos: [3.6, 1.0, 1.6], size: [7.0, 2.4] },
          { color: '#9aa4f8', pos: [-3.4, 2.4, 1.2], size: [6.5, 2.5] },
          { color: '#fb923c', pos: [-0.6, 1.8, -2.8], size: [5.5, 1.6] },
        ],
      }),
      night: buildEnvTexture(pmrem, {
        bg: '#09101d',
        strips: [
          { color: '#bfdbfe', pos: [-2.4, 3.2, 2.2], size: [5.2, 1.6] },
          { color: '#3b82f6', pos: [2.6, 2.2, -1.8], size: [4.2, 1.4] },
          { color: '#fcd34d', pos: [2.2, 1.4, -2.6], size: [3.5, 1.1] },
        ],
      }),
    };
    pmrem.dispose();
    scene.environment = envTargets.studio.texture;

    const makeCanvas = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      return c;
    };
    const canvases = {
      albedo: makeCanvas(),
      metalness: makeCanvas(),
      roughness: makeCanvas(),
      clearcoat: makeCanvas(),
      alpha: makeCanvas(),
    };
    const makeTex = (c: HTMLCanvasElement, isColor: boolean) => {
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const textures = {
      albedo: makeTex(canvases.albedo, true),
      metalness: makeTex(canvases.metalness, false),
      roughness: makeTex(canvases.roughness, false),
      clearcoat: makeTex(canvases.clearcoat, false),
      alpha: makeTex(canvases.alpha, false),
      normal: createFabricNormalTexture(),
    };

    const mat = new THREE.MeshPhysicalMaterial({
      map: textures.albedo,
      metalnessMap: textures.metalness,
      roughnessMap: textures.roughness,
      clearcoatMap: textures.clearcoat,
      alphaMap: textures.alpha,
      normalMap: textures.normal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      alphaTest: 0.45,
      metalness: 1.0,
      roughness: 1.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.65,
      side: THREE.FrontSide,
    });

    const initialBase = latestDataRef.current.base;
    const backMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialBase.color),
      alphaMap: textures.alpha,
      normalMap: textures.normal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      alphaTest: 0.45,
      metalness:
        initialBase.material.mode === 'foil'
          ? Math.max(0.85, initialBase.material.metallic)
          : initialBase.material.metallic,
      roughness: 0.94 - initialBase.material.glossiness * 0.80,
      clearcoat: initialBase.material.clearcoat,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.65,
      side: THREE.BackSide,
    });

    const { geo, baseZ, vCoords } = buildCapeGeometry();
    const mesh = new THREE.Mesh(geo, mat);
    const backMesh = new THREE.Mesh(geo, backMat);
    scene.add(mesh);
    scene.add(backMesh);

    sceneRef.current = {
      scene,
      renderer,
      mat,
      backMat,
      mesh,
      backMesh,
      keyLight,
      fillLight,
      rimLight,
      hemi,
      envTargets,
      baseZ,
      vCoords,
      canvases,
      textures,
    };

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const tNow = clock.getElapsedTime();
      const s = sceneRef.current;
      if (s && windRef.current) {
        const pos = s.mesh.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const v = s.vCoords[i];
          const x = pos.getX(i);
          const wave =
            Math.sin(tNow * 2.1 - v * 4.2 + x * 2.0) * 0.045 * Math.pow(v, 1.35) +
            Math.cos(tNow * 1.35 - v * 2.6 - x * 3.1) * 0.02 * Math.pow(v, 1.2);
          pos.setZ(i, s.baseZ[i] + wave);
        }
        pos.needsUpdate = true;
        s.mesh.geometry.computeVertexNormals();
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      Object.values(envTargets).forEach((rt) => rt.dispose());
      mat.dispose();
      backMat.dispose();
      mesh.geometry.dispose();
      Object.values(textures).forEach((tx) => tx.dispose());
      renderer.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const s = sceneRef.current;
    if (!s) return;
    if (lightMode === 'day') {
      s.scene.background = new THREE.Color('#eef2f6');
      s.scene.environment = s.envTargets.day.texture;
      s.renderer.toneMappingExposure = 1.0;
      s.mat.envMapIntensity = 0.72;
      s.backMat.envMapIntensity = 0.72;
      s.hemi.color.set('#f8fafc');
      s.hemi.groundColor.set('#94a3b8');
      s.hemi.intensity = 0.68;
      s.keyLight.color.set('#fffaf0');
      s.keyLight.intensity = 1.65;
      s.keyLight.position.set(1.6, 3.0, 2.4);
      s.fillLight.color.set('#bfdbfe');
      s.fillLight.intensity = 0.55;
      s.fillLight.position.set(-2.2, 1.4, 1.6);
      s.rimLight.color.set('#ffffff');
      s.rimLight.intensity = 0.65;
      s.rimLight.position.set(0.0, 2.0, -2.6);
    } else if (lightMode === 'studio') {
      s.scene.background = new THREE.Color('#e8ecf1');
      s.scene.environment = s.envTargets.studio.texture;
      s.renderer.toneMappingExposure = 0.96;
      s.mat.envMapIntensity = 0.65;
      s.backMat.envMapIntensity = 0.65;
      s.hemi.color.set('#ffffff');
      s.hemi.groundColor.set('#94a3b8');
      s.hemi.intensity = 0.55;
      s.keyLight.color.set('#fffbf5');
      s.keyLight.intensity = 1.35;
      s.keyLight.position.set(1.8, 2.3, 2.6);
      s.fillLight.color.set('#dbeafe');
      s.fillLight.intensity = 0.48;
      s.fillLight.position.set(-2.2, 0.9, 1.5);
      s.rimLight.color.set('#fef3c7');
      s.rimLight.intensity = 0.85;
      s.rimLight.position.set(0.3, 1.7, -2.5);
    } else if (lightMode === 'dusk') {
      s.scene.background = new THREE.Color('#272438');
      s.scene.environment = s.envTargets.dusk.texture;
      s.renderer.toneMappingExposure = 1.02;
      s.mat.envMapIntensity = 0.95;
      s.backMat.envMapIntensity = 0.95;
      s.hemi.color.set('#fca5a5');
      s.hemi.groundColor.set('#312e81');
      s.hemi.intensity = 0.48;
      s.keyLight.color.set('#ff9c54');
      s.keyLight.intensity = 2.15;
      s.keyLight.position.set(3.1, 0.95, 1.8);
      s.fillLight.color.set('#7c8cf8');
      s.fillLight.intensity = 0.65;
      s.fillLight.position.set(-2.4, 1.2, 1.2);
      s.rimLight.color.set('#fb923c');
      s.rimLight.intensity = 1.2;
      s.rimLight.position.set(-0.4, 1.5, -2.6);
    } else {
      s.scene.background = new THREE.Color('#0f172a');
      s.scene.environment = s.envTargets.night.texture;
      s.renderer.toneMappingExposure = 1.08;
      s.mat.envMapIntensity = 1.15;
      s.backMat.envMapIntensity = 1.15;
      s.hemi.color.set('#1e3a5f');
      s.hemi.groundColor.set('#090d16');
      s.hemi.intensity = 0.42;
      s.keyLight.color.set('#93c5fd');
      s.keyLight.intensity = 1.75;
      s.keyLight.position.set(-1.8, 2.6, 2.2);
      s.fillLight.color.set('#38bdf8');
      s.fillLight.intensity = 0.45;
      s.fillLight.position.set(2.0, 0.8, 1.6);
      s.rimLight.color.set('#fbbf24');
      s.rimLight.intensity = 1.3;
      s.rimLight.position.set(1.6, 1.4, -2.4);
    }
  }, [lightMode]);

  // Throttled PBR + cutout alphaMap + dynamic cloth weave normalScale update (~65ms)
  useEffect(() => {
    const flush = () => {
      const s = sceneRef.current;
      if (!s) return;
      const { base: b, layers: ls, cutout: co, hemType: ht, vanillaMask: vm } = latestDataRef.current;
      renderPreviewPbrCanvases(b, ls, 512, s.canvases);
      renderCutoutMaskCanvas(s.canvases.alpha, co, ht, 512, true, vm);
      const ns = 0.05 + (1 - b.material.smoothness) * 0.30;
      s.mat.normalScale.set(ns, ns);
      s.backMat.color.set(b.color);
      s.backMat.metalness =
        b.material.mode === 'foil'
          ? Math.max(0.85, b.material.metallic)
          : b.material.metallic;
      s.backMat.roughness = 0.94 - b.material.glossiness * 0.80;
      s.backMat.clearcoat = b.material.clearcoat;
      s.backMat.normalScale.set(ns, ns);
      s.textures.albedo.needsUpdate = true;
      s.textures.metalness.needsUpdate = true;
      s.textures.roughness.needsUpdate = true;
      s.textures.clearcoat.needsUpdate = true;
      s.textures.alpha.needsUpdate = true;
      lastUpdateRef.current = performance.now();
    };

    const elapsed = performance.now() - lastUpdateRef.current;
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    if (elapsed >= 65) {
      flush();
    } else {
      pendingTimerRef.current = window.setTimeout(flush, 65 - elapsed);
    }

    let alive = true;
    const tasks: Array<Promise<unknown>> = [preloadAllLayerAssets(layers)];
    if (cutout.customMaskSrc) {
      tasks.push(loadCachedImage(cutout.customMaskSrc).catch(() => {}));
    }
    if (vanillaMask) {
      tasks.push(loadCachedImage(vanillaMask).catch(() => {}));
    }
    Promise.all(tasks).then(() => {
      if (alive) flush();
    });
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    const onFontsDone = () => {
      if (alive) flush();
    };
    fonts?.addEventListener('loadingdone', onFontsDone);
    return () => {
      alive = false;
      fonts?.removeEventListener('loadingdone', onFontsDone);
    };
  }, [base, layers, cutout, hemType, vanillaMask]);

  const lightModes: Array<{ key: LightMode; label: string }> = [
    { key: 'studio', label: t.lightStudio },
    { key: 'day', label: t.lightDay },
    { key: 'dusk', label: t.lightDusk },
    { key: 'night', label: t.lightNight },
  ];

  // Single WebGL instance smoothly expands into a fixed cinema modal (zero context leaks!)
  const wrapperClass = expanded
    ? 'fixed inset-6 md:inset-10 z-[100] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden'
    : 'bg-white shrink-0 flex flex-col';

  return (
    <>
      {expanded && (
        <div
          className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs z-[90]"
          onClick={onToggleExpand}
        />
      )}
      <div className={wrapperClass}>
        <div className="px-3.5 py-2 flex items-center justify-between border-b border-slate-100 shrink-0">
          <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
            {t.preview3dTitle}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setWind((w) => !w)}
              className="flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 text-[10.5px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {wind ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
              <span>{wind ? t.windOn : t.windOff}</span>
            </button>
            <button
              onClick={onToggleExpand}
              className="flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 text-[10.5px] font-medium text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition cursor-pointer"
              title={expanded ? t.collapse3d : t.expand3d}
            >
              {expanded ? (
                <Minimize2 className="w-2.5 h-2.5" />
              ) : (
                <Maximize2 className="w-2.5 h-2.5" />
              )}
              <span>{expanded ? t.collapse3d : t.expand3d}</span>
            </button>
          </div>
        </div>

        <div
          className={`relative w-full overflow-hidden ${expanded ? 'flex-1 min-h-0' : ''}`}
          style={expanded ? undefined : { height: `${height}px` }}
        >
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-white/92 backdrop-blur border border-slate-200/80 rounded-full p-0.5 shadow-xs">
            <Sun className="w-3 h-3 text-slate-400 ml-1.5 mr-0.5" />
            {lightModes.map((lm) => (
              <button
                key={lm.key}
                onClick={() => setLightMode(lm.key)}
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  lightMode === lm.key
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {lm.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
