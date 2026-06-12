import * as THREE from 'three';

// ============================================================
// FLAPPY BIRD 3D - Built with Three.js
// ============================================================

// --- Constants ---
const GRAVITY = -25;
const FLAP_VELOCITY = 8;
const PIPE_SPEED = 4;
const PIPE_SPAWN_INTERVAL = 1.8;
const PIPE_GAP = 4.5;
const PIPE_WIDTH = 1.5;
const PIPE_DEPTH = 1.0;
const BIRD_RADIUS = 0.4;
const GROUND_Y = -6;
const CEILING_Y = 10;
const PIPE_START_X = 12;
const PIPE_REMOVE_X = -12;

// --- Game State ---
let gameState = 'idle'; // 'idle', 'playing', 'dead'
let score = 0;
let birdVelocity = 0;
let birdY = 0;
let birdRotation = 0;
let timeSinceLastPipe = 0;
let pipes = [];
let clock;

// --- DOM Elements ---
const scoreEl = document.getElementById('score');
const messageEl = document.getElementById('message');
const canvas = document.getElementById('game-canvas');

// --- Three.js Setup ---
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

// Sky gradient background
scene.background = new THREE.Color(0x87CEEB);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 15);
camera.lookAt(0, 0, 0);

// --- Lighting ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
dirLight.position.set(5, 10, 7);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 1024;
dirLight.shadow.mapSize.height = 1024;
scene.add(dirLight);

// --- Create Bird ---
function createBird() {
  const group = new THREE.Group();

  // Body
  const bodyGeom = new THREE.SphereGeometry(BIRD_RADIUS, 16, 16);
  const bodyMat = new THREE.MeshPhongMaterial({ color: 0xFFD700, shininess: 60 });
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  body.castShadow = true;
  group.add(body);

  // Eye (right side visible to camera)
  const eyeGeom = new THREE.SphereGeometry(0.1, 8, 8);
  const eyeWhiteMat = new THREE.MeshPhongMaterial({ color: 0xFFFFFF });
  const eyePupilMat = new THREE.MeshPhongMaterial({ color: 0x000000 });

  const eyeWhite = new THREE.Mesh(eyeGeom, eyeWhiteMat);
  eyeWhite.position.set(0.2, 0.1, 0.3);
  group.add(eyeWhite);

  const eyePupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyePupilMat);
  eyePupil.position.set(0.25, 0.1, 0.35);
  group.add(eyePupil);

  // Beak
  const beakGeom = new THREE.ConeGeometry(0.12, 0.3, 8);
  const beakMat = new THREE.MeshPhongMaterial({ color: 0xFF6600 });
  const beak = new THREE.Mesh(beakGeom, beakMat);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.5, 0, 0);
  group.add(beak);

  // Wing
  const wingGeom = new THREE.SphereGeometry(0.25, 8, 8);
  wingGeom.scale(1, 0.4, 1.2);
  const wingMat = new THREE.MeshPhongMaterial({ color: 0xFFA500 });
  const wing = new THREE.Mesh(wingGeom, wingMat);
  wing.position.set(-0.1, -0.1, 0.3);
  wing.name = 'wing';
  group.add(wing);

  group.position.set(-3, 0, 0);
  return group;
}

const bird = createBird();
scene.add(bird);

// --- Create Ground ---
function createGround() {
  const groundGeom = new THREE.BoxGeometry(30, 1, 4);
  const groundMat = new THREE.MeshPhongMaterial({ color: 0x8B4513 });
  const ground = new THREE.Mesh(groundGeom, groundMat);
  ground.position.set(0, GROUND_Y - 0.5, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  // Grass layer
  const grassGeom = new THREE.BoxGeometry(30, 0.3, 4);
  const grassMat = new THREE.MeshPhongMaterial({ color: 0x228B22 });
  const grass = new THREE.Mesh(grassGeom, grassMat);
  grass.position.set(0, GROUND_Y + 0.15, 0);
  grass.receiveShadow = true;
  scene.add(grass);
}

createGround();

// --- Create Background Clouds ---
function createCloud(x, y, z) {
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshPhongMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8 });

  for (let i = 0; i < 5; i++) {
    const size = 0.5 + Math.random() * 0.8;
    const cloudGeom = new THREE.SphereGeometry(size, 8, 8);
    const puff = new THREE.Mesh(cloudGeom, cloudMat);
    puff.position.set(
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 0.8,
      (Math.random() - 0.5) * 0.5
    );
    group.add(puff);
  }

  group.position.set(x, y, z);
  return group;
}

