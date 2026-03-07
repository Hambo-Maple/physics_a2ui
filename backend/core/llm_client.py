# ========================================
# LLM 客户端模块
# 功能：封装智谱 AI API 调用，管理对话上下文记忆
# ========================================

import asyncio
import json
from datetime import datetime
from enum import Enum
from typing import List, Dict, Any, Optional, AsyncGenerator
from zhipuai import ZhipuAI

from config.settings import get_settings
from utils.exceptions import LLMException, ValidationException, ConfigurationException
from utils.logger import get_logger

logger = get_logger(__name__)


class MessageRole(Enum):
    """消息角色枚举"""
    USER = "user"
    ASSISTANT = "assistant"
    SYSTEM = "system"


class ChatMessage:
    """聊天消息数据类"""

    def __init__(
        self,
        role: MessageRole,
        content: str,
        timestamp: datetime = None
    ):
        self.role = role
        self.content = content
        self.timestamp = timestamp or datetime.now()

    def to_dict(self) -> Dict[str, str]:
        """转换为字典格式，用于 API 调用"""
        return {"role": self.role.value, "content": self.content}


class ContextMemory:
    """
    上下文记忆管理类

    功能：
    - 存储对话历史
    - 限制记忆长度（可配置）
    - 提供上下文检索
    """

    def __init__(self, max_length: int = None):
        settings = get_settings()
        self.max_length = max_length or settings.context_memory_length
        self._messages: List[ChatMessage] = []

    def add_message(self, role: MessageRole, content: str) -> None:
        """
        添加消息到上下文

        Args:
            role: 消息角色（用户/助手）
            content: 消息内容
        """
        message = ChatMessage(role=role, content=content)
        self._messages.append(message)
        logger.debug(f"添加消息: {role.value} - {content[:50]}...")

        # 限制记忆长度
        if len(self._messages) > self.max_length:
            removed = self._messages.pop(0)
            logger.debug(f"移除超出长度的消息: {removed.role.value}")

    def get_context(self, include_system: bool = False) -> List[Dict[str, str]]:
        """
        获取当前上下文

        Args:
            include_system: 是否包含系统提示词

        Returns:
            上下文消息列表
        """
        if include_system:
            return [msg.to_dict() for msg in self._messages]
        # 过滤掉系统消息
        return [
            msg.to_dict()
            for msg in self._messages
            if msg.role != MessageRole.SYSTEM
        ]

    def clear(self) -> None:
        """清空上下文"""
        self._messages.clear()
        logger.info("上下文已清空")

    def set_system_prompt(self, content: str) -> None:
        """
        设置系统提示词

        Args:
            content: 系统提示词内容
        """
        # 移除旧的系统提示词
        self._messages = [
            msg for msg in self._messages
            if msg.role != MessageRole.SYSTEM
        ]
        # 添加新的系统提示词（放在开头）
        system_msg = ChatMessage(role=MessageRole.SYSTEM, content=content)
        self._messages.insert(0, system_msg)
        logger.debug(f"设置系统提示词: {content[:50]}...")

    @property
    def message_count(self) -> int:
        """获取当前消息数量"""
        return len(self._messages)


