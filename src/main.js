import * as THREE from 'three';
import './style.css';
import { addBox, createLuggage, createTrunk } from './sceneObjects.js';

const canvas = document.querySelector('#game-canvas');
const progressText = document.querySelector('#progress-text');
const progressFill = document.querySelector('#progress-fill');
const messageEl = document.querySelector('#message');
const resetBtn = document.querySelector('#reset');
const completePanel = document.querySelector('#complete-panel');
const playAgainBtn = document.querySelector('#play-again');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0f151e);
scene.fog = new THREE.Fog(0x0f151e, 15, 27);

const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x29313d, 1.8));
const keyLight = new THREE.DirectionalLight(0xffffff, 3.1);
keyLight.position.set(5, 9, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
scene.add(keyLight);

const trunkRoot = new THREE.Group();
trunkRoot.position.set(0, 0, -2.25);
scene.add(trunkRoot);
createTrunk(trunkRoot);

const luggageRoot = new THREE.Group();
scene.add(luggageRoot);
createPlatforms();

const luggage = [];
const slots = [];
let dragging = null;
let hovered = null;
let dragOrigin = null;
let dragOriginSlotId = null;
let dragOffset = new THREE.Vector3();
let completeTimer = null;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.5);
const planeHit = new THREE.Vector3();

const selectionBox = new THREE.BoxHelper(new THREE.Object3D(), 0x8cf0cf);
selectionBox.visible = false;
selectionBox.material.depthTest = false;
scene.add(selectionBox);

const slotPreview = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshBasicMaterial({
    color: 0x31d0aa,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  }),
);
slotPreview.visible = false;
scene.add(slotPreview);

const READY_PREVIEW_COLOR = 0x31d0aa;
const BLOCKED_PREVIEW_COLOR = 0xf07d5f;

