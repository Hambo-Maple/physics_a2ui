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

        Args:
            params: 受力分析参数

        Returns:
            包含各个力的分量、合力、加速度等数据的字典
        """
        try:
            # 计算每个力的分量
            force_components = []
            fx_total = 0
            fy_total = 0

            for i, force in enumerate(params.forces):
                magnitude = force["magnitude"]
                angle = force["angle"]
                angle_rad = math.radians(angle)

                fx = magnitude * math.cos(angle_rad)
                fy = magnitude * math.sin(angle_rad)

                fx_total += fx
                fy_total += fy

                force_components.append({
                    "index": i,
                    "magnitude": magnitude,
                    "angle": angle,
                    "fx": round(fx, 3),
                    "fy": round(fy, 3)
                })

            # 计算合力
            net_force = math.sqrt(fx_total**2 + fy_total**2)
            net_angle = math.degrees(math.atan2(fy_total, fx_total))

            # 计算加速度 (F = ma => a = F/m)
            ax = fx_total / params.mass
            ay = fy_total / params.mass
            acceleration = math.sqrt(ax**2 + ay**2)
            acc_angle = math.degrees(math.atan2(ay, ax))

            logger.info(f"生成受力分析数据: 合力={net_force:.2f}N, 加速度={acceleration:.2f}m/s²")

            return {
                "forces": force_components,
                "net_force": {
                    "magnitude": round(net_force, 3),
                    "angle": round(net_angle, 3),
                    "fx": round(fx_total, 3),
                    "fy": round(fy_total, 3)
                },
                "acceleration": {
                    "magnitude": round(acceleration, 3),
                    "angle": round(acc_angle, 3),
                    "ax": round(ax, 3),
                    "ay": round(ay, 3)
                },
                "mass": params.mass,
                "formulas": {
                    "newton_second_law": "F = ma",
                    "net_force": f"F_网 = √(F_x² + F_y²) = √({fx_total:.2f}² + {fy_total:.2f}²) = {net_force:.2f} N",
                    "acceleration": f"a = F/m = {net_force:.2f}/{params.mass} = {acceleration:.2f} m/s²"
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


# 全局可视化数据生成器实例
_visual_generator: Optional[VisualDataGenerator] = None


def get_visual_generator() -> VisualDataGenerator:
    """获取可视化数据生成器实例（单例）"""
    global _visual_generator
    if _visual_generator is None:
        _visual_generator = VisualDataGenerator()
    return _visual_generator
