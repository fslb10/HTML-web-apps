import * as THREE from '../vendor/three.module.min.js';

const moods = {
  friday: { sky: '#9c6255', haze: '#a47462', key: '#ffd4ab', ground: '#423a45', fill: '#ffe3c6', direct: 2.3, ambient: 1.75, sun: [-7, 5, 4] },
  saturday: { sky: '#272945', haze: '#343951', key: '#a5b1fa', ground: '#3d2b3d', fill: '#abb7e1', direct: 1.7, ambient: 1.45, sun: [-7, 7, 4] },
  sunday: { sky: '#d2a373', haze: '#c9a16f', key: '#ffd7a0', ground: '#6a4d40', fill: '#ffe6c2', direct: 3.15, ambient: 2.1, sun: [-6, 7, 5] }
};

function randomFactory(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function textures(base, seed) {
  const size = 256;
  const textureCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  textureCanvas.width = bumpCanvas.width = size;
  textureCanvas.height = bumpCanvas.height = size;
  const context = textureCanvas.getContext('2d');
  const bumpContext = bumpCanvas.getContext('2d');
  const pixels = context.createImageData(size, size);
  const bumpPixels = bumpContext.createImageData(size, size);
  const random = randomFactory(seed);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4;
      const irregular = Math.sin(y / 2.9 + Math.sin(x / 16) + Math.sin(x / 6) * .31) * 3
        + Math.sin(x / 41 + y / 21) * 9 + Math.sin(x / 3.9 - y / 4.3) * 4;
      const value = irregular + (random() - .5) * 47;
      for (let rgb = 0; rgb < 3; rgb++) {
        pixels.data[index + rgb] = base[rgb] + value;
        bumpPixels.data[index + rgb] = 128 + value * 2;
      }
      pixels.data[index + 3] = bumpPixels.data[index + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  bumpContext.putImageData(bumpPixels, 0, 0);
  const map = new THREE.CanvasTexture(textureCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [map, bumpMap]) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
  }
  return { map, bumpMap, bumpScale: .105 };
}

const irregular = (x, y, z) => Math.sin(10 * x + 3 * y) * Math.cos(5 * z - 3 * y);

function boulderGeometry() {
  const geometry = new THREE.SphereGeometry(1, 13, 8);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const offset = 1 + irregular(x, y, z) * .15;
    positions.setXYZ(i, x * offset, Math.round(y * offset * 13) / 13, z * offset);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function cylinderBetween(a, b, lower, upper, material) {
  const direction = b.clone().sub(a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(upper, lower, direction.length(), 7), material);
  mesh.position.copy(a).addScaledVector(direction, .5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

function placeArch(scene, entrance, materials) {
  const { x, z, width, height } = entrance;
  const half = width / 2;
  const top = height - .72;
  const outer = new THREE.Shape();
  outer.moveTo(-half - 1.4, -.4);
  outer.lineTo(-half - 1.55, height - .3);
  outer.lineTo(-half - .6, height + .8);
  outer.lineTo(.2, height + 1.16);
  outer.lineTo(half + 1.3, height + .52);
  outer.lineTo(half + 1.7, height - .4);
  outer.lineTo(half + 1.45, -.4);
  outer.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-half, -.16);
  hole.lineTo(half, -.16);
  hole.lineTo(half, top);
  hole.quadraticCurveTo(half * .94, height + .07, 0, height);
  hole.quadraticCurveTo(-half * .93, height + .06, -half, top);
  hole.closePath();
  outer.holes.push(hole);
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, {
    depth: 1.14, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: .13, bevelThickness: .19, curveSegments: 14
  }), materials.limestone);
  arch.position.set(x, 0, z - 1.28);
  arch.castShadow = arch.receiveShadow = true;
  scene.add(arch);
  const darkness = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.52), materials.dark);
  darkness.position.set(x, 1.49, z - 1.11);
  scene.add(darkness);
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, .17, 1.15), materials.ledge);
  step.position.set(x, .013, z + .19);
  step.receiveShadow = true;
  scene.add(step);
  const side = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1), materials.dark);
  side.rotation.x = -Math.PI / 2;
  side.position.set(x, .12, z - .55);
  scene.add(side);
}