const itemConfigs = [
  {
    id: 'suitcase-large',
    label: '28 英寸行李箱',
    shape: 'suitcase',
    size: [1.28, 0.48, 1.18],
    color: 0x4d86d9,
    startPortrait: [-1.72, 0.28, 2.05],
    startWide: [-1.86, 0.28, 2.04],
    startRotationY: 0,
  },
  {
    id: 'suitcase-medium',
    label: '24 英寸行李箱',
    shape: 'suitcase',
    size: [1.06, 0.42, 1.02],
    color: 0xe2a84b,
    startPortrait: [-0.58, 0.25, 2.05],
    startWide: [-0.64, 0.25, 2.04],
    startRotationY: 0,
  },
  {
    id: 'camp-box',
    label: '露营收纳箱',
    shape: 'box',
    size: [0.96, 0.48, 0.84],
    color: 0x6e9b71,
    startPortrait: [0.55, 0.28, 2.05],
    startWide: [0.56, 0.28, 2.04],
    startRotationY: 0,
  },
  {
    id: 'suitcase-small',
    label: '20 英寸小旅行箱',
    shape: 'suitcase',
    size: [0.9, 0.38, 0.76],
    color: 0xd85d7d,
    startPortrait: [1.55, 0.23, 2.06],
    startWide: [1.72, 0.23, 2.05],
    startRotationY: 0,
  },
  {
    id: 'folding-chair',
    label: '折叠椅',
    shape: 'chair',
    size: [1.34, 0.18, 0.36],
    color: 0xc96161,
    startPortrait: [-1.72, 0.13, 2.66],
    startWide: [-1.86, 0.13, 2.66],
    startRotationY: 0,
  },
  {
    id: 'tent',
    label: '帐篷包',
    shape: 'cylinder',
    size: [1.02, 0.32, 0.32],
    color: 0x8a6ec8,
    startPortrait: [-0.58, 0.2, 2.66],
    startWide: [-0.64, 0.2, 2.66],
    startRotationY: 0,
  },
  {
    id: 'tool-case',
    label: '工具盒',
    shape: 'box',
    size: [0.86, 0.32, 0.32],
    color: 0x4f6f88,
    startPortrait: [0.55, 0.2, 2.66],
    startWide: [0.56, 0.2, 2.66],
    startRotationY: 0,
  },
  {
    id: 'shoe-box',
    label: '鞋盒',
    shape: 'box',
    size: [0.88, 0.24, 0.34],
    color: 0xb9895d,
    startPortrait: [1.55, 0.16, 2.66],
    startWide: [1.72, 0.16, 2.66],
    startRotationY: 0,
  },
  {
    id: 'backpack',
    label: '双肩背包',
    shape: 'backpack',
    size: [0.55, 0.58, 0.42],
    color: 0x48a99a,
    startPortrait: [-1.72, 0.33, 3.27],
    startWide: [-1.86, 0.33, 3.28],
    startRotationY: 0,
  },
  {
    id: 'duffel',
    label: '小旅行包',
    shape: 'duffel',
    size: [0.86, 0.34, 0.45],
    color: 0x7a8bd6,
    startPortrait: [-0.58, 0.22, 3.27],
    startWide: [-0.64, 0.22, 3.28],
    startRotationY: 0,
  },
  {
    id: 'sleeping-bag',
    label: '睡袋',
    shape: 'cylinder',
    size: [0.82, 0.28, 0.28],
    color: 0xf0c95b,
    startPortrait: [0.55, 0.18, 3.27],
    startWide: [0.56, 0.18, 3.28],
    startRotationY: 0,
  },
  {
    id: 'utility-bin',
    label: '小收纳箱',
    shape: 'box',
    size: [0.58, 0.32, 0.44],
    color: 0x9fb46a,
    startPortrait: [1.55, 0.2, 3.27],
    startWide: [1.72, 0.2, 3.28],
    startRotationY: 0,
  },
  {
    id: 'side-pouch',
    label: '侧边软包',
    shape: 'duffel',
    size: [0.68, 0.24, 0.28],
    color: 0xd47f4f,
    startPortrait: [-1.72, 0.16, 3.86],
    startWide: [-1.86, 0.16, 3.88],
    startRotationY: 0,
  },
  {
    id: 'blanket-roll',
    label: '薄垫卷',
    shape: 'cylinder',
    size: [0.72, 0.24, 0.24],
    color: 0x6dc8b7,
    startPortrait: [-0.58, 0.16, 3.86],
    startWide: [-0.64, 0.16, 3.88],
    startRotationY: 0,
  },
  {
    id: 'camera-bag',
    label: '相机包',
    shape: 'backpack',
    size: [0.48, 0.24, 0.36],
    color: 0x565c68,
    startPortrait: [0.55, 0.16, 3.86],
    startWide: [0.56, 0.16, 3.88],
    startRotationY: 0,
  },
  {
    id: 'toiletry-pouch',
    label: '洗漱包',
    shape: 'duffel',
    size: [0.44, 0.22, 0.32],
    color: 0xcaa7d8,
    startPortrait: [1.55, 0.15, 3.86],
    startWide: [1.72, 0.15, 3.88],
    startRotationY: 0,
  },
];

for (const config of itemConfigs) {
  const item = createLuggage(config);
  luggageRoot.add(item);
  luggage.push(item);
}

