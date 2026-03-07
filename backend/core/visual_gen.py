# ========================================
# 可视化数据生成模块
# 功能：独立生成力学和电磁学可视化数据（无需对话上下文）
# ========================================

import math
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field, field_validator
import numpy as np

from config.settings import get_settings
from utils.exceptions import VisualizationException, ValidationException
from utils.logger import get_logger

logger = get_logger(__name__)


# ========================================
# 数据模型定义
# ========================================

class ProjectileParams(BaseModel):
    """平抛运动参数"""
    v0: float = Field(default=10.0, gt=0, description="初速度 (m/s)")
    angle: float = Field(default=45.0, ge=0, le=90, description="发射角度 (度)")
    height: float = Field(default=0.0, ge=0, description="初始高度 (m)")
    g: float = Field(default=9.8, gt=0, description="重力加速度 (m/s²)")
    time_step: float = Field(default=0.01, gt=0, description="时间步长 (s)")
    max_time: float = Field(default=10.0, gt=0, description="最大计算时间 (s)")


class ForceAnalysisParams(BaseModel):
    """受力分析参数"""
    mass: float = Field(default=1.0, gt=0, description="物体质量 (kg)")
    forces: List[Dict[str, float]] = Field(
        default_factory=list,
        description="力列表，每个力包含 magnitude (大小) 和 angle (方向，度)"
    )

    @field_validator('forces')
    @classmethod
    def validate_forces(cls, v):
        for force in v:
            if 'magnitude' not in force or 'angle' not in force:
                raise ValueError("每个力必须包含 magnitude 和 angle")
        return v


class ElectricFieldParams(BaseModel):
    """电场线参数"""
    charges: List[Dict[str, Any]] = Field(
        default_factory=lambda: [
            {"q": 1e-6, "x": -2, "y": 0},
            {"q": -1e-6, "x": 2, "y": 0}
        ],
        description="电荷列表，每个电荷包含 q (电荷量), x, y (位置)"
    )
    grid_size: int = Field(default=50, ge=10, le=100, description="网格大小")
    range_limit: float = Field(default=5.0, gt=0, description="坐标范围 (-range_limit, range_limit)")


class CircuitParams(BaseModel):
    """电路参数"""
    voltage: float = Field(default=12.0, gt=0, description="电源电压 (V)")
    resistors: List[float] = Field(
        default_factory=lambda: [10.0, 20.0, 30.0],
        description="电阻列表 (Ω)"
    )
    circuit_type: str = Field(default="series", description="电路类型: series/parallel")


class ElectromagneticPathParams(BaseModel):
    """电磁场带电粒子运动参数"""
    field_type: str = Field(
        default="uniform-magnetic",
        description="场类型: uniform-electric/uniform-magnetic/combined/point-charge"
    )
    E_vector: List[float] = Field(
        default_factory=lambda: [0.0, 0.0, 0.0],
        description="电场强度矢量 [Ex, Ey, Ez] (N/C)"
    )
    B_vector: List[float] = Field(
        default_factory=lambda: [0.0, 0.0, 0.1],
        description="磁感应强度矢量 [Bx, By, Bz] (T)"
    )
    particle_q: float = Field(default=1.6e-19, description="粒子电荷量 (C)")
    particle_m: float = Field(default=1.67e-27, gt=0, description="粒子质量 (kg)")
    v0_vector: List[float] = Field(
        default_factory=lambda: [1e6, 0.0, 0.0],
        description="初始速度矢量 [vx, vy, vz] (m/s)"
    )
    pos0_vector: List[float] = Field(
        default_factory=lambda: [0.0, 0.0, 0.0],
        description="初始位置矢量 [x, y, z] (m)"
    )
    dt: float = Field(default=1e-9, ge=1e-12, le=1e-6, description="时间步长 (s)")
    max_steps: int = Field(default=10000, ge=100, le=100000, description="最大步数")
    canvas_width: int = Field(default=800, description="画布宽度 (px)")
    canvas_height: int = Field(default=600, description="画布高度 (px)")

    @field_validator('field_type')
    @classmethod
    def validate_field_type(cls, v):
        valid_types = ['uniform-electric', 'uniform-magnetic', 'combined', 'point-charge']
        if v not in valid_types:
            raise ValueError(f"field_type 必须是以下之一: {valid_types}")
        return v

    @field_validator('E_vector', 'B_vector', 'v0_vector', 'pos0_vector')
    @classmethod
    def validate_vector(cls, v):
        if len(v) != 3:
            raise ValueError("矢量必须包含3个分量 [x, y, z]")
        return v

    @field_validator('particle_m')
    @classmethod
    def validate_mass(cls, v):
        if v <= 0:
            raise ValueError("粒子质量必须大于0")
        return v


