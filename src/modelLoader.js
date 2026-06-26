import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();

export async function loadTrunkModel(vehicle, trunkRoot) {
  let source = 'procedural';
  let object = null;

  if (vehicle.model?.trunkGlb) {
    try {
      const gltf = await loadGlb(vehicle.model.trunkGlb);
      object = prepareVehicleModel(gltf.scene, vehicle.model.transform);
      trunkRoot.add(object);
      source = 'glb';
    } catch (error) {
      console.warn('真实车辆 GLB 加载失败，改用程序化占位模型：', error);
    }
  }

  if (source === 'glb' && vehicle.model?.showPackingBay) {
    createPackingBay(trunkRoot);
  } else if (source !== 'glb') {
    createProceduralTrunk(trunkRoot);
    object = trunkRoot;
  }

  return { source, object };
}

export async function loadItemModel(config) {
  const root = new THREE.Group();
  root.name = config.label;
  root.position.set(...config.start);
  root.userData = {
    id: config.id,
    label: config.label,
    type: config.type,
    desktopStartPosition: new THREE.Vector3(...config.start),
    mobileStartPosition: new THREE.Vector3(...(config.mobileStart ?? config.start)),
    startPosition: new THREE.Vector3(...config.start),
    startQuaternion: new THREE.Quaternion(),
    placementSize: new THREE.Vector3(...config.size),
    slotId: null,
    draggableRoot: true,
  };

  if (config.glb) {
    try {
      const gltf = await loadGlb(config.glb);
      normalizeModel(gltf.scene, true);
      root.add(gltf.scene);
      markDraggable(root);
      return root;
    } catch (error) {
      console.warn(`${config.label} GLB 加载失败，改用程序化占位模型：`, error);
    }
  }

  createProceduralItem(root, config);
  markDraggable(root);
  return root;
}

function loadGlb(url) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, resolve, undefined, reject);
  });
}

function prepareVehicleModel(scene, transform = {}) {
  const wrapper = new THREE.Group();
  const rotation = transform.rotation ?? [0, 0, 0];
  const position = transform.position ?? [0, 0, 0];

  normalizeModel(scene, false);
  scene.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(scene);
  const initialSize = initialBox.getSize(new THREE.Vector3());
  const maxHorizontalSize = Math.max(initialSize.x, initialSize.z, 0.001);
  const fitMaxSize = transform.fitMaxSize ?? maxHorizontalSize;
  const uniformScale = fitMaxSize / maxHorizontalSize;

  scene.scale.setScalar(uniformScale);
  scene.updateMatrixWorld(true);

  // 先把来源模型归一化到“底部贴地、水平中心为原点”，再应用项目配置。
  const normalizedBox = new THREE.Box3().setFromObject(scene);
  const normalizedCenter = normalizedBox.getCenter(new THREE.Vector3());
  scene.position.x -= normalizedCenter.x;
  scene.position.z -= normalizedCenter.z;
  scene.position.y -= normalizedBox.min.y;

  wrapper.rotation.set(...rotation);
  wrapper.position.set(...position);
  wrapper.add(scene);
  return wrapper;
}

function normalizeModel(object, castShadow) {
  object.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = castShadow;
      child.receiveShadow = true;
      if (child.material) {
        child.material.needsUpdate = true;
      }
    }
  });
}

function markDraggable(root) {
  root.traverse((child) => {
    child.userData.draggableParent = root;
  });
}