class LLMClient:
    """
    智谱 AI 客户端类

    功能：
    - 调用智谱 AI API 进行对话
    - 管理对话上下文
    - 整合 RAG 检索结果
    - 生成可视化建议
    """

    def __init__(self):
        settings = get_settings()
        self.api_key = settings.zhipu_api_key
        self.api_base = settings.zhipu_api_base
        self.model = settings.zhipu_model

        if not self.api_key:
            raise ConfigurationException("智谱 API 密钥未配置")

        # 初始化智谱 AI 客户端
        self.client = ZhipuAI(api_key=self.api_key)

        # 上下文记忆
        self.context = ContextMemory()

        # 设置默认系统提示词
        self._set_default_system_prompt()

        logger.info(f"LLM 客户端初始化完成，模型: {self.model}")

    def _set_default_system_prompt(self) -> None:
        """设置默认系统提示词"""
        system_prompt = r"""你是一位专业的物理学习助手，帮助用户理解物理概念和公式。

【输出格式要求】

请用 LaTeX 格式书写数学公式，系统会自动渲染：

**行内公式格式**：使用 \( 和 \) 包裹
- 例如：\( F = ma \)
- 例如：\( v_0 \) 表示初速度
- 例如：\( x = v_0 \cdot t \)

**块级公式格式**：使用 \[ 和 \] 包裹，独立成行
- 例如：\[ x = v_0 \cdot t \]
- 例如：\[ y = \frac{1}{2} g t^2 \]

**常用 LaTeX 符号**：
- 分数：\frac{a}{b}
- 下标：v_0
- 上标：t^2
- 乘号：\cdot
- 希腊字母：\alpha \beta \gamma \theta \pi
- 积分：\int
- 根号：\sqrt{x}

**文字说明**：
- 用简洁的中文解释
- 使用 **加粗** 标记重点
- 使用 ### 标记小标题
- 使用 - 或数字列表

如果觉得某个概念适合可视化演示，在回复末尾加：[建议可视化:力学/平抛运动]"""
        self.context.set_system_prompt(system_prompt)

    async def chat(
        self,
        user_message: str,
        use_rag: bool = False,
        rag_context: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        发送聊天消息并获取回复

        Args:
            user_message: 用户消息
            use_rag: 是否使用 RAG
            rag_context: RAG 检索到的上下文

        Returns:
            包含回复内容和可视化建议的字典
        """
        try:
            # 构建完整消息
            full_message = user_message
            if use_rag and rag_context:
                full_message = f"参考以下知识库内容回答问题：\n\n{rag_context}\n\n用户问题：{user_message}"

            # 添加用户消息到上下文
            self.context.add_message(MessageRole.USER, full_message)

            # 调用智谱 AI API（同步调用包装为异步）
            logger.info(f"调用 LLM API，使用 RAG: {use_rag}")

            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                lambda: self.client.chat.completions.create(
                    model=self.model,
                    messages=self.context.get_context(include_system=True),
                    temperature=0.7,
                    max_tokens=2000,
                )
            )

            # 解析响应
            assistant_message = response.choices[0].message.content

            # 后处理：标准化公式格式
            assistant_message = self._normalize_formula_format(assistant_message)

            # 添加助手回复到上下文
            self.context.add_message(MessageRole.ASSISTANT, assistant_message)

            # 解析可视化建议
            visualization_suggestion = self._parse_visualization_suggestion(assistant_message)

            logger.info(f"LLM 响应成功，长度: {len(assistant_message)}")

            return {
                "content": assistant_message,
                "visualization_suggestion": visualization_suggestion,
                "context_length": self.context.message_count
            }

        except Exception as e:
            logger.error(f"LLM 调用失败: {str(e)}")
            raise LLMException(f"LLM 服务调用失败: {str(e)}")

    async def chat_stream(
        self,
        user_message: str,
        use_rag: bool = False,
        rag_context: Optional[str] = None
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        流式发送聊天消息并逐块返回回复

        Args:
            user_message: 用户消息
            use_rag: 是否使用 RAG
            rag_context: RAG 检索到的上下文

        Yields:
            包含流式内容的字典，格式：
            - {"type": "chunk", "content": "...", "done": false} - 内容块
            - {"type": "visualization_suggestion", ...} - 可视化建议（流结束时）
            - {"type": "context_length", "value": N} - 上下文长度（流结束时）
            - {"type": "error", "message": "..."} - 错误信息
        """
        try:
            # 构建完整消息
            full_message = user_message
            if use_rag and rag_context:
                full_message = f"参考以下知识库内容回答问题：\n\n{rag_context}\n\n用户问题：{user_message}"

            # 添加用户消息到上下文
            self.context.add_message(MessageRole.USER, full_message)

            logger.info(f"调用 LLM 流式 API，使用 RAG: {use_rag}")

            # 用于累积完整回复
            accumulated_content = []

            # 调用智谱 AI 流式 API
            loop = asyncio.get_event_loop()

            def stream_generator():
                """同步生成器包装智谱 AI 流式调用"""
                return self.client.chat.completions.create(
                    model=self.model,
                    messages=self.context.get_context(include_system=True),
                    temperature=0.7,
                    max_tokens=2000,
                    stream=True  # 启用流式输出
                )

            # 在执行器中运行同步流式调用
            stream_response = await loop.run_in_executor(None, stream_generator)

            # 逐块处理流式响应
            chunk_count = 0
            for chunk in stream_response:
                if chunk.choices and len(chunk.choices) > 0:
                    delta = chunk.choices[0].delta
                    # 智谱 AI 返回的增量内容
                    if hasattr(delta, 'content') and delta.content:
                        content_chunk = delta.content
                        accumulated_content.append(content_chunk)
                        chunk_count += 1

                        # 每10个chunk记录一次日志
                        if chunk_count % 10 == 0:
                            logger.debug(f"[SSE] 发送第 {chunk_count} 个 chunk")

                        # 流式输出内容块
                        yield {
                            "type": "chunk",
                            "content": content_chunk,
                            "done": False
                        }

            # 流结束，组装完整内容
            complete_content = "".join(accumulated_content)
            logger.info(f"[SSE] 流式输出结束，原始内容长度: {len(complete_content)}")
            logger.info(f"[SSE] 原始内容前500字符（原始格式）:\n{complete_content[:500]}")
            # 打印字符编码，检测特殊字符
            logger.info(f"[SSE] 前100字符的编码: {[ord(c) for c in complete_content[:100]]}")

            # 后处理：标准化公式格式
            complete_content = self._normalize_formula_format(complete_content)
            logger.info(f"[SSE] 后处理完成，处理后内容长度: {len(complete_content)}")
            logger.debug(f"[SSE] 处理后内容前200字符: {complete_content[:200]}")

            # 添加助手回复到上下文（公式片段缓存逻辑由前端处理）
            self.context.add_message(MessageRole.ASSISTANT, complete_content)

            # 解析可视化建议（在流结束时返回）
            visualization_suggestion = self._parse_visualization_suggestion(complete_content)
            if visualization_suggestion:
                yield {
                    "type": "visualization_suggestion",
                    **visualization_suggestion,
                    "done": False
                }

            # 返回上下文长度
            yield {
                "type": "context_length",
                "value": self.context.message_count,
                "done": False
            }

            # 返回处理后的完整内容（用于前端更新显示）
            yield {
                "type": "final_content",
                "content": complete_content,
                "done": False
            }

            # 发送完成信号
            yield {
                "type": "done",
                "done": True
            }

            logger.info(f"LLM 流式响应成功，总长度: {len(complete_content)}")

        except Exception as e:
            logger.error(f"LLM 流式调用失败: {str(e)}")
            yield {
                "type": "error",
                "message": f"LLM 服务调用失败: {str(e)}",
                "done": True
            }

    def _normalize_formula_format(self, content: str) -> str:
        """
        标准化公式格式

        将智谱 AI 返回的 LaTeX 格式转换为前端可渲染的格式
        """
        import re

        result = content
        logger.info(f"[格式转换] 开始处理，输入长度: {len(result)}")
        logger.info(f"[格式转换] 输入前200字符: {result[:200]}")

        # ========================================
        # 核心转换：\( ... \) → $...$  和  \[ ... \] → $$...$$
        # ========================================

        # 转换块级公式 \[ ... \] → $$...$$
        # 使用非贪婪匹配，正确处理嵌套
        before_block = len(re.findall(r'\\\[\s*[\s\S]*?\s*\\\]', result))
        result = re.sub(r'\\\[\s*([\s\S]*?)\s*\\\]', r'$$\1$$', result)
        after_block = len(re.findall(r'\$\$[\s\S]*?\$\$', result))
        logger.info(f"[格式转换] 块级公式转换: 发现 {before_block} 个，转换后有 {after_block} 个")

        # 转换行内公式 \( ... \) → $...$
        before_inline = len(re.findall(r'\\\(\s*[^\)]+?\s*\\\)', result))
        result = re.sub(r'\\\(\s*([^\)]+?)\s*\\\)', r'$\1$', result)
        after_inline = len(re.findall(r'\$[^$]+\$', result))
        logger.info(f"[格式转换] 行内公式转换: 发现 {before_inline} 个，转换后有约 {after_inline} 个")

        logger.info(f"[格式转换] 处理完成，输出长度: {len(result)}")
        logger.info(f"[格式转换] 输出前200字符: {result[:200]}")

        return result

    def _parse_visualization_suggestion(self, message: str) -> Optional[Dict[str, str]]:
        """
        解析消息中的可视化建议

        Args:
            message: LLM 返回的消息

        Returns:
            可视化建议字典，如果没有建议则返回 None
        """
        import re

        # 匹配格式：[建议可视化:分类/场景]
        pattern = r"\[建议可视化:([^/]+)/([^\]]+)\]"
        match = re.search(pattern, message)

        if match:
            category = match.group(1).strip()
            scenario = match.group(2).strip()
            logger.info(f"检测到可视化建议: {category} - {scenario}")
            return {
                "category": category,
                "scenario": scenario,
                "route": self._get_visualization_route(category, scenario)
            }

        return None

    def _get_visualization_route(self, category: str, scenario: str) -> str:
        """
        根据分类和场景生成路由

        Args:
            category: 分类（力学/电磁学）
            scenario: 场景名称

        Returns:
            前端路由路径
        """
        category_map = {
            "力学": "mechanics",
            "电磁学": "electromagnetism"
        }

        scenario_map = {
            # 力学场景
            "平抛运动": "projectile",
            "受力分析": "force-analysis",
            "牛顿定律": "newton",
            # 电磁学场景
            "电场线": "electric-field",
            "电路图": "circuit",
            "欧姆定律": "ohm"
        }

        cat = category_map.get(category, "mechanics")
        scen = scenario_map.get(scenario, "projectile")

        return f"/visual/{cat}/{scen}"

    def get_context_history(self) -> List[Dict[str, Any]]:
        """
        获取对话历史

        Returns:
            对话历史列表
        """
        return [
            {
                "role": msg.role.value,
                "content": msg.content,
                "timestamp": msg.timestamp.isoformat()
            }
            for msg in self.context.get_context()
        ]

    def clear_context(self) -> None:
        """清空对话上下文"""
        self.context.clear()

    def set_context_length(self, length: int) -> None:
        """
        设置上下文记忆长度

        Args:
            length: 记忆轮数
        """
        settings = get_settings()
        if length < settings.context_memory_min or length > settings.context_memory_max:
            raise ValidationException(
                f"上下文长度必须在 {settings.context_memory_min} 到 {settings.context_memory_max} 之间"
            )

        self.context.max_length = length
        logger.info(f"上下文记忆长度设置为: {length}")


# 全局 LLM 客户端实例
_llm_client: Optional[LLMClient] = None


def get_llm_client() -> LLMClient:
    """获取 LLM 客户端实例（单例）"""
    global _llm_client
    if _llm_client is None:
        _llm_client = LLMClient()
    return _llm_client
