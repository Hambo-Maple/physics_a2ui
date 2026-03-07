// ========================================
// physicsCalculations.js
// Analytical physics calculations for electromagnetic motion
// Used for instant preview during parameter adjustment
// ========================================

/**
 * Calculate circular motion trajectory (analytical solution)
 * Used for pure magnetic field scenarios
 *
 * Physics: x = R·cos(ωt), y = R·sin(ωt)
 *
 * @param {number} R - Gyroradius (m)
 * @param {number} omega - Angular frequency (rad/s)
 * @param {number} t - Time (s)
 * @param {number} phase - Initial phase angle (rad)
 * @returns {Object} {x, y, vx, vy}
 */
export function calculateCircularMotion(R, omega, t, phase = 0) {
  const angle = omega * t + phase;

  // Position: [R·cos(ωt), R·sin(ωt)]
  const x = R * Math.cos(angle);
  const y = R * Math.sin(angle);

  // Velocity: [-Rω·sin(ωt), Rω·cos(ωt)]
  const vx = -R * omega * Math.sin(angle);
  const vy = R * omega * Math.cos(angle);

  return { x, y, vx, vy };
}

/**
 * Calculate straight-line motion trajectory (analytical solution)
 * Used for velocity selector or field-free scenarios
 *
 * Physics: x = x0 + vx·t, y = y0 + vy·t
 *
 * @param {Array} v0 - Initial velocity [vx, vy, vz] (m/s)
 * @param {Array} pos0 - Initial position [x, y, z] (m)
 * @param {number} t - Time (s)
 * @returns {Object} {x, y, z, vx, vy, vz}
 */
export function calculateStraightLineMotion(v0, pos0, t) {
  return {
    x: pos0[0] + v0[0] * t,
    y: pos0[1] + v0[1] * t,
    z: pos0[2] + v0[2] * t,
    vx: v0[0],
    vy: v0[1],
    vz: v0[2],
  };
}

/**
 * Calculate helical motion trajectory (analytical solution)
 * Used for particle with velocity component parallel to B-field
 *
 * Physics:
 * - Perpendicular: circular motion
 * - Parallel: uniform motion
 *
 * @param {number} R - Gyroradius (m)
 * @param {number} omega - Angular frequency (rad/s)
 * @param {number} v_parallel - Velocity parallel to B (m/s)
 * @param {number} t - Time (s)
 * @returns {Object} {x, y, z, vx, vy, vz}
 */
export function calculateHelicalMotion(R, omega, v_parallel, t) {
  const angle = omega * t;

  return {
    x: R * Math.cos(angle),
    y: R * Math.sin(angle),
    z: v_parallel * t,
    vx: -R * omega * Math.sin(angle),
    vy: R * omega * Math.cos(angle),
    vz: v_parallel,
  };
}

// ========================================
// Vector Math Utilities
// ========================================

/**
 * Calculate vector magnitude
 *
 * @param {Array} vec - Vector [x, y, z]
 * @returns {number} Magnitude
 */
export function vectorMagnitude(vec) {
  return Math.sqrt(vec[0] ** 2 + vec[1] ** 2 + vec[2] ** 2);
}

/**
 * Calculate 2D vector angle (in degrees)
 *
 * @param {Array} vec - Vector [x, y]
 * @returns {number} Angle in degrees (0-360)
 */
export function vectorAngle(vec) {
  let angle = Math.atan2(vec[1], vec[0]) * (180 / Math.PI);
  if (angle < 0) angle += 360;
  return angle;
}

/**
 * Calculate vector components from magnitude and angle
 *
 * @param {number} magnitude - Vector magnitude
 * @param {number} angle - Angle in degrees
 * @returns {Array} [x, y]
 */
export function vectorComponents(magnitude, angle) {
  const angleRad = angle * (Math.PI / 180);
  return [
    magnitude * Math.cos(angleRad),
    magnitude * Math.sin(angleRad),
  ];
}

/**
 * Calculate dot product of two vectors
 *
 * @param {Array} a - Vector [x, y, z]
 * @param {Array} b - Vector [x, y, z]
 * @returns {number} Dot product
 */
