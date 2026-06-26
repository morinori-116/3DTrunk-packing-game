import * as THREE from 'three';

export function createTrunk(parent) {
  const shell = new THREE.MeshStandardMaterial({
    color: 0x333c48,
    roughness: 0.5,
    metalness: 0.48,
  });
  const carpet = new THREE.MeshStandardMaterial({
    color: 0x1f242b,
    roughness: 0.97,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0x687484,
    roughness: 0.42,
    metalness: 0.58,
  });

  addBox(parent, [4.25, 0.18, 2.75], [0, 0.02, 0], carpet);
  addBox(parent, [0.18, 1.75, 2.75], [-2.05, 0.82, 0], shell);
  addBox(parent, [0.18, 1.75, 2.75], [2.05, 0.82, 0], shell);
  addBox(parent, [4.25, 1.75, 0.18], [0, 0.82, -1.3], shell);
  addBox(parent, [4.4, 0.16, 0.2], [0, 0.08, 1.33], trim);

  const rearSeat = addBox(
    parent,
    [3.78, 1.15, 0.34],
    [0, 1.04, -1.08],
    new THREE.MeshStandardMaterial({ color: 0x242b35, roughness: 0.82 }),
  );
  rearSeat.rotation.x = -0.08;

  const lid = new THREE.Group();
  lid.position.set(0, 1.62, -1.24);
  lid.rotation.x = -0.72;
  parent.add(lid);
  addBox(lid, [4.3, 0.12, 2.3], [0, 0, 1.05], shell);

  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.04, 1.25),
    new THREE.MeshPhysicalMaterial({
      color: 0x42627f,
      roughness: 0.12,
      transmission: 0.35,
      transparent: true,
      opacity: 0.58,
    }),
  );
  glass.position.set(0, 0.08, 1.08);
  glass.castShadow = true;
  lid.add(glass);

  const bumper = addBox(
    parent,
    [4.65, 0.38, 0.48],
    [0, 0.12, 1.58],
    new THREE.MeshStandardMaterial({
      color: 0x222a33,
      roughness: 0.38,
      metalness: 0.62,
    }),
  );
  bumper.rotation.x = 0.06;

  for (const x of [-2.28, 2.28]) {
    const light = addBox(
      parent,
      [0.36, 0.55, 0.18],
      [x, 0.64, 1.32],
      new THREE.MeshStandardMaterial({
        color: 0xb6252f,
        emissive: 0x5a070d,
        emissiveIntensity: 0.8,
      }),
    );
    light.rotation.y = x < 0 ? -0.18 : 0.18;
  }
}

export function createLuggage(config) {
  const root = new THREE.Group();
  root.name = config.label;
  root.userData = {
    id: config.id,
    label: config.label,
    slotId: null,
    draggableRoot: true,
    size: new THREE.Vector3(...config.size),
    startPortrait: new THREE.Vector3(...config.startPortrait),
    startWide: new THREE.Vector3(...config.startWide),
    startPosition: new THREE.Vector3(...config.startPortrait),
    startRotationY: config.startRotationY ?? 0,
  };

  const material = new THREE.MeshStandardMaterial({
    color: config.color,
    roughness: 0.58,
    metalness: 0.12,
  });

  let body;
  if (config.shape === 'cylinder') {
    body = new THREE.Mesh(
      new THREE.CylinderGeometry(
        config.size[1] / 2,
        config.size[1] / 2,
        config.size[0],
        20,
      ),
      material,
    );
    body.rotation.z = Math.PI / 2;
  } else {
    body = new THREE.Mesh(new THREE.BoxGeometry(...config.size), material);
  }
  body.castShadow = true;
  body.receiveShadow = true;
  root.add(body);

  if (config.shape === 'suitcase') {
    addSuitcaseDetails(root, config);
  } else if (config.shape === 'box') {
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(
        config.size[0] + 0.06,
        0.12,
        config.size[2] + 0.06,
      ),
      new THREE.MeshStandardMaterial({ color: 0x283b2c, roughness: 0.72 }),
    );
    lid.position.y = config.size[1] / 2 + 0.035;
    lid.castShadow = true;
    root.add(lid);
  } else if (config.shape === 'chair') {
    addChairDetails(root, config);
  } else if (config.shape === 'backpack') {
    addBackpackDetails(root, config);
  } else if (config.shape === 'duffel') {
    addDuffelDetails(root, config);
  }

  root.traverse((child) => {
    child.userData.draggableParent = root;
  });
  return root;
}

export function addBox(parent, size, position, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSuitcaseDetails(root, config) {
  const trim = new THREE.MeshStandardMaterial({
    color: 0x20252c,
    roughness: 0.55,
    metalness: 0.45,
  });

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(config.size[0] * 0.15, 0.035, 8, 16, Math.PI),
    trim,
  );
  handle.position.y = config.size[1] / 2 + 0.08;
  handle.rotation.z = Math.PI;
  root.add(handle);

  for (const x of [-config.size[0] * 0.3, config.size[0] * 0.3]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12),
      trim,
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, -config.size[1] / 2 - 0.03, 0);
    root.add(wheel);
  }
}

function addChairDetails(root, config) {
  const strapMaterial = new THREE.MeshStandardMaterial({
    color: 0x2a2424,
    roughness: 0.82,
  });

  for (const z of [-config.size[2] * 0.33, config.size[2] * 0.33]) {
    const strap = new THREE.Mesh(
      new THREE.BoxGeometry(config.size[0] * 0.82, config.size[1] + 0.03, 0.045),
      strapMaterial,
    );
    strap.position.z = z;
    strap.castShadow = true;
    root.add(strap);
  }
}

function addBackpackDetails(root, config) {
  const dark = new THREE.MeshStandardMaterial({
    color: 0x173530,
    roughness: 0.8,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: 0xd6fff3,
    roughness: 0.65,
  });

  const pocket = new THREE.Mesh(
    new THREE.BoxGeometry(config.size[0] * 0.72, config.size[1] * 0.52, 0.045),
    dark,
  );
  pocket.position.set(0, -config.size[1] * 0.05, config.size[2] / 2 + 0.025);
  pocket.castShadow = true;
  root.add(pocket);

  for (const x of [-config.size[0] * 0.28, config.size[0] * 0.28]) {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(config.size[0] * 0.16, 0.018, 8, 18, Math.PI),
      dark,
    );
    strap.position.set(x, config.size[1] * 0.1, -config.size[2] / 2 - 0.02);
    strap.rotation.set(Math.PI / 2, 0, Math.PI);
    root.add(strap);
  }

  const zipper = new THREE.Mesh(
    new THREE.BoxGeometry(config.size[0] * 0.5, 0.026, 0.032),
    trim,
  );
  zipper.position.set(0, config.size[1] * 0.2, config.size[2] / 2 + 0.052);
  root.add(zipper);
}

function addDuffelDetails(root, config) {
  const trim = new THREE.MeshStandardMaterial({
    color: 0x20252c,
    roughness: 0.62,
    metalness: 0.2,
  });

  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(config.size[0] * 0.2, 0.025, 8, 18, Math.PI),
    trim,
  );
  handle.position.y = config.size[1] / 2 + 0.045;
  handle.rotation.z = Math.PI;
  root.add(handle);

  const zipper = new THREE.Mesh(
    new THREE.BoxGeometry(config.size[0] * 0.78, 0.028, 0.035),
    trim,
  );
  zipper.position.set(0, config.size[1] / 2 + 0.02, config.size[2] * 0.08);
  root.add(zipper);
}
