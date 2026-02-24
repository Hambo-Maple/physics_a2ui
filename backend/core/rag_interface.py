# ========================================
# RAG 接口抽象模块
# 功能：定义 RAG 接口规范，支持多种实现方式
# ========================================

from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from pydantic import BaseModel
from dataclasses import dataclass

from utils.logger import get_logger

logger = get_logger(__name__)


@dataclass
class RAGResult:
    """RAG 检索结果"""
    content: str  # 检索到的内容
    source: str  # 来源文件
    relevance: float  # 相关度分数 (0-1)
    metadata: Dict[str, Any] = None  # 额外元数据


class RAGInterface(ABC):
    """
    RAG 接口抽象类

    定义了 RAG 服务的标准接口，支持多种实现方式：
    - RESTful API
    - gRPC
    - 本地向量数据库
    """

    @abstractmethod
    async def search(
        self,
        query: str,
        knowledge_base: List[str],
        top_k: int = 5
    ) -> List[RAGResult]:
        """
        根据查询检索知识库

        Args:
            query: 用户查询
            knowledge_base: 知识库内容列表
            top_k: 返回最相关的 k 个结果

        Returns:
            检索结果列表，按相关度降序排列
        """
        pass

    @abstractmethod
    async def add_documents(self, documents: List[str]) -> bool:
        """
        添加文档到知识库

        Args:
            documents: 文档内容列表

        Returns:
            是否添加成功
        """
        pass

    @abstractmethod
    def is_available(self) -> bool:
        """
        检查 RAG 服务是否可用

        Returns:
            服务是否可用
        """
        pass


class MockRAG(RAGInterface):
    """
    Mock RAG 实现

    用于开发和测试，返回模拟的检索结果
    """

    def __init__(self):
        self._documents: List[str] = []
        logger.info("使用 Mock RAG 实现")

    async def search(
        self,
        query: str,
        knowledge_base: List[str],
        top_k: int = 5
    ) -> List[RAGResult]:
        """
        模拟检索操作

        返回基于关键词匹配的简单结果
        """
        logger.info(f"Mock RAG 检索: query='{query}', documents={len(knowledge_base)}")

        results = []
        query_lower = query.lower()

        # 简单的关键词匹配
        for i, doc in enumerate(knowledge_base[:top_k]):
            # 计算简单的相关度
            relevance = 0.0
            doc_lower = doc.lower()

            # 关键词出现次数
            for word in query_lower.split():
                if word in doc_lower:
                    relevance += 0.1

            # 确保至少有一些相关内容
            if relevance > 0:
                relevance = min(relevance, 1.0)
            else:
                relevance = 0.3  # 默认相关度

            results.append(RAGResult(
                content=doc[:500],  # 限制内容长度
                source=f"document_{i}",
                relevance=relevance,
                metadata={"index": i}
            ))

        # 按相关度排序
        results.sort(key=lambda x: x.relevance, reverse=True)

        logger.info(f"Mock RAG 返回 {len(results)} 个结果")
        return results

    async def add_documents(self, documents: List[str]) -> bool:
        """模拟添加文档"""
        self._documents.extend(documents)
        logger.info(f"Mock RAG 添加了 {len(documents)} 个文档，总计 {len(self._documents)}")
        return True

    def is_available(self) -> bool:
        """Mock 服务始终可用"""
        return True


class RESTfulRAG(RAGInterface):
    """
    RESTful API RAG 实现

    通过 HTTP 调用外部 RAG 服务
    """

    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        logger.info(f"使用 RESTful RAG: {self.base_url}")

    async def search(
        self,
        query: str,
        knowledge_base: List[str],
        top_k: int = 5
    ) -> List[RAGResult]:
        """通过 HTTP 调用 RAG 服务"""
        import httpx

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{self.base_url}/search",
                    json={
                        "query": query,
                        "knowledge_base": knowledge_base,
                        "top_k": top_k
                    }
                )
                response.raise_for_status()

                data = response.json()
                results = []

                for item in data.get("results", []):
                    results.append(RAGResult(
                        content=item["content"],
                        source=item.get("source", "unknown"),
                        relevance=item.get("relevance", 0.5),
                        metadata=item.get("metadata", {})
                    ))

                return results

        except Exception as e:
            logger.error(f"RESTful RAG 调用失败: {str(e)}")
            # 返回空结果而不是抛出异常
            return []

    async def add_documents(self, documents: List[str]) -> bool:
        """通过 HTTP 添加文档"""
        import httpx

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/documents",
                    json={"documents": documents}
                )
                response.raise_for_status()
                return True

        except Exception as e:
            logger.error(f"RESTful RAG 添加文档失败: {str(e)}")
            return False

    def is_available(self) -> bool:
        """检查服务是否可用"""
        import httpx

        try:
            response = httpx.get(f"{self.base_url}/health", timeout=5.0)
            return response.status_code == 200
        except:
            return False