function addTrees(scene, model, stoneGeometry, random) {
  const leaves = [
    new THREE.MeshStandardMaterial({ color: '#48503c', roughness: 1, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#747450', roughness: 1, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: '#343b2d', roughness: 1, flatShading: true })
  ];
  const bark = new THREE.MeshStandardMaterial({ color: '#514031', roughness: 1, flatShading: true, ...textures([134, 100, 69], 8) });
  for (const [x, z, scale] of model.trees) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    const fork = new THREE.Vector3(.18, 1.65, 0);
    tree.add(cylinderBetween(new THREE.Vector3(-.25, -.12, .17), fork, .29, .15, bark));
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const end = new THREE.Vector3(Math.cos(angle) * (1 + random()), 2.05 + random() * 1.12, Math.sin(angle) * (1 + random()));
      const limb = cylinderBetween(fork, end, .111, .037, bark);
      limb.castShadow = true;
      tree.add(limb);
      for (let j = 0; j < 5; j++) {
        const canopy = new THREE.Mesh(stoneGeometry, leaves[(j + i) % 3]);
        canopy.position.copy(end).add(new THREE.Vector3((random() - .5) * 1.9, random() * .65, (random() - .5) * 1.4));
        canopy.scale.set(.4 + random() * .52, .24 + random() * .26, .36 + random() * .52);
        canopy.rotation.y = random() * 6;
        canopy.castShadow = j === 0;
        tree.add(canopy);
      }
    }
    scene.add(tree);
  }
}

function addUnderstory(scene, random, stoneGeometry, materials) {
  const scatter = new THREE.InstancedMesh(stoneGeometry, materials.ledge, 146);
  const placement = new THREE.Object3D();
  for (let i = 0; i < scatter.count; i++) {
    const x = (random() - .5) * 24, z = random() * 14 - 5;
    const r = random() * .22 + .035;
    placement.position.set(x, r * .1, z);
    placement.scale.set(r, r * .63, r * (1.2 + random() * .6));
    placement.rotation.y = random() * 7;
    placement.updateMatrix();
    scatter.setMatrixAt(i, placement.matrix);
  }
  scatter.receiveShadow = true;
  scene.add(scatter);
  const blades = [];
  const colors = [];
  const hue = new THREE.Color();
  for (let i = 0; i < 3300; i++) {
    const x = (random() - .5) * 29, z = random() * 18 - 6;
    if (Math.abs(x - (2 - z * .33)) < 1.35 + z * .035) continue;
    const height = .08 + random() * .43;
    const width = .025 + random() * .065;
    const angle = random() * Math.PI * 2;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    blades.push(x - width * dx, 0, z - width * dz, x + width * dx, 0, z + width * dz, x + height * .43 * dz, height, z + height * .43 * dx);
    hue.setHSL(.13 + random() * .10, .19 + random() * .33, .13 + random() * .17);
    colors.push(hue.r * .46, hue.g * .46, hue.b * .46, hue.r * .53, hue.g * .53, hue.b * .53, hue.r, hue.g, hue.b);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const grass = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1 }));
  grass.receiveShadow = true;
  scene.add(grass);
}

function createLanterns(scene, points) {
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 64;
  const paint = glowCanvas.getContext('2d');
  const glow = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, '#fff9cb');
  glow.addColorStop(.18, '#ffcc6b');
  glow.addColorStop(.4, '#ee985379');
  glow.addColorStop(1, '#ee985300');
  paint.fillStyle = glow;
  paint.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(glowCanvas);
  const sprites = points.map(([x, y, z], index) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(.73);
    sprite.renderOrder = 2;
    sprite.visible = false;
    sprite.userData.index = index;
    scene.add(sprite);
    return sprite;
  });
  return sprites;
}

