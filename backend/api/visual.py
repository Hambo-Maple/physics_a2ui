# ========================================
# 可视化 API 路由
# 功能：处理可视化数据生成的 API 请求
# ========================================

from fastapi import APIRouter, HTTPException, status, Query
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

from core.visual_gen import (
    get_visual_generator,
    ProjectileParams,
    ForceAnalysisParams,
    ElectricFieldParams,
    CircuitParams,
    ElectromagneticPathParams
)
from utils.exceptions import VisualizationException, ValidationException
from utils.logger import get_logger

logger = get_logger(__name__)

# 创建路由器
router = APIRouter(prefix="/visual", tags=["visualization"])


# ========================================
# 力学可视化路由
# ========================================

@router.get("/mechanics/projectile")
async def get_projectile_motion_data(
    v0: float = Query(10.0, description="初速度 (m/s)"),
    angle: float = Query(45.0, description="发射角度 (度)"),
    height: float = Query(0.0, description="初始高度 (m)"),
    g: float = Query(9.8, description="重力加速度 (m/s²)")
):
    """
    获取平抛运动可视化数据

    参数:
    - v0: 初速度 (m/s)，默认 10
    - angle: 发射角度 (度)，默认 45
    - height: 初始高度 (m)，默认 0
    - g: 重力加速度 (m/s²)，默认 9.8

    返回:
    - trajectory: 轨迹点数组
    - flight_time: 飞行时间
    - max_height: 最大高度
    - range: 射程
    - formulas: 相关公式
    """
    try:
        params = ProjectileParams(v0=v0, angle=angle, height=height, g=g)
        generator = get_visual_generator()
        data = generator.generate_projectile_motion(params)

        logger.info(f"生成平抛运动数据: v0={v0}, angle={angle}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"生成平抛运动数据失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成可视化数据失败: {str(e)}"
        )


@router.post("/mechanics/force-analysis")
async def get_force_analysis_data(params: ForceAnalysisParams):
    """
    获取受力分析可视化数据

    请求体:
    - mass: 物体质量 (kg)
    - forces: 力列表，每个力包含 magnitude (大小) 和 angle (方向，度)

    返回:
    - forces: 各个力的分量
    - net_force: 合力
    - acceleration: 加速度
    - formulas: 相关公式
    """
    try:
        generator = get_visual_generator()
        data = generator.generate_force_analysis(params)

        logger.info(f"生成受力分析数据: mass={params.mass}, forces={len(params.forces)}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"生成受力分析数据失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成可视化数据失败: {str(e)}"
        )


@router.get("/mechanics/newton")
async def get_newton_laws_demo(
    law_type: str = Query(..., description="定律类型: first/second/third")
):
    """
    获取牛顿定律演示数据

    参数:
    - law_type: 定律类型 (first/second/third)

    返回:
    - title: 定律名称
    - description: 定律描述
    - demo: 演示场景和公式
    """
    try:
        generator = get_visual_generator()
        data = generator.generate_newton_laws_demo(law_type)

        logger.info(f"生成牛顿定律演示: {law_type}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"生成牛顿定律演示失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成演示数据失败: {str(e)}"
        )


# ========================================
# 电磁学可视化路由
# ========================================

@router.post("/electromagnetism/electric-field")
async def get_electric_field_data(params: ElectricFieldParams):
    """
    获取电场线可视化数据

    请求体:
    - charges: 电荷列表，每个电荷包含 q (电荷量), x, y (位置)
    - grid_size: 网格大小，默认 50
    - range_limit: 坐标范围，默认 5

    返回:
    - grid: 坐标网格
    - electric_field: 电场矢量数据
    - potential: 电势数据
    - charges: 电荷信息
    - formulas: 相关公式
    """
    try:
        generator = get_visual_generator()
        data = generator.generate_electric_field(params)

        logger.info(f"生成电场数据: charges={len(params.charges)}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"生成电场数据失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成可视化数据失败: {str(e)}"
        )


@router.post("/electromagnetism/circuit")
async def get_circuit_simulation_data(params: CircuitParams):
    """
    获取电路模拟数据

    请求体:
    - voltage: 电源电压 (V)
    - resistors: 电阻列表 (Ω)
    - circuit_type: 电路类型 (series/parallel)

    返回:
    - circuit_type: 电路类型
    - total_resistance: 总电阻
    - total_current: 总电流
    - resistors: 各电阻的电压、电流、功率
    - formulas: 相关公式
    """
    try:
        generator = get_visual_generator()
        data = generator.generate_circuit_simulation(params)

        logger.info(f"生成电路模拟数据: type={params.circuit_type}, voltage={params.voltage}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"生成电路模拟数据失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成可视化数据失败: {str(e)}"
        )


@router.get("/electromagnetism/ohm")
async def get_ohm_law_demo(
    voltage: float = Query(12.0, description="电压 (V)"),
    resistance: float = Query(10.0, description="电阻 (Ω)")
):
    """
    获取欧姆定律演示数据

    参数:
    - voltage: 电压 (V)，默认 12
    - resistance: 电阻 (Ω)，默认 10

    返回:
    - input: 输入参数
    - results: 计算结果（电流、功率）
    - graph_data: I-V 曲线数据
    - formulas: 相关公式
    """
    try:
        generator = get_visual_generator()
        data = generator.generate_ohm_law_demo(voltage, resistance)

        logger.info(f"生成欧姆定律演示: V={voltage}, R={resistance}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"生成欧姆定律演示失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成演示数据失败: {str(e)}"
        )