createSlot('slot-large', 'suitcase-large', [-1.26, 0.28, -0.58], 0, [1.28, 0.48, 1.18], { layer: 'base' });
createSlot('slot-medium', 'suitcase-medium', [0.02, 0.25, -0.64], 0, [1.06, 0.42, 1.02], { layer: 'base' });
createSlot('slot-camp', 'camp-box', [1.22, 0.28, -0.72], 0, [0.96, 0.48, 0.84], { layer: 'base' });
createSlot('slot-small', 'suitcase-small', [-1.25, 0.23, 0.62], 0, [0.9, 0.38, 0.76], { layer: 'base' });
createSlot('slot-chair', 'folding-chair', [-0.08, 0.13, 0.76], 0, [1.34, 0.18, 0.36], { layer: 'base' });
createSlot('slot-tent', 'tent', [1.33, 0.2, 0.58], 0, [1.02, 0.32, 0.32], { layer: 'base' });
createSlot('slot-tool-case', 'tool-case', [-0.04, 0.2, 0.18], 0, [0.86, 0.32, 0.32], { layer: 'base' });
createSlot('slot-shoe-box', 'shoe-box', [1.35, 0.16, 1.02], 0, [0.88, 0.24, 0.34], { layer: 'base' });
createSlot('slot-backpack', 'backpack', [-1.26, 0.81, -0.78], 0, [0.55, 0.58, 0.42], {
  layer: 'upper',
  supportIds: ['slot-large'],
});
createSlot('slot-duffel', 'duffel', [0.02, 0.63, -0.64], 0, [0.86, 0.34, 0.45], {
  layer: 'upper',
  supportIds: ['slot-medium'],
});
createSlot('slot-sleeping-bag', 'sleeping-bag', [1.22, 0.66, -0.72], 0, [0.82, 0.28, 0.28], {
  layer: 'upper',
  supportIds: ['slot-camp'],
});
createSlot('slot-utility-bin', 'utility-bin', [-1.25, 0.58, 0.62], 0, [0.58, 0.32, 0.44], {
  layer: 'upper',
  supportIds: ['slot-small'],
});
createSlot('slot-side-pouch', 'side-pouch', [-0.04, 0.5, 0.18], 0, [0.68, 0.24, 0.28], {
  layer: 'upper',
  supportIds: ['slot-tool-case'],
});
createSlot('slot-blanket-roll', 'blanket-roll', [1.33, 0.5, 0.58], 0, [0.72, 0.24, 0.24], {
  layer: 'upper',
  supportIds: ['slot-tent'],
});
createSlot('slot-camera-bag', 'camera-bag', [-1.26, 1.22, -0.78], 0, [0.48, 0.24, 0.36], {
  layer: 'top',
  supportIds: ['slot-backpack'],
});
createSlot('slot-toiletry-pouch', 'toiletry-pouch', [-1.25, 0.89, 0.62], 0, [0.44, 0.22, 0.32], {
  layer: 'top',
  supportIds: ['slot-utility-bin'],
});

const trunkVolume = new THREE.Box3(
  new THREE.Vector3(-1.95, 0.04, -1.2),
  new THREE.Vector3(1.95, 1.62, 1.25),
);

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', cancelDrag);
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
resetBtn.addEventListener('click', resetGame);
playAgainBtn.addEventListener('click', dismissCompletePanel);
window.addEventListener('resize', applyResponsiveLayout);
window.visualViewport?.addEventListener('resize', applyResponsiveLayout);

applyResponsiveLayout();
validateFixedLayout();
updateProgress();
animate();

function createPlatforms() {
  const upperMaterial = new THREE.MeshStandardMaterial({
    color: 0x151d27,
    roughness: 0.9,
  });
  addBox(scene, [5.4, 0.1, 3.5], [0, -0.09, -2.2], upperMaterial);

  const lowerMaterial = new THREE.MeshStandardMaterial({
    color: 0x222d3a,
    roughness: 0.94,
  });
  addBox(scene, [5.2, 0.1, 2.8], [0, -0.08, 2.9], lowerMaterial);

  const grid = new THREE.GridHelper(5, 10, 0x4b6178, 0x2f3c4b);
  grid.position.set(0, -0.02, 2.9);
  grid.material.transparent = true;
  grid.material.opacity = 0.28;
  scene.add(grid);
}

function createSlot(id, itemId, position, rotationY, size, options = {}) {
  const node = new THREE.Object3D();
  node.position.set(...position);
  node.rotation.y = rotationY;
  trunkRoot.add(node);
  slots.push({
    id,
    itemId,
    node,
    size: new THREE.Vector3(...size),
    layer: options.layer ?? 'base',
    supportIds: options.supportIds ?? [],
  });
}

function setPointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
}

function pickItem(event) {
  setPointer(event);
  const hits = raycaster.intersectObjects(luggage, true);
  if (!hits.length) return null;

  let current = hits[0].object;
  while (current) {
    if (current.userData?.draggableRoot) return current;
    if (current.userData?.draggableParent) return current.userData.draggableParent;
    current = current.parent;
  }
  return null;
}

