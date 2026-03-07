// ========================================
// PhysicsEngine.js - 物理引擎工具模块
// 功能：提供矢量运算和力学计算功能
// ========================================

// ========================================
// Vector 类 - 2D 矢量运算
// ========================================
// 提供基础的矢量运算功能，用于力的合成、分解等计算
// ========================================
class Vector {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  // 矢量加法: v1 + v2 = (x1+x2, y1+y2)
  add(v) {
    return new Vector(this.x + v.x, this.y + v.y);
  }

  // 矢量减法: v1 - v2 = (x1-x2, y1-y2)
  sub(v) {
    return new Vector(this.x - v.x, this.y - v.y);
  }

  // 标量乘法: k * v = (k*x, k*y)
  mult(k) {
    return new Vector(this.x * k, this.y * k);
  }

  // 矢量大小（模）: |v| = sqrt(x² + y²)
  mag() {
    return Math.sqrt(this.x * this.x + this.y * this.y);
  }

  // 矢量角度（弧度）: θ = atan2(y, x)
  angle() {
    return Math.atan2(this.y, this.x);
  }

  // 角度转弧度
  static degToRad(deg) {
    return deg * Math.PI / 180;
  }

  // 弧度转角度
  static radToDeg(rad) {
    return rad * 180 / Math.PI;
  }

  // 从大小和角度创建矢量
  static fromMagAngle(magnitude, angleDegrees) {
    const angleRad = this.degToRad(angleDegrees);
    return new Vector(
      magnitude * Math.cos(angleRad),
      magnitude * Math.sin(angleRad)
    );
  }

  // 克隆矢量
  clone() {
    return new Vector(this.x, this.y);
  }
}

// ========================================
// calculateNetForce - 计算合力
// ========================================
// 输入：
//   forces - 力数组，每个力包含 {magnitude, angle}
// 输出：
//   {fx, fy, magnitude, angle} - 合力的分量、大小和方向
//
// 物理原理：
//   F_net = ΣF_i (矢量和)
//   F_net_x = Σ(F_i * cos(θ_i))
//   F_net_y = Σ(F_i * sin(θ_i))
// ========================================
function calculateNetForce(forces) {
  let netFx = 0;
  let netFy = 0;

  for (const force of forces) {
    const angleRad = Vector.degToRad(force.angle);
    netFx += force.magnitude * Math.cos(angleRad);
    netFy += force.magnitude * Math.sin(angleRad);
  }

  const magnitude = Math.sqrt(netFx * netFx + netFy * netFy);
  const angle = Vector.radToDeg(Math.atan2(netFy, netFx));

  return {
    fx: netFx,
    fy: netFy,
    magnitude: magnitude,
    angle: angle
  };
}

// ========================================
// calculateNormalForce - 计算正压力（约束力）
// ========================================
// 输入：
//   allForces - 所有外力数组（不包括支持力），每个力包含 {magnitude, angle}
//   inclineAngle - 斜面角度 (度)，0 表示平面
// 输出：
//   正压力 N (N)，如果物体离开地面则返回 0
//
// 物理原理：
//   支持力是约束力，防止物体穿透地面
//   1. 计算所有外力在垂直于地面方向的分量和 F_perp
//   2. 如果 F_perp ≤ 0（向下或为0）：N = -F_perp（支持力平衡外力）
//   3. 如果 F_perp > 0（向上）：N = 0（物体离开地面）
// ========================================
function calculateNormalForce(allForces, inclineAngle = 0) {
  // 计算垂直于地面方向的角度
  // 地面坐标系：垂直向上是 90°
  // 斜面坐标系：垂直于斜面向上是 90° + inclineAngle
  const perpAngle = 90 + inclineAngle;
  const perpAngleRad = Vector.degToRad(perpAngle);

  // 计算所有外力在垂直方向的分量和
  let perpForceSum = 0;
  for (const force of allForces) {
    const angleRad = Vector.degToRad(force.angle);
    // 投影到垂直方向：F · n = F * cos(θ - θ_perp)
    const angleDiff = angleRad - perpAngleRad;
    perpForceSum += force.magnitude * Math.cos(angleDiff);
  }

  // 如果垂直方向合力向下（或为0），支持力平衡它
  // 如果向上，物体离开地面，支持力为0
  return Math.max(0, -perpForceSum);
}

