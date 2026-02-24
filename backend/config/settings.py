# ========================================
# 配置管理模块
# 功能：集中管理所有配置项，从环境变量读取
# ========================================

from typing import List, Optional
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """应用配置类"""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    # ========================================
    # 智谱 AI API 配置
    # ========================================
    zhipu_api_key: str = Field(default="", description="智谱 AI API 密钥")
    zhipu_api_base: str = Field(
        default="https://open.bigmodel.cn/api/paas/v4/",
        description="智谱 API 基础 URL"
    )
    zhipu_model: str = Field(default="glm-4-flash", description="使用的模型名称")

    # ========================================
    # 服务器配置
    # ========================================
    host: str = Field(default="0.0.0.0", description="服务器监听地址")
    port: int = Field(default=8000, description="服务器监听端口")
    debug: bool = Field(default=True, description="调试模式")
    reload: bool = Field(default=True, description="自动重载")

    # ========================================
    # CORS 配置
    # ========================================
    frontend_url: str = Field(default="http://localhost:5173", description="前端 URL")
    allowed_origins: str = Field(
        default="http://localhost:5173,http://localhost:3000",
        description="允许的跨域来源（逗号分隔）"
    )

    @property
    def cors_origins_list(self) -> List[str]:
        """将逗号分隔的来源字符串转换为列表"""
        return [origin.strip() for origin in self.allowed_origins.split(",")]

    # ========================================
    # 对话上下文配置
    # ========================================
    context_memory_length: int = Field(default=5, description="上下文记忆轮数")
    context_memory_min: int = Field(default=1, description="最小记忆轮数")
    context_memory_max: int = Field(default=20, description="最大记忆轮数")

    # ========================================
    # RAG 配置
    # ========================================
    rag_enabled: bool = Field(default=False, description="RAG 功能开关")
    rag_service_url: str = Field(default="", description="RAG 服务 URL")
    rag_service_type: str = Field(default="mock", description="RAG 服务类型")

    # ========================================
    # 知识库配置
    # ========================================
    knowledge_base_dir: str = Field(default="./data/knowledge", description="知识库存储目录")
    upload_max_size_mb: int = Field(default=10, description="上传文件最大大小（MB）")
    allowed_file_types: str = Field(
        default="pdf,txt,md",
        description="允许的文件类型（逗号分隔）"
    )

    @property
    def allowed_file_types_list(self) -> List[str]:
        """将逗号分隔的文件类型转换为列表"""
        return [f".{ft.strip()}" for ft in self.allowed_file_types.split(",")]

    @property
    def upload_max_size_bytes(self) -> int:
        """转换最大文件大小为字节"""
        return self.upload_max_size_mb * 1024 * 1024

    # ========================================
    # 可视化默认参数 - 力学
    # ========================================
    # 平抛运动默认值
    projectile_default_v0: float = Field(default=10.0, description="平抛运动默认初速度 (m/s)")
    projectile_default_angle: float = Field(default=45.0, description="平抛运动默认发射角 (度)")
    projectile_default_height: float = Field(default=0.0, description="平抛运动默认高度 (m)")
    projectile_default_g: float = Field(default=9.8, description="默认重力加速度 (m/s²)")

    # ========================================
    # 可视化默认参数 - 电磁学
    # ========================================
    electric_field_default_charges: int = Field(default=2, description="电场线默认电荷数量")
    electric_field_grid_size: int = Field(default=50, description="电场线网格大小")

    circuit_default_voltage: float = Field(default=12.0, description="电路默认电压 (V)")
    circuit_default_resistance: float = Field(default=10.0, description="电路默认电阻 (Ω)")

    # ========================================
    # 日志配置
    # ========================================
    log_level: str = Field(default="INFO", description="日志级别")
    log_file: str = Field(default="./logs/app.log", description="日志文件路径")

    # ========================================
    # 安全配置
    # ========================================
    secret_key: str = Field(default="change-this-in-production", description="应用密钥")
    access_token_expire_minutes: int = Field(default=60, description="访问令牌过期时间（分钟）")


# 全局配置实例
_settings: Optional[Settings] = None


def get_settings() -> Settings:
    """
    获取配置实例（单例模式）

    Returns:
        Settings: 配置实例
    """
    global _settings
    if _settings is None:
        _settings = Settings()
    return _settings


# 导出默认配置实例
settings = get_settings()