function isUpperScreen(event) {
  const rect = canvas.getBoundingClientRect();
  return event.clientY < rect.top + rect.height * 0.5;
}

function onPointerDown(event) {
  if (!completePanel.hidden) return;
  const item = pickItem(event);
  if (!item) {
    clearSelection();
    return;
  }

  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  dragging = item;
  dragOrigin = item.userData.slotId ? 'trunk' : 'luggage';
  dragOriginSlotId = item.userData.slotId;
  item.userData.slotId = null;

  selectionBox.setFromObject(item);
  selectionBox.visible = true;

  const dragHeight = Math.max(0.52, item.userData.size.y / 2 + 0.12);
  item.position.y = dragHeight;
  dragPlane.constant = -dragHeight;
  setPointer(event);
  if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
    dragOffset.copy(item.position).sub(planeHit);
  } else {
    dragOffset.set(0, 0, 0);
  }
  updateDropFeedback(item, isUpperScreen(event));
}

function onPointerMove(event) {
  if (!dragging) {
    const item = pickItem(event);
    if (item !== hovered) {
      hovered = item;
      document.body.style.cursor = item ? 'grab' : 'default';
    }
    return;
  }

  event.preventDefault();
  setPointer(event);
  if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
    const next = planeHit.clone().add(dragOffset);
    dragging.position.x = THREE.MathUtils.clamp(next.x, -2.15, 2.15);
    dragging.position.z = THREE.MathUtils.clamp(next.z, -3.1, 4.05);
  }
  updateDropFeedback(dragging, isUpperScreen(event));
  selectionBox.update();
}

function onPointerUp(event) {
  if (!dragging) return;
  event.preventDefault();
  if (canvas.hasPointerCapture(event.pointerId)) {
    canvas.releasePointerCapture(event.pointerId);
  }

  const item = dragging;
  dragging = null;

  // 唯一操作规则：在上半屏松手固定装载，在下半屏松手固定取回。
  if (isUpperScreen(event)) {
    const placement = canPlaceFixedSlot(item);
    if (placement.ok) {
      snapToFixedSlot(item);
      messageEl.textContent = `${item.userData.label} 已放入固定位置`;
    } else {
      returnToLuggageArea(item);
      messageEl.textContent = `${item.userData.label} 需先放置下方行李：${placement.missingLabels.join('、')}`;
    }
  } else {
    const dependents = dragOrigin === 'trunk' ? getPlacedDependents(dragOriginSlotId) : [];
    if (dependents.length) {
      snapToFixedSlot(item);
      messageEl.textContent = `需先取回上层行李：${dependents.map((entry) => entry.userData.label).join('、')}`;
    } else {
      returnToLuggageArea(item);
      messageEl.textContent = dragOrigin === 'trunk'
        ? `${item.userData.label} 已取回下半屏`
        : `${item.userData.label} 已回到固定位置`;
    }
  }

  dragOrigin = null;
  dragOriginSlotId = null;
  slotPreview.visible = false;
  clearSelection();
  updateProgress();
}

function cancelDrag() {
  if (!dragging) return;
  if (dragOrigin === 'trunk') snapToFixedSlot(dragging);
  else returnToLuggageArea(dragging);
  dragging = null;
  dragOrigin = null;
  dragOriginSlotId = null;
  slotPreview.visible = false;
  clearSelection();
  updateProgress();
}

function updateDropFeedback(item, inUpperZone) {
  if (!inUpperZone) {
    slotPreview.visible = false;
    const sourceSlotId = item.userData.slotId ?? dragOriginSlotId;
    const dependents = sourceSlotId ? getPlacedDependents(sourceSlotId) : [];
    messageEl.textContent = dependents.length
      ? `需先取回上层行李：${dependents.map((entry) => entry.userData.label).join('、')}`
      : '在下半屏松手即可取回或复位';
    return;
  }

  const slot = getFixedSlot(item);
  const placement = canPlaceFixedSlot(item, slot);
  const supported = slot.supportIds.length ? `，支撑：${slot.supportIds.map(getItemLabelBySlotId).join('、')}` : '';
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  slot.node.getWorldPosition(position);
  slot.node.getWorldQuaternion(quaternion);
  slotPreview.position.copy(position);
  slotPreview.quaternion.copy(quaternion);
  slotPreview.scale.copy(slot.size);
  slotPreview.material.color.setHex(placement.ok ? READY_PREVIEW_COLOR : BLOCKED_PREVIEW_COLOR);
  slotPreview.material.opacity = placement.ok ? 0.2 : 0.28;
  slotPreview.visible = true;
  messageEl.textContent = placement.ok
    ? `在上半屏松手即可自动放入固定位置${supported}`
    : `需先放置下方行李：${placement.missingLabels.join('、')}`;
}

