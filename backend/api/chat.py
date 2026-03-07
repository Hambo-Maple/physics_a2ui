# ========================================
# 聊天 API 路由
# 功能：处理对话相关的 API 请求
# ========================================

import asyncio
import json
from datetime import datetime

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from core.llm_client import get_llm_client, MessageRole
from core.rag_service import get_rag_service
from utils.exceptions import LLMException, ValidationException
from utils.logger import get_logger

logger = get_logger(__name__)

# 创建路由器
router = APIRouter(prefix="/chat", tags=["chat"])


# ========================================
# 请求/响应模型
# ========================================

class ChatMessageRequest(BaseModel):
    """聊天消息请求"""
    message: str = Field(..., min_length=1, max_length=2000, description="用户消息")
    use_rag: bool = Field(default=False, description="是否使用 RAG")
    stream: bool = Field(default=False, description="是否使用流式响应")


class ChatMessageResponse(BaseModel):
    """聊天消息响应"""
    content: str = Field(..., description="AI 回复内容")
    visualization_suggestion: Optional[Dict[str, str]] = Field(None, description="可视化建议")
    context_length: int = Field(..., description="当前上下文长度")
    rag_used: bool = Field(..., description="是否使用了 RAG")


class ContextResponse(BaseModel):
    """上下文响应"""
    messages: List[Dict[str, Any]] = Field(..., description="对话历史")
    count: int = Field(..., description="消息数量")


class ClearContextRequest(BaseModel):
    """清空上下文请求"""
    confirm: bool = Field(default=False, description="确认清空")


class SetContextLengthRequest(BaseModel):
    """设置上下文长度请求"""
    length: int = Field(..., ge=1, le=20, description="记忆长度")


# ========================================
# 路由处理器
# ========================================

@router.post("/message", response_model=ChatMessageResponse, status_code=status.HTTP_200_OK)
async def send_message(request: ChatMessageRequest):
    """
    发送聊天消息

    功能：
    - 接收用户消息
    - 可选择是否使用 RAG
    - 返回 AI 回复和可视化建议

    Args:
        request: 聊天消息请求

    Returns:
        ChatMessageResponse: AI 回复内容

    Raises:
        HTTPException: 请求处理失败
    """
    try:
        logger.info(f"收到聊天消息: {request.message[:50]}...")

        # 获取 LLM 客户端
        llm_client = get_llm_client()

        # 如果启用 RAG，先进行检索
        rag_context = None
        if request.use_rag:
            rag_service = get_rag_service()
            if rag_service.is_enabled():
                rag_results = await rag_service.search(request.message, top_k=3)
                if rag_results:
                    # 组合检索结果
                    rag_context = "\n\n".join([
                        f"【{result.source}】相关度 {result.relevance:.2f}:\n{result.content}"
                        for result in rag_results
                    ])
                    logger.info(f"RAG 检索到 {len(rag_results)} 个结果")

        # 调用 LLM
        response = await llm_client.chat(
            user_message=request.message,
            use_rag=request.use_rag,
            rag_context=rag_context
        )

        return ChatMessageResponse(
            content=response["content"],
            visualization_suggestion=response["visualization_suggestion"],
            context_length=response["context_length"],
            rag_used=request.use_rag and rag_context is not None
        )

    except LLMException as e:
        logger.error(f"LLM 错误: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"LLM 服务暂时不可用: {str(e)}"
        )
    except ValidationException as e:
        logger.warning(f"验证错误: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"处理消息失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="处理消息时发生错误"
        )


@router.get("/context", response_model=ContextResponse, status_code=status.HTTP_200_OK)
async def get_context():
    """
    获取对话上下文历史

    Returns:
        ContextResponse: 对话历史
    """
    try:
        llm_client = get_llm_client()
        history = llm_client.get_context_history()

        return ContextResponse(
            messages=history,
            count=len(history)
        )

    except Exception as e:
        logger.error(f"获取上下文失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="获取对话历史时发生错误"
        )


