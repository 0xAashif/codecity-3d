import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  AgentRole,
  AppMode,
  DiffAnalysisResult,
  GovernanceToggles,
  RepoPreset,
  SelectionTarget,
  ThemeMode,
} from '../types/city';
import { STORY_CHAPTERS } from '../types/city';
import { buildCityLayout } from '../utils/cityLayout';
import { buildAgentRig, type AgentRig } from '../utils/agentMeshBuilder';
import {
  createContactShadowTexture,
  createDistrictLabelTexture,
  createFileBadgeSprite,
  createGroundGridTexture,
  createWindowFacadeTexture,
} from '../utils/cityTextures';

export type CodeCityCanvasHandle = {
  captureSnapshotPng: (meta: {
    repoName: string;
    fileCount: number;
    edgeCount: number;
    theme: ThemeMode;
  }) => string | null;
};

export type CodeCityCanvasProps = {
  preset: RepoPreset;
  theme: ThemeMode;
  mode: AppMode;
  chapterIndex: number;
  highlightRole: AgentRole | 'ALL';
  governance: GovernanceToggles;
  diffResult: DiffAnalysisResult | null;
  flaggedFileIds: string[];
  selection: SelectionTarget;
  cameraResetSignal: number;
  onSelect: (target: SelectionTarget) => void;
  onContextLost?: () => void;
};

type BuildingVisual = {
  fileId: string;
  group: THREE.Group;
  baseX: number;
  baseY: number;
  baseZ: number;
  height: number;
  isModified: boolean;
  isIdempotentSensitive: boolean;
  facadeMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  lockRing: THREE.Mesh;
  shieldRing: THREE.Mesh;
  securityRing: THREE.Mesh;
  beaconLight: THREE.Mesh;
  badgeSprite: THREE.Sprite;
  hitMesh: THREE.Mesh;
};

type EdgeVisual = {
  edgeId: string;
  from: string;
  to: string;
  curve: THREE.CatmullRomCurve3;
  tubeMat: THREE.MeshStandardMaterial;
  packetMesh: THREE.Mesh;
  packetMat: THREE.MeshBasicMaterial;
  speed: number;
  phase: number;
};

type AgentVisual = {
  agentId: string;
  role: AgentRole;
  rig: AgentRig;
  routeEdgeIds: string[];
  routeIndex: number;
  progress: number;
  speed: number;
};

const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _colorTmp = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
      if ('geometry' in obj && obj.geometry instanceof THREE.BufferGeometry) {
        obj.geometry.dispose();
      }
      const mat = obj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          disposeMaterialTextures(m);
          m.dispose();
        });
      } else if (mat) {
        disposeMaterialTextures(mat);
        mat.dispose();
      }
    }
  });
}

function disposeMaterialTextures(material: THREE.Material): void {
  const mat = material as THREE.MeshStandardMaterial & THREE.SpriteMaterial;
  if (mat.map) mat.map.dispose();
  if (mat.bumpMap) mat.bumpMap.dispose();
  if (mat.roughnessMap) mat.roughnessMap.dispose();
}