function getFixedSlot(item) {
  const slot = slots.find((entry) => entry.itemId === item.userData.id);
  if (!slot) throw new Error(`未找到 ${item.userData.id} 的固定槽位`);
  return slot;
}

function getItemBySlotId(slotId) {
  return luggage.find((item) => item.userData.slotId === slotId) ?? null;
}

function getItemLabelBySlotId(slotId) {
  const slot = slots.find((entry) => entry.id === slotId);
  const config = itemConfigs.find((entry) => entry.id === slot?.itemId);
  return config?.label ?? slotId;
}

function getPlacedDependents(slotId) {
  if (!slotId) return [];
  return luggage.filter((entry) => {
    const dependentSlot = slots.find((slot) => slot.id === entry.userData.slotId);
    return dependentSlot?.supportIds.includes(slotId);
  });
}

// Stacked pieces are only placeable after their immediate support slot is occupied.
function canPlaceFixedSlot(item, slot = getFixedSlot(item)) {
  const missingLabels = slot.supportIds
    .filter((supportId) => !getItemBySlotId(supportId))
    .map(getItemLabelBySlotId);

  return {
    ok: missingLabels.length === 0,
    missingLabels,
  };
}

function snapToFixedSlot(item) {
  const slot = getFixedSlot(item);
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  slot.node.getWorldPosition(position);
  slot.node.getWorldQuaternion(quaternion);

  luggageRoot.worldToLocal(position);
  const parentQuaternion = new THREE.Quaternion();
  luggageRoot.getWorldQuaternion(parentQuaternion);
  parentQuaternion.invert();

  item.position.copy(position);
  item.quaternion.copy(parentQuaternion).multiply(quaternion);
  item.userData.slotId = slot.id;
}

function returnToLuggageArea(item) {
  item.position.copy(item.userData.startPosition);
  item.rotation.set(0, item.userData.startRotationY, 0);
  item.userData.slotId = null;
}

function clearSelection() {
  selectionBox.visible = false;
}

function getSlotWorldBox(slot) {
  const center = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  slot.node.getWorldPosition(center);
  slot.node.getWorldQuaternion(quaternion);
  const half = slot.size.clone().multiplyScalar(0.5);
  const box = new THREE.Box3();

  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        const corner = new THREE.Vector3(x * half.x, y * half.y, z * half.z);
        corner.applyQuaternion(quaternion).add(center);
        box.expandByPoint(corner);
      }
    }
  }
  return box;
}

function boxesOverlap(firstBox, secondBox, tolerance = 0.018) {
  return firstBox.clone().expandByScalar(-tolerance)
    .intersectsBox(secondBox.clone().expandByScalar(-tolerance));
}

function isVerticallySeparated(firstBox, secondBox, tolerance = 0.018) {
  return firstBox.max.y <= secondBox.min.y + tolerance
    || secondBox.max.y <= firstBox.min.y + tolerance;
}

function hasHorizontalFootprintOverlap(upperBox, supportBox, tolerance = 0.04) {
  return upperBox.max.x > supportBox.min.x + tolerance
    && upperBox.min.x < supportBox.max.x - tolerance
    && upperBox.max.z > supportBox.min.z + tolerance
    && upperBox.min.z < supportBox.max.z - tolerance;
}

