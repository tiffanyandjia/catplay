export const CRITTERS = [
  { id: "bug", label: "Bug", radius: 34, baseSpeed: 235 },
  { id: "fish", label: "Fish", radius: 42, baseSpeed: 205 },
  { id: "snack", label: "Snack", radius: 36, baseSpeed: 185 },
  { id: "rat", label: "Rat", radius: 40, baseSpeed: 220 }
];

const DEFAULT_WIDTH = 800;
const DEFAULT_HEIGHT = 600;
const MAX_CRITTERS_PER_TYPE = 8;

export function createGameState({ width = DEFAULT_WIDTH, height = DEFAULT_HEIGHT, seed = Date.now() } = {}) {
  const state = {
    width,
    height,
    score: 0,
    speedMultiplier: 1,
    rng: createRandom(seed),
    nextCritterId: 1,
    critters: [],
    ripples: [],
    paused: false
  };

  setCritterCount(state, "bug", 1);
  return state;
}

export function resizeGame(state, width, height) {
  state.width = Math.max(1, width);
  state.height = Math.max(1, height);
  for (const critter of state.critters) {
    critter.x = clamp(critter.x, critter.radius, state.width - critter.radius);
    critter.y = clamp(critter.y, critter.radius, state.height - critter.radius);
  }
}

export function setSpeed(state, speedMultiplier) {
  state.speedMultiplier = clamp(Number(speedMultiplier) || 1, 0.5, 2);
}

export function setCritterType(state, type) {
  const nextType = findCritter(type).id;
  state.critters = [createCritter(state, nextType)];
}

export function getCritterCounts(state) {
  const counts = Object.fromEntries(CRITTERS.map((critter) => [critter.id, 0]));
  for (const critter of state.critters) {
    counts[critter.type] += 1;
  }
  return counts;
}

export function setCritterCount(state, type, count) {
  const critterType = findCritter(type).id;
  const safeCount = clamp(Math.round(Number(count) || 0), 0, MAX_CRITTERS_PER_TYPE);
  const currentCount = getCritterCounts(state)[critterType];

  if (safeCount > currentCount) {
    for (let index = currentCount; index < safeCount; index += 1) {
      state.critters.push(createCritter(state, critterType));
    }
  } else if (safeCount < currentCount) {
    let remainingToRemove = currentCount - safeCount;
    state.critters = state.critters.filter((critter) => {
      if (critter.type !== critterType || remainingToRemove === 0) return true;
      remainingToRemove -= 1;
      return false;
    });
  }

  if (state.critters.length === 0) {
    state.critters.push(createCritter(state, critterType));
  }
}

export function adjustCritterCount(state, type, delta) {
  const critterType = findCritter(type).id;
  const currentCount = getCritterCounts(state)[critterType];
  setCritterCount(state, critterType, currentCount + delta);
}

export function findHitCritter(state, x, y) {
  for (let index = state.critters.length - 1; index >= 0; index -= 1) {
    const critter = state.critters[index];
    const dx = x - critter.x;
    const dy = y - critter.y;
    if (Math.hypot(dx, dy) <= critter.radius * 1.2) {
      return critter;
    }
  }
  return null;
}

export function hitTestCritter(state, x, y) {
  return Boolean(findHitCritter(state, x, y));
}

export function nextCritter(state, tappedCritter = state.critters[0]) {
  if (!tappedCritter) return;

  state.score += 1;
  state.ripples.push({
    x: tappedCritter.x,
    y: tappedCritter.y,
    age: 0,
    life: 0.42,
    color: tappedCritter.accent
  });

  const index = state.critters.findIndex((critter) => critter.id === tappedCritter.id);
  if (index >= 0) {
    state.critters[index] = createCritter(state, tappedCritter.type);
  }
}

export function stepCritter(state, deltaSeconds) {
  if (state.paused) return;

  const dt = Math.min(Math.max(deltaSeconds, 0), 0.05);
  for (const critter of state.critters) {
    critter.age += dt;
    critter.wander += dt;

    if (critter.wander > critter.nextWander) {
      const turn = randomBetween(state, -0.95, 0.95);
      const speed = critter.speed * randomBetween(state, 0.82, 1.18);
      const angle = Math.atan2(critter.vy, critter.vx) + turn;
      critter.vx = Math.cos(angle) * speed;
      critter.vy = Math.sin(angle) * speed;
      critter.wander = 0;
      critter.nextWander = randomBetween(state, 0.42, 1.25);
    }

    critter.x += critter.vx * state.speedMultiplier * dt;
    critter.y += critter.vy * state.speedMultiplier * dt;

    bounceInside(state, critter);
  }
  stepRipples(state, dt);
}

function createCritter(state, type) {
  const config = findCritter(type);
  const angle = randomBetween(state, 0, Math.PI * 2);
  const speed = config.baseSpeed * randomBetween(state, 0.85, 1.16);
  const radius = config.radius;

  return {
    id: state.nextCritterId++,
    type: config.id,
    radius,
    speed,
    x: randomBetween(state, radius, Math.max(radius, state.width - radius)),
    y: randomBetween(state, radius, Math.max(radius, state.height - radius)),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    age: randomBetween(state, 0, 10),
    wander: 0,
    nextWander: randomBetween(state, 0.35, 1.15),
    accent: accentFor(config.id)
  };
}

function bounceInside(state, critter) {
  const minX = critter.radius;
  const maxX = Math.max(minX, state.width - critter.radius);
  const minY = critter.radius;
  const maxY = Math.max(minY, state.height - critter.radius);

  if (critter.x <= minX) {
    critter.x = minX;
    critter.vx = Math.abs(critter.vx);
  } else if (critter.x >= maxX) {
    critter.x = maxX;
    critter.vx = -Math.abs(critter.vx);
  }

  if (critter.y <= minY) {
    critter.y = minY;
    critter.vy = Math.abs(critter.vy);
  } else if (critter.y >= maxY) {
    critter.y = maxY;
    critter.vy = -Math.abs(critter.vy);
  }
}

function stepRipples(state, dt) {
  for (const ripple of state.ripples) {
    ripple.age += dt;
  }
  state.ripples = state.ripples.filter((ripple) => ripple.age < ripple.life);
}

function findCritter(type) {
  return CRITTERS.find((critter) => critter.id === type) || CRITTERS[0];
}

function accentFor(type) {
  return {
    bug: "#63c7ff",
    fish: "#58d8ff",
    snack: "#ffd36b",
    rat: "#c8b8a5"
  }[type];
}

function randomBetween(state, min, max) {
  return min + (max - min) * state.rng();
}

function createRandom(seed) {
  let value = Math.abs(Math.floor(seed)) || 1;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function clamp(value, min, max) {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}
