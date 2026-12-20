import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
	buildParking3DLayout,
	buildSlotEntryCurve,
	DRIVE_AISLE_WIDTH,
	getOverviewCamera,
	getSlotFocusCamera,
	SLOT_LENGTH,
	SLOT_WIDTH,
} from './parkingCoordinates';
import {
	CAR_WHEELBASE,
	createBeaconBeamTexture,
	createContactShadowTexture,
	createFloatingBadgeTexture,
	createHeadlightConeTexture,
	createLabelTexture,
	createLowPolyCarGeometries,
	createProceduralAsphaltTextures,
	FRONT_WHEEL_Z,
	REAR_WHEEL_Z,
	WHEEL_RADIUS,
	WHEEL_TRACK_HALF_X,
} from './parkingGeometry';

const NOOP_RAYCAST = () => null;
const DRIVE_PAST_SEC = 0.85;
const REVERSE_IN_SEC = 1.15;
const TOTAL_ENTRY_SEC = DRIVE_PAST_SEC + REVERSE_IN_SEC;
const BEACON_PULSE_SEC = 2.8;

const LIGHT_PALETTE = {
	isDark: false,
	bg: '#cdd6e1',
	fog: '#cdd6e1',
	apron: '#b8c3cf',
	ground: '#7fa879',
	curb: '#94a3b8',
	road: '#7e8997',
	marking: '#e8eef5',
	slotAvailable: '#a6dfad',
	slotAvailableHover: '#86efac',
	slotOccupied: '#e2e8f0',
	slotSelectedActive: '#c81032',
	slotSelectedOther: '#fce8ec',
	occupiedCar: '#64748b',
	labelColor: '#0f2d52',
	labelSelectedColor: '#ffffff',
	ambientIntensity: 0.42,
	hemiIntensity: 0.62,
	keyLightIntensity: 1.05,
	fillLightIntensity: 0.34,
};

const DARK_PALETTE = {
	isDark: true,
	bg: '#111114',
	fog: '#111114',
	apron: '#16161b',
	ground: '#1b2621',
	curb: '#2d313a',
	road: '#1f232b',
	marking: '#5e6675',
	slotAvailable: '#2e6f49',
	slotAvailableHover: '#3e8e5e',
	slotOccupied: '#2a2e37',
	slotSelectedActive: '#c81032',
	slotSelectedOther: '#48222d',
	occupiedCar: '#475569',
	labelColor: '#e2e8f0',
	labelSelectedColor: '#ffffff',
	ambientIntensity: 0.35,
	hemiIntensity: 0.4,
	keyLightIntensity: 0.78,
	fillLightIntensity: 0.32,
};