@router.post("/electromagnetism/electromagnetic-path")
async def get_electromagnetic_path(params: ElectromagneticPathParams):
    """
    计算电磁场中带电粒子运动轨迹

    请求体:
    - field_type: 场类型 (uniform-electric/uniform-magnetic/combined/point-charge)
    - E_vector: 电场强度矢量 [Ex, Ey, Ez] (N/C)
    - B_vector: 磁感应强度矢量 [Bx, By, Bz] (T)
    - particle_q: 粒子电荷量 (C)
    - particle_m: 粒子质量 (kg)
    - v0_vector: 初始速度矢量 [vx, vy, vz] (m/s)
    - pos0_vector: 初始位置矢量 [x, y, z] (m)
    - dt: 时间步长 (s)，默认 1e-9
    - max_steps: 最大步数，默认 10000
    - canvas_width: 画布宽度 (px)，默认 800
    - canvas_height: 画布高度 (px)，默认 600

    返回:
    - points: 轨迹点数组 [{x, y, z, t}, ...]
    - velocities: 速度数组 [{vx, vy, vz, v_mag}, ...]
    - forces: 受力数组 [{Fx, Fy, Fz, F_mag}, ...]
    - derived: 理论值 {gyroradius, period, angular_frequency}
    - warnings: 警告信息列表
    - is_out_of_bounds: 是否超出边界
    - metadata: 元数据 (积分方法、步数、坐标映射等)
    - formulas: 相关物理公式

    示例:
    ```json
    {
      "field_type": "uniform-magnetic",
      "E_vector": [0, 0, 0],
      "B_vector": [0, 0, 0.1],
      "particle_q": 1.6e-19,
      "particle_m": 1.67e-27,
      "v0_vector": [1e6, 0, 0],
      "pos0_vector": [0, 0, 0],
      "dt": 1e-9,
      "max_steps": 5000
    }
    ```
    """
    try:
        generator = get_visual_generator()
        data = generator.calculate_electromagnetic_path(params)

        logger.info(f"生成电磁轨迹: field={params.field_type}, q={params.particle_q:.2e}C, "
                   f"m={params.particle_m:.2e}kg, steps={data['metadata']['num_steps']}")

        return data

    except ValidationException as e:
        logger.warning(f"参数验证失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except VisualizationException as e:
        logger.error(f"电磁轨迹计算失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"未知错误: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"生成可视化数据失败: {str(e)}"
        )


# ========================================
# 可视化元数据路由
# ========================================

@router.get("/scenarios")
async def get_visualization_scenarios():
    """
    获取所有可视化场景列表

    返回:
    - categories: 分类列表
    - scenarios: 各分类下的场景
    """
    return {
        "categories": [
            {
                "id": "mechanics",
                "name": "力学",
                "icon": "⚙️",
                "scenarios": [
                    {
                        "id": "projectile",
                        "name": "平抛运动",
                        "description": "模拟物体平抛运动轨迹",
                        "api": "/visual/mechanics/projectile",
                        "method": "GET",
                        "default_params": {"v0": 10, "angle": 45, "height": 0, "g": 9.8}
                    },
                    {
                        "id": "force-analysis",
                        "name": "受力分析",
                        "description": "分析物体受力情况",
                        "api": "/visual/mechanics/force-analysis",
                        "method": "POST",
                        "default_params": {"mass": 1, "forces": [{"magnitude": 10, "angle": 0}]}
                    },
                    {
                        "id": "newton",
                        "name": "牛顿定律",
                        "description": "牛顿三大定律演示",
                        "api": "/visual/mechanics/newton",
                        "method": "GET",
                        "default_params": {"law_type": "second"}
                    }
                ]
            },
            {
                "id": "electromagnetism",
                "name": "电磁学",
                "icon": "⚡",
                "scenarios": [
                    {
                        "id": "electric-field",
                        "name": "电场线",
                        "description": "显示电荷产生的电场线分布",
                        "api": "/visual/electromagnetism/electric-field",
                        "method": "POST",
                        "default_params": {
                            "charges": [
                                {"q": 1e-6, "x": -2, "y": 0},
                                {"q": -1e-6, "x": 2, "y": 0}
                            ],
                            "grid_size": 50
                        }
                    },
                    {
                        "id": "circuit",
                        "name": "电路模拟",
                        "description": "串联/并联电路模拟",
                        "api": "/visual/electromagnetism/circuit",
                        "method": "POST",
                        "default_params": {
                            "voltage": 12,
                            "resistors": [10, 20, 30],
                            "circuit_type": "series"
                        }
                    },
                    {
                        "id": "ohm",
                        "name": "欧姆定律",
                        "description": "欧姆定律演示",
                        "api": "/visual/electromagnetism/ohm",
                        "method": "GET",
                        "default_params": {"voltage": 12, "resistance": 10}
                    },
                    {
                        "id": "electromagnetic-motion",
                        "name": "带电粒子运动",
                        "description": "电磁场中带电粒子运动轨迹",
                        "api": "/visual/electromagnetism/electromagnetic-path",
                        "method": "POST",
                        "default_params": {
                            "field_type": "uniform-magnetic",
                            "E_vector": [0, 0, 0],
                            "B_vector": [0, 0, 0.1],
                            "particle_q": 1.6e-19,
                            "particle_m": 1.67e-27,
                            "v0_vector": [1e6, 0, 0],
                            "pos0_vector": [0, 0, 0],
                            "dt": 1e-9,
                            "max_steps": 5000
                        }
                    }
                ]
            }
        ]
    }


@router.get("/health")
async def health_check():
    """
    健康检查

    Returns:
        服务状态
    """
    return {
        "status": "healthy",
        "service": "visualization"
    }