const clouds = [];
for (let i = 0; i < 6; i++) {
  const cloud = createCloud(
    (Math.random() - 0.5) * 25,
    3 + Math.random() * 5,
    -3 - Math.random() * 3
  );
  clouds.push(cloud);
  scene.add(cloud);
}

// --- Pipe Creation ---
function createPipePair(gapCenterY) {
  const group = new THREE.Group();

  const pipeMat = new THREE.MeshPhongMaterial({ color: 0x2E8B57 });
  const capMat = new THREE.MeshPhongMaterial({ color: 0x1E6B37 });

  // Bottom pipe
  const bottomHeight = gapCenterY - PIPE_GAP / 2 - GROUND_Y;
  const bottomGeom = new THREE.BoxGeometry(PIPE_WIDTH, bottomHeight, PIPE_DEPTH);
  const bottomPipe = new THREE.Mesh(bottomGeom, pipeMat);
  bottomPipe.position.set(0, GROUND_Y + bottomHeight / 2, 0);
  bottomPipe.castShadow = true;
  group.add(bottomPipe);

  // Bottom cap
  const capGeom = new THREE.BoxGeometry(PIPE_WIDTH + 0.3, 0.4, PIPE_DEPTH + 0.2);
  const bottomCap = new THREE.Mesh(capGeom, capMat);
  bottomCap.position.set(0, GROUND_Y + bottomHeight, 0);
  group.add(bottomCap);

  // Top pipe
  const topHeight = CEILING_Y - (gapCenterY + PIPE_GAP / 2);
  const topGeom = new THREE.BoxGeometry(PIPE_WIDTH, topHeight, PIPE_DEPTH);
  const topPipe = new THREE.Mesh(topGeom, pipeMat);
  topPipe.position.set(0, CEILING_Y - topHeight / 2, 0);
  topPipe.castShadow = true;
  group.add(topPipe);

  // Top cap
  const topCap = new THREE.Mesh(capGeom.clone(), capMat);
  topCap.position.set(0, CEILING_Y - topHeight, 0);
  group.add(topCap);

  group.position.x = PIPE_START_X;

  return {
    mesh: group,
    passed: false,
    gapCenterY: gapCenterY
  };
}

function spawnPipe() {
  const minGapY = GROUND_Y + PIPE_GAP / 2 + 1.5;
  const maxGapY = CEILING_Y - PIPE_GAP / 2 - 1.5;
  const gapY = minGapY + Math.random() * (maxGapY - minGapY);

  const pipeData = createPipePair(gapY);
  pipes.push(pipeData);
  scene.add(pipeData.mesh);
}

// --- Collision Detection ---
function checkCollision() {
  const birdX = bird.position.x;
  const birdYPos = bird.position.y;

  // Ground and ceiling
  if (birdYPos - BIRD_RADIUS <= GROUND_Y || birdYPos + BIRD_RADIUS >= CEILING_Y) {
    return true;
  }

  // Pipes
  for (const pipe of pipes) {
    const pipeX = pipe.mesh.position.x;
    const halfWidth = PIPE_WIDTH / 2;

    if (birdX + BIRD_RADIUS > pipeX - halfWidth && birdX - BIRD_RADIUS < pipeX + halfWidth) {
      const gapTop = pipe.gapCenterY + PIPE_GAP / 2;
      const gapBottom = pipe.gapCenterY - PIPE_GAP / 2;

      if (birdYPos + BIRD_RADIUS > gapTop || birdYPos - BIRD_RADIUS < gapBottom) {
        return true;
      }
    }
  }

  return false;
}

