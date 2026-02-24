# ========================================
# Physics Learning Assistant - FastAPI 主入口
# ========================================

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from config.settings import get_settings
from utils.logger import setup_logger, get_logger
from api import chat, rag, visual
from core.rag_service import get_rag_service

# 设置日志
setup_logger()
logger = get_logger(__name__)

# 获取配置
settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    应用生命周期管理

    启动时：
    - 初始化 RAG 服务
    - 加载知识库

    关闭时：
    - 清理资源
    """
    # 启动时执行
    logger.info("=" * 60)
    logger.info("Physics Learning Assistant - Backend Starting")
    logger.info("=" * 60)

    # 初始化 RAG 服务
    try:
        rag_service = get_rag_service()
        await rag_service.load_knowledge_base()
        logger.info(f"RAG 服务初始化完成，状态: {'启用' if rag_service.is_enabled() else '禁用'}")
    except Exception as e:
        logger.warning(f"RAG 服务初始化失败: {str(e)}")

    yield

    # 关闭时执行
    logger.info("Physics Learning Assistant - Backend Shutting Down")


# 创建 FastAPI 应用
app = FastAPI(
    title="Physics Learning Assistant API",
    description="物理学科学习助手后端 API - 集成对话、RAG 检索、可视化数据生成",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)


# ========================================
# CORS 配置
# ========================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ========================================
# 注册路由
# ========================================

# 根路由
@app.get("/")
async def root():
    """
    根路由 - API 欢迎信息
    """
    return {
        "name": "Physics Learning Assistant API",
        "version": "1.0.0",
        "status": "running",
        "modules": {
            "chat": "/api/chat",
            "rag": "/api/rag",
            "visualization": "/api/visual"
        },
        "docs": "/docs"
    }


# 健康检查
@app.get("/health")
async def health_check():
    """
    全局健康检查
    """
    return {
        "status": "healthy",
        "version": "1.0.0"
    }


# 注册子路由
app.include_router(chat.router, prefix="/api")
app.include_router(rag.router, prefix="/api")
app.include_router(visual.router, prefix="/api")


# ========================================
# 全局异常处理
# ========================================

from fastapi import Request, status
from fastapi.responses import JSONResponse
from utils.exceptions import PhysicsAssistantException


@app.exception_handler(PhysicsAssistantException)
async def physics_assistant_exception_handler(
    request: Request,
    exc: PhysicsAssistantException
):
    """
    处理应用自定义异常
    """
    logger.error(f"应用异常: {exc.code} - {exc.message}")

    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": {
                "code": exc.code,
                "message": exc.message
            }
        }
    )


# ========================================
# 启动说明
# ========================================

if __name__ == "__main__":
    import uvicorn

    logger.info(f"启动服务器: http://{settings.host}:{settings.port}")
    logger.info(f"API 文档: http://{settings.host}:{settings.port}/docs")

    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload,
        log_level=settings.log_level.lower()
    )