@router.post("/context/clear", status_code=status.HTTP_200_OK)
async def clear_context(request: ClearContextRequest):
    """
    清空对话上下文

    Args:
        request: 清空确认请求

    Returns:
        清空结果
    """
    try:
        if not request.confirm:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="需要确认才能清空上下文"
            )

        llm_client = get_llm_client()
        llm_client.clear_context()

        logger.info("对话上下文已清空")

        return {
            "success": True,
            "message": "对话上下文已清空"
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"清空上下文失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="清空对话历史时发生错误"
        )


@router.post("/context/length", status_code=status.HTTP_200_OK)
async def set_context_length(request: SetContextLengthRequest):
    """
    设置上下文记忆长度

    Args:
        request: 长度设置请求

    Returns:
        设置结果
    """
    try:
        llm_client = get_llm_client()
        llm_client.set_context_length(request.length)

        logger.info(f"上下文记忆长度设置为: {request.length}")

        return {
            "success": True,
            "length": request.length,
            "message": f"上下文记忆长度已设置为 {request.length} 轮"
        }

    except ValidationException as e:
        logger.warning(f"验证错误: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"设置记忆长度失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="设置记忆长度时发生错误"
        )


# ========================================
# SSE 流式端点
# ========================================

@router.post("/message/stream", status_code=status.HTTP_200_OK)
async def send_message_stream(request: ChatMessageRequest):
    """
    流式发送聊天消息 (SSE)

    功能：
    - 使用 Server-Sent Events 实时推送 LLM 响应
    - 支持 RAG 检索增强
    - keep-alive 心跳防止连接超时

    SSE 事件格式：
    - data: {"type": "chunk", "content": "...", "done": false}
    - data: {"type": "visualization_suggestion", "category": "...", "scenario": "...", "route": "...", "done": false}
    - data: {"type": "context_length", "value": N, "done": false}
    - data: {"type": "done", "done": true}
    - data: {"type": "error", "message": "...", "done": true}

    Args:
        request: 聊天消息请求

    Returns:
        StreamingResponse: SSE 流式响应
    """
    try:
        logger.info(f"收到流式聊天消息: {request.message[:50]}...")

        # 获取 LLM 客户端
        llm_client = get_llm_client()

        # 如果启用 RAG，先进行检索
        rag_context = None
        if request.use_rag:
            rag_service = get_rag_service()
            if rag_service.is_enabled():
                rag_results = await rag_service.search(request.message, top_k=3)
                if rag_results:
                    # 组合检索结果
                    rag_context = "\n\n".join([
                        f"【{result.source}】相关度 {result.relevance:.2f}:\n{result.content}"
                        for result in rag_results
                    ])
                    logger.info(f"RAG 检索到 {len(rag_results)} 个结果")

        async def event_generator():
            """SSE 事件生成器"""
            try:
                # 流式处理 LLM 响应
                async for chunk in llm_client.chat_stream(
                    user_message=request.message,
                    use_rag=request.use_rag,
                    rag_context=rag_context
                ):
                    # 发送数据块
                    yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"

                    # 如果是完成或错误信号，退出
                    if chunk.get("done", False):
                        break

            except asyncio.CancelledError:
                # 客户端断开连接
                logger.info("SSE 连接被客户端关闭")
                raise
            except Exception as e:
                logger.error(f"流式处理错误: {str(e)}")
                yield f"data: {json.dumps({'type': 'error', 'message': str(e), 'done': True}, ensure_ascii=False)}\n\n"

        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",  # 禁用 nginx 缓冲
            }
        )

    except LLMException as e:
        logger.error(f"LLM 错误: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"LLM 服务暂时不可用: {str(e)}"
        )
    except ValidationException as e:
        logger.warning(f"验证错误: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        logger.error(f"处理流式消息失败: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="处理流式消息时发生错误"
        )


@router.get("/health", status_code=status.HTTP_200_OK)
async def health_check():
    """
    健康检查

    Returns:
        服务状态
    """
    return {
        "status": "healthy",
        "service": "chat"
    }
