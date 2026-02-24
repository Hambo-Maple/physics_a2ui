# ========================================
# 异常处理模块
# 功能：定义应用自定义异常类
# ========================================


class PhysicsAssistantException(Exception):
    """基础异常类"""

    def __init__(self, message: str, code: str = "INTERNAL_ERROR"):
        self.message = message
        self.code = code
        super().__init__(self.message)


class LLMException(PhysicsAssistantException):
    """LLM 相关异常"""

    def __init__(self, message: str, code: str = "LLM_ERROR"):
        super().__init__(message, code)


class RAGException(PhysicsAssistantException):
    """RAG 相关异常"""

    def __init__(self, message: str, code: str = "RAG_ERROR"):
        super().__init__(message, code)


class ValidationException(PhysicsAssistantException):
    """数据验证异常"""

    def __init__(self, message: str, code: str = "VALIDATION_ERROR"):
        super().__init__(message, code)


class ConfigurationException(PhysicsAssistantException):
    """配置异常"""

    def __init__(self, message: str, code: str = "CONFIG_ERROR"):
        super().__init__(message, code)


class FileUploadException(PhysicsAssistantException):
    """文件上传异常"""

    def __init__(self, message: str, code: str = "UPLOAD_ERROR"):
        super().__init__(message, code)


class VisualizationException(PhysicsAssistantException):
    """可视化相关异常"""

    def __init__(self, message: str, code: str = "VISUALIZATION_ERROR"):
        super().__init__(message, code)
