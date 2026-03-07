// ========================================
// 数学公式渲染工具
// 功能：KaTeX 配置、公式检测、缓冲处理
// ========================================

/**
 * 公式完整性检测结果
 * @typedef {Object} FormulaCheckResult
 * @property {boolean} complete - 是否所有公式都闭合
 * @property {string|null} pendingType - 未闭合公式类型: 'block' | 'inline' | null
 * @property {number} blockCount - 块级公式数量
 * @property {number} inlineCount - 行内公式数量
 */

/**
 * 检测文本中的公式完整性（公式片段缓存逻辑）
 *
 * 策略：
 * 1. 统计 $$ (块级公式) 的数量，奇数表示未闭合
 * 2. 排除 $$ 后，统计 $ (行内公式) 的数量，奇数表示未闭合
 * 3. 忽略转义的 \$ 符号
 *
 * @param {string} text - 待检测文本
 * @returns {FormulaCheckResult} 检测结果
 *
 * @example
 * checkFormulaComplete('$F = ma')  // { complete: false, pendingType: 'inline', ... }
 * checkFormulaComplete('$F = ma$') // { complete: true, pendingType: null, ... }
 */
export function checkFormulaComplete(text) {
  // 统计块级公式 $$
  const blockMatches = text.match(/\$\$/g) || [];
  const blockCount = blockMatches.length;

  // 移除块级公式标记后，处理行内公式
  const tempText = text.replace(/\$\$/g, '');

  // 排除转义的 \$ 后统计行内公式
  const escapedRemoved = tempText.replace(/\\\$/g, '');
  const inlineMatches = escapedRemoved.match(/\$/g) || [];
  const inlineCount = inlineMatches.length;

  // 判断完整性
  let complete = true;
  let pendingType = null;

  if (blockCount % 2 !== 0) {
    complete = false;
    pendingType = 'block';
  } else if (inlineCount % 2 !== 0) {
    complete = false;
    pendingType = 'inline';
  }

  return {
    complete,
    pendingType,
    blockCount,
    inlineCount,
  };
}

/**
 * 检查是否有未闭合的公式（简化版本）
 * @param {string} text - 待检测文本
 * @returns {boolean} 是否有未闭合的公式
 */
export function isPendingFormula(text) {
  return !checkFormulaComplete(text).complete;
}

/**
 * KaTeX 渲染配置
 * 用于 react-markdown + rehype-katex 插件
 */
export const katexOptions = {
  /**
   * 严格模式
   * false: 容错模式，忽略无法解析的公式
   * true: 严格模式，遇到错误抛出异常
   */
  strict: false,

  /**
   * 错误处理
   * throw: 抛出异常
   * ignore: 忽略错误，显示原文
   */
  throwOnError: false,

  /**
   * 显示模式（块级公式）
   * true: 居中显示，用于 $$
   * false: 行内显示，用于 $
   */
  displayMode: false,

  /**
   * 宏定义（可扩展）
   */
  macros: {
    // 物理常用符号
    '\\vec': '\\mathbf{#1}',
    '\\dot': '\\mathop{\\cdot\\limits}',
  },
};

/**
 * 提取公式内容用于代码样式预显
 * 当公式未闭合时，提取最后一个不完整的公式片段
 *
 * @param {string} text - 文本内容
 * @returns {string} 未闭合的公式片段
 */
export function extractPendingFormula(text) {
  const result = checkFormulaComplete(text);

  if (result.complete) return '';

  if (result.pendingType === 'block') {
    // 提取最后未闭合的 $$
    const lastBlockStart = text.lastIndexOf('$$');
    return text.slice(lastBlockStart);
  } else {
    // 提取最后未闭合的 $ (排除 $$)
    const tempText = text.replace(/\$\$/g, '');
    const lastInlineStart = tempText.lastIndexOf('$');
    return text.slice(lastInlineStart);
  }
}

/**
 * rehype-katex 插件配置
 * 传递给 rehype-katex 的选项
 */
export const rehypeKatexOptions = {
  ...katexOptions,
  // 输出格式
  output: 'html',
  // CSS 类名前缀（避免与 a2ui 冲突）
  trust: true,
};

/**
 * remark-math 插件配置
 * 传递给 remark-math 的选项
 */
export const remarkMathOptions = {
  // 单行公式定界符（$）
  singleDollarTextMath: true,
};

/**
 * a2ui 样式类名绑定
 * KaTeX 公式在 a2ui 容器中的样式类
 */
export const katexA2uiClasses = {
  // 块级公式容器：使用 a2ui 水平容器居中
  block: 'a2-dsp-flexhor a2-jc-center a2-my-4',

  // 行内公式：保持默认
  inline: '',

  // 未闭合公式警告样式
  pending: 'a2-bg-warning-10 a2-c-warning-60 a2-px-2 a2-py-1 a2-br-1 a2-bc-warning-30',
};

/**
 * 格式化错误消息
 * @param {Error} error - KaTeX 渲染错误
 * @returns {string} 用户友好的错误消息
 */
export function formatKatexError(error) {
  if (error.message.includes('KaTeX parse error')) {
    return '公式格式错误，请检查 LaTeX 语法';
  }
  return '公式渲染失败';
}

// 默认导出所有配置
export default {
  checkFormulaComplete,
  isPendingFormula,
  extractPendingFormula,
  katexOptions,
  rehypeKatexOptions,
  remarkMathOptions,
  katexA2uiClasses,
  formatKatexError,
};
