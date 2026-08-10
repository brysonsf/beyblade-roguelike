import * as THREE from './node_modules/three/build/three.module.js';
import * as CANNON from './node_modules/cannon-es/dist/cannon-es.js';

const statsEl = document.getElementById('stats');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x090b14);

const camera = new THREE.PerspectiveCamera(100, window.innerWidth / window.innerHeight, 0.1, 25);
camera.position.set(0, 2.5, 5);

const ambientLight = new THREE.HemisphereLight(0xddeeff, 0x101020, 0.8);
const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
directionalLight.position.set(4, 6, 4);
directionalLight.castShadow = false;
scene.add(ambientLight, directionalLight);

const world = new CANNON.World();
world.gravity.set(0, -9.82, 0);
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = true;

const groundBody = new CANNON.Body({ mass: 0 });
groundBody.addShape(new CANNON.Plane());
groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
world.addBody(groundBody);

const groundMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(20, 20),
  new THREE.MeshStandardMaterial({ color: 0x19272b, roughness: 0.95, metalness: 0.05 })
);
groundMesh.rotation.x = -Math.PI / 2;
scene.add(groundMesh);

let topBody = null;
let topMesh = null;
let topScale = 1;
let topMass = 3;

function createTop() {
  if (topBody) {
    world.removeBody(topBody);
    scene.remove(topMesh);
  }

  topBody = new CANNON.Body({ mass: topMass });
  topBody.angularDamping = 0.12;
  topBody.linearDamping = 0.08;

  const cylinderShape = new CANNON.Cylinder(0.2 * topScale, 0.2 * topScale, 0.35 * topScale, 16);
  const cylinderQuaternion = new CANNON.Quaternion();
  cylinderQuaternion.setFromEuler(Math.PI / 2, 0, 0);
  topBody.addShape(cylinderShape, new CANNON.Vec3(0, 0.1 * topScale, 0), cylinderQuaternion);
  topBody.addShape(new CANNON.Sphere(0.12 * topScale), new CANNON.Vec3(0, -0.18 * topScale, 0));

  topBody.position.set(0, 1.2, 0);
  topBody.angularVelocity.set(0, 12, 0);
  world.addBody(topBody);

  const topGroup = new THREE.Group();
  const bodyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2 * topScale, 0.2 * topScale, 0.35 * topScale, 24),
    new THREE.MeshStandardMaterial({ color: 0x78b8ff, roughness: 0.25, metalness: 0.35 })
  );
  bodyMesh.position.y = 0.08 * topScale;
  topGroup.add(bodyMesh);

  const tipMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.08 * topScale, 0.18 * topScale, 24),
    new THREE.MeshStandardMaterial({ color: 0x4e8ccf, roughness: 0.2, metalness: 0.4 })
  );
  tipMesh.position.y = -0.25 * topScale;
  tipMesh.rotation.x = Math.PI;
  topGroup.add(tipMesh);

  const handleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05 * topScale, 0.05 * topScale, 0.28 * topScale, 16),
    new THREE.MeshStandardMaterial({ color: 0x2f6a8f, roughness: 0.3, metalness: 0.4 })
  );
  handleMesh.position.y = 0.28 * topScale;
  topGroup.add(handleMesh);

  scene.add(topGroup);
  topMesh = topGroup;
}

createTop();

function syncTopMesh() {
  if (!topBody || !topMesh) return;
  topMesh.position.copy(topBody.position);
  topMesh.quaternion.copy(topBody.quaternion);
}

function resetTop() {
  topScale = 1;
  topMass = 3;
  createTop();
}

let lastTime = performance.now();
function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const delta = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;

  world.step(1 / 60, delta, 3);
  syncTopMesh();

  renderer.render(scene, camera);

  statsEl.textContent = `Size: ${topScale.toFixed(1)}\nMass: ${topMass.toFixed(1)}\nSpin: ${topBody ? topBody.angularVelocity.length().toFixed(1) : '0'}\nTop Y: ${topBody ? topBody.position.y.toFixed(2) : '0'}`;
}

window.addEventListener('keydown', (event) => {
  if (!topBody) return;

  switch (event.code) {
    case 'Space':
      topBody.applyLocalImpulse(new CANNON.Vec3(0, 0, -3 * topScale), new CANNON.Vec3(0, -0.12 * topScale, 0));
      topBody.angularVelocity.y += 16;
      break;
    case 'KeyG':
      topScale = Math.min(2, topScale + 0.2);
      topMass = Math.min(7, topMass + 1);
      createTop();
      break;
    case 'KeyR':
      resetTop();
      break;
    case 'ArrowUp':
      topBody.applyLocalForce(new CANNON.Vec3(0, 0, -18), new CANNON.Vec3(0, 0, 0));
      break;
    case 'ArrowDown':
      topBody.applyLocalForce(new CANNON.Vec3(0, 0, 18), new CANNON.Vec3(0, 0, 0));
      break;
    case 'ArrowLeft':
      topBody.applyLocalForce(new CANNON.Vec3(-16, 0, 0), new CANNON.Vec3(0, 0, 0));
      break;
    case 'ArrowRight':
      topBody.applyLocalForce(new CANNON.Vec3(16, 0, 0), new CANNON.Vec3(0, 0, 0));
      break;
    default:
      break;
  }
});

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

animate();