function addBox(parent, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createPackingBay(parent) {
  const carpet = new THREE.MeshStandardMaterial({
    color: 0x171c22,
    roughness: 0.98,
    metalness: 0,
  });
  const side = new THREE.MeshStandardMaterial({
    color: 0x29323d,
    roughness: 0.72,
    metalness: 0.18,
    transparent: true,
    opacity: 0.9,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0x7e8a99,
    roughness: 0.44,
    metalness: 0.62,
  });

  addBox(parent, [4.25, 0.16, 2.7], [0, 0.02, 0], carpet);
  addBox(parent, [0.16, 1.7, 2.7], [-2.05, 0.8, 0], side);
  addBox(parent, [0.16, 1.7, 2.7], [2.05, 0.8, 0], side);
  addBox(parent, [4.2, 1.65, 0.16], [0, 0.8, -1.28], side);
  addBox(parent, [4.35, 0.14, 0.18], [0, 0.08, 1.32], trim);
}

export function createProceduralTrunk(parent) {
  const shellMaterial = new THREE.MeshStandardMaterial({ color: 0x333c48, roughness: 0.5, metalness: 0.48 });
  const carpetMaterial = new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.97, metalness: 0 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x687484, roughness: 0.42, metalness: 0.58 });

  addBox(parent, [4.25, 0.18, 2.75], [0, 0.02, 0], carpetMaterial);
  addBox(parent, [0.18, 1.75, 2.75], [-2.05, 0.82, 0], shellMaterial);
  addBox(parent, [0.18, 1.75, 2.75], [2.05, 0.82, 0], shellMaterial);
  addBox(parent, [4.25, 1.75, 0.18], [0, 0.82, -1.3], shellMaterial);
  addBox(parent, [4.4, 0.16, 0.2], [0, 0.08, 1.33], trimMaterial);

  const rearSeat = addBox(parent, [3.78, 1.15, 0.34], [0, 1.04, -1.08], new THREE.MeshStandardMaterial({ color: 0x242b35, roughness: 0.82 }));
  rearSeat.rotation.x = -0.08;

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 1.62, -1.24);
  lidGroup.rotation.x = -0.72;
  parent.add(lidGroup);
  addBox(lidGroup, [4.3, 0.12, 2.3], [0, 0, 1.05], shellMaterial);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.04, 1.25),
    new THREE.MeshPhysicalMaterial({ color: 0x42627f, roughness: 0.12, metalness: 0.08, transmission: 0.35, transparent: true, opacity: 0.58 }),
  );
  glass.position.set(0, 0.08, 1.08);
  glass.castShadow = true;
  lidGroup.add(glass);

  const bumper = addBox(parent, [4.65, 0.38, 0.48], [0, 0.12, 1.58], new THREE.MeshStandardMaterial({ color: 0x222a33, roughness: 0.38, metalness: 0.62 }));
  bumper.rotation.x = 0.06;
}

export function createProceduralItem(root, config) {
  const material = new THREE.MeshStandardMaterial({ color: new THREE.Color(config.color), roughness: 0.58, metalness: 0.12 });
  let body;

  if (config.shape === 'cylinder') {
    body = new THREE.Mesh(new THREE.CylinderGeometry(config.size[1] / 2, config.size[1] / 2, config.size[0], 20), material);
    body.rotation.z = Math.PI / 2;
  } else {
    body = new THREE.Mesh(new THREE.BoxGeometry(...config.size), material);
  }

  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  if (config.shape === 'suitcase') {
    addSuitcaseDetails(root, config);
  }

  if (config.shape === 'box') {
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(config.size[0] + 0.06, 0.12, config.size[2] + 0.06),
      new THREE.MeshStandardMaterial({ color: 0x283b2c, roughness: 0.72 }),
    );
    lid.position.y = config.size[1] / 2 + 0.035;
    lid.castShadow = true;
    root.add(lid);
  }

  if (config.shape === 'chair') {
    const strapMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2424, roughness: 0.82 });
    for (const z of [-config.size[2] * 0.33, config.size[2] * 0.33]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(config.size[0] * 0.82, config.size[1] + 0.03, 0.055), strapMaterial);
      strap.position.z = z;
      root.add(strap);
    }
  }
}

function addSuitcaseDetails(root, config) {
  const trim = new THREE.MeshStandardMaterial({ color: 0x20252c, roughness: 0.55, metalness: 0.45 });

  const handle = new THREE.Mesh(new THREE.TorusGeometry(config.size[0] * 0.15, 0.035, 8, 16, Math.PI), trim);
  handle.position.y = config.size[1] / 2 + 0.08;
  handle.rotation.z = Math.PI;
  root.add(handle);

  for (const x of [-config.size[0] * 0.3, config.size[0] * 0.3]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), trim);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, -config.size[1] / 2 - 0.03, 0);
    root.add(wheel);
  }

  for (const x of [-config.size[0] * 0.27, config.size[0] * 0.27]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.03, config.size[1] * 0.82, config.size[2] + 0.018), trim);
    line.position.x = x;
    root.add(line);
  }
}
