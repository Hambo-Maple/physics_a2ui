# ========================================
# LLM 客户端模块
# 功能：封装智谱 AI API 调用，管理对话上下文记忆
# ========================================

import asyncio
from datetime import datetime
from enum import Enum
from typing import List, Dict, Any, Optional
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
        system_prompt = """你是一位专业的物理学习助手，擅长帮助学习者理解力学和电磁学概念。

你的特点：
- 使用通俗语言解释物理概念（费曼学习法）
- 提供公式推导和详细说明
- 使用类比帮助理解
- 适当推荐可视化演示

当你认为某个物理概念通过可视化演示会更易理解时，请在回复末尾添加：
[建议可视化:力学/平抛运动] 或 [建议可视化:电磁学/电场线] 等格式。

公式使用 LaTeX 格式表示，如：$F = ma$、$E = k\\frac{q}{r^2}$"""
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