function validateFixedLayout() {
  trunkRoot.updateMatrixWorld(true);
  const trunkBox = trunkVolume.clone()
    .applyMatrix4(trunkRoot.matrixWorld)
    .expandByScalar(0.015);
  const boxes = slots.map((slot) => ({ slot, box: getSlotWorldBox(slot) }));

  // Startup validation keeps the fixed packing answer honest as item count grows.
  for (const entry of boxes) {
    if (!trunkBox.containsBox(entry.box)) {
      throw new Error(`固定槽位 ${entry.slot.id} 超出后备箱范围`);
    }
  }
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      if (
        boxes[i].slot.layer === boxes[j].slot.layer
        && boxesOverlap(boxes[i].box, boxes[j].box)
      ) {
        throw new Error(`固定槽位 ${boxes[i].slot.id} 与 ${boxes[j].slot.id} 冲突`);
      }
    }
  }

  for (const entry of boxes.filter(({ slot }) => slot.layer !== 'base')) {
    if (!entry.slot.supportIds.length) {
      throw new Error(`上层槽位 ${entry.slot.id} 缺少支撑槽位`);
    }

    const supported = entry.slot.supportIds.some((supportId) => {
      const support = boxes.find(({ slot }) => slot.id === supportId);
      return support
        && support.box.max.y <= entry.box.min.y + 0.05
        && hasHorizontalFootprintOverlap(entry.box, support.box);
    });

    if (!supported) {
      throw new Error(`上层槽位 ${entry.slot.id} 未被下层行李支撑`);
    }
  }

  for (const upperEntry of boxes.filter(({ slot }) => slot.layer !== 'base')) {
    for (const lowerEntry of boxes.filter(({ slot }) => slot.layer !== upperEntry.slot.layer)) {
      if (
        !upperEntry.slot.supportIds.includes(lowerEntry.slot.id)
        && boxesOverlap(upperEntry.box, lowerEntry.box)
        && !isVerticallySeparated(upperEntry.box, lowerEntry.box)
      ) {
        throw new Error(`上层槽位 ${upperEntry.slot.id} 与底层槽位 ${lowerEntry.slot.id} 冲突`);
      }
    }
  }

  console.info(`固定槽位校验通过：${luggage.length} 件行李均可完整放入`);
}

function updateProgress() {
  const placed = luggage.filter((item) => item.userData.slotId).length;
  progressText.textContent = `${placed} / ${luggage.length}`;
  progressFill.style.width = `${(placed / luggage.length) * 100}%`;

  window.clearTimeout(completeTimer);
  if (placed === luggage.length) {
    completeTimer = window.setTimeout(() => {
      completePanel.hidden = false;
    }, 420);
  } else {
    completePanel.hidden = true;
  }
}

function resetGame() {
  window.clearTimeout(completeTimer);
  completePanel.hidden = true;
  dragging = null;
  dragOrigin = null;
  dragOriginSlotId = null;
  slotPreview.visible = false;
  clearSelection();
  for (const item of luggage) returnToLuggageArea(item);
  updateProgress();
  messageEl.textContent = '从下半屏拖动一件行李到上半屏';
}

function dismissCompletePanel() {
  window.clearTimeout(completeTimer);
  completePanel.hidden = true;
  messageEl.textContent = '装载完成，可继续查看或点击右下角重新开始';
}

function applyResponsiveLayout() {
  const width = window.visualViewport?.width ?? window.innerWidth;
  const height = window.visualViewport?.height ?? window.innerHeight;
  const portrait = height >= width;

  camera.fov = portrait ? 43 : 37;
  camera.position.set(0, portrait ? 7.6 : 6.5, portrait ? 12.8 : 11.6);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  camera.lookAt(0, 0.62, 0.15);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.setSize(width, height, false);

  for (const item of luggage) {
    const start = portrait ? item.userData.startPortrait : item.userData.startWide;
    item.userData.startPosition.copy(start);
    if (!item.userData.slotId && item !== dragging) returnToLuggageArea(item);
    if (item.userData.slotId && item !== dragging) snapToFixedSlot(item);
  }
}

function animate() {
  requestAnimationFrame(animate);
  if (dragging && selectionBox.visible) selectionBox.update();
  renderer.render(scene, camera);
}