export async function createGarden(host, { initialDay, reduced, onCollect, onLoss }) {
  const response = await fetch(new URL('../assets/models/garden.json', import.meta.url));
  if (!response.ok) throw new Error('The garden model could not be loaded.');
  const model = await response.json();
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.domElement.setAttribute('aria-label', 'View of the Easter garden. Use the arrow keys or drag to orbit, and W A S D to walk.');
  renderer.domElement.setAttribute('role', 'img');
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color();
  scene.fog = new THREE.FogExp2('#ba9c75', .039);
  const camera = new THREE.PerspectiveCamera(47, 1, .1, 75);
  const random = randomFactory(8);
  const materials = {
    limestone: new THREE.MeshStandardMaterial({ ...textures([145, 119, 91], 15), roughness: .94 }),
    ledge: new THREE.MeshStandardMaterial({ ...textures([123, 105, 82], 3), roughness: 1 }),
    dark: new THREE.MeshBasicMaterial({ color: '#18110d' }),
    soil: new THREE.MeshStandardMaterial({ ...textures([100, 85, 61], 75), roughness: 1, color: '#b7a688' })
  };
  materials.soil.map.repeat.set(38, 38);
  materials.soil.bumpMap.repeat.set(38, 38);
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), materials.soil);
  terrain.rotation.x = -Math.PI / 2;
  terrain.position.y = -.044;
  terrain.receiveShadow = true;
  scene.add(terrain);
  const rock = boulderGeometry();
  for (const [x,y,z,w,h,d] of model.cliff) {
    const boulder = new THREE.Mesh(rock, materials.limestone);
    boulder.position.set(x,y,z);
    boulder.scale.set(w*.5,h*.5,d*.5);
    boulder.rotation.y = random() * 4;
    boulder.castShadow = boulder.receiveShadow = true;
    scene.add(boulder);
  }
  placeArch(scene, model.entrance, materials);
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(model.stone.radius, model.stone.radius * .98, .43, 19, 2), materials.ledge);
  stone.rotation.set(Math.PI / 2, 0, .06);
  stone.castShadow = stone.receiveShadow = true;
  scene.add(stone);
  addTrees(scene, model, rock, random);
  addUnderstory(scene, random, rock, materials);
  const halo = new THREE.HemisphereLight('#ffe8bd', '#715745', 2);
  const sun = new THREE.DirectionalLight('#ffdab2', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 13, bottom: -13, far: 32 });
  sun.shadow.normalBias = .035;
  sun.shadow.bias = -.00035;
  sun.target.position.set(1, 0, -1);
  scene.add(halo, sun, sun.target);

  const lanterns = createLanterns(scene, model.markers);
  const ray = new THREE.Raycaster();
  const screen = new THREE.Vector2();
  const origin = new THREE.Vector3(.4, 1.34, -.18);
  const target = origin.clone();
  const distance = { current: 11, goal: 11 };
  let yaw = -.16, inclination = .23, goalYaw = yaw, goalInclination = inclination;
  let day = initialDay;
  let drag;
  let active = true;
  let frame = 0;
  let animateUntil = 0;
  const clamp = THREE.MathUtils.clamp;
  const mouse = renderer.domElement;
  const destination = new THREE.Vector3();
  const key = new THREE.Color(), fog = new THREE.Color(), sky = new THREE.Color(), fill = new THREE.Color(), ground = new THREE.Color();
  const goalPosition = new THREE.Vector3();

  function setMood(amount) {
    const mood = moods[day];
    scene.background.lerp(sky.set(mood.sky), amount);
    scene.fog.color.lerp(fog.set(mood.haze), amount);
    halo.color.lerp(fill.set(mood.fill), amount);
    halo.groundColor.lerp(ground.set(mood.ground), amount);
    halo.intensity = THREE.MathUtils.lerp(halo.intensity, mood.ambient, amount);
    sun.color.lerp(key.set(mood.key), amount);
    sun.intensity = THREE.MathUtils.lerp(sun.intensity, mood.direct, amount);
    sun.position.lerp(goalPosition.fromArray(mood.sun), amount);
    stone.position.lerp(destination.fromArray(day === 'sunday' ? model.stone.open : model.stone.closed), amount);
    stone.rotation.y = THREE.MathUtils.lerp(stone.rotation.y, day === 'sunday' ? -.17 : .014, amount);
    stone.rotation.x = Math.PI / 2;
    stone.rotation.z = (stone.position.x - model.stone.closed[0]) * -.77;
  }

  function draw() {
    setMood(reduced.matches ? 1 : .055);
    const ease = reduced.matches ? 1 : .17;
    yaw += (goalYaw - yaw) * ease;
    inclination += (goalInclination - inclination) * ease;
    distance.current += (distance.goal - distance.current) * ease;
    camera.position.set(
      target.x + Math.sin(yaw) * Math.cos(inclination) * distance.current,
      target.y + Math.sin(inclination) * distance.current,
      target.z + Math.cos(yaw) * Math.cos(inclination) * distance.current
    );
    camera.lookAt(target);
    renderer.render(scene, camera);
  }

  function update(now) {
    frame = 0;
    if (!active || document.hidden) return;
    draw();
    if (!reduced.matches && now < animateUntil) frame = requestAnimationFrame(update);
  }
  function invalidate() {
    animateUntil = performance.now() + 1650;
    if (!frame && active && !document.hidden) frame = requestAnimationFrame(update);
  }

  const sizes = new ResizeObserver(() => {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.fov = camera.aspect < 1.18 ? 57 : 45;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    invalidate();
  });
  sizes.observe(host);

  function orbit(dx, dy) {
    goalYaw = clamp(goalYaw + dx, -.95, .95);
    goalInclination = clamp(goalInclination + dy, .075, .68);
    invalidate();
  }

  function move(command) {
    if (command === 'reset') {
      goalYaw = -.16;
      goalInclination = .23;
      distance.goal = 11;
      target.copy(origin);
    } else if (command === 'closer' || command === 'farther') {
      distance.goal = clamp(distance.goal + (command === 'closer' ? -1.45 : 1.45), 4.4, 19);
    } else {
      const directions = { w:[0,-1], a:[-1,0], s:[0,1], d:[1,0] };
      const [x,z] = directions[command];
      target.x = clamp(target.x + x * .55, -3.7, 5.3);
      target.z = clamp(target.z + z * .55, -1.6, 4.8);
    }
    invalidate();
  }
  const keys = { ArrowLeft:[-.11,0], ArrowRight:[.11,0], ArrowUp:[0,.055], ArrowDown:[0,-.055] };
  host.addEventListener('keydown', (event) => {
    const keyName = event.key.toLowerCase();
    if (!(event.key in keys) && !['w','a','s','d','+','-','home'].includes(keyName)) return;
    event.preventDefault();
    if (event.key in keys) orbit(...keys[event.key]);
    else move(({ '+':'closer','-':'farther','Home':'reset' })[event.key] || keyName);
  });

  mouse.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, id: event.pointerId, moved: false };
    mouse.setPointerCapture(event.pointerId);
  });
  mouse.addEventListener('pointermove', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5) drag.moved = true;
    if (drag.moved) orbit(-dx * .0058, dy * .0058);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  mouse.addEventListener('pointerup', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.moved) {
      const rect = mouse.getBoundingClientRect();
      screen.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
      ray.setFromCamera(screen, camera);
      const hit = ray.intersectObjects(lanterns.filter((lantern) => lantern.visible), false)[0];
      if (hit) collect(hit.object.userData.index);
    }
    drag = undefined;
  });
  mouse.addEventListener('pointercancel', () => { drag = undefined; });

  function collect(index) {
    if (!lanterns[index]?.visible) return;
    lanterns[index].visible = false;
    onCollect(index);
    invalidate();
  }
  function playHunt() {
    lanterns.forEach((light) => { light.visible = true; });
    invalidate();
  }

  const visibility = new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    if (active) invalidate();
  }, { rootMargin: '160px' });
  visibility.observe(host);
  document.addEventListener('visibilitychange', invalidate);
  reduced.addEventListener('change', invalidate);
  mouse.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    active = false;
    cancelAnimationFrame(frame);
    host.replaceChildren();
    host.tabIndex = -1;
    sizes.disconnect();
    visibility.disconnect();
    document.removeEventListener('visibilitychange', invalidate);
    reduced.removeEventListener('change', invalidate);
    onLoss();
  }, { once: true });

  setMood(1);
  invalidate();
  return {
    setDay(value) { day = value; invalidate(); },
    move, playHunt, collect
  };
}
