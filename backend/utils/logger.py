# ========================================
# 日志工具模块
# 功能：配置应用日志系统
# ========================================

import sys
import logging
from pathlib import Path
from loguru import logger
from typing import Any

from config.settings import get_settings


class InterceptHandler(logging.Handler):
    """
    将标准 logging 日志重定向到 loguru
    """
    def emit(self, record: logging.LogRecord) -> None:
        # 获取对应的 loguru level
        try:
            level = logger.level(record.levelname).name
        except ValueError:
            level = record.levelno

        # 查找调用者
        frame, depth = logging.currentframe(), 2
        while frame.f_code.co_filename == logging.__file__:
            frame = frame.f_back
            depth += 1

        logger.opt(depth=depth, exception=record.exc_info).log(
            level, record.getMessage()
        )


def setup_logger() -> None:
    """
    配置 loguru 日志系统

    功能：
    - 移除默认的 logging handler
    - 添加控制台输出（带颜色）
    - 添加文件输出（按大小轮转）
    - 捕获标准 logging 日志
    """
    settings = get_settings()

    # 移除默认 handler
    logger.remove()

    # 添加控制台 handler
    logger.add(
        sys.stdout,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
        level=settings.log_level,
        colorize=True,
    )

    # 确保日志目录存在
    log_path = Path(settings.log_file)
    log_path.parent.mkdir(parents=True, exist_ok=True)

    # 添加文件 handler
    logger.add(
        settings.log_file,
        format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} - {message}",
        level=settings.log_level,
        rotation="10 MB",  # 日志文件大小达到 10MB 时轮转
        retention="7 days",  # 保留 7 天的日志
        compression="zip",  # 压缩旧日志
        encoding="utf-8",
    )

    # 拦截标准 logging
    logging.basicConfig(handlers=[InterceptHandler()], level=0, force=True)


def get_logger(name: str = None) -> Any:
    """
    获取 logger 实例

    Args:
        name: logger 名称，默认使用调用模块名

    Returns:
        logger 实例
    """
    if name:
        return logger.bind(name=name)
    return logger
