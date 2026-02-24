# ========================================
# RAG API 路由
# 功能：处理 RAG 相关的 API 请求
# ========================================

from fastapi import APIRouter, HTTPException, status, UploadFile, File
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

from core.rag_service import get_rag_service
from utils.exceptions import RAGException, FileUploadException
from utils.logger import get_logger

logger = get_logger(__name__)

# 创建路由器
router = APIRouter(prefix="/rag", tags=["rag"])


# ========================================
# 请求/响应模型
# ========================================

class RAGToggleRequest(BaseModel):
    """RAG 开关请求"""
    enabled: bool = Field(..., description="RAG 开关状态")


class RAGToggleResponse(BaseModel):
    """RAG 开关响应"""
    enabled: bool = Field(..., description="当前 RAG 状态")
    message: str = Field(..., description="操作结果消息")


class RAGStatusResponse(BaseModel):
    """RAG 状态响应"""
    enabled: bool = Field(..., description="RAG 是否启用")
    file_count: int = Field(..., description="知识库文件数量")
    file_names: List[str] = Field(..., description="文件名列表")
    service_type: str = Field(..., description="RAG 服务类型")
    service_available: bool = Field(..., description="RAG 服务是否可用")


class FileUploadResponse(BaseModel):
    """文件上传响应"""
    success: bool = Field(..., description="是否上传成功")
    filename: str = Field(..., description="文件名")
    file_count: int = Field(..., description="当前知识库文件数量")


# ========================================
# 路由处理器
# ========================================

@router.post("/toggle", response_model=RAGToggleResponse, status_code=status.HTTP_200_OK)
async def toggle_rag(request: RAGToggleRequest):
    """
    切换 RAG 开关

    Args:
        request: 开关请求

    Returns:
        RAGToggleResponse: 切换后的状态
    """
    try:
        rag_service = get_rag_service()
        new_state = rag_service.toggle(request.enabled)

        logger.info(f"RAG 开关已: {'启用' if new_state else '禁用'}")

        return RAGToggleResponse(
            enabled=new_state,
            message=f"RAG 已{'启用' if new_state else '禁用'}"
        )

    except Exception as e:
        logger.error(f"切换 RAG 状态失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"切换 RAG 状态时发生错误: {str(e)}"
        )


@router.post("/upload", response_model=FileUploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_file(file: UploadFile = File(...)):
    """
    上传知识库文件

    支持的文件类型: .pdf, .txt, .md
    最大文件大小: 10MB

    Args:
        file: 上传的文件

    Returns:
        FileUploadResponse: 上传结果
    """
    try:
        # 读取文件内容
        content = await file.read()

        # 尝试解码为文本
        try:
            text_content = content.decode('utf-8')
        except UnicodeDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="文件编码不支持，请使用 UTF-8 编码的文本文件"
            )

        # 上传到知识库
        rag_service = get_rag_service()
        result = await rag_service.upload_file(file.filename, text_content)

        logger.info(f"文件上传成功: {file.filename}")

        return FileUploadResponse(**result)

    except FileUploadException as e:
        logger.warning(f"文件上传失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"文件上传处理失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"文件上传时发生错误: {str(e)}"
        )


@router.get("/status", response_model=RAGStatusResponse, status_code=status.HTTP_200_OK)
async def get_status():
    """
    获取 RAG 服务状态

    Returns:
        RAGStatusResponse: RAG 服务状态
    """
    try:
        rag_service = get_rag_service()
        status_info = rag_service.get_status()

        return RAGStatusResponse(**status_info)

    except Exception as e:
        logger.error(f"获取 RAG 状态失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取 RAG 状态时发生错误"
        )


@router.get("/files", status_code=status.HTTP_200_OK)
async def list_files():
    """
    获取知识库文件列表

    Returns:
        文件列表
    """
    try:
        rag_service = get_rag_service()
        status_info = rag_service.get_status()

        return {
            "files": [
                {"name": name, "index": i}
                for i, name in enumerate(status_info["file_names"])
            ],
            "count": status_info["file_count"]
        }

    except Exception as e:
        logger.error(f"获取文件列表失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取文件列表时发生错误"
        )


@router.delete("/files/{filename}", status_code=status.HTTP_200_OK)
async def delete_file(filename: str):
    """
    删除知识库文件

    Args:
        filename: 要删除的文件名

    Returns:
        删除结果
    """
    try:
        # 注意: 当前实现需要扩展知识库类以支持删除单个文件
        # 这里先返回一个占位响应
        logger.info(f"删除文件请求: {filename}")

        return {
            "success": False,
            "message": "删除功能待实现"
        }

    except Exception as e:
        logger.error(f"删除文件失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"删除文件时发生错误: {str(e)}"
        )


@router.post("/reload", status_code=status.HTTP_200_OK)
async def reload_knowledge_base():
    """
    重新加载知识库

    Returns:
        加载结果
    """
    try:
        rag_service = get_rag_service()
        await rag_service.load_knowledge_base()

        logger.info("知识库重新加载完成")

        return {
            "success": True,
            "message": "知识库重新加载完成",
            "file_count": rag_service.knowledge_base.file_count
        }

    except Exception as e:
        logger.error(f"重新加载知识库失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"重新加载知识库时发生错误: {str(e)}"
        )


@router.get("/health", status_code=status.HTTP_200_OK)
async def health_check():
    """
    健康检查

    Returns:
        服务状态
    """
    rag_service = get_rag_service()
    return {
        "status": "healthy",
        "service": "rag",
        "enabled": rag_service.is_enabled()
    }