// --- Game Logic ---
function flap() {
  if (gameState === 'idle') {
    startGame();
  }
  if (gameState === 'playing') {
    birdVelocity = FLAP_VELOCITY;
  }
  if (gameState === 'dead') {
    resetGame();
  }
}

function startGame() {
  gameState = 'playing';
  messageEl.style.display = 'none';
  birdVelocity = FLAP_VELOCITY;
  clock = new THREE.Clock();
}

function gameOver() {
  gameState = 'dead';
  messageEl.innerHTML = `
    <h1>Game Over</h1>
    <p class="final-score">Score: ${score}</p>
    <p>Click or press Space to restart</p>
  `;
  messageEl.style.display = 'block';
}

function resetGame() {
  // Remove all pipes
  for (const pipe of pipes) {
    scene.remove(pipe.mesh);
  }
  pipes = [];

  // Reset bird
  birdY = 0;
  birdVelocity = 0;
  birdRotation = 0;
  bird.position.y = 0;
  bird.rotation.z = 0;

  // Reset score
  score = 0;
  scoreEl.textContent = '0';
  timeSinceLastPipe = 0;

  // Start fresh
  gameState = 'idle';
  messageEl.innerHTML = `
    <h1>Flappy Bird 3D</h1>
    <p>Click or press Space to start</p>
  `;
  messageEl.style.display = 'block';
}

// --- Input Handling ---
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp') {
    e.preventDefault();
    flap();
  }
});

document.addEventListener('mousedown', () => flap());
document.addEventListener('touchstart', (e) => {
  e.preventDefault();
  flap();
});

// --- Animation Loop ---
function animate() {
  requestAnimationFrame(animate);

  if (gameState === 'playing') {
    const delta = clock.getDelta();
    const clampedDelta = Math.min(delta, 0.05);

    // Bird physics
    birdVelocity += GRAVITY * clampedDelta;
    birdY += birdVelocity * clampedDelta;
    bird.position.y = birdY;

    // Bird rotation based on velocity
    const targetRotation = THREE.MathUtils.clamp(birdVelocity * 0.06, -Math.PI / 3, Math.PI / 4);
    birdRotation += (targetRotation - birdRotation) * 0.1;
    bird.rotation.z = birdRotation;

    // Wing flap animation
    const wing = bird.getObjectByName('wing');
    if (wing) {
      wing.rotation.x = Math.sin(Date.now() * 0.015) * 0.4;
    }

    // Pipe spawning
    timeSinceLastPipe += clampedDelta;
    if (timeSinceLastPipe >= PIPE_SPAWN_INTERVAL) {
      spawnPipe();
      timeSinceLastPipe = 0;
    }

    // Move pipes and check scoring
    for (let i = pipes.length - 1; i >= 0; i--) {
      const pipe = pipes[i];
      pipe.mesh.position.x -= PIPE_SPEED * clampedDelta;

      // Score when bird passes pipe
      if (!pipe.passed && pipe.mesh.position.x < bird.position.x) {
        pipe.passed = true;
        score++;
        scoreEl.textContent = score.toString();
      }

      // Remove off-screen pipes
      if (pipe.mesh.position.x < PIPE_REMOVE_X) {
        scene.remove(pipe.mesh);
        pipes.splice(i, 1);
      }
    }

    // Collision check
    if (checkCollision()) {
      gameOver();
    }
  }

  // Idle bird animation (bobbing)
  if (gameState === 'idle') {
    bird.position.y = Math.sin(Date.now() * 0.003) * 0.5;
    bird.rotation.z = 0;
  }

  // Move clouds slowly
  for (const cloud of clouds) {
    cloud.position.x -= 0.3 * 0.016;
    if (cloud.position.x < -15) {
      cloud.position.x = 15;
      cloud.position.y = 3 + Math.random() * 5;
    }
  }

  renderer.render(scene, camera);
}

// --- Handle Resize ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Start ---
animate();
