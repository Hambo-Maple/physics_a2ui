# ========================================
# RAG 服务模块
# 功能：管理 RAG 功能开关、知识库上传、检索
# ========================================

from typing import List, Optional, Dict, Any
from pathlib import Path
import aiofiles
import asyncio

from core.rag_interface import RAGInterface, RAGResult, MockRAG, RESTfulRAG
from config.settings import get_settings
from utils.exceptions import RAGException, FileUploadException
from utils.logger import get_logger

logger = get_logger(__name__)


class KnowledgeBase:
    """知识库管理类"""

    def __init__(self, base_dir: str):
        self.base_dir = Path(base_dir)
        self.base_dir.mkdir(parents=True, exist_ok=True)
        self._documents: List[str] = []
        self._file_names: List[str] = []

    async def add_file(self, file_content: str, filename: str) -> None:
        """
        添加文件到知识库

        Args:
            file_content: 文件内容
            filename: 文件名
        """
        # 保存到文件
        file_path = self.base_dir / filename
        async with aiofiles.open(file_path, 'w', encoding='utf-8') as f:
            await f.write(file_content)

        # 添加到内存
        self._documents.append(file_content)
        self._file_names.append(filename)

        logger.info(f"知识库添加文件: {filename}, 总计: {len(self._file_names)}")

    async def load_from_disk(self) -> None:
        """从磁盘加载所有文件"""
        self._documents.clear()
        self._file_names.clear()

        for file_path in self.base_dir.iterdir():
            if file_path.is_file():
                async with aiofiles.open(file_path, 'r', encoding='utf-8') as f:
                    content = await f.read()
                    self._documents.append(content)
                    self._file_names.append(file_path.name)

        logger.info(f"从磁盘加载了 {len(self._file_names)} 个文件")

    @property
    def documents(self) -> List[str]:
        """获取所有文档"""
        return self._documents.copy()

    @property
    def file_count(self) -> int:
        """获取文件数量"""
        return len(self._file_names)

    @property
    def file_names(self) -> List[str]:
        """获取文件名列表"""
        return self._file_names.copy()

    def clear(self) -> None:
        """清空知识库"""
        self._documents.clear()
        self._file_names.clear()
        # 同时清空磁盘文件
        for file_path in self.base_dir.iterdir():
            if file_path.is_file():
                file_path.unlink()
        logger.info("知识库已清空")


class RAGService:
    """
    RAG 服务管理类

    功能：
    - 管理 RAG 开关状态
    - 处理知识库上传
    - 执行检索操作
    - 支持多种 RAG 实现
    """

    def __init__(self):
        settings = get_settings()

        # RAG 开关状态
        self._enabled = settings.rag_enabled

        # 初始化知识库
        self.knowledge_base = KnowledgeBase(settings.knowledge_base_dir)

        # 初始化 RAG 实现
        self.rag_impl: Optional[RAGInterface] = None
        self._initialize_rag_impl()

        logger.info(f"RAG 服务初始化完成，状态: {'启用' if self._enabled else '禁用'}")

    def _initialize_rag_impl(self) -> None:
        """根据配置初始化 RAG 实现"""
        settings = get_settings()

        if settings.rag_service_type == "mock":
            self.rag_impl = MockRAG()
        elif settings.rag_service_type == "restful" and settings.rag_service_url:
            self.rag_impl = RESTfulRAG(settings.rag_service_url)
        else:
            # 默认使用 Mock
            self.rag_impl = MockRAG()

    def is_enabled(self) -> bool:
        """获取 RAG 开关状态"""
        return self._enabled

    def toggle(self, enabled: bool) -> bool:
        """
        切换 RAG 开关

        Args:
            enabled: 目标状态

        Returns:
            切换后的状态
        """
        self._enabled = enabled
        logger.info(f"RAG 开关已: {'启用' if enabled else '禁用'}")
        return self._enabled

    async def upload_file(self, filename: str, content: str) -> Dict[str, Any]:
        """
        上传文件到知识库

        Args:
            filename: 文件名
            content: 文件内容

        Returns:
            上传结果
        """
        try:
            # 验证文件类型
            settings = get_settings()
            if not any(filename.endswith(ext) for ext in settings.allowed_file_types_list):
                raise FileUploadException(
                    f"不支持的文件类型，允许的类型: {settings.allowed_file_types}"
                )

            # 验证文件大小
            if len(content.encode('utf-8')) > settings.upload_max_size_bytes:
                raise FileUploadException(
                    f"文件过大，最大允许 {settings.upload_max_size_mb} MB"
                )

            # 添加到知识库
            await self.knowledge_base.add_file(content, filename)

            # 同步到 RAG 实现
            if self.rag_impl and self.rag_impl.is_available():
                await self.rag_impl.add_documents([content])

            return {
                "success": True,
                "filename": filename,
                "file_count": self.knowledge_base.file_count
            }

        except FileUploadException:
            raise
        except Exception as e:
            logger.error(f"文件上传失败: {str(e)}")
            raise RAGException(f"文件上传失败: {str(e)}")

    async def search(self, query: str, top_k: int = 5) -> List[RAGResult]:
        """
        检索知识库

        Args:
            query: 查询内容
            top_k: 返回结果数量

        Returns:
            检索结果列表
        """
        if not self._enabled:
            logger.warning("RAG 未启用，跳过检索")
            return []

        if not self.rag_impl or not self.rag_impl.is_available():
            logger.warning("RAG 服务不可用")
            return []

        if self.knowledge_base.file_count == 0:
            logger.info("知识库为空，无检索结果")
            return []

        try:
            results = await self.rag_impl.search(
                query=query,
                knowledge_base=self.knowledge_base.documents,
                top_k=top_k
            )

            logger.info(f"检索完成，返回 {len(results)} 个结果")
            return results

        except Exception as e:
            logger.error(f"检索失败: {str(e)}")
            return []

    def get_status(self) -> Dict[str, Any]:
        """
        获取 RAG 服务状态

        Returns:
            状态信息
        """
        return {
            "enabled": self._enabled,
            "file_count": self.knowledge_base.file_count,
            "file_names": self.knowledge_base.file_names,
            "service_type": type(self.rag_impl).__name__,
            "service_available": self.rag_impl.is_available() if self.rag_impl else False
        }

    async def load_knowledge_base(self) -> None:
        """从磁盘加载知识库"""
        await self.knowledge_base.load_from_disk()
        logger.info(f"知识库加载完成，共 {self.knowledge_base.file_count} 个文件")


# 全局 RAG 服务实例
_rag_service: Optional[RAGService] = None


def get_rag_service() -> RAGService:
    """获取 RAG 服务实例（单例）"""
    global _rag_service
    if _rag_service is None:
        _rag_service = RAGService()
    return _rag_service