const SDF_VERTEX = `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const SDF_FRAGMENT = `
uniform float uTime;
uniform float uSettle;
uniform float uIsDark;
uniform vec2 uPlaneSize;
uniform vec2 uHalfSlot;
uniform float uCornerRadius;
uniform vec3 uColor;
varying vec2 vUv;
float sdRoundBox(vec2 p, vec2 b, float r) {
	vec2 q = abs(p) - b + r;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
	vec2 p = (vUv - 0.5) * uPlaneSize;
	float d = sdRoundBox(p, uHalfSlot, uCornerRadius);
	float aa = max(fwidth(d), 0.015);
	float border = 1.0 - smoothstep(0.075 - aa, 0.075 + aa, abs(d));
	float outerGlow = exp(-max(d, 0.0) * 3.1) * step(-0.08, d) * 0.55;
	float activeAmt = 1.0 - uSettle;
	float angle = atan(p.y, p.x);
	float trace = pow(max(0.0, cos(angle * 2.0 - uTime * 3.8)), 7.0) * activeAmt;
	float traceRing = (1.0 - smoothstep(0.0, 0.14, abs(d))) * trace;
	float scanPos = sin(uTime * 3.1) * uHalfSlot.y * 0.92;
	float scanLine = exp(-pow((p.y - scanPos) * 5.2, 2.0)) * step(d, 0.0) * activeAmt * 0.42;
	float pulse = 1.0 + sin(uTime * 5.2) * 0.14 * activeAmt;
	float floorTint = smoothstep(0.0, -0.25, d) * mix(0.06, 0.18, uIsDark);
	float alpha = clamp((border * 0.95 + outerGlow * mix(0.45, 0.9, uIsDark) + traceRing * 0.95 + scanLine + floorTint) * pulse, 0.0, 1.0);
	if (alpha < 0.008) discard;
	vec3 hotWhite = vec3(1.0, 0.78, 0.82);
	vec3 col = mix(uColor, hotWhite, clamp(traceRing * 0.78 + scanLine * 0.55 + border * 0.25, 0.0, 0.9));
	gl_FragColor = vec4(col, alpha);
}
`;

const GUIDE_FRAGMENT = `
uniform float uTime;
uniform float uProgress;
uniform float uFade;
uniform float uIsDark;
uniform vec3 uColor;
uniform float uLengthUv;
varying vec2 vUv;
void main() {
	float along = vUv.x / max(uLengthUv, 0.001);
	float side = abs(vUv.y - 0.5) * 2.0;
	float edgeMask = 1.0 - smoothstep(0.68, 1.0, side);
	float rails = smoothstep(0.56, 0.72, side) * (1.0 - smoothstep(0.76, 0.94, side));
	float chevronCoord = fract(vUv.x * 1.45 - uTime * 2.6 + side * 0.42);
	float chevron = smoothstep(0.18, 0.34, chevronCoord) * (1.0 - smoothstep(0.46, 0.62, chevronCoord));
	chevron *= (1.0 - smoothstep(0.48, 0.84, side));
	float endFade = smoothstep(0.0, 0.09, along) * (1.0 - smoothstep(0.86, 1.0, along));
	float leadGlow = exp(-pow((along - uProgress) * 6.5, 2.0)) * 0.9;
	float alpha = (0.24 * edgeMask + rails * 0.82 + chevron * 0.95 + leadGlow * edgeMask) * endFade * uFade * mix(0.68, 0.92, uIsDark);
	if (alpha < 0.008) discard;
	vec3 hotTint = vec3(1.0, 0.72, 0.78);
	vec3 col = mix(uColor, hotTint, clamp(chevron * 0.65 + leadGlow * 0.5 + rails * 0.2, 0.0, 0.85));
	gl_FragColor = vec4(col, alpha);
}
`;

function readIsDark() {
	if (typeof document === 'undefined') return false;
	return document.documentElement.getAttribute('data-theme') === 'dark';
}

function getPalette() {
	return readIsDark() ? DARK_PALETTE : LIGHT_PALETTE;
}

function easeOutCubic(t) {
	return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
	return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpAngle(a, b, t) {
	let diff = b - a;
	while (diff > Math.PI) diff -= Math.PI * 2;
	while (diff < -Math.PI) diff += Math.PI * 2;
	return a + diff * t;
}

function createLightPoolTexture() {
	const size = 128;
	const canvas = document.createElement('canvas');
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.clearRect(0, 0, size, size);
		const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
		grad.addColorStop(0, 'rgba(254, 243, 199, 0.72)');
		grad.addColorStop(0.38, 'rgba(254, 243, 199, 0.32)');
		grad.addColorStop(0.72, 'rgba(254, 243, 199, 0.08)');
		grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, size, size);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

function createRowBadgeTexture(label) {
	const canvas = document.createElement('canvas');
	canvas.width = 160;
	canvas.height = 80;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = '#0f2d52';
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.fillStyle = '#c81032';
		ctx.fillRect(0, 0, 14, canvas.height);
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 34px Inter, Arial, sans-serif';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(label, canvas.width / 2 + 6, canvas.height / 2);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.needsUpdate = true;
	return tex;
}

function buildRibbonGeometry(curve, lengthScale = 1) {
	const segments = 48;
	const halfW = 0.72;
	const ribbonY = 0.04;
	const endT = 0.84;
	const count = segments + 1;
	const positions = new Float32Array(count * 2 * 3);
	const uvs = new Float32Array(count * 2 * 2);
	const indices = [];
	const p = new THREE.Vector3();
	const tan = new THREE.Vector3();
	const right = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);

	for (let i = 0; i < count; i++) {
		const frac = i / segments;
		const t = frac * endT;
		curve.getPointAt(t, p);
		curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)), tan);
		tan.y = 0;
		tan.normalize();
		right.crossVectors(up, tan).normalize();

		const v = i * 6;
		positions[v] = p.x - right.x * halfW;
		positions[v + 1] = ribbonY;
		positions[v + 2] = p.z - right.z * halfW;
		positions[v + 3] = p.x + right.x * halfW;
		positions[v + 4] = ribbonY;
		positions[v + 5] = p.z + right.z * halfW;

		const u = i * 4;
		uvs[u] = frac * lengthScale;
		uvs[u + 1] = 0;
		uvs[u + 2] = frac * lengthScale;
		uvs[u + 3] = 1;

		if (i < segments) {
			const a = i * 2;
			indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
		}
	}

	const geom = new THREE.BufferGeometry();
	geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
	geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
	geom.setIndex(indices);
	return geom;
}

function buildUserCarMesh(geoms, shadowTex, coneTex, bodyColor, isActive) {
	const root = new THREE.Group();
	root.name = isActive ? 'fluffy-user-car-active' : 'fluffy-user-car-other';

	const chassis = new THREE.Group();
	root.add(chassis);

	const bodyMat = new THREE.MeshPhysicalMaterial({
		color: bodyColor,
		roughness: 0.24,
		metalness: 0.35,
		clearcoat: 0.85,
		clearcoatRoughness: 0.14,
	});
	const glassMat = new THREE.MeshPhysicalMaterial({
		color: '#0f172a',
		roughness: 0.08,
		metalness: 0.55,
		clearcoat: 1.0,
	});
	const underMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 });
	const tireMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.88 });
	const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.72 });
	const headlightMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
	const taillightMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

	const bodyMesh = new THREE.Mesh(geoms.body, bodyMat);
	bodyMesh.userData.isOwnCar = true;
	chassis.add(bodyMesh);

	const glassMesh = new THREE.Mesh(geoms.glass, glassMat);
	glassMesh.userData.isOwnCar = true;
	chassis.add(glassMesh);

	const roofMesh = new THREE.Mesh(geoms.roof, bodyMat);
	roofMesh.userData.isOwnCar = true;
	chassis.add(roofMesh);

	const underMesh = new THREE.Mesh(geoms.underbody, underMat);
	underMesh.position.set(0, 0.26, 0);
	chassis.add(underMesh);

	const mirrorL = new THREE.Mesh(geoms.mirror, bodyMat);
	mirrorL.position.set(-0.92, 0.86, 0.62);
	chassis.add(mirrorL);
	const mirrorR = new THREE.Mesh(geoms.mirror, bodyMat);
	mirrorR.position.set(0.92, 0.86, 0.62);
	chassis.add(mirrorR);

	const headlight = new THREE.Mesh(geoms.headlightBar, headlightMat);
	headlight.position.set(0, 0.52, 1.98);
	chassis.add(headlight);

	const taillight = new THREE.Mesh(geoms.taillightBar, taillightMat);
	taillight.position.set(0, 0.62, -1.96);
	chassis.add(taillight);

	const wheels = [];
	const wheelCoords = [
		{ x: -WHEEL_TRACK_HALF_X, z: FRONT_WHEEL_Z, isFront: true },
		{ x: WHEEL_TRACK_HALF_X, z: FRONT_WHEEL_Z, isFront: true },
		{ x: -WHEEL_TRACK_HALF_X, z: REAR_WHEEL_Z, isFront: false },
		{ x: WHEEL_TRACK_HALF_X, z: REAR_WHEEL_Z, isFront: false },
	];
	wheelCoords.forEach((wc) => {
		const pivot = new THREE.Group();
		pivot.position.set(wc.x, WHEEL_RADIUS, wc.z);
		const spin = new THREE.Group();
		const tire = new THREE.Mesh(geoms.tire, tireMat);
		const rim = new THREE.Mesh(geoms.rim, rimMat);
		spin.add(tire, rim);
		pivot.add(spin);
		root.add(pivot);
		wheels.push({ pivot, spin, isFront: wc.isFront });
	});

	const shadowMat = new THREE.MeshBasicMaterial({
		map: shadowTex,
		transparent: true,
		opacity: 0.5,
		depthWrite: false,
	});
	const shadow = new THREE.Mesh(geoms.shadow, shadowMat);
	shadow.position.set(0, 0.025, 0);
	shadow.raycast = NOOP_RAYCAST;
	root.add(shadow);

	const coneMat = new THREE.MeshBasicMaterial({
		map: coneTex,
		transparent: true,
		opacity: 0,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
	});
	const cone = new THREE.Mesh(geoms.headlightCone, coneMat);
	cone.position.set(0, 0.04, 4.35);
	cone.raycast = NOOP_RAYCAST;
	root.add(cone);

	return {
		root,
		chassis,
		wheels,
		bodyMat,
		headlightMat,
		taillightMat,
		coneMat,
		dispose: () => {
			bodyMat.dispose();
			glassMat.dispose();
			underMat.dispose();
			tireMat.dispose();
			rimMat.dispose();
			headlightMat.dispose();
			taillightMat.dispose();
			shadowMat.dispose();
			coneMat.dispose();
		},
	};
}

export function mountParking3D(container, initialState, callbacks = {}) {
	if (!container) {
		throw new Error('mountParking3D requires a valid DOM container');
	}

	const reducedMotion =
		typeof window !== 'undefined' &&
		window.matchMedia &&
		window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	let state = { ...initialState };
	let palette = getPalette();

	const width = Math.max(container.clientWidth || 640, 200);
	const height = Math.max(container.clientHeight || 420, 200);

	const renderer = new THREE.WebGLRenderer({
		antialias: true,
		powerPreference: 'high-performance',
	});
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.25 : 1.5));
	renderer.setSize(width, height);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = palette.isDark ? 1.05 : 0.92;
	renderer.domElement.style.display = 'block';
	renderer.domElement.style.width = '100%';
	renderer.domElement.style.height = '100%';
	renderer.domElement.style.touchAction = 'none';
	container.innerHTML = '';
	container.appendChild(renderer.domElement);

	const scene = new THREE.Scene();
	scene.background = new THREE.Color(palette.bg);
	scene.fog = new THREE.Fog(palette.fog, 55, 165);

	const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 320);
	camera.position.set(0, 32, 24);

	const controls = new OrbitControls(camera, renderer.domElement);
	controls.enableDamping = true;
	controls.dampingFactor = 0.08;
	controls.maxPolarAngle = Math.PI / 2 - 0.08;
	controls.minPolarAngle = 0.22;
	controls.minDistance = 6;
	controls.maxDistance = 120;

	// Lights
	const ambientLight = new THREE.AmbientLight('#ffffff', palette.ambientIntensity);
	const hemiLight = new THREE.HemisphereLight('#f1f5f9', '#64748b', palette.hemiIntensity);
	const keyLight = new THREE.DirectionalLight('#fff8ed', palette.keyLightIntensity);
	keyLight.position.set(28, 46, 24);
	const fillLight = new THREE.DirectionalLight('#cbd5e1', palette.fillLightIntensity);
	fillLight.position.set(-24, 20, -18);
	scene.add(ambientLight, hemiLight, keyLight, fillLight);

	// Shared resources
	const carGeoms = createLowPolyCarGeometries();
	const asphalt = createProceduralAsphaltTextures();
	const shadowTex = createContactShadowTexture();
	const coneTex = createHeadlightConeTexture();
	const beamTex = createBeaconBeamTexture('#c81032');
	const poolTex = createLightPoolTexture();
	const slotGeom = new THREE.BoxGeometry(SLOT_WIDTH, 0.14, SLOT_LENGTH);
	const unitBox = new THREE.BoxGeometry(1, 1, 1);
	const cylPole = new THREE.CylinderGeometry(0.065, 0.095, 1, 8);
	const wheelStopGeom = new THREE.BoxGeometry(1.55, 0.14, 0.22);
	const trunkGeom = new THREE.CylinderGeometry(0.18, 0.24, 1.5, 7);
	const treeCanopyGeom = new THREE.IcosahedronGeometry(1.35, 0);
	const labelPlaneGeom = new THREE.PlaneGeometry(2.35, 0.94);
	labelPlaneGeom.rotateX(-Math.PI / 2);
	const poolPlaneGeom = new THREE.PlaneGeometry(1, 1);
	poolPlaneGeom.rotateX(-Math.PI / 2);
	const sdfPlaneGeom = new THREE.PlaneGeometry(SLOT_WIDTH + 1.45, SLOT_LENGTH + 1.45);
	sdfPlaneGeom.rotateX(-Math.PI / 2);
	const pinGeom = new THREE.OctahedronGeometry(0.42, 0);
	const beamGeom = new THREE.CylinderGeometry(0.12, 0.85, 3.2, 16, 1, true);

	// Stable materials mutated on theme switch
	const apronMat = new THREE.MeshStandardMaterial({ color: palette.apron, roughness: 0.96 });
	const groundMat = new THREE.MeshStandardMaterial({ color: palette.ground, roughness: 0.94 });
	const curbMat = new THREE.MeshStandardMaterial({ color: palette.curb, roughness: 0.85 });
	const roadMat = new THREE.MeshStandardMaterial({
		color: palette.road,
		map: asphalt.map,
		roughnessMap: asphalt.roughnessMap,
		roughness: 0.88,
	});
	const markingMat = new THREE.MeshBasicMaterial({ color: palette.marking });
	const slotMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, metalness: 0.05 });
	const wheelStopMat = new THREE.MeshStandardMaterial({ color: palette.isDark ? '#334155' : '#475569', roughness: 0.9 });
	const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b5040', roughness: 0.95 });
	const treeCanopyMat = new THREE.MeshStandardMaterial({
		color: palette.isDark ? '#274d35' : '#4f8a57',
		roughness: 0.88,
		flatShading: true,
	});
	const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.55, metalness: 0.52 });
	const canopyPanelMat = new THREE.MeshPhysicalMaterial({
		color: '#334155',
		transparent: true,
		opacity: 0.24,
		roughness: 0.25,
		metalness: 0.35,
		depthWrite: false,
		side: THREE.DoubleSide,
	});
	const lampHeadMat = new THREE.MeshBasicMaterial({ color: palette.isDark ? '#fef3c7' : '#cbd5e1' });
	const poolMat = new THREE.MeshBasicMaterial({
		map: poolTex,
		transparent: true,
		opacity: palette.isDark ? 0.55 : 0,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
	});
	const occBodyMat = new THREE.MeshStandardMaterial({ color: palette.occupiedCar, roughness: 0.42, metalness: 0.25 });
	const occGlassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.16, metalness: 0.4 });
	const occUnderMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.9 });
	const occTireMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.88 });
	const occRimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.35, metalness: 0.72 });

	const sdfMat = new THREE.ShaderMaterial({
		vertexShader: SDF_VERTEX,
		fragmentShader: SDF_FRAGMENT,
		transparent: true,
		depthWrite: false,
		blending: palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
		uniforms: {
			uTime: { value: 0 },
			uSettle: { value: 0 },
			uIsDark: { value: palette.isDark ? 1 : 0 },
			uPlaneSize: { value: new THREE.Vector2(SLOT_WIDTH + 1.45, SLOT_LENGTH + 1.45) },
			uHalfSlot: { value: new THREE.Vector2(SLOT_WIDTH / 2 + 0.06, SLOT_LENGTH / 2 + 0.06) },
			uCornerRadius: { value: 0.22 },
			uColor: { value: new THREE.Color('#c81032') },
		},
	});
	const pinMat = new THREE.MeshBasicMaterial({ color: '#c81032' });
	const beamMat = new THREE.MeshBasicMaterial({
		map: beamTex,
		transparent: true,
		opacity: 0.42,
		depthWrite: false,
		side: THREE.DoubleSide,
		blending: THREE.AdditiveBlending,
	});

	// Scene groups
	const worldGroup = new THREE.Group();
	worldGroup.name = 'fluffy-parking-world';
	scene.add(worldGroup);

	const groundGroup = new THREE.Group();
	const archGroup = new THREE.Group();
	const labelsGroup = new THREE.Group();
	const userCarsGroup = new THREE.Group();
	const guideGroup = new THREE.Group();
	worldGroup.add(groundGroup, archGroup, labelsGroup, userCarsGroup, guideGroup);

	// Selection beacon
	const beaconGroup = new THREE.Group();
	beaconGroup.visible = false;
	const sdfMesh = new THREE.Mesh(sdfPlaneGeom, sdfMat);
	sdfMesh.position.y = 0.16;
	sdfMesh.renderOrder = 3;
	sdfMesh.raycast = NOOP_RAYCAST;
	const beamMesh = new THREE.Mesh(beamGeom, beamMat);
	beamMesh.position.y = 1.7;
	beamMesh.raycast = NOOP_RAYCAST;
	const pinMesh = new THREE.Mesh(pinGeom, pinMat);
	pinMesh.position.y = 3.2;
	pinMesh.raycast = NOOP_RAYCAST;
	beaconGroup.add(sdfMesh, beamMesh, pinMesh);
	scene.add(beaconGroup);

	// Dynamic refs
	let layout3D = buildParking3DLayout(state.layout, state.selectedAreaRowYs || null);
	let slotsMesh = null;
	let occupiedMeshes = [];
	let disposableGroupTextures = [];
	let disposableGroupGeoms = [];
	let labelMeshes = [];
	let badgeSprites = [];
	let userCarObjects = new Map();
	let ownCarPostIdMap = new Map();
	let hoveredIndex = -1;
	let beaconElapsed = 0;

	// Animation state
	let animFrameId = null;
	let lastTs = 0;
	let dirty = true;
	let disposed = false;

	let cameraAnim = null;
	let driveAnim = null;
	let guideMesh = null;
	let guideMat = null;
	let guideGeom = null;
	let lastActiveSlotId = null;
	let lastActiveCarIdx = null;
	let didHeroIntro = false;

	const dummy = new THREE.Object3D();
	const tmpColor = new THREE.Color();
	const tmpVec = new THREE.Vector3();
	const tmpTan = new THREE.Vector3();
	const tmpVec2 = new THREE.Vector3();
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	let pointerDownPos = null;

	function requestRender() {
		dirty = true;
		if (animFrameId === null && !disposed) {
			lastTs = performance.now();
			animFrameId = requestAnimationFrame(tick);
		}
	}

	function clearGroup(group, disposeTex = false, disposeGeom = false) {
		while (group.children.length > 0) {
			const child = group.children.pop();
			if (child.isMesh || child.isSprite) {
				if (disposeGeom && child.geometry && child.geometry !== unitBox && child.geometry !== labelPlaneGeom && child.geometry !== wheelStopGeom && child.geometry !== trunkGeom && child.geometry !== treeCanopyGeom && child.geometry !== cylPole && child.geometry !== poolPlaneGeom && child.geometry !== slotGeom) {
					child.geometry.dispose();
				}
				if (disposeTex && child.material && child.material.map && child.material.map !== asphalt.map && child.material.map !== poolTex && child.material.map !== shadowTex && child.material.map !== coneTex && child.material.map !== beamTex) {
					child.material.map.dispose();
				}
				if (child.material && child.material.isSpriteMaterial) {
					child.material.dispose();
				} else if (child.userData?.disposeMaterial && child.material) {
					child.material.dispose();
				}
			}
		}
	}

	function disposeDynamicWorld() {
		clearGroup(groundGroup, true, true);
		clearGroup(archGroup, true, true);
		clearGroup(labelsGroup, true, false);
		disposableGroupTextures.forEach((t) => t.dispose());
		disposableGroupTextures = [];
		disposableGroupGeoms.forEach((g) => g.dispose());
		disposableGroupGeoms = [];
		slotsMesh = null;
		occupiedMeshes = [];
		labelMeshes = [];
		badgeSprites = [];
	}

	function clearGuide() {
		if (guideMesh) {
			guideGroup.remove(guideMesh);
			guideMesh = null;
		}
		if (guideGeom) {
			guideGeom.dispose();
			guideGeom = null;
		}
		if (guideMat) {
			guideMat.dispose();
			guideMat = null;
		}
	}

	function flyCameraTo(positionArr, targetArr, durationSec = 0.85) {
		if (reducedMotion) {
			camera.position.set(positionArr[0], positionArr[1], positionArr[2]);
			controls.target.set(targetArr[0], targetArr[1], targetArr[2]);
			controls.update();
			cameraAnim = null;
			requestRender();
			return;
		}
		cameraAnim = {
			fromPos: camera.position.clone(),
			toPos: new THREE.Vector3(positionArr[0], positionArr[1], positionArr[2]),
			fromTarget: controls.target.clone(),
			toTarget: new THREE.Vector3(targetArr[0], targetArr[1], targetArr[2]),
			elapsed: 0,
			duration: durationSec,
		};
		requestRender();
	}

	function applyTheme() {
		palette = getPalette();
		scene.background.set(palette.bg);
		scene.fog.color.set(palette.fog);
		renderer.toneMappingExposure = palette.isDark ? 1.05 : 0.92;

		ambientLight.intensity = palette.ambientIntensity;
		hemiLight.intensity = palette.hemiIntensity;
		keyLight.intensity = palette.keyLightIntensity;
		fillLight.intensity = palette.fillLightIntensity;

		apronMat.color.set(palette.apron);
		groundMat.color.set(palette.ground);
		curbMat.color.set(palette.curb);
		roadMat.color.set(palette.road);
		markingMat.color.set(palette.marking);
		wheelStopMat.color.set(palette.isDark ? '#334155' : '#475569');
		treeCanopyMat.color.set(palette.isDark ? '#274d35' : '#4f8a57');
		lampHeadMat.color.set(palette.isDark ? '#fef3c7' : '#cbd5e1');
		poolMat.opacity = palette.isDark ? 0.55 : 0;
		occBodyMat.color.set(palette.occupiedCar);

		sdfMat.blending = palette.isDark ? THREE.AdditiveBlending : THREE.NormalBlending;
		sdfMat.uniforms.uIsDark.value = palette.isDark ? 1 : 0;
		sdfMat.needsUpdate = true;

		if (guideMat) {
			guideMat.uniforms.uIsDark.value = palette.isDark ? 1 : 0;
		}

		updateSlotColors();
		rebuildLabels();
		requestRender();
	}

	function getAssignedMap() {
		const map = new Map();
		(state.carSlots || []).forEach((car) => {
			if (car?.space?.parking_post_id) {
				map.set(Number(car.space.parking_post_id), car.carIndex);
			}
		});
		return map;
	}

	function getOccupiedSet() {
		return new Set((state.occupiedIds || []).map((id) => Number(id)));
	}

	function updateSlotColors() {
		if (!slotsMesh || !slotsMesh.instanceColor) return;
		const occupiedSet = getOccupiedSet();
		const assigned = getAssignedMap();
		layout3D.slots.forEach((slot, i) => {
			const assignedIdx = assigned.get(slot.postId);
			let hex = palette.slotAvailable;
			if (occupiedSet.has(slot.postId)) {
				hex = palette.slotOccupied;
			} else if (assignedIdx === state.activeCarIndex) {
				hex = palette.slotSelectedActive;
			} else if (assignedIdx !== undefined) {
				hex = palette.slotSelectedOther;
			} else if (i === hoveredIndex) {
				hex = palette.slotAvailableHover;
			}
			tmpColor.set(hex);
			slotsMesh.setColorAt(i, tmpColor);
		});
		slotsMesh.instanceColor.needsUpdate = true;
	}

	function rebuildLabels() {
		clearGroup(labelsGroup, true, false);
		labelMeshes = [];
		badgeSprites = [];
		const assigned = getAssignedMap();

		layout3D.slots.forEach((slot) => {
			const assignedIdx = assigned.get(slot.postId);
			const isSelected = assignedIdx === state.activeCarIndex;
			const carNumber = assignedIdx !== undefined ? assignedIdx + 1 : undefined;
			const tex = createLabelTexture(slot.code, isSelected, palette.labelColor, palette.labelSelectedColor, carNumber);
			const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
			const mesh = new THREE.Mesh(labelPlaneGeom, mat);
			mesh.position.set(slot.x, 0.165, slot.z + slot.aisleDirection * 2.12);
			mesh.renderOrder = 4;
			mesh.userData = { disposeMaterial: true };
			mesh.raycast = NOOP_RAYCAST;
			labelsGroup.add(mesh);
			labelMeshes.push(mesh);

			if (carNumber !== undefined) {
				const bTex = createFloatingBadgeTexture(slot.code, carNumber, isSelected);
				const bMat = new THREE.SpriteMaterial({
					map: bTex,
					transparent: true,
					depthTest: false,
					depthWrite: false,
				});
				const sprite = new THREE.Sprite(bMat);
				sprite.position.set(slot.x, 2.35, slot.z);
				sprite.scale.set(2.3, 0.86, 1);
				sprite.renderOrder = 10;
				sprite.raycast = NOOP_RAYCAST;
				labelsGroup.add(sprite);
				badgeSprites.push(sprite);
			}
		});
	}

	function rebuildWorld() {
		disposeDynamicWorld();
		layout3D = buildParking3DLayout(state.layout, state.selectedAreaRowYs || null);
		const { bounds, slots, aisles, grounds } = layout3D;

		// Vast apron
		const apronGeom = new THREE.PlaneGeometry(Math.max(bounds.width + 180, 220), Math.max(bounds.depth + 180, 220));
		apronGeom.rotateX(-Math.PI / 2);
		disposableGroupGeoms.push(apronGeom);
		const apron = new THREE.Mesh(apronGeom, apronMat);
		apron.position.y = -0.14;
		apron.raycast = NOOP_RAYCAST;
		groundGroup.add(apron);

		// Main pad
		const padGeom = new THREE.BoxGeometry(bounds.width + 6, 0.12, bounds.depth + 6);
		disposableGroupGeoms.push(padGeom);
		const pad = new THREE.Mesh(padGeom, groundMat);
		pad.position.y = -0.06;
		pad.raycast = NOOP_RAYCAST;
		groundGroup.add(pad);

		// Row pair asphalt & lane markings
		grounds.forEach((g) => {
			const gw = g.xMax - g.xMin;
			const gd = g.zMax - g.zMin;
			const gz = (g.zMin + g.zMax) / 2;
			const gx = (g.xMin + g.xMax) / 2;
			const rGeom = new THREE.PlaneGeometry(gw, gd);
			rGeom.rotateX(-Math.PI / 2);
			disposableGroupGeoms.push(rGeom);
			const rMesh = new THREE.Mesh(rGeom, roadMat);
			rMesh.position.set(gx, 0.012, gz);
			rMesh.raycast = NOOP_RAYCAST;
			groundGroup.add(rMesh);

			// Row badge sign
			const signTex = createRowBadgeTexture(g.label);
			disposableGroupTextures.push(signTex);
			const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });
			const signGeom = new THREE.PlaneGeometry(2.1, 1.05);
			disposableGroupGeoms.push(signGeom);
			const sign = new THREE.Mesh(signGeom, signMat);
			sign.position.set(g.xMin - 0.9, 1.65, gz);
			sign.rotation.y = Math.PI / 2;
			sign.userData = { disposeMaterial: true };
			sign.raycast = NOOP_RAYCAST;
			archGroup.add(sign);

			const pole = new THREE.Mesh(cylPole, steelMat);
			pole.scale.set(0.7, 1.5, 0.7);
			pole.position.set(g.xMin - 0.9, 0.75, gz);
			pole.raycast = NOOP_RAYCAST;
			archGroup.add(pole);
		});

		// Dashed lane dividers
		const dashPts = [];
		aisles.forEach((a) => {
			if (a.outer) return;
			for (let x = bounds.minX + 1.5; x < bounds.maxX - 1.5; x += 3.6) {
				dashPts.push({ x, z: a.z });
			}
		});
		if (dashPts.length > 0) {
			const dashInst = new THREE.InstancedMesh(unitBox, markingMat, dashPts.length);
			dashInst.raycast = NOOP_RAYCAST;
			dashPts.forEach((pt, i) => {
				dummy.position.set(pt.x, 0.022, pt.z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(1.5, 0.01, 0.14);
				dummy.updateMatrix();
				dashInst.setMatrixAt(i, dummy.matrix);
			});
			dashInst.instanceMatrix.needsUpdate = true;
			groundGroup.add(dashInst);
		}

		// Parking bay InstancedMesh (interactive)
		if (slots.length > 0) {
			slotsMesh = new THREE.InstancedMesh(slotGeom, slotMat, slots.length);
			slotsMesh.name = 'fluffy-parking-slots';
			slots.forEach((slot, i) => {
				dummy.position.set(slot.x, 0.075, slot.z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(1, 1, 1);
				dummy.updateMatrix();
				slotsMesh.setMatrixAt(i, dummy.matrix);
			});
			slotsMesh.instanceMatrix.needsUpdate = true;
			slotsMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(slots.length * 3), 3);
			groundGroup.add(slotsMesh);

			// Wheel stops
			const stops = new THREE.InstancedMesh(wheelStopGeom, wheelStopMat, slots.length);
			stops.raycast = NOOP_RAYCAST;
			slots.forEach((slot, i) => {
				dummy.position.set(slot.x, 0.2, slot.z - slot.aisleDirection * 1.92);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(1, 1, 1);
				dummy.updateMatrix();
				stops.setMatrixAt(i, dummy.matrix);
			});
			stops.instanceMatrix.needsUpdate = true;
			archGroup.add(stops);
		}

		// Architectural canopies (one per row segment, leaving drive aisles open)
		const rowGroups = new Map();
		slots.forEach((s) => {
			const key = `${s.rowY}`;
			if (!rowGroups.has(key)) rowGroups.set(key, []);
			rowGroups.get(key).push(s);
		});
		const canopyCols = [];
		const canopyPanels = [];
		rowGroups.forEach((rowSlots) => {
			if (rowSlots.length === 0) return;
			const minX = Math.min(...rowSlots.map((s) => s.x)) - SLOT_WIDTH / 2 - 0.15;
			const maxX = Math.max(...rowSlots.map((s) => s.x)) + SLOT_WIDTH / 2 + 0.15;
			const z = rowSlots[0].z;
			const aisleDir = rowSlots[0].aisleDirection;
			const backZ = z - aisleDir * (SLOT_LENGTH / 2 + 0.35);
			const widthSpan = maxX - minX;
			canopyPanels.push({ cx: (minX + maxX) / 2, cz: z, w: widthSpan, d: SLOT_LENGTH + 0.4, tilt: aisleDir * 0.08 });
			const colStep = Math.max(2, Math.floor(widthSpan / 8.5));
			for (let i = 0; i <= colStep; i++) {
				canopyCols.push({ x: minX + (widthSpan * i) / colStep, z: backZ, aisleDir });
			}
		});
		if (canopyCols.length > 0) {
			const colInst = new THREE.InstancedMesh(unitBox, steelMat, canopyCols.length);
			const armInst = new THREE.InstancedMesh(unitBox, steelMat, canopyCols.length);
			colInst.raycast = NOOP_RAYCAST;
			armInst.raycast = NOOP_RAYCAST;
			canopyCols.forEach((c, i) => {
				dummy.position.set(c.x, 1.85, c.z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(0.18, 3.7, 0.18);
				dummy.updateMatrix();
				colInst.setMatrixAt(i, dummy.matrix);

				dummy.position.set(c.x, 3.65, c.z + c.aisleDir * (SLOT_LENGTH / 2));
				dummy.scale.set(0.14, 0.14, SLOT_LENGTH + 0.4);
				dummy.updateMatrix();
				armInst.setMatrixAt(i, dummy.matrix);
			});
			colInst.instanceMatrix.needsUpdate = true;
			armInst.instanceMatrix.needsUpdate = true;
			archGroup.add(colInst, armInst);
		}
		if (canopyPanels.length > 0) {
			const panInst = new THREE.InstancedMesh(unitBox, canopyPanelMat, canopyPanels.length);
			panInst.raycast = NOOP_RAYCAST;
			canopyPanels.forEach((p, i) => {
				dummy.position.set(p.cx, 3.78, p.cz);
				dummy.rotation.set(p.tilt, 0, 0);
				dummy.scale.set(p.w, 0.08, p.d);
				dummy.updateMatrix();
				panInst.setMatrixAt(i, dummy.matrix);
			});
			panInst.instanceMatrix.needsUpdate = true;
			archGroup.add(panInst);
		}

		// Light poles along perimeter
		const poles = [];
		for (let x = bounds.minX + 2; x <= bounds.maxX - 2; x += 14) {
			poles.push({ x, z: bounds.minZ - 1.6, dir: 1 });
			poles.push({ x, z: bounds.maxZ + 1.6, dir: -1 });
		}
		if (poles.length > 0) {
			const mastInst = new THREE.InstancedMesh(cylPole, steelMat, poles.length);
			const headInst = new THREE.InstancedMesh(unitBox, lampHeadMat, poles.length);
			const poolInst = new THREE.InstancedMesh(poolPlaneGeom, poolMat, poles.length);
			mastInst.raycast = NOOP_RAYCAST;
			headInst.raycast = NOOP_RAYCAST;
			poolInst.raycast = NOOP_RAYCAST;
			poles.forEach((p, i) => {
				dummy.position.set(p.x, 3.0, p.z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(1, 6.0, 1);
				dummy.updateMatrix();
				mastInst.setMatrixAt(i, dummy.matrix);

				dummy.position.set(p.x, 6.0, p.z + p.dir * 0.7);
				dummy.scale.set(0.42, 0.12, 1.15);
				dummy.updateMatrix();
				headInst.setMatrixAt(i, dummy.matrix);

				dummy.position.set(p.x, 0.032, p.z + p.dir * 2.2);
				dummy.scale.set(9.5, 1, 9.5);
				dummy.updateMatrix();
				poolInst.setMatrixAt(i, dummy.matrix);
			});
			mastInst.instanceMatrix.needsUpdate = true;
			headInst.instanceMatrix.needsUpdate = true;
			poolInst.instanceMatrix.needsUpdate = true;
			archGroup.add(mastInst, headInst, poolInst);
		}

		// Low concrete-plinth perimeter fence (with gate opening on north side)
		const gateX = bounds.minX + 6;
		const fenceSegs = [
			{ x: (bounds.minX - 2.6 + gateX - 4.2) / 2, z: bounds.minZ - 2.2, len: Math.max(0, gateX - 4.2 - (bounds.minX - 2.6)), rot: 0 },
			{ x: (gateX + 4.2 + bounds.maxX + 2.6) / 2, z: bounds.minZ - 2.2, len: Math.max(0, bounds.maxX + 2.6 - (gateX + 4.2)), rot: 0 },
			{ x: (bounds.minX + bounds.maxX) / 2, z: bounds.maxZ + 2.2, len: bounds.width + 5.2, rot: 0 },
			{ x: bounds.minX - 2.6, z: (bounds.minZ + bounds.maxZ) / 2, len: bounds.depth + 4.4, rot: Math.PI / 2 },
			{ x: bounds.maxX + 2.6, z: (bounds.minZ + bounds.maxZ) / 2, len: bounds.depth + 4.4, rot: Math.PI / 2 },
		].filter((s) => s.len > 0.5);

		if (fenceSegs.length > 0) {
			const plinthInst = new THREE.InstancedMesh(unitBox, curbMat, fenceSegs.length);
			const railInst = new THREE.InstancedMesh(unitBox, steelMat, fenceSegs.length * 2);
			plinthInst.raycast = NOOP_RAYCAST;
			railInst.raycast = NOOP_RAYCAST;
			fenceSegs.forEach((s, i) => {
				dummy.position.set(s.x, 0.2, s.z);
				dummy.rotation.set(0, s.rot, 0);
				dummy.scale.set(s.len, 0.4, 0.22);
				dummy.updateMatrix();
				plinthInst.setMatrixAt(i, dummy.matrix);

				dummy.position.set(s.x, 0.85, s.z);
				dummy.scale.set(s.len, 0.08, 0.08);
				dummy.updateMatrix();
				railInst.setMatrixAt(i * 2, dummy.matrix);

				dummy.position.set(s.x, 1.32, s.z);
				dummy.scale.set(s.len, 0.08, 0.08);
				dummy.updateMatrix();
				railInst.setMatrixAt(i * 2 + 1, dummy.matrix);
			});
			plinthInst.instanceMatrix.needsUpdate = true;
			railInst.instanceMatrix.needsUpdate = true;
			archGroup.add(plinthInst, railInst);
		}

		// Entry booth
		const boothBody = new THREE.Mesh(unitBox, markingMat);
		boothBody.scale.set(2.2, 2.4, 2.2);
		boothBody.position.set(gateX - 3.6, 1.2, bounds.minZ - 2.2);
		boothBody.raycast = NOOP_RAYCAST;
		const boothRoof = new THREE.Mesh(unitBox, pinMat);
		boothRoof.scale.set(2.6, 0.28, 2.6);
		boothRoof.position.set(gateX - 3.6, 2.54, bounds.minZ - 2.2);
		boothRoof.raycast = NOOP_RAYCAST;
		archGroup.add(boothBody, boothRoof);

		// Perimeter trees
		const trees = [];
		for (let x = bounds.minX - 2; x <= bounds.maxX + 2; x += 12) {
			if (Math.abs(x - gateX) > 6) trees.push({ x, z: bounds.minZ - 4.8, s: 0.9 + Math.abs(Math.sin(x)) * 0.3 });
			trees.push({ x: x + 3, z: bounds.maxZ + 4.8, s: 0.85 + Math.abs(Math.cos(x)) * 0.3 });
		}
		if (trees.length > 0) {
			const trunkInst = new THREE.InstancedMesh(trunkGeom, trunkMat, trees.length);
			const canInst = new THREE.InstancedMesh(treeCanopyGeom, treeCanopyMat, trees.length);
			trunkInst.raycast = NOOP_RAYCAST;
			canInst.raycast = NOOP_RAYCAST;
			trees.forEach((tr, i) => {
				dummy.position.set(tr.x, 0.75 * tr.s, tr.z);
				dummy.rotation.set(0, 0, 0);
				dummy.scale.set(tr.s, tr.s, tr.s);
				dummy.updateMatrix();
				trunkInst.setMatrixAt(i, dummy.matrix);

				dummy.position.set(tr.x, 2.15 * tr.s, tr.z);
				dummy.scale.set(tr.s, tr.s * 1.05, tr.s);
				dummy.updateMatrix();
				canInst.setMatrixAt(i, dummy.matrix);
			});
			trunkInst.instanceMatrix.needsUpdate = true;
			canInst.instanceMatrix.needsUpdate = true;
			archGroup.add(trunkInst, canInst);
		}

		updateSlotColors();
		rebuildOccupiedCars();
		rebuildUserCars(false);
		rebuildLabels();

		if (!didHeroIntro) {
			didHeroIntro = true;
			const overview = getOverviewCamera(bounds, camera.aspect);
			if (!reducedMotion) {
				camera.position.set(overview.position[0] + 10, overview.position[1] + 9, overview.position[2] + 8);
				controls.target.set(0, 0, 0);
				controls.update();
				flyCameraTo(overview.position, overview.target, 0.9);
			} else {
				camera.position.set(overview.position[0], overview.position[1], overview.position[2]);
				controls.target.set(overview.target[0], overview.target[1], overview.target[2]);
				controls.update();
			}
		}
		requestRender();
	}

	function rebuildOccupiedCars() {
		occupiedMeshes.forEach((m) => groundGroup.remove(m));
		occupiedMeshes = [];
		const occSet = getOccupiedSet();
		const assigned = getAssignedMap();
		const occSlots = layout3D.slots.filter((s) => occSet.has(s.postId) && !assigned.has(s.postId));
		if (occSlots.length === 0) return;

		const bodyInst = new THREE.InstancedMesh(carGeoms.body, occBodyMat, occSlots.length);
		const glassInst = new THREE.InstancedMesh(carGeoms.glass, occGlassMat, occSlots.length);
		const roofInst = new THREE.InstancedMesh(carGeoms.roof, occBodyMat, occSlots.length);
		const underInst = new THREE.InstancedMesh(carGeoms.underbody, occUnderMat, occSlots.length);
		const tireInst = new THREE.InstancedMesh(carGeoms.tire, occTireMat, occSlots.length * 4);
		const rimInst = new THREE.InstancedMesh(carGeoms.rim, occRimMat, occSlots.length * 4);

		[bodyInst, glassInst, roofInst, underInst, tireInst, rimInst].forEach((m) => {
			m.raycast = NOOP_RAYCAST;
			groundGroup.add(m);
			occupiedMeshes.push(m);
		});

		const wheelOffsets = [
			[-WHEEL_TRACK_HALF_X, FRONT_WHEEL_Z],
			[WHEEL_TRACK_HALF_X, FRONT_WHEEL_Z],
			[-WHEEL_TRACK_HALF_X, REAR_WHEEL_Z],
			[WHEEL_TRACK_HALF_X, REAR_WHEEL_Z],
		];

		occSlots.forEach((slot, i) => {
			const yaw = slot.facingYaw;
			const cos = Math.cos(yaw);
			const sin = Math.sin(yaw);

			dummy.position.set(slot.x, 0.14, slot.z);
			dummy.rotation.set(0, yaw, 0);
			dummy.scale.set(1, 1, 1);
			dummy.updateMatrix();
			bodyInst.setMatrixAt(i, dummy.matrix);
			glassInst.setMatrixAt(i, dummy.matrix);
			roofInst.setMatrixAt(i, dummy.matrix);

			dummy.position.set(slot.x, 0.4, slot.z);
			dummy.updateMatrix();
			underInst.setMatrixAt(i, dummy.matrix);

			wheelOffsets.forEach(([wx, wz], wIdx) => {
				const rx = wx * cos + wz * sin;
				const rz = -wx * sin + wz * cos;
				dummy.position.set(slot.x + rx, 0.14 + WHEEL_RADIUS, slot.z + rz);
				dummy.rotation.set(0, yaw, 0);
				dummy.updateMatrix();
				tireInst.setMatrixAt(i * 4 + wIdx, dummy.matrix);
				rimInst.setMatrixAt(i * 4 + wIdx, dummy.matrix);
			});
		});

		[bodyInst, glassInst, roofInst, underInst, tireInst, rimInst].forEach((m) => {
			m.instanceMatrix.needsUpdate = true;
		});
	}

	function rebuildUserCars(triggerDrive = true) {
		userCarObjects.forEach((obj) => {
			userCarsGroup.remove(obj.root);
			obj.dispose();
		});
		userCarObjects.clear();
		ownCarPostIdMap.clear();
		clearGuide();

		const assigned = getAssignedMap();
		let activeSlot = null;

		(state.carSlots || []).forEach((car) => {
			const postId = Number(car?.space?.parking_post_id || 0);
			if (!postId) return;
			const slot = layout3D.slots.find((s) => s.postId === postId);
			if (!slot) return;
			ownCarPostIdMap.set(postId, car.carIndex);

			const isActive = car.carIndex === state.activeCarIndex;
			const color = isActive ? '#c81032' : '#d46a7d';
			const carObj = buildUserCarMesh(carGeoms, shadowTex, coneTex, color, isActive);
			carObj.root.traverse((child) => {
				if (child.isMesh) child.userData.carPostId = postId;
			});
			carObj.root.position.set(slot.x, 0.14, slot.z);
			carObj.root.rotation.set(0, slot.facingYaw, 0);
			userCarsGroup.add(carObj.root);
			userCarObjects.set(car.carIndex, carObj);

			if (isActive) {
				activeSlot = slot;
			}
		});

		if (activeSlot) {
			beaconGroup.visible = true;
			beaconGroup.position.set(activeSlot.x, 0, activeSlot.z);
			const shouldAnimate =
				triggerDrive &&
				!reducedMotion &&
				(lastActiveSlotId !== activeSlot.postId || lastActiveCarIdx !== state.activeCarIndex);

			if (shouldAnimate && lastActiveSlotId !== activeSlot.postId) {
				const entry = buildSlotEntryCurve(activeSlot, layout3D.bounds);
				const camFocus = getSlotFocusCamera(activeSlot, entry.approachSign);
				flyCameraTo(camFocus.position, camFocus.target, 0.95);
				driveAnim = {
					carIndex: state.activeCarIndex,
					slot: activeSlot,
					entry,
					elapsed: 0,
					wheelSpin: 0,
					prevX: 0,
					prevZ: 0,
					initialized: false,
					arrivedSent: false,
				};
				beaconElapsed = 0;

				// Guide ribbon
				guideGeom = buildRibbonGeometry(entry.curve, Math.max(1, entry.length / 4));
				guideMat = new THREE.ShaderMaterial({
					vertexShader: SDF_VERTEX,
					fragmentShader: GUIDE_FRAGMENT,
					transparent: true,
					depthWrite: false,
					side: THREE.DoubleSide,
					blending: THREE.AdditiveBlending,
					uniforms: {
						uTime: { value: 0 },
						uProgress: { value: 0 },
						uFade: { value: 1 },
						uIsDark: { value: palette.isDark ? 1 : 0 },
						uColor: { value: new THREE.Color('#c81032') },
						uLengthUv: { value: Math.max(1, entry.length / 4) },
					},
				});
				guideMesh = new THREE.Mesh(guideGeom, guideMat);
				guideMesh.renderOrder = 2;
				guideMesh.raycast = NOOP_RAYCAST;
				guideGroup.add(guideMesh);
			} else if (shouldAnimate && lastActiveCarIdx !== state.activeCarIndex) {
				const camFocus = getSlotFocusCamera(activeSlot, 1);
				flyCameraTo(camFocus.position, camFocus.target, 0.75);
				beaconElapsed = 0;
			}
			lastActiveSlotId = activeSlot.postId;
			lastActiveCarIdx = state.activeCarIndex;
		} else {
			beaconGroup.visible = false;
			driveAnim = null;
			lastActiveSlotId = null;
			lastActiveCarIdx = state.activeCarIndex;
		}

		// Suppress unused lint
		void assigned;
	}

	function tick(ts) {
		animFrameId = null;
		if (disposed) return;

		const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
		lastTs = ts;
		let keepAlive = false;

		if (controls.update()) {
			keepAlive = true;
		}

		// Camera fly-to
		if (cameraAnim) {
			cameraAnim.elapsed += dt;
			const p = Math.min(1, cameraAnim.elapsed / cameraAnim.duration);
			const e = easeInOutCubic(p);
			camera.position.lerpVectors(cameraAnim.fromPos, cameraAnim.toPos, e);
			controls.target.lerpVectors(cameraAnim.fromTarget, cameraAnim.toTarget, e);
			controls.update();
			if (p >= 1) {
				cameraAnim = null;
			} else {
				keepAlive = true;
			}
		}

		// Active car 2-phase rear-in animation
		if (driveAnim) {
			const carObj = userCarObjects.get(driveAnim.carIndex);
			if (carObj) {
				driveAnim.elapsed += dt;
				const { entry, slot } = driveAnim;
				let steer = 0;
				let brakeDive = 0;
				let bodyRoll = 0;

				if (driveAnim.elapsed < DRIVE_PAST_SEC) {
					const t = easeOutCubic(Math.min(1, driveAnim.elapsed / DRIVE_PAST_SEC));
					entry.forwardCurve.getPointAt(t, tmpVec);
					entry.forwardCurve.getTangentAt(Math.min(0.999, Math.max(0.001, t)), tmpTan);
					carObj.root.position.set(tmpVec.x, 0.14, tmpVec.z);
					const yaw = Math.atan2(tmpTan.x, tmpTan.z);
					carObj.root.rotation.set(0, yaw, 0);
					carObj.coneMat.opacity = palette.isDark ? 0.58 : 0.25;
					carObj.taillightMat.color.set('#ef4444');
					keepAlive = true;
				} else if (driveAnim.elapsed < TOTAL_ENTRY_SEC) {
					const rawT = Math.min(1, (driveAnim.elapsed - DRIVE_PAST_SEC) / REVERSE_IN_SEC);
					const t = easeInOutCubic(rawT);
					entry.curve.getPointAt(t, tmpVec);
					entry.curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)), tmpTan);
					entry.curve.getTangentAt(Math.min(0.999, t + 0.04), tmpVec2);
					carObj.root.position.set(tmpVec.x, 0.14, tmpVec.z);
					const reverseYaw = Math.atan2(-tmpTan.x, -tmpTan.z);
					carObj.root.rotation.set(0, lerpAngle(reverseYaw, slot.facingYaw, rawT * rawT), 0);

					const curvature = Math.atan2(tmpVec2.x, tmpVec2.z) - Math.atan2(tmpTan.x, tmpTan.z);
					steer = THREE.MathUtils.clamp(curvature * CAR_WHEELBASE * 1.4, -0.46, 0.46);
					bodyRoll = steer * 0.09 * Math.sin(rawT * Math.PI);
					brakeDive = rawT > 0.72 ? Math.sin(((rawT - 0.72) / 0.28) * Math.PI) * 0.045 : 0;
					carObj.coneMat.opacity = palette.isDark ? 0.42 : 0.18;
					carObj.taillightMat.color.set(rawT > 0.7 ? '#ff6b6b' : '#ef4444');

					if (guideMat) {
						guideMat.uniforms.uTime.value = driveAnim.elapsed;
						guideMat.uniforms.uProgress.value = rawT;
						guideMat.uniforms.uFade.value = rawT > 0.8 ? 1 - (rawT - 0.8) / 0.2 : 1;
					}
					keepAlive = true;
				} else {
					carObj.root.position.set(slot.x, 0.14, slot.z);
					carObj.root.rotation.set(0, slot.facingYaw, 0);
					carObj.chassis.rotation.set(0, 0, 0);
					carObj.coneMat.opacity = 0;
					carObj.taillightMat.color.set('#ff3b30');
					clearGuide();
					if (!driveAnim.arrivedSent) {
						driveAnim.arrivedSent = true;
						callbacks.onArrival?.(slot.postId);
					}
					driveAnim = null;
				}

				if (driveAnim) {
					if (driveAnim.initialized) {
						const dist = Math.hypot(carObj.root.position.x - driveAnim.prevX, carObj.root.position.z - driveAnim.prevZ);
						const sign = driveAnim.elapsed < DRIVE_PAST_SEC ? 1 : -1;
						driveAnim.wheelSpin += (dist / WHEEL_RADIUS) * sign;
					}
					driveAnim.prevX = carObj.root.position.x;
					driveAnim.prevZ = carObj.root.position.z;
					driveAnim.initialized = true;

					carObj.chassis.rotation.x = brakeDive;
					carObj.chassis.rotation.z = bodyRoll;
					carObj.wheels.forEach((w) => {
						w.pivot.rotation.y = w.isFront ? steer : 0;
						w.spin.rotation.x = driveAnim.wheelSpin;
					});
				}
			} else {
				driveAnim = null;
			}
		}

		// Selection beacon pulse
		if (beaconGroup.visible) {
			if (beaconElapsed < BEACON_PULSE_SEC && !reducedMotion) {
				beaconElapsed += dt;
				const settle = Math.min(1, beaconElapsed / BEACON_PULSE_SEC);
				sdfMat.uniforms.uTime.value = beaconElapsed;
				sdfMat.uniforms.uSettle.value = easeOutCubic(settle);
				pinMesh.position.y = 3.2 + Math.sin(beaconElapsed * 4.2) * 0.22;
				pinMesh.rotation.y = beaconElapsed * 1.4;
				keepAlive = true;
			} else {
				sdfMat.uniforms.uSettle.value = 1;
				pinMesh.position.y = 3.2;
			}
		}

		renderer.render(scene, camera);
		dirty = false;

		if (keepAlive || dirty) {
			animFrameId = requestAnimationFrame(tick);
		}
	}

	function hitTest(clientX, clientY) {
		const rect = renderer.domElement.getBoundingClientRect();
		pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
		pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
		raycaster.setFromCamera(pointer, camera);

		// Check user cars first (higher priority)
		const carHits = raycaster.intersectObjects(userCarsGroup.children, true);
		for (const hit of carHits) {
			const postId = hit.object?.userData?.carPostId;
			if (postId) {
				const slot = layout3D.slots.find((s) => s.postId === postId);
				if (slot) return { type: 'slot', slot };
			}
		}

		if (slotsMesh) {
			const slotHits = raycaster.intersectObject(slotsMesh, false);
			if (slotHits.length > 0 && slotHits[0].instanceId !== undefined) {
				const slot = layout3D.slots[slotHits[0].instanceId];
				if (slot) return { type: 'slot', slot };
			}
		}
		return null;
	}

	function onPointerDown(e) {
		pointerDownPos = { x: e.clientX, y: e.clientY };
		cameraAnim = null;
	}

	function onPointerMove(e) {
		const hit = hitTest(e.clientX, e.clientY);
		const occSet = getOccupiedSet();
		const nextHover = hit ? hit.slot.index : -1;
		if (nextHover !== hoveredIndex) {
			hoveredIndex = nextHover;
			updateSlotColors();
			requestRender();
		}
		if (!hit) {
			renderer.domElement.style.cursor = 'grab';
		} else if (ownCarPostIdMap.has(hit.slot.postId)) {
			renderer.domElement.style.cursor = 'pointer';
		} else if (occSet.has(hit.slot.postId)) {
			renderer.domElement.style.cursor = 'not-allowed';
		} else {
			renderer.domElement.style.cursor = 'pointer';
		}
	}

	function onPointerUp(e) {
		if (!pointerDownPos) return;
		const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
		pointerDownPos = null;
		if (dist > 6) return;

		const hit = hitTest(e.clientX, e.clientY);
		if (!hit) return;
		const { slot } = hit;
		const ownIdx = ownCarPostIdMap.get(slot.postId);
		if (ownIdx !== undefined) {
			callbacks.onSelectOwnCar?.(ownIdx, slot.space);
			return;
		}
		if (getOccupiedSet().has(slot.postId)) return;
		callbacks.onSelectSpace?.(slot.space);
	}

	function onControlsStart() {
		cameraAnim = null;
		requestRender();
	}

	function onControlsChange() {
		requestRender();
	}

	renderer.domElement.addEventListener('pointerdown', onPointerDown);
	renderer.domElement.addEventListener('pointermove', onPointerMove);
	renderer.domElement.addEventListener('pointerup', onPointerUp);
	controls.addEventListener('start', onControlsStart);
	controls.addEventListener('change', onControlsChange);

	const resizeObserver = new ResizeObserver(() => {
		const w = Math.max(container.clientWidth || 640, 200);
		const h = Math.max(container.clientHeight || 420, 200);
		camera.aspect = w / h;
		camera.updateProjectionMatrix();
		renderer.setSize(w, h);
		requestRender();
	});
	resizeObserver.observe(container);

	const themeObserver = new MutationObserver(() => applyTheme());
	themeObserver.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ['data-theme'],
	});

	rebuildWorld();

	return {
		update(nextState) {
			const layoutChanged =
				nextState.layout !== state.layout ||
				nextState.selectedAreaRowYs !== state.selectedAreaRowYs;
			const occChanged = nextState.occupiedIds !== state.occupiedIds;
			const carsChanged =
				nextState.carSlots !== state.carSlots ||
				nextState.activeCarIndex !== state.activeCarIndex;

			state = { ...state, ...nextState };

			if (layoutChanged) {
				rebuildWorld();
				return;
			}
			if (occChanged) {
				updateSlotColors();
				rebuildOccupiedCars();
			}
			if (carsChanged) {
				updateSlotColors();
				rebuildUserCars(true);
				rebuildLabels();
			}
			requestRender();
		},
		zoomIn() {
			const dir = tmpVec.subVectors(camera.position, controls.target).multiplyScalar(0.76);
			if (dir.length() >= controls.minDistance) {
				flyCameraTo(
					[controls.target.x + dir.x, Math.max(2.5, controls.target.y + dir.y), controls.target.z + dir.z],
					[controls.target.x, controls.target.y, controls.target.z],
					0.32
				);
			}
		},
		zoomOut() {
			const dir = tmpVec.subVectors(camera.position, controls.target).multiplyScalar(1.3);
			if (dir.length() <= controls.maxDistance) {
				flyCameraTo(
					[controls.target.x + dir.x, controls.target.y + dir.y, controls.target.z + dir.z],
					[controls.target.x, controls.target.y, controls.target.z],
					0.32
				);
			}
		},
		resetCamera() {
			const ov = getOverviewCamera(layout3D.bounds, camera.aspect);
			flyCameraTo(ov.position, ov.target, 0.75);
		},
		flyToRow(label) {
			const g = layout3D.grounds.find((item) => item.label === label);
			if (!g) {
				const ov = getOverviewCamera(layout3D.bounds, camera.aspect);
				flyCameraTo(ov.position, ov.target, 0.75);
				return;
			}
			const cx = (g.xMin + g.xMax) / 2;
			const cz = (g.zMin + g.zMax) / 2;
			const span = Math.max(g.xMax - g.xMin, g.zMax - g.zMin, 16);
			flyCameraTo([cx, span * 0.56, cz + span * 0.44], [cx, 0, cz], 0.8);
		},
		async exportGLB() {
			const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
			const exporter = new GLTFExporter();
			exporter.parse(
				worldGroup,
				(result) => {
					const blob = new Blob([result], { type: 'model/gltf-binary' });
					const url = URL.createObjectURL(blob);
					const a = document.createElement('a');
					a.href = url;
					a.download = 'fluffy-parking-lot.glb';
					a.click();
					URL.revokeObjectURL(url);
				},
				(err) => {
					console.error('[Fluffy 3D] GLB export failed:', err);
				},
				{ binary: true }
			);
		},
		dispose() {
			disposed = true;
			if (animFrameId !== null) {
				cancelAnimationFrame(animFrameId);
				animFrameId = null;
			}
			resizeObserver.disconnect();
			themeObserver.disconnect();
			renderer.domElement.removeEventListener('pointerdown', onPointerDown);
			renderer.domElement.removeEventListener('pointermove', onPointerMove);
			renderer.domElement.removeEventListener('pointerup', onPointerUp);
			controls.removeEventListener('start', onControlsStart);
			controls.removeEventListener('change', onControlsChange);
			controls.dispose();

			disposeDynamicWorld();
			clearGuide();
			userCarObjects.forEach((obj) => {
				userCarsGroup.remove(obj.root);
				obj.dispose();
			});
			userCarObjects.clear();

			carGeoms.dispose();
			asphalt.dispose();
			shadowTex.dispose();
			coneTex.dispose();
			beamTex.dispose();
			poolTex.dispose();
			slotGeom.dispose();
			unitBox.dispose();
			cylPole.dispose();
			wheelStopGeom.dispose();
			trunkGeom.dispose();
			treeCanopyGeom.dispose();
			labelPlaneGeom.dispose();
			poolPlaneGeom.dispose();
			sdfPlaneGeom.dispose();
			pinGeom.dispose();
			beamGeom.dispose();

			[
				apronMat, groundMat, curbMat, roadMat, markingMat, slotMat, wheelStopMat,
				trunkMat, treeCanopyMat, steelMat, canopyPanelMat, lampHeadMat, poolMat,
				occBodyMat, occGlassMat, occUnderMat, occTireMat, occRimMat, sdfMat, pinMat, beamMat,
			].forEach((m) => m.dispose());

			renderer.dispose();
			if (renderer.domElement.parentNode === container) {
				container.removeChild(renderer.domElement);
			}
		},
	};
}