export const CodeCityCanvas = forwardRef<CodeCityCanvasHandle, CodeCityCanvasProps>(
  function CodeCityCanvas(
    {
      preset,
      theme,
      mode,
      chapterIndex,
      highlightRole,
      governance,
      diffResult,
      flaggedFileIds,
      selection,
      cameraResetSignal,
      onSelect,
      onContextLost,
    },
    ref,
  ) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Store latest React state inside refs so the WebGLRenderer mounts exactly once.
  const stateRef = useRef({
    preset,
    theme,
    mode,
    chapterIndex,
    highlightRole,
    governance,
    diffResult,
    flaggedFileIds,
    selection,
  });
  stateRef.current = {
    preset,
    theme,
    mode,
    chapterIndex,
    highlightRole,
    governance,
    diffResult,
    flaggedFileIds,
    selection,
  };

  const callbacksRef = useRef({ onSelect, onContextLost });
  callbacksRef.current = { onSelect, onContextLost };

  // Imperative hooks registered by the Three.js mount effect
  const rebuildCityRef = useRef<(() => void) | null>(null);
  const resetCamRef = useRef<(() => void) | null>(null);
  const captureRef = useRef<CodeCityCanvasHandle['captureSnapshotPng'] | null>(null);
  const hoveredAgentIdRef = useRef<string | null>(null);
  const hoveredFileIdRef = useRef<string | null>(null);
  const userOrbitedRef = useRef(false);

  useImperativeHandle(ref, () => ({
    captureSnapshotPng: (meta) => captureRef.current?.(meta) ?? null,
  }));

  // Trigger city rebuild whenever preset or theme changes
  useEffect(() => {
    rebuildCityRef.current?.();
  }, [preset.id, preset.name, theme]);

  // Reset camera when mode returns to story/control or user hits Reset View
  useEffect(() => {
    userOrbitedRef.current = false;
    resetCamRef.current?.();
  }, [mode, chapterIndex, cameraResetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL is unavailable on this device. Switch to 2D Lite mode.');
      callbacksRef.current.onContextLost?.();
      return;
    }

    const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('data-testid', 'codecity-webgl-canvas');
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Graphics context paused. Switch to 2D Lite view.');
      callbacksRef.current.onContextLost?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b10);
    scene.fog = new THREE.FogExp2(0x090b10, 0.0145);

    // Studio environment reflections (RoomEnvironment + PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.5, 220);
    camera.position.set(28, 22, 30);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 68;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.target.set(0, 2.2, 0);

    controls.addEventListener('start', () => {
      userOrbitedRef.current = true;
    });

    // Warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xcce4ff, 0x161b26, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
    keyLight.position.set(22, 34, 24);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.camera.left = -26;
    keyLight.shadow.camera.right = 26;
    keyLight.shadow.camera.top = 26;
    keyLight.shadow.camera.bottom = -26;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
    rimLight.position.set(-24, 18, -22);
    scene.add(rimLight);

    // Subtle ground drafting plane
    const groundGroup = new THREE.Group();
    scene.add(groundGroup);

    const cityGroup = new THREE.Group();
    scene.add(cityGroup);

    let groundMesh: THREE.Mesh | null = null;
    let buildingVisuals: BuildingVisual[] = [];
    let edgeVisuals: EdgeVisual[] = [];
    let agentVisuals: AgentVisual[] = [];
    let pickables: THREE.Object3D[] = [];
    const edgeById = new Map<string, EdgeVisual>();

    const contactShadowTex = createContactShadowTexture();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const applyThemeLighting = (t: ThemeMode) => {
      if (t === 'dark') {
        scene.background = new THREE.Color(0x090b10);
        scene.fog = new THREE.FogExp2(0x090b10, 0.0155);
        hemiLight.color.setHex(0x93c5fd);
        hemiLight.groundColor.setHex(0x090b10);
        hemiLight.intensity = 0.78;
        keyLight.color.setHex(0xfff1dc);
        keyLight.intensity = 1.95;
        rimLight.color.setHex(0x38bdf8);
        rimLight.intensity = 0.85;
        renderer.toneMappingExposure = 1.12;
      } else {
        scene.background = new THREE.Color(0xede8dd);
        scene.fog = new THREE.FogExp2(0xede8dd, 0.0075);
        hemiLight.color.setHex(0xfffaf0);
        hemiLight.groundColor.setHex(0xb8ae9c);
        hemiLight.intensity = 0.64;
        keyLight.color.setHex(0xfff2dc);
        keyLight.intensity = 1.48;
        rimLight.color.setHex(0x64748b);
        rimLight.intensity = 0.62;
        renderer.toneMappingExposure = 0.92;
      }
    };

    const rebuildCity = () => {
      const { preset: activePreset, theme: activeTheme } = stateRef.current;
      applyThemeLighting(activeTheme);

      // Clear previous ground mesh
      if (groundMesh) {
        disposeObjectTree(groundMesh);
        groundGroup.remove(groundMesh);
        groundMesh = null;
      }

      const groundTex = createGroundGridTexture(activeTheme, maxAniso);
      const groundMat = new THREE.MeshStandardMaterial({
        map: groundTex,
        color: 0xffffff,
        roughness: activeTheme === 'dark' ? 0.88 : 0.94,
        metalness: 0.06,
      });
      groundMesh = new THREE.Mesh(new THREE.CircleGeometry(68, 64), groundMat);
      groundMesh.rotation.x = -Math.PI / 2;
      groundMesh.position.y = 0;
      groundMesh.receiveShadow = true;
      groundGroup.add(groundMesh);

      // Clear previous city meshes cleanly
      disposeObjectTree(cityGroup);
      while (cityGroup.children.length > 0) {
        cityGroup.remove(cityGroup.children[0]);
      }

      buildingVisuals = [];
      edgeVisuals = [];
      agentVisuals = [];
      pickables = [];
      edgeById.clear();

      const layout = buildCityLayout(activePreset);

      // 1. Hexagonal stepped district pads
      layout.districts.forEach((district) => {
        const padGroup = new THREE.Group();
        padGroup.position.set(district.x, 0, district.z);

        const baseHexMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(
            activeTheme === 'dark' ? district.folder.colorDark : district.folder.colorLight,
          ),
          roughness: activeTheme === 'dark' ? 0.72 : 0.88,
          metalness: activeTheme === 'dark' ? 0.2 : 0.04,
        });

        const accentTrimMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(district.folder.accent),
          roughness: 0.28,
          metalness: 0.65,
          emissive: new THREE.Color(district.folder.accent),
          emissiveIntensity: activeTheme === 'dark' ? 0.32 : 0.14,
        });

        // Lower wide plinth
        const lowerPad = new THREE.Mesh(
          new THREE.CylinderGeometry(district.radius, district.radius + 0.35, 0.36, 6),
          baseHexMat,
        );
        lowerPad.position.y = 0.18;
        lowerPad.receiveShadow = true;
        padGroup.add(lowerPad);

        // Upper stepped pad
        const upperPad = new THREE.Mesh(
          new THREE.CylinderGeometry(district.radius - 0.38, district.radius - 0.22, 0.36, 6),
          baseHexMat,
        );
        upperPad.position.y = 0.54;
        upperPad.receiveShadow = true;
        padGroup.add(upperPad);

        // Glowing architectural chamfer ring around district edge
        const edgeRing = new THREE.Mesh(
          new THREE.RingGeometry(district.radius - 0.42, district.radius - 0.3, 6),
          accentTrimMat,
        );
        edgeRing.rotation.x = -Math.PI / 2;
        edgeRing.rotation.z = Math.PI / 6;
        edgeRing.position.y = 0.735;
        padGroup.add(edgeRing);

        // Grounded flat district label apron positioned cleanly outside the hex rim
        const labelTex = createDistrictLabelTexture(
          district.folder.label,
          district.folder.accent,
          activeTheme,
        );
        const labelPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(3.9, 0.96),
          new THREE.MeshBasicMaterial({
            map: labelTex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
          }),
        );
        labelPlane.rotation.x = -Math.PI / 2;
        const outwardAngle = Math.atan2(district.z, district.x);
        labelPlane.position.set(
          Math.cos(outwardAngle) * (district.radius + 0.55),
          0.16,
          Math.sin(outwardAngle) * (district.radius + 0.55),
        );
        padGroup.add(labelPlane);

        cityGroup.add(padGroup);
      });

      // 2. Architectural composite buildings scaled by LOC & complexity
      layout.buildings.forEach((b, idx) => {
        const folder = activePreset.folders.find((f) => f.id === b.file.folderId);
        const accentHex = folder?.accent ?? '#38BDF8';
        const bGroup = new THREE.Group();
        bGroup.position.set(b.x, b.y, b.z);

        // Contact shadow disc
        const shadowDisc = new THREE.Mesh(
          new THREE.PlaneGeometry(b.width * 1.9, b.depth * 1.9),
          new THREE.MeshBasicMaterial({
            map: contactShadowTex,
            transparent: true,
            opacity: activeTheme === 'dark' ? 0.55 : 0.25,
            depthWrite: false,
          }),
        );
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.y = 0.02;
        bGroup.add(shadowDisc);

        const plinthMat = new THREE.MeshStandardMaterial({
          color: activeTheme === 'dark' ? 0x1e293b : 0xa89f8e,
          roughness: 0.86,
          metalness: 0.1,
        });

        const facadeTex = createWindowFacadeTexture(activeTheme, accentHex, maxAniso, idx + 3);
        const facadeMat = new THREE.MeshStandardMaterial({
          map: facadeTex,
          color: activeTheme === 'dark' ? 0xffffff : 0xded6c8,
          roughness: activeTheme === 'dark' ? 0.45 : 0.86,
          metalness: activeTheme === 'dark' ? 0.25 : 0.04,
          emissive: new THREE.Color(accentHex),
          emissiveIntensity: activeTheme === 'dark' ? 0.08 : 0.0,
        });

        const trimMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(accentHex),
          roughness: 0.24,
          metalness: 0.72,
          emissive: new THREE.Color(accentHex),
          emissiveIntensity: activeTheme === 'dark' ? 0.35 : 0.12,
        });

        // Stepped plinth foundation
        const plinth = new THREE.Mesh(
          new THREE.BoxGeometry(b.width + 0.3, 0.34, b.depth + 0.3),
          plinthMat,
        );
        plinth.position.y = 0.17;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        bGroup.add(plinth);

        // Primary tower core
        const mainH = b.height * (b.tiers >= 2 ? 0.72 : 0.92);
        const mainTower = new THREE.Mesh(
          new THREE.BoxGeometry(b.width, mainH, b.depth),
          facadeMat,
        );
        mainTower.position.y = 0.34 + mainH / 2;
        mainTower.castShadow = true;
        mainTower.receiveShadow = true;
        bGroup.add(mainTower);

        // Architectural setback tiers
        let topY = 0.34 + mainH;
        if (b.tiers >= 2) {
          const tierH = b.height * 0.22;
          const tierMesh = new THREE.Mesh(
            new THREE.BoxGeometry(b.width * 0.76, tierH, b.depth * 0.76),
            facadeMat,
          );
          tierMesh.position.y = topY + tierH / 2;
          tierMesh.castShadow = true;
          bGroup.add(tierMesh);
          topY += tierH;
        }
        if (b.tiers >= 3) {
          const crownH = b.height * 0.14;
          const crownMesh = new THREE.Mesh(
            new THREE.BoxGeometry(b.width * 0.5, crownH, b.depth * 0.5),
            plinthMat,
          );
          crownMesh.position.y = topY + crownH / 2;
          bGroup.add(crownMesh);
          topY += crownH;
        }

        // Cornice rim accent
        const cornice = new THREE.Mesh(
          new THREE.BoxGeometry(b.width + 0.14, 0.12, b.depth + 0.14),
          trimMat,
        );
        cornice.position.y = 0.34 + mainH + 0.04;
        bGroup.add(cornice);

        // Rooftop antenna / beacon spire
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.055, 0.75, 6),
          trimMat,
        );
        spire.position.set(b.width * 0.18, topY + 0.37, 0);
        bGroup.add(spire);

        const beaconLight = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 10, 10),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex) }),
        );
        beaconLight.position.set(b.width * 0.18, topY + 0.78, 0);
        bGroup.add(beaconLight);

        // Governance: Lease lock ring around building base
        const lockRing = new THREE.Mesh(
          new THREE.TorusGeometry(Math.max(b.width, b.depth) * 0.85, 0.065, 8, 28),
          new THREE.MeshBasicMaterial({
            color: 0x10b981,
            transparent: true,
            opacity: 0.9,
          }),
        );
        lockRing.rotation.x = Math.PI / 2;
        lockRing.position.y = 0.42;
        lockRing.visible = Boolean(b.file.defaultPrModified);
        bGroup.add(lockRing);

        // Governance: Idempotency shield ring mid-elevation
        const shieldRing = new THREE.Mesh(
          new THREE.TorusGeometry(Math.max(b.width, b.depth) * 0.92, 0.05, 8, 6),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.85,
          }),
        );
        shieldRing.rotation.x = Math.PI / 2;
        shieldRing.position.y = topY * 0.62;
        shieldRing.visible = Boolean(b.file.idempotentSensitive);
        bGroup.add(shieldRing);

        // Security: Crimson pulse ring shown when AgentShield flags this building
        const securityRing = new THREE.Mesh(
          new THREE.TorusGeometry(Math.max(b.width, b.depth) * 1.06, 0.075, 8, 28),
          new THREE.MeshBasicMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.92,
          }),
        );
        securityRing.rotation.x = Math.PI / 2;
        securityRing.position.y = 0.72;
        securityRing.visible = false;
        bGroup.add(securityRing);

        // Crisp rooftop file badge sprite
        const badgeSprite = createFileBadgeSprite(b.file.name, accentHex, activeTheme);
        badgeSprite.position.set(0, topY + 1.48, 0);
        bGroup.add(badgeSprite);

        // Invisible hit proxy for smooth raycasting
        const hitMesh = new THREE.Mesh(
          new THREE.BoxGeometry(b.width + 0.45, topY + 0.8, b.depth + 0.45),
          new THREE.MeshBasicMaterial({ visible: false }),
        );
        hitMesh.position.y = (topY + 0.8) / 2;
        hitMesh.userData = { pickType: 'building', fileId: b.file.id };
        bGroup.add(hitMesh);
        pickables.push(hitMesh);

        cityGroup.add(bGroup);

        buildingVisuals.push({
          fileId: b.file.id,
          group: bGroup,
          baseX: b.x,
          baseY: b.y,
          baseZ: b.z,
          height: topY,
          isModified: Boolean(b.file.defaultPrModified),
          isIdempotentSensitive: Boolean(b.file.idempotentSensitive),
          facadeMat,
          trimMat,
          lockRing,
          shieldRing,
          securityRing,
          beaconLight,
          badgeSprite,
          hitMesh,
        });
      });

      // 3. Curved glowing 3D bridges (CatmullRomCurve3 + flowing packets)
      layout.edges.forEach((edgeLayout, idx) => {
        const vectors = edgeLayout.points.map(([px, py, pz]) => new THREE.Vector3(px, py, pz));
        const curve = new THREE.CatmullRomCurve3(vectors);
        const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.065, 6, false);

        const baseColor =
          edgeLayout.edge.kind === 'event'
            ? 0xf59e0b
            : edgeLayout.edge.kind === 'schema'
              ? 0x8b5cf6
              : 0x06b6d4;

        const tubeMat = new THREE.MeshStandardMaterial({
          color: baseColor,
          emissive: baseColor,
          emissiveIntensity: activeTheme === 'dark' ? 0.55 : 0.2,
          roughness: 0.35,
          metalness: 0.4,
          transparent: true,
          opacity: activeTheme === 'dark' ? 0.72 : 0.82,
        });

        const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
        cityGroup.add(tubeMesh);

        // Animated data packet traveling along the curve
        const packetMat = new THREE.MeshBasicMaterial({
          color: activeTheme === 'dark' ? 0xf8fafc : baseColor,
        });
        const packetMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), packetMat);
        cityGroup.add(packetMesh);

        const visual: EdgeVisual = {
          edgeId: edgeLayout.edge.id,
          from: edgeLayout.edge.from,
          to: edgeLayout.edge.to,
          curve,
          tubeMat,
          packetMesh,
          packetMat,
          speed: 0.16 + (idx % 5) * 0.032,
          phase: (idx * 0.29) % 1,
        };
        edgeVisuals.push(visual);
        edgeById.set(visual.edgeId, visual);
      });

      // 4. Composite role-labeled AI agent citizens
      activePreset.agents.forEach((agent, idx) => {
        const rig = buildAgentRig(agent, activeTheme);
        cityGroup.add(rig.group);
        pickables.push(rig.hitMesh);

        agentVisuals.push({
          agentId: agent.id,
          role: agent.role,
          rig,
          routeEdgeIds: agent.routeEdgeIds.filter((eid) => edgeById.has(eid)),
          routeIndex: idx % Math.max(1, agent.routeEdgeIds.length),
          progress: (idx * 0.22) % 1,
          speed: agent.speed,
        });
      });

      // Position agents immediately so first paint shows living citizens on bridges
      updateAgents(0.016, 0);
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    };

    const updateAgents = (dt: number, elapsed: number) => {
      const {
        highlightRole: roleFilter,
        governance: gov,
        selection: sel,
        flaggedFileIds: flaggedIds,
      } = stateRef.current;
      const flaggedSet = new Set(flaggedIds);
      const flaggedBuildings = flaggedIds.length > 0
        ? buildingVisuals.filter((bv) => flaggedSet.has(bv.fileId))
        : [];
      const effectiveCascade =
        stateRef.current.mode === 'story'
          ? Boolean(STORY_CHAPTERS[stateRef.current.chapterIndex]?.forceCascade)
          : gov.cascadeActive;

      const speedMult = effectiveCascade ? 1.85 : 1;
      const camDist = camera.position.distanceTo(controls.target);
      const isZoomedOut = camDist > 30;

      // Update building file badge visibility with zoom-based LOD so skyline stays uncluttered
      for (let i = 0; i < buildingVisuals.length; i++) {
        const bv = buildingVisuals[i];
        const isSel = sel?.kind === 'building' && sel.fileId === bv.fileId;
        const isHov = hoveredFileIdRef.current === bv.fileId;
        const isFlagged = flaggedSet.has(bv.fileId);
        const showFileBadge = !isZoomedOut || isSel || isHov || bv.isModified || isFlagged;
        bv.badgeSprite.visible = showFileBadge;
        bv.badgeSprite.material.opacity = isSel || isHov || isFlagged ? 1 : isZoomedOut ? 0.55 : 0.92;
      }

      for (let i = 0; i < agentVisuals.length; i++) {
        const av = agentVisuals[i];

        // Route SECURITY citizen directly around flagged buildings when findings exist
        if (av.role === 'SECURITY' && flaggedBuildings.length > 0) {
          const targetIdx = Math.floor(elapsed * 0.24) % flaggedBuildings.length;
          const targetB = flaggedBuildings[targetIdx];
          const orbitAngle = elapsed * 1.45;
          const orbitRadius = 2.15;
          _vec3.set(
            targetB.baseX + Math.cos(orbitAngle) * orbitRadius,
            targetB.baseY + Math.min(3.4, targetB.height * 0.55) + Math.sin(elapsed * 3.2) * 0.14,
            targetB.baseZ + Math.sin(orbitAngle) * orbitRadius,
          );
          av.rig.group.position.lerp(_vec3, Math.min(1, dt * 4.5));
          av.rig.group.lookAt(targetB.baseX, av.rig.group.position.y, targetB.baseZ);
        } else {
          const edgeId = av.routeEdgeIds[av.routeIndex];
          const edgeVis = edgeId ? edgeById.get(edgeId) : undefined;

          if (edgeVis) {
            av.progress += dt * av.speed * speedMult;
            if (av.progress >= 1) {
              av.progress -= 1;
              av.routeIndex = (av.routeIndex + 1) % av.routeEdgeIds.length;
            }
            edgeVis.curve.getPointAt(Math.min(1, Math.max(0, av.progress)), _vec3);
            av.rig.group.position.copy(_vec3);
            // Slight bobbing while traveling
            av.rig.group.position.y += 0.14 + Math.sin(elapsed * 4 + i) * 0.08;

            // Face forward along bridge tangent
            edgeVis.curve.getTangentAt(Math.min(1, Math.max(0, av.progress)), _vec3B);
            _lookTarget.copy(av.rig.group.position).add(_vec3B);
            av.rig.group.lookAt(_lookTarget.x, av.rig.group.position.y, _lookTarget.z);
          }
        }

        // Rotate unique role silhouette accent
        av.rig.roleAccentMesh.rotation.y += dt * (av.role === 'RESEARCHER' || av.role === 'SECURITY' ? 2.4 : 1.1);

        const isRoleMatch = roleFilter === 'ALL' || av.role === roleFilter;
        const isSoloed = roleFilter !== 'ALL' && av.role === roleFilter;
        const isSelected = sel?.kind === 'agent' && sel.agentId === av.agentId;
        const isHovered = hoveredAgentIdRef.current === av.agentId;
        const expandPill = !isZoomedOut || isSoloed || isSelected || isHovered;

        // Vertical offset separation so nearby agent pill badges never stack on top of each other
        const baseBadgeY = 2.38 + (i % 3) * 0.65;
        av.rig.badgeSprite.position.y = THREE.MathUtils.damp(
          av.rig.badgeSprite.position.y,
          isSelected || isHovered ? baseBadgeY + 0.55 : baseBadgeY,
          8,
          dt,
        );
        av.rig.badgeSprite.visible = expandPill;
        av.rig.dotSprite.visible = !expandPill;

        av.rig.badgeSprite.material.opacity = isRoleMatch || isSelected || isHovered ? 1 : 0.18;
        av.rig.dotSprite.material.opacity = isRoleMatch || isSelected || isHovered ? 0.96 : 0.2;
        av.rig.bodyMaterial.opacity = isRoleMatch || isSelected || isHovered ? 1 : 0.25;
        av.rig.bodyMaterial.transparent = !(isRoleMatch || isSelected || isHovered);
        av.rig.accentMaterial.emissiveIntensity = isSelected || isHovered
          ? 1.5
          : effectiveCascade && av.role === 'CODER'
            ? 1.4
            : isRoleMatch
              ? 0.9
              : 0.12;
      }
    };

    const resetCameraGoal = () => {
      const { mode: activeMode, chapterIndex: chIdx } = stateRef.current;
      const chapter = STORY_CHAPTERS[chIdx] ?? STORY_CHAPTERS[0];
      _camGoal.set(chapter.cameraOffset[0], chapter.cameraOffset[1], chapter.cameraOffset[2]);
      _lookTarget.set(chapter.lookAt[0], chapter.lookAt[1], chapter.lookAt[2]);
      if (activeMode === 'control' && userOrbitedRef.current) {
        return;
      }
    };

    const captureSnapshot: CodeCityCanvasHandle['captureSnapshotPng'] = (meta) => {
      try {
        // Immediate render right before toDataURL so drawing buffer is guaranteed fresh
        renderer.render(scene, camera);
        const srcCanvas = renderer.domElement;
        const outW = srcCanvas.width || 1280;
        const outH = srcCanvas.height || 720;
        const badgeH = Math.max(64, Math.round(outH * 0.085));

        const composite = document.createElement('canvas');
        composite.width = outW;
        composite.height = outH;
        const ctx = composite.getContext('2d');
        if (!ctx) return srcCanvas.toDataURL('image/png');

        ctx.drawImage(srcCanvas, 0, 0, outW, outH);

        // Sleek editorial bottom branding strip
        const y = outH - badgeH;
        ctx.fillStyle = meta.theme === 'dark' ? 'rgba(9, 11, 16, 0.92)' : 'rgba(244, 241, 234, 0.94)';
        ctx.fillRect(0, y, outW, badgeH);
        ctx.fillStyle = meta.theme === 'dark' ? 'rgba(245, 158, 11, 0.65)' : 'rgba(24, 24, 27, 0.25)';
        ctx.fillRect(0, y, outW, 2);

        const padX = Math.max(24, Math.round(outW * 0.025));
        const textMain = meta.theme === 'dark' ? '#F8FAFC' : '#18181B';
        const textMuted = meta.theme === 'dark' ? '#94A3B8' : '#52525B';

        ctx.fillStyle = textMain;
        ctx.font = `700 ${Math.max(16, Math.round(badgeH * 0.34))}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(meta.repoName, padX, y + badgeH * 0.38);

        ctx.fillStyle = textMuted;
        ctx.font = `500 ${Math.max(12, Math.round(badgeH * 0.22))}px ui-monospace, SFMono-Regular, monospace`;
        ctx.fillText(
          `${meta.fileCount} files  ·  ${meta.edgeCount} dependency bridges  ·  Zero Source Stored`,
          padX,
          y + badgeH * 0.72,
        );

        ctx.fillStyle = '#F59E0B';
        ctx.font = `700 ${Math.max(15, Math.round(badgeH * 0.3))}px ui-sans-serif, system-ui, sans-serif`;
        ctx.textAlign = 'right';
        ctx.fillText('CodeCity 3D', outW - padX, y + badgeH * 0.5);

        return composite.toDataURL('image/png');
      } catch {
        return null;
      }
    };

    rebuildCityRef.current = rebuildCity;
    resetCamRef.current = resetCameraGoal;
    captureRef.current = captureSnapshot;

    rebuildCity();
    resetCameraGoal();

    // Pointer click-to-inspect (ignores drags)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moveDist > 6) return; // User was orbiting/panning

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length === 0) {
        callbacksRef.current.onSelect(null);
        return;
      }

      const data = hits[0].object.userData as {
        pickType?: string;
        fileId?: string;
        agentId?: string;
      };
      if (data.pickType === 'building' && data.fileId) {
        callbacksRef.current.onSelect({ kind: 'building', fileId: data.fileId });
      } else if (data.pickType === 'agent' && data.agentId) {
        callbacksRef.current.onSelect({ kind: 'agent', agentId: data.agentId });
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Throttled hover raycast so hovering any citizen or building expands its full badge
    let lastHoverAt = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverAt < 90) return;
      lastHoverAt = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length === 0) {
        hoveredAgentIdRef.current = null;
        hoveredFileIdRef.current = null;
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      const data = hits[0].object.userData as {
        pickType?: string;
        fileId?: string;
        agentId?: string;
      };
      hoveredAgentIdRef.current = data.pickType === 'agent' ? (data.agentId ?? null) : null;
      hoveredFileIdRef.current = data.pickType === 'building' ? (data.fileId ?? null) : null;
      renderer.domElement.style.cursor = 'pointer';
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Animation loop (paced via afterDraw on software WebGL)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const {
        mode: activeMode,
        chapterIndex: chIdx,
        theme: activeTheme,
        governance: gov,
        diffResult: activeDiff,
        flaggedFileIds: activeFlaggedIds,
        selection: sel,
      } = stateRef.current;

      const effectiveCascade =
        activeMode === 'story'
          ? Boolean(STORY_CHAPTERS[chIdx]?.forceCascade)
          : gov.cascadeActive;

      const matchedSet = new Set(activeDiff?.matchedFileIds ?? []);
      const impactedFileSet = new Set(activeDiff?.impactedFileIds ?? []);
      const impactedEdgeSet = new Set(activeDiff?.impactedEdgeIds ?? []);
      const flaggedSet = new Set(activeFlaggedIds);
      const hasDiff = Boolean(activeDiff && activeDiff.matchedFileIds.length > 0);

      // Update buildings (Explode PR elevation, lease locks, idempotency shields, security pulse rings, cascade alerts)
      for (let i = 0; i < buildingVisuals.length; i++) {
        const bv = buildingVisuals[i];
        const isDiffMatch = matchedSet.has(bv.fileId);
        const isDiffImpact = impactedFileSet.has(bv.fileId);
        const isSecurityFlagged = flaggedSet.has(bv.fileId);
        const isPrActive = hasDiff ? isDiffMatch : bv.isModified;
        const isSelected = sel?.kind === 'building' && sel.fileId === bv.fileId;

        const targetY = gov.explodePr && isPrActive ? bv.baseY + 2.35 : bv.baseY;
        bv.group.position.y = THREE.MathUtils.damp(bv.group.position.y, targetY, 6, dt);

        // Lock ring state
        const showLock = isPrActive || (effectiveCascade && bv.isModified);
        bv.lockRing.visible = showLock;
        if (showLock) {
          const mat = bv.lockRing.material as THREE.MeshBasicMaterial;
          if (!gov.leaseLock || effectiveCascade) {
            mat.color.setHex(0xf43f5e);
            const pulseScale = 1 + Math.abs(Math.sin(elapsed * 6.5 + i)) * 0.24;
            bv.lockRing.scale.set(pulseScale, pulseScale, 1);
          } else {
            mat.color.setHex(0x10b981);
            bv.lockRing.scale.set(1, 1, 1);
          }
        }

        // Crimson Security Audit pulse ring
        bv.securityRing.visible = isSecurityFlagged;
        if (isSecurityFlagged) {
          const secScale = 1 + Math.abs(Math.sin(elapsed * 4.8 + i)) * 0.28;
          bv.securityRing.scale.set(secScale, secScale, 1);
          const secMat = bv.securityRing.material as THREE.MeshBasicMaterial;
          secMat.opacity = 0.55 + Math.abs(Math.sin(elapsed * 4.8 + i)) * 0.42;
        }

        // Idempotency shield ring
        bv.shieldRing.visible = bv.isIdempotentSensitive && (gov.idempotencyShield || effectiveCascade);
        if (bv.shieldRing.visible) {
          const smat = bv.shieldRing.material as THREE.MeshBasicMaterial;
          smat.color.setHex(effectiveCascade || !gov.idempotencyShield ? 0xf59e0b : 0x38bdf8);
          bv.shieldRing.rotation.z = elapsed * (gov.idempotencyShield ? 0.6 : 2.2);
        }

        // Building facade emissive highlighting
        if (effectiveCascade && (bv.isModified || bv.isIdempotentSensitive)) {
          bv.facadeMat.emissive.setHex(activeTheme === 'dark' ? 0xef4444 : 0x991b1b);
          const amp = activeTheme === 'dark' ? 0.45 : 0.14;
          const base = activeTheme === 'dark' ? 0.25 : 0.08;
          bv.facadeMat.emissiveIntensity = base + Math.abs(Math.sin(elapsed * 7 + i)) * amp;
        } else if (isSelected) {
          bv.facadeMat.emissive.setHex(0xf59e0b);
          bv.facadeMat.emissiveIntensity = activeTheme === 'dark' ? 0.48 : 0.22;
        } else if (isSecurityFlagged) {
          bv.facadeMat.emissive.setHex(activeTheme === 'dark' ? 0xef4444 : 0x991b1b);
          bv.facadeMat.emissiveIntensity = activeTheme === 'dark'
            ? 0.24 + Math.abs(Math.sin(elapsed * 4.2 + i)) * 0.22
            : 0.1;
        } else if (isDiffMatch) {
          bv.facadeMat.emissive.setHex(0xf59e0b);
          bv.facadeMat.emissiveIntensity = activeTheme === 'dark' ? 0.42 : 0.18;
        } else if (isDiffImpact) {
          bv.facadeMat.emissive.setHex(0x06b6d4);
          bv.facadeMat.emissiveIntensity = activeTheme === 'dark' ? 0.24 : 0.12;
        } else {
          bv.facadeMat.emissive.setHex(activeTheme === 'dark' ? 0x1e293b : 0x000000);
          bv.facadeMat.emissiveIntensity = activeTheme === 'dark' ? 0.08 : 0;
        }
      }

      // Update curved bridges & data packets
      for (let i = 0; i < edgeVisuals.length; i++) {
        const ev = edgeVisuals[i];
        const isImpacted = impactedEdgeSet.has(ev.edgeId);
        const speedBoost = effectiveCascade ? 2.4 : isImpacted ? 1.65 : 1;
        ev.phase = (ev.phase + dt * ev.speed * speedBoost) % 1;
        ev.curve.getPointAt(ev.phase, _vec3);
        ev.packetMesh.position.copy(_vec3);

        if (effectiveCascade) {
          ev.tubeMat.color.setHex(activeTheme === 'dark' ? 0xef4444 : 0xdc2626);
          ev.tubeMat.emissive.setHex(activeTheme === 'dark' ? 0xef4444 : 0x991b1b);
          ev.tubeMat.emissiveIntensity =
            activeTheme === 'dark'
              ? 0.75 + Math.abs(Math.sin(elapsed * 8 + i)) * 0.6
              : 0.28 + Math.abs(Math.sin(elapsed * 8 + i)) * 0.18;
          ev.packetMat.color.setHex(activeTheme === 'dark' ? 0xfecaca : 0x7f1d1d);
          ev.tubeMat.opacity = 0.94;
        } else if (isImpacted || (gov.explodePr && (matchedSet.has(ev.from) || matchedSet.has(ev.to)))) {
          ev.tubeMat.color.setHex(activeTheme === 'dark' ? 0xf59e0b : 0xd97706);
          ev.tubeMat.emissive.setHex(activeTheme === 'dark' ? 0xf59e0b : 0xb45309);
          ev.tubeMat.emissiveIntensity = activeTheme === 'dark' ? 0.95 : 0.3;
          ev.packetMat.color.setHex(activeTheme === 'dark' ? 0xfef08a : 0x78350f);
          ev.tubeMat.opacity = 0.96;
        } else {
          _colorTmp.setHex(i % 3 === 0 ? 0xf59e0b : i % 3 === 1 ? 0x8b5cf6 : 0x06b6d4);
          ev.tubeMat.color.copy(_colorTmp);
          ev.tubeMat.emissive.copy(_colorTmp);
          ev.tubeMat.emissiveIntensity = activeTheme === 'dark' ? 0.5 : 0.16;
          ev.packetMat.color.setHex(activeTheme === 'dark' ? 0xf8fafc : _colorTmp.getHex());
          ev.tubeMat.opacity = hasDiff ? 0.22 : activeTheme === 'dark' ? 0.72 : 0.78;
        }
      }

      // Move role-labeled agent citizens along dependency bridges
      updateAgents(dt, elapsed);

      // Gentle breathing/orbiting camera choreography in Story mode or idle Control Room
      if (activeMode === 'story') {
        const ch = STORY_CHAPTERS[chIdx] ?? STORY_CHAPTERS[0];
        const swayAngle = Math.sin(elapsed * 0.24) * 0.18;
        const baseX = ch.cameraOffset[0];
        const baseZ = ch.cameraOffset[2];
        const rotX = baseX * Math.cos(swayAngle) - baseZ * Math.sin(swayAngle);
        const rotZ = baseX * Math.sin(swayAngle) + baseZ * Math.cos(swayAngle);
        _camGoal.set(rotX, ch.cameraOffset[1] + Math.sin(elapsed * 0.4) * 0.45, rotZ);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 3.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 3.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 3.2, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, ch.lookAt[0], 3.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, ch.lookAt[1], 3.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, ch.lookAt[2], 3.5, dt);
        camera.lookAt(controls.target);
      } else {
        if (!userOrbitedRef.current) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 3.0, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 3.0, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 3.0, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _lookTarget.x, 3.0, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _lookTarget.y, 3.0, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _lookTarget.z, 3.0, dt);
        }
        controls.update();
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();
      if (groundMesh) disposeObjectTree(groundMesh);
      disposeObjectTree(cityGroup);
      contactShadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      rebuildCityRef.current = null;
      resetCamRef.current = null;
      captureRef.current = null;
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#090B10] text-slate-200 p-6 text-center">
        <div className="max-w-md border border-slate-700/60 bg-slate-900/90 p-6 rounded-xl">
          <p className="text-base font-semibold mb-2">3D Viewport Unavailable</p>
          <p className="text-sm text-slate-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 h-full w-full overflow-hidden"
      aria-label="CodeCity 3D interactive city viewport"
    />
  );
  },
);