// ========================================
// calculateFriction - 计算摩擦力
// ========================================
// 输入：
//   normalForce - 正压力 N (N)
//   mu - 摩擦因数 (无量纲)
//   velocity - 速度矢量 {x, y} (m/s)
//   netForceWithoutFriction - 不含摩擦力的合力 {fx, fy, magnitude, angle}
//   inclineAngle - 斜面角度 (度)
// 输出：
//   摩擦力 {magnitude, angle, type, label}
//
// 物理原理：
//   - 摩擦力沿着接触面方向（平行于地面）
//   - 地面方向角度：inclineAngle（向右上）或 inclineAngle + 180°（向左下）
//   - 静摩擦 (|v| < 0.001): f ≤ μ·N，方向与平行外力相反
//   - 动摩擦 (|v| ≥ 0.001): f = μ·N，方向与速度相反
// ========================================
function calculateFriction(normalForce, mu, velocity = { x: 0, y: 0 }, netForceWithoutFriction = { fx: 0, fy: 0 }, inclineAngle = 0) {
  const velocityMag = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
  const maxFriction = mu * normalForce;

  // 地面方向（平行于接触面）
  const surfaceAngleRad = inclineAngle * Math.PI / 180;
  const surfaceUnitX = Math.cos(surfaceAngleRad);  // 地面方向单位矢量 x 分量
  const surfaceUnitY = Math.sin(surfaceAngleRad);  // 地面方向单位矢量 y 分量

  // 计算外力在地面方向的分量（投影）
  const forceParallel = netForceWithoutFriction.fx * surfaceUnitX + netForceWithoutFriction.fy * surfaceUnitY;

  // 判断是静止还是运动状态（速度阈值 0.001 m/s）
  if (velocityMag < 0.001) {
    // 静止状态 - 静摩擦
    if (Math.abs(forceParallel) <= maxFriction) {
      // 静摩擦力等于外力平行分量，物体保持静止
      const frictionAngle = forceParallel >= 0
        ? (inclineAngle + 180) % 360  // 与地面方向相反
        : inclineAngle;                // 沿地面方向

      return {
        magnitude: Math.abs(forceParallel),
        angle: frictionAngle,
        type: 'static',
        label: 'f (静)'
      };
    } else {
      // 超过最大静摩擦，物体即将开始滑动
      const frictionAngle = forceParallel >= 0
        ? (inclineAngle + 180) % 360
        : inclineAngle;

      return {
        magnitude: maxFriction,
        angle: frictionAngle,
        type: 'kinetic',
        label: 'f (动)'
      };
    }
  } else {
    // 运动状态 - 动摩擦
    // 计算速度在地面方向的分量
    const velocityParallel = velocity.x * surfaceUnitX + velocity.y * surfaceUnitY;

    // 摩擦力方向与速度方向相反
    const frictionAngle = velocityParallel >= 0
      ? (inclineAngle + 180) % 360
      : inclineAngle;

    return {
      magnitude: maxFriction,
      angle: frictionAngle,
      type: 'kinetic',
      label: 'f (动)'
    };
  }
}

// ========================================
// simulateStep - 单步运动模拟（欧拉积分法）
// ========================================
// 输入：
//   state - 当前状态 {position, velocity, mass, forces}
//   dt - 时间步长 (s)，默认 1/60
// 输出：
//   新状态 {position, velocity, acceleration}
//
// 物理原理：
//   1. 计算合力: F_net = ΣF
//   2. 计算加速度: a = F_net / m (牛顿第二定律)
//   3. 更新速度: v_new = v_old + a * dt
//   4. 更新位置: p_new = p_old + v_new * dt
// ========================================
function simulateStep(state, dt = 1/60) {
  const { position, velocity, mass, forces, inclineAngle = 0 } = state;

  // 计算合力
  const netForce = calculateNetForce(forces);

  // 计算加速度: a = F / m
  const acceleration = {
    x: netForce.fx / mass,
    y: netForce.fy / mass
  };

  // 更新速度: v = v0 + a * dt
  const newVelocity = {
    x: velocity.x + acceleration.x * dt,
    y: velocity.y + acceleration.y * dt
  };

  // 更新位置: x = x0 + v * dt
  const newPosition = {
    x: position.x + newVelocity.x * dt,
    y: position.y + newVelocity.y * dt
  };

  return {
    position: newPosition,
    velocity: newVelocity,
    acceleration: acceleration,
    netForce: netForce
  };
}

// ========================================
// decomposeForce - 力的分解（斜面坐标系）
// ========================================
// 输入：
//   force - 力矢量 {magnitude, angle}（地面坐标系）
//   inclineAngle - 斜面角度 (度)
// 输出：
//   分解后的力 {parallel, perpendicular} - 平行和垂直分量
//
// 物理原理：
//   在斜面坐标系中：
//   - 平行分量: F_∥ = F * cos(θ_force - θ_incline)
//   - 垂直分量: F_⊥ = F * sin(θ_force - θ_incline)
// ========================================
function decomposeForce(force, inclineAngle) {
  const angleDiff = Vector.degToRad(force.angle - inclineAngle);

  return {
    parallel: force.magnitude * Math.cos(angleDiff),
    perpendicular: force.magnitude * Math.sin(angleDiff)
  };
}

// ========================================
// isInclinedMode - 判断是否为斜面模式
// ========================================
function isInclinedMode(inclineAngle) {
  return inclineAngle > 0.1; // 角度大于 0.1° 视为斜面模式
}

// ========================================
// 参数范围常量
// ========================================
const PARAMETER_RANGES = {
  mass: { min: 1, max: 100, default: 10, step: 1, unit: 'kg' },
  mu: { min: 0.0, max: 1.0, default: 0.3, step: 0.05, unit: '' },
  inclineAngle: { min: 0, max: 60, default: 0, step: 1, unit: '°' },
  forceMagnitude: { min: 0, max: 200, default: 50, step: 1, unit: 'N' },
  forceAngle: { min: 0, max: 360, default: 0, step: 1, unit: '°' },
  gravity: 9.8 // m/s²
};

// ========================================
// 导出所有功能
// ========================================
export {
  Vector,
  calculateNetForce,
  calculateNormalForce,
  calculateFriction,
  simulateStep,
  decomposeForce,
  isInclinedMode,
  PARAMETER_RANGES
};