export function dotProduct(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Calculate cross product of two vectors
 *
 * @param {Array} a - Vector [x, y, z]
 * @param {Array} b - Vector [x, y, z]
 * @returns {Array} Cross product [x, y, z]
 */
export function crossProduct(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/**
 * Normalize a vector
 *
 * @param {Array} vec - Vector [x, y, z]
 * @returns {Array} Normalized vector
 */
export function normalizeVector(vec) {
  const mag = vectorMagnitude(vec);
  if (mag < 1e-10) return [0, 0, 0];
  return [vec[0] / mag, vec[1] / mag, vec[2] / mag];
}

// ========================================
// Physics Calculations
// ========================================

/**
 * Calculate gyroradius
 *
 * Physics: R = mv/(qB)
 *
 * @param {number} m - Mass (kg)
 * @param {number} v - Speed (m/s)
 * @param {number} q - Charge (C)
 * @param {number} B - Magnetic field magnitude (T)
 * @returns {number} Gyroradius (m)
 */
export function calculateGyroradius(m, v, q, B) {
  if (Math.abs(q) < 1e-30 || B < 1e-10) return 0;
  return (m * v) / (Math.abs(q) * B);
}

/**
 * Calculate cyclotron period
 *
 * Physics: T = 2πm/(qB)
 *
 * @param {number} m - Mass (kg)
 * @param {number} q - Charge (C)
 * @param {number} B - Magnetic field magnitude (T)
 * @returns {number} Period (s)
 */
export function calculatePeriod(m, q, B) {
  if (Math.abs(q) < 1e-30 || B < 1e-10) return 0;
  return (2 * Math.PI * m) / (Math.abs(q) * B);
}

/**
 * Calculate cyclotron angular frequency
 *
 * Physics: ω = qB/m
 *
 * @param {number} q - Charge (C)
 * @param {number} B - Magnetic field magnitude (T)
 * @param {number} m - Mass (kg)
 * @returns {number} Angular frequency (rad/s)
 */
export function calculateAngularFrequency(q, B, m) {
  if (Math.abs(q) < 1e-30 || B < 1e-10) return 0;
  return (Math.abs(q) * B) / m;
}

/**
 * Calculate Lorentz force
 *
 * Physics: F = q(E + v × B)
 *
 * @param {number} q - Charge (C)
 * @param {Array} E - Electric field [Ex, Ey, Ez] (N/C)
 * @param {Array} v - Velocity [vx, vy, vz] (m/s)
 * @param {Array} B - Magnetic field [Bx, By, Bz] (T)
 * @returns {Array} Force [Fx, Fy, Fz] (N)
 */
export function calculateLorentzForce(q, E, v, B) {
  const vCrossB = crossProduct(v, B);
  return [
    q * (E[0] + vCrossB[0]),
    q * (E[1] + vCrossB[1]),
    q * (E[2] + vCrossB[2]),
  ];
}

/**
 * Calculate kinetic energy
 *
 * Physics: KE = ½mv²
 *
 * @param {number} m - Mass (kg)
 * @param {Array} v - Velocity [vx, vy, vz] (m/s)
 * @returns {number} Kinetic energy (J)
 */
export function calculateKineticEnergy(m, v) {
  const speed = vectorMagnitude(v);
  return 0.5 * m * speed ** 2;
}

// ========================================
// Coordinate Transformations
// ========================================

/**
 * Transform world coordinates to canvas coordinates
 *
 * @param {number} x - World x coordinate (m)
 * @param {number} y - World y coordinate (m)
 * @param {Object} bounds - World bounds {xMin, xMax, yMin, yMax}
 * @param {number} canvasWidth - Canvas width (px)
 * @param {number} canvasHeight - Canvas height (px)
 * @returns {Array} [canvasX, canvasY]
 */
export function worldToCanvas(x, y, bounds, canvasWidth, canvasHeight) {
  const { xMin, xMax, yMin, yMax } = bounds;

  const canvasX = ((x - xMin) / (xMax - xMin)) * canvasWidth;
  const canvasY = canvasHeight - ((y - yMin) / (yMax - yMin)) * canvasHeight;

  return [canvasX, canvasY];
}

/**
 * Transform canvas coordinates to world coordinates
 *
 * @param {number} canvasX - Canvas x coordinate (px)
 * @param {number} canvasY - Canvas y coordinate (px)
 * @param {Object} bounds - World bounds {xMin, xMax, yMin, yMax}
 * @param {number} canvasWidth - Canvas width (px)
 * @param {number} canvasHeight - Canvas height (px)
 * @returns {Array} [worldX, worldY]
 */
export function canvasToWorld(canvasX, canvasY, bounds, canvasWidth, canvasHeight) {
  const { xMin, xMax, yMin, yMax } = bounds;

  const worldX = xMin + (canvasX / canvasWidth) * (xMax - xMin);
  const worldY = yMax - (canvasY / canvasHeight) * (yMax - yMin);

  return [worldX, worldY];
}

/**
 * Calculate scale factor (meters per pixel)
 *
 * @param {Object} bounds - World bounds {xMin, xMax, yMin, yMax}
 * @param {number} canvasWidth - Canvas width (px)
 * @param {number} canvasHeight - Canvas height (px)
 * @returns {number} Scale factor (m/px)
 */
export function calculateScale(bounds, canvasWidth, canvasHeight) {
  const { xMin, xMax, yMin, yMax } = bounds;

  const scaleX = (xMax - xMin) / canvasWidth;
  const scaleY = (yMax - yMin) / canvasHeight;

  return Math.max(scaleX, scaleY);
}

// ========================================
// Particle Presets
// ========================================

export const PARTICLE_PRESETS = {
  proton: {
    name: 'Proton',
    q: 1.6e-19,
    m: 1.67e-27,
    symbol: 'p⁺',
  },
  electron: {
    name: 'Electron',
    q: -1.6e-19,
    m: 9.11e-31,
    symbol: 'e⁻',
  },
  alpha: {
    name: 'Alpha Particle',
    q: 3.2e-19,
    m: 6.64e-27,
    symbol: 'α',
  },
  deuteron: {
    name: 'Deuteron',
    q: 1.6e-19,
    m: 3.34e-27,
    symbol: 'd⁺',
  },
};

// ========================================
// Constants
// ========================================

export const PHYSICS_CONSTANTS = {
  c: 3e8, // Speed of light (m/s)
  e: 1.6e-19, // Elementary charge (C)
  m_e: 9.11e-31, // Electron mass (kg)
  m_p: 1.67e-27, // Proton mass (kg)
  k: 8.99e9, // Coulomb constant (N·m²/C²)
};