# ========================================
# 可视化数据生成器
# ========================================

class VisualDataGenerator:
    """
    可视化数据生成器类

    功能：
    - 独立生成各种物理场景的可视化数据
    - 无需依赖对话上下文
    - 支持参数自定义
    """

    def __init__(self):
        settings = get_settings()
        logger.info("可视化数据生成器初始化完成")

    # ========================================
    # 力学可视化
    # ========================================

    def generate_projectile_motion(self, params: ProjectileParams) -> Dict[str, Any]:
        """
        生成平抛运动轨迹数据

        Args:
            params: 平抛运动参数

        Returns:
            包含轨迹点、飞行时间、最大高度等数据的字典
        """
        try:
            # 转换角度为弧度
            angle_rad = math.radians(params.angle)

            # 初始速度分量
            vx0 = params.v0 * math.cos(angle_rad)
            vy0 = params.v0 * math.sin(angle_rad)

            # 计算飞行时间
            # 求解: 0.5*g*t^2 - vy0*t - height = 0
            discriminant = vy0**2 + 2 * params.g * params.height
            if discriminant < 0:
                raise ValidationException("参数无效，无法到达地面")

            flight_time = (vy0 + math.sqrt(discriminant)) / params.g

            # 计算最大高度
            max_height = params.height + (vy0**2) / (2 * params.g)

            # 计算射程
            range_x = vx0 * flight_time

            # 生成轨迹点
            trajectory = []
            num_points = min(int(flight_time / params.time_step), 1000)

            for i in range(num_points + 1):
                t = i * params.time_step
                if t > flight_time:
                    break

                x = vx0 * t
                y = params.height + vy0 * t - 0.5 * params.g * t**2
                vx = vx0
                vy = vy0 - params.g * t

                trajectory.append({
                    "t": round(t, 3),
                    "x": round(x, 3),
                    "y": round(max(y, 0), 3),
                    "vx": round(vx, 3),
                    "vy": round(vy, 3),
                    "v": round(math.sqrt(vx**2 + vy**2), 3)
                })

            logger.info(f"生成平抛运动数据: 飞行时间={flight_time:.2f}s, 射程={range_x:.2f}m")

            return {
                "trajectory": trajectory,
                "flight_time": round(flight_time, 3),
                "max_height": round(max_height, 3),
                "range": round(range_x, 3),
                "initial_values": {
                    "v0": params.v0,
                    "angle": params.angle,
                    "height": params.height,
                    "vx0": round(vx0, 3),
                    "vy0": round(vy0, 3)
                },
                "formulas": {
                    "x": f"x = v₀·cos(θ)·t = {vx0:.2f}·t",
                    "y": f"y = h + v₀·sin(θ)·t - ½gt² = {params.height:.2f} + {vy0:.2f}·t - ½·{params.g}·t²"
                }
            }

        except Exception as e:
            logger.error(f"平抛运动数据生成失败: {str(e)}")
            raise VisualizationException(f"平抛运动数据生成失败: {str(e)}")

    def generate_force_analysis(self, params: ForceAnalysisParams) -> Dict[str, Any]:
        """
        生成受力分析数据

        [修复] 严格对应前端数据格式，确保数据闭环

        Args:
            params: 受力分析参数 {mass, forces: [{magnitude, angle, name, type}]}

        Returns:
            {
                "forces": [...]  # 完整的力数组（G, N, f, 自定义力）
                "net_force": {...}
                "acceleration": {...}
            }
        """
        try:
            g = 9.8  # 重力加速度 m/s²

            # ========================================
            # 步骤1: 初始化力列表
            # ========================================
            all_forces = []

            # 分离用户自定义的力和系统力
            custom_forces = [f for f in params.forces if f.get('type') == 'custom']
            existing_system_forces = {f.get('type'): f for f in params.forces
                                      if f.get('type') in ['gravity', 'normal', 'friction']}

            # ========================================
            # 步骤2: 添加重力 G (固定 270° 向下)
            # ========================================
            gravity_magnitude = params.mass * g
            all_forces.append({
                "id": "gravity-auto",
                "name": "G",
                "type": "gravity",
                "magnitude": round(gravity_magnitude, 2),
                "angle": 270.0,  # 竖直向下
                "color": "#22c55e"
            })

            # ========================================
            # 步骤3: 添加支持力 N (垂直向上 90°)
            # ========================================
            # 平面模式：N = mg，方向 90°
            # 斜面模式：N = mg * cos(θ)，方向垂直于斜面
            incline_angle = 0  # 默认平面
            # TODO: 从 params 获取斜面角度

            normal_magnitude = params.mass * g * math.cos(math.radians(incline_angle))
            normal_angle = 90.0 + incline_angle  # 垂直于斜面向上

            all_forces.append({
                "id": "normal-auto",
                "name": "N",
                "type": "normal",
                "magnitude": round(normal_magnitude, 2),
                "angle": normal_angle,
                "color": "#8b5cf6"
            })

            # ========================================
            # 步骤4: 添加用户自定义力
            # ========================================
            for force in custom_forces:
                all_forces.append({
                    "id": force.get("id", f"custom-{len(all_forces)}"),
                    "name": force.get("name", "F"),
                    "type": "custom",
                    "magnitude": round(force["magnitude"], 2),
                    "angle": round(force["angle"], 2),
                    "colorIndex": force.get("colorIndex", 0)
                })

            # ========================================
            # 步骤5: 计算合力 (ΣFx, ΣFy)
            # ========================================
            fx_total = 0.0
            fy_total = 0.0

            for force in all_forces:
                angle_rad = math.radians(force["angle"])
                fx = force["magnitude"] * math.cos(angle_rad)
                fy = force["magnitude"] * math.sin(angle_rad)

                fx_total += fx
                fy_total += fy

                # 存储分量（用于调试）
                force["fx"] = round(fx, 2)
                force["fy"] = round(fy, 2)

            # ========================================
            # 步骤6: 计算合力和加速度
            # ========================================
            net_magnitude = math.sqrt(fx_total**2 + fy_total**2)
            net_angle = math.degrees(math.atan2(fy_total, fx_total))

            # F = ma => a = F/m
            ax = fx_total / params.mass
            ay = fy_total / params.mass
            acceleration = math.sqrt(ax**2 + ay**2)
            acc_angle = math.degrees(math.atan2(ay, ax))

            logger.info(f"[VisualGen] Force analysis: "
                       f"mass={params.mass}kg, "
                       f"forces={len(all_forces)}, "
                       f"net_force={net_magnitude:.2f}N @ {net_angle:.1f}°")

            return {
                "forces": all_forces,
                "net_force": {
                    "magnitude": round(net_magnitude, 2),
                    "angle": round(net_angle, 2),
                    "fx": round(fx_total, 2),
                    "fy": round(fy_total, 2)
                },
                "acceleration": {
                    "magnitude": round(acceleration, 2),
                    "angle": round(acc_angle, 2),
                    "ax": round(ax, 2),
                    "ay": round(ay, 2)
                },
                "mass": params.mass,
                "formulas": {
                    "newton_second_law": "F = ma",
                    "net_force": f"F_net = √(Fx² + Fy²) = √({fx_total:.2f}² + {fy_total:.2f}²) = {net_magnitude:.2f} N",
                    "acceleration": f"a = F_net/m = {net_magnitude:.2f}/{params.mass} = {acceleration:.2f} m/s²"
                }
            }

        except Exception as e:
            logger.error(f"受力分析数据生成失败: {str(e)}")
            raise VisualizationException(f"受力分析数据生成失败: {str(e)}")

    def generate_newton_laws_demo(self, law_type: str) -> Dict[str, Any]:
        """
        生成牛顿定律演示数据

        Args:
            law_type: 定律类型 (first/second/third)

        Returns:
            演示数据
        """
        demos = {
            "first": {
                "title": "牛顿第一定律（惯性定律）",
                "description": "物体在不受外力或合外力为零时，保持静止或匀速直线运动",
                "demo": {
                    "scenario": "冰球在光滑冰面上滑动",
                    "forces": [{"name": "摩擦力", "value": 0, "description": "忽略摩擦"}],
                    "motion": {"velocity": "恒定", "acceleration": 0},
                    "formula": "F = 0 → a = 0 → v = 恒量"
                }
            },
            "second": {
                "title": "牛顿第二定律",
                "description": "物体的加速度与合外力成正比，与质量成反比",
                "demo": {
                    "scenario": "推箱子",
                    "parameters": {
                        "force": 50,  # N
                        "mass": 10   # kg
                    },
                    "calculation": {
                        "acceleration": "F/m = 50/10 = 5 m/s²",
                        "velocity_after_2s": "v = at = 5×2 = 10 m/s"
                    },
                    "formula": "F = ma → a = F/m"
                }
            },
            "third": {
                "title": "牛顿第三定律（作用力与反作用力）",
                "description": "两个物体之间的作用力与反作用力大小相等、方向相反",
                "demo": {
                    "scenario": "人推墙",
                    "forces": [
                        {"name": "人对墙的力", "direction": "向墙", "magnitude": "F"},
                        {"name": "墙对人的力", "direction": "离墙", "magnitude": "F"}
                    ],
                    "formula": "F₁₂ = -F₂₁"
                }
            }
        }

        if law_type not in demos:
            raise ValidationException(f"无效的定律类型: {law_type}")

        logger.info(f"生成牛顿定律演示数据: {law_type}")
        return demos[law_type]

    # ========================================
    # 电磁学可视化
    # ========================================

    def generate_electric_field(self, params: ElectricFieldParams) -> Dict[str, Any]:
        """
        生成电场线数据

        Args:
            params: 电场参数

        Returns:
            电场矢量和电势数据
        """
        try:
            k = 8.99e9  # 库仑常数 N·m²/C²

            # 创建网格
            x = np.linspace(-params.range_limit, params.range_limit, params.grid_size)
            y = np.linspace(-params.range_limit, params.range_limit, params.grid_size)
            X, Y = np.meshgrid(x, y)

            # 初始化电场分量
            Ex = np.zeros_like(X)
            Ey = np.zeros_like(Y)
            V = np.zeros_like(X)

            # 计算每个电荷产生的电场
            for charge in params.charges:
                q = charge["q"]
                cx = charge["x"]
                cy = charge["y"]

                # 计算距离
                dx = X - cx
                dy = Y - cy
                r_squared = dx**2 + dy**2
                r = np.sqrt(r_squared)

                # 避免除零
                r_squared = np.maximum(r_squared, 0.01)
                r = np.maximum(r, 0.1)

                # 计算电场 E = k*q/r²
                E_magnitude = k * q / r_squared

                # 计算分量
                Ex += E_magnitude * (dx / r)
                Ey += E_magnitude * (dy / r)

                # 计算电势 V = k*q/r
                V += k * q / r

            # 计算电场大小
            E_magnitude = np.sqrt(Ex**2 + Ey**2)

            # 归一化电场矢量（用于绘图）
            with np.errstate(divide='ignore', invalid='ignore'):
                Ex_norm = Ex / E_magnitude
                Ey_norm = Ey / E_magnitude
                Ex_norm = np.nan_to_num(Ex_norm)
                Ey_norm = np.nan_to_num(Ey_norm)

            # 采样数据返回（避免传输过多数据）
            step = max(1, params.grid_size // 25)  # 最多返回约 25x25 的网格

            logger.info(f"生成电场数据: {len(params.charges)} 个电荷")

            return {
                "grid": {
                    "x": x[::step].tolist(),
                    "y": y[::step].tolist()
                },
                "electric_field": {
                    "ex": Ex[::step, ::step].tolist(),
                    "ey": Ey[::step, ::step].tolist(),
                    "ex_norm": Ex_norm[::step, ::step].tolist(),
                    "ey_norm": Ey_norm[::step, ::step].tolist(),
                    "magnitude": E_magnitude[::step, ::step].tolist()
                },
                "potential": {
                    "v": V[::step, ::step].tolist()
                },
                "charges": params.charges,
                "formulas": {
                    "electric_field": "E = k·q/r²",
                    "potential": "V = k·q/r",
                    "coulomb_constant": f"k = {k:.2e} N·m²/C²"
                }
            }

        except Exception as e:
            logger.error(f"电场数据生成失败: {str(e)}")
            raise VisualizationException(f"电场数据生成失败: {str(e)}")

    def generate_circuit_simulation(self, params: CircuitParams) -> Dict[str, Any]:
        """
        生成电路模拟数据

        Args:
            params: 电路参数

        Returns:
            电路电压、电流、功率数据
        """
        try:
            if params.circuit_type == "series":
                # 串联电路
                total_resistance = sum(params.resistors)
                current = params.voltage / total_resistance

                results = []
                for i, r in enumerate(params.resistors):
                    voltage_drop = current * r
                    power = current**2 * r
                    results.append({
                        "resistor_index": i,
                        "resistance": r,
                        "voltage_drop": round(voltage_drop, 3),
                        "current": round(current, 3),
                        "power": round(power, 3)
                    })

                total_power = current**2 * total_resistance

                logger.info(f"生成串联电路数据: I={current:.3f}A, R_total={total_resistance:.1f}Ω")

                return {
                    "circuit_type": "series",
                    "total_resistance": round(total_resistance, 3),
                    "total_current": round(current, 3),
                    "total_power": round(total_power, 3),
                    "source_voltage": params.voltage,
                    "resistors": results,
                    "formulas": {
                        "total_resistance": f"R_total = ΣR = {total_resistance:.1f} Ω",
                        "current": f"I = V/R_total = {params.voltage}/{total_resistance:.1f} = {current:.3f} A",
                        "voltage_drop": "V_n = I × R_n",
                        "power": "P = I² × R"
                    }
                }

            elif params.circuit_type == "parallel":
                # 并联电路
                # 1/R_total = 1/R1 + 1/R2 + ...
                inverse_total = sum(1/r for r in params.resistors)
                total_resistance = 1 / inverse_total if inverse_total > 0 else float('inf')

                results = []
                for i, r in enumerate(params.resistors):
                    current = params.voltage / r
                    power = params.voltage**2 / r
                    results.append({
                        "resistor_index": i,
                        "resistance": r,
                        "voltage_drop": round(params.voltage, 3),  # 并联电压相等
                        "current": round(current, 3),
                        "power": round(power, 3)
                    })

                total_current = params.voltage / total_resistance
                total_power = params.voltage**2 / total_resistance

                logger.info(f"生成并联电路数据: I_total={total_current:.3f}A, R_total={total_resistance:.3f}Ω")

                return {
                    "circuit_type": "parallel",
                    "total_resistance": round(total_resistance, 3),
                    "total_current": round(total_current, 3),
                    "total_power": round(total_power, 3),
                    "source_voltage": params.voltage,
                    "resistors": results,
                    "formulas": {
                        "total_resistance": f"1/R_total = Σ(1/R) = {inverse_total:.4f} → R_total = {total_resistance:.3f} Ω",
                        "current": "I_n = V/R_n",
                        "total_current": f"I_total = V/R_total = {params.voltage}/{total_resistance:.3f} = {total_current:.3f} A",
                        "power": "P = V²/R"
                    }
                }

            else:
                raise ValidationException(f"无效的电路类型: {params.circuit_type}")

        except Exception as e:
            logger.error(f"电路数据生成失败: {str(e)}")
            raise VisualizationException(f"电路数据生成失败: {str(e)}")

    def generate_ohm_law_demo(self, voltage: float, resistance: float) -> Dict[str, Any]:
        """
        生成欧姆定律演示数据

        Args:
            voltage: 电压 (V)
            resistance: 电阻 (Ω)

        Returns:
            欧姆定律计算结果
        """
        try:
            if voltage <= 0 or resistance <= 0:
                raise ValidationException("电压和电阻必须大于零")

            current = voltage / resistance
            power = voltage**2 / resistance

            # 生成 I-V 曲线数据
            voltages = [v * voltage / 10 for v in range(0, 11)]
            currents = [v / resistance for v in voltages]

            logger.info(f"生成欧姆定律演示: V={voltage}V, R={resistance}Ω, I={current:.3f}A")

            return {
                "input": {
                    "voltage": voltage,
                    "resistance": resistance
                },
                "results": {
                    "current": round(current, 3),
                    "power": round(power, 3)
                },
                "graph_data": {
                    "voltages": voltages,
                    "currents": [round(i, 3) for i in currents]
                },
                "formulas": {
                    "ohm_law": "I = V/R",
                    "calculation": f"I = {voltage}/{resistance} = {current:.3f} A",
                    "power": "P = V²/R",
                    "power_calculation": f"P = {voltage}²/{resistance} = {power:.3f} W"
                },
                "units": {
                    "voltage": "V (伏特)",
                    "current": "A (安培)",
                    "resistance": "Ω (欧姆)",
                    "power": "W (瓦特)"
                }
            }

        except Exception as e:
            logger.error(f"欧姆定律演示数据生成失败: {str(e)}")
            raise VisualizationException(f"欧姆定律演示数据生成失败: {str(e)}")

    # ========================================
    # 电磁场带电粒子运动可视化
    # ========================================

    def _boris_step(self, pos: np.ndarray, vel: np.ndarray, E: np.ndarray, B: np.ndarray,
                    q: float, m: float, dt: float) -> tuple:
        """
        Boris Algorithm 单步积分
        用于磁场中带电粒子运动，保持回旋半径守恒

        物理公式：
        - Lorentz force: F = q(E + v × B)
        - Boris algorithm: 半步电场加速 → 磁场旋转 → 半步电场加速

        Args:
            pos: 当前位置 [x, y, z] (m)
            vel: 当前速度 [vx, vy, vz] (m/s)
            E: 电场强度 [Ex, Ey, Ez] (N/C)
            B: 磁感应强度 [Bx, By, Bz] (T)
            q: 电荷量 (C)
            m: 质量 (kg)
            dt: 时间步长 (s)

        Returns:
            (new_pos, new_vel, force): 新位置、新速度、受力
        """
        # 半步电场加速: v_minus = v + (q/m) * E * dt/2
        v_minus = vel + (q / m) * E * (dt / 2.0)

        # 磁场旋转参数
        # t = (q/m) * B * dt/2
        t = (q / m) * B * (dt / 2.0)

        # s = 2*t / (1 + t·t)
        t_squared = np.dot(t, t)
        s = 2.0 * t / (1.0 + t_squared)

        # v' = v_minus + (v_minus × t)
        v_prime = v_minus + np.cross(v_minus, t)

        # v_plus = v_minus + (v' × s)
        v_plus = v_minus + np.cross(v_prime, s)

        # 半步电场加速: v_new = v_plus + (q/m) * E * dt/2
        v_new = v_plus + (q / m) * E * (dt / 2.0)

        # 位置更新: x_new = x + v_new * dt
        pos_new = pos + v_new * dt

        # 计算总受力: F = q(E + v × B)
        force = q * (E + np.cross(vel, B))

        return pos_new, v_new, force

    def _rk4_step(self, pos: np.ndarray, vel: np.ndarray, E: np.ndarray, B: np.ndarray,
                  q: float, m: float, dt: float) -> tuple:
        """
        4阶龙格-库塔(RK4)单步积分
        用于复合电磁场中带电粒子运动

        物理公式：
        - 加速度: a = (q/m)(E + v × B)
        - RK4: 使用4个中间点的加权平均

        Args:
            pos: 当前位置 [x, y, z] (m)
            vel: 当前速度 [vx, vy, vz] (m/s)
            E: 电场强度 [Ex, Ey, Ez] (N/C)
            B: 磁感应强度 [Bx, By, Bz] (T)
            q: 电荷量 (C)
            m: 质量 (kg)
            dt: 时间步长 (s)

        Returns:
            (new_pos, new_vel, force): 新位置、新速度、受力
        """
        def acceleration(v):
            """计算加速度: a = (q/m)(E + v × B)"""
            return (q / m) * (E + np.cross(v, B))

        # k1
        k1_v = acceleration(vel)
        k1_x = vel

        # k2
        v2 = vel + 0.5 * dt * k1_v
        k2_v = acceleration(v2)
        k2_x = v2

        # k3
        v3 = vel + 0.5 * dt * k2_v
        k3_v = acceleration(v3)
        k3_x = v3

        # k4
        v4 = vel + dt * k3_v
        k4_v = acceleration(v4)
        k4_x = v4

        # 更新速度和位置
        v_new = vel + (dt / 6.0) * (k1_v + 2*k2_v + 2*k3_v + k4_v)
        pos_new = pos + (dt / 6.0) * (k1_x + 2*k2_x + 2*k3_x + k4_x)

        # 计算总受力: F = q(E + v × B)
        force = q * (E + np.cross(vel, B))

        return pos_new, v_new, force

    def calculate_electromagnetic_path(self, params: ElectromagneticPathParams) -> Dict[str, Any]:
        """
        计算电磁场中带电粒子运动轨迹

        算法选择：
        - 纯磁场(E=0): Boris Algorithm (保持回旋半径守恒)
        - 复合场(E≠0, B≠0): RK4 (4阶精度)

        Args:
            params: 电磁场参数

        Returns:
            轨迹数据字典，包含：
            - points: 轨迹点 [{x, y, z, t}, ...]
            - velocities: 速度 [{vx, vy, vz, v_mag}, ...]
            - forces: 受力 [{Fx, Fy, Fz, F_mag}, ...]
            - derived: 理论值 {R, T, omega, ...}
            - warnings: 警告信息列表
            - metadata: 元数据 (积分方法、步数等)
        """
        try:
            # 转换为numpy数组
            E = np.array(params.E_vector, dtype=np.float64)
            B = np.array(params.B_vector, dtype=np.float64)
            pos = np.array(params.pos0_vector, dtype=np.float64)
            vel = np.array(params.v0_vector, dtype=np.float64)

            q = params.particle_q
            m = params.particle_m
            dt = params.dt
            max_steps = params.max_steps

            # 检查边界条件和警告
            warnings = []

            # 中性粒子警告
            E_mag = np.linalg.norm(E)
            B_mag = np.linalg.norm(B)
            if abs(q) < 1e-30 and (E_mag > 0 or B_mag > 0):
                warnings.append("中性粒子不受电磁力影响")

            # 相对论速度警告
            c = 3e8  # 光速 m/s
            v_mag = np.linalg.norm(vel)
            if v_mag >= 0.1 * c:
                warnings.append("当前为经典力学模型，未考虑相对论")

            # 超强磁场警告
            if B_mag > 10.0:
                warnings.append("数值不稳定，建议降低场强")

            # 选择积分算法
            use_boris = (E_mag < 1e-10 and B_mag > 1e-10)  # 纯磁场用Boris
            integration_method = "Boris Algorithm" if use_boris else "RK4"

            logger.info(f"[电磁轨迹计算] 方法={integration_method}, q={q:.2e}C, m={m:.2e}kg, "
                       f"E={E_mag:.2e}N/C, B={B_mag:.2e}T, v0={v_mag:.2e}m/s")

            # 计算理论值
            derived = {}
            if abs(q) > 1e-30 and B_mag > 1e-10:
                # 回旋半径: R = mv/(qB)
                derived['gyroradius'] = (m * v_mag) / (abs(q) * B_mag)
                # 周期: T = 2πm/(qB)
                derived['period'] = (2 * math.pi * m) / (abs(q) * B_mag)
                # 角频率: ω = qB/m
                derived['angular_frequency'] = (abs(q) * B_mag) / m

            # 初始化轨迹数据
            trajectory_points = []
            trajectory_velocities = []
            trajectory_forces = []

            # 积分循环
            t = 0.0
            is_out_of_bounds = False

            for step in range(max_steps):
                # 记录当前状态
                trajectory_points.append({
                    'x': float(pos[0]),
                    'y': float(pos[1]),
                    'z': float(pos[2]),
                    't': float(t)
                })

                v_mag_current = np.linalg.norm(vel)
                trajectory_velocities.append({
                    'vx': float(vel[0]),
                    'vy': float(vel[1]),
                    'vz': float(vel[2]),
                    'v_mag': float(v_mag_current)
                })

                # 单步积分
                if use_boris:
                    pos, vel, force = self._boris_step(pos, vel, E, B, q, m, dt)
                else:
                    pos, vel, force = self._rk4_step(pos, vel, E, B, q, m, dt)

                f_mag = np.linalg.norm(force)
                trajectory_forces.append({
                    'Fx': float(force[0]),
                    'Fy': float(force[1]),
                    'Fz': float(force[2]),
                    'F_mag': float(f_mag)
                })

                t += dt

                # 边界检查 (简单的距离检查)
                distance = np.linalg.norm(pos)
                if distance > 1.0:  # 1米边界
                    is_out_of_bounds = True
                    # 继续计算但标记

            # 计算坐标映射
            x_coords = [p['x'] for p in trajectory_points]
            y_coords = [p['y'] for p in trajectory_points]

            x_min, x_max = min(x_coords), max(x_coords)
            y_min, y_max = min(y_coords), max(y_coords)

            # 扩展边界20%
            x_range = max(x_max - x_min, 1e-6)
            y_range = max(y_max - y_min, 1e-6)
            x_min -= 0.2 * x_range
            x_max += 0.2 * x_range
            y_min -= 0.2 * y_range
            y_max += 0.2 * y_range

            # 计算缩放比例
            scale_x = params.canvas_width / (x_max - x_min)
            scale_y = params.canvas_height / (y_max - y_min)
            scale = min(scale_x, scale_y)

            logger.info(f"[电磁轨迹] 完成 {len(trajectory_points)} 步, "
                       f"范围: x=[{x_min:.2e}, {x_max:.2e}], y=[{y_min:.2e}, {y_max:.2e}], "
                       f"缩放: {scale:.2e} px/m")

            return {
                'points': trajectory_points,
                'velocities': trajectory_velocities,
                'forces': trajectory_forces,
                'derived': derived,
                'warnings': warnings,
                'is_out_of_bounds': is_out_of_bounds,
                'metadata': {
                    'integration_method': integration_method,
                    'total_time': float(t),
                    'num_steps': len(trajectory_points),
                    'dt': dt,
                    'world_bounds': {
                        'x_min': float(x_min),
                        'x_max': float(x_max),
                        'y_min': float(y_min),
                        'y_max': float(y_max)
                    },
                    'scale': float(scale),
                    'canvas_size': {
                        'width': params.canvas_width,
                        'height': params.canvas_height
                    }
                },
                'formulas': {
                    'lorentz_force': 'F = q(E + v × B)',
                    'gyroradius': 'R = mv/(qB)',
                    'period': 'T = 2πm/(qB)',
                    'angular_frequency': 'ω = qB/m'
                }
            }

        except Exception as e:
            logger.error(f"电磁轨迹计算失败: {str(e)}")
            raise VisualizationException(f"电磁轨迹计算失败: {str(e)}")


# 全局可视化数据生成器实例
_visual_generator: Optional[VisualDataGenerator] = None


def get_visual_generator() -> VisualDataGenerator:
    """获取可视化数据生成器实例（单例）"""
    global _visual_generator
    if _visual_generator is None:
        _visual_generator = VisualDataGenerator()
    return _visual_generator
