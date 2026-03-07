// ========================================
// ForceCanvas.jsx - 交互式受力分析画布组件
//
// [Phase 2 增强] - 自定义力交互重写
// - 命中检测系统（isMouseOnParticle, isMouseOnForceArrow）
// - 角度吸附（15°增量，Shift禁用）
// - 悬停高亮和Tooltip
// - 双击编辑（触发Drawer）
// - 力信息开关显示
// ========================================

import React, { useRef, useEffect, useCallback, useState } from 'react';

// ========================================
// 常量定义
// ========================================

// 比例尺：每牛顿对应的像素数
const PIXELS_PER_NEWTON = 2.0;

// 交互常量
const PARTICLE_RADIUS = 20;        // 质点点击半径（像素）
const ARROW_HEAD_HIT_RADIUS = 20;  // 箭头末端命中半径（像素）
const ARROW_LINE_HIT_RADIUS = 10;  // 箭头线命中半径（像素）
const SNAP_ANGLE_INCREMENT = 15;   // 角度吸附增量（度）
const MIN_FORCE_MAGNITUDE = 1;     // 创建力的最小大小（N）
const SHIFT_CODE = 16;             // Shift 键代码

// 力的颜色配置
const FORCE_COLORS = {
  gravity: '#22c55e',    // 绿色 - 重力 G
  normal: '#8b5cf6',     // 紫色 - 支持力 N
  friction: '#f97316',   // 橙色 - 摩擦力 f
  custom: '#3b82f6',     // 蓝色 - 自定义力 F1, F2...
  temp: '#fbbf24',       // 黄色 - 拖拽中
  net: '#ef4444',        // 红色 - 合力 F_net
};

// 自定义力的颜色序列（10种循环）
const CUSTOM_COLORS = [
  '#3b82f6', '#06b6d4', '#14b8a6', '#84cc16', '#eab308',
  '#f97316', '#ec4899', '#8b5cf6', '#6366f1', '#0ea5e9'
];

// ========================================
// 工具函数
// ========================================

/**
 * 角度吸附函数
 * @param {number} rawAngle - 原始角度 (0-360)
 * @param {boolean} disabled - 是否禁用吸附
 * @returns {number} 吸附后的角度
 */
function snapAngle(rawAngle, disabled = false) {
  if (disabled) return rawAngle;
  return Math.round(rawAngle / SNAP_ANGLE_INCREMENT) * SNAP_ANGLE_INCREMENT;
}

/**
 * 角度归一化到 [0, 360)
 */
function normalizeAngle(angle) {
  let result = angle % 360;
  if (result < 0) result += 360;
  return result;
}

/**
 * 点到线段的距离计算
 * 用于检测鼠标是否点击在箭头线上
 */
function pointToLineSegmentDistance(px, py, x1, y1, x2, y2) {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = x1; yy = y1;
  } else if (param > 1) {
    xx = x2; yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = px - xx;
  const dy = py - yy;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * 计算力的箭头终点坐标
 */
function calculateArrowEnd(originX, originY, magnitude, angle) {
  const angleRad = angle * Math.PI / 180;
  return {
    x: originX + magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad),
    y: originY - magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad)
  };
}

// ========================================
// 模块级 p5.js 加载状态（单例模式）
// ========================================

let p5LibraryLoaded = false;
let p5LoadPromise = null;

// ========================================
// ForceCanvas 组件
// ========================================

function ForceCanvas(props) {
  // ========================================
  // Props 解构
  // ========================================
  const {
    mass = 10,
    mu = 0.3,
    inclineAngle = 0,
    coordinateSystem = 'ground',
    forces = [],
    customForces = [],              // [Phase 2 新增] 独立的自定义力数组
    particlePosition = { x: 0, y: 0 },
    velocity = { x: 0, y: 0 },
    acceleration = { x: 0, y: 0 },
    trajectory = [],
    netForce = null,
    isPlaying = false,
    simulationTime = 0,
    showForceInfo = false,            // [Phase 2 新增] 是否显示力信息
    onForceAdd = null,
    onForceUpdate = null,
    onForceEditStart = null,         // [Phase 2 新增] 双击编辑回调
    onForceEditEnd = null,           // [Phase 2 新增] 编辑完成回调
    width = 800,
    height = 450
  } = props;

  // ========================================
  // [Phase 2 新增] 本地状态
  // ========================================
  const [hoveredForce, setHoveredForce] = useState(null);  // 当前悬停的力
  const [tooltipPos, setTooltipPos] = useState(null);      // Tooltip 位置

  // ========================================
  // Refs 定义
  // ========================================
  const wrapperRef = useRef(null);
  const p5InstanceRef = useRef(null);
  const isMountedRef = useRef(false);
  const cleanupRef = useRef(false);

  // [Phase 2 增强] 交互状态
  const interactionRef = useRef({
    mode: 'idle',              // 'idle', 'creating', 'editing'
    targetForceId: null,       // 正在编辑的力ID
    selectedForceId: null,     // 当前选中的力ID（点击选中，再拖动编辑）
    isDragging: false,
    startPos: null,
    tempForce: null,
    shiftPressed: false        // Shift键状态（按住Shift从质点拖动创建力）
  });

  // 标签存储
  const labelsRef = useRef([]);

  // 将 props 存储到 ref 中
  const propsRef = useRef(props);
  propsRef.current = props;

  // ========================================
  // p5.js 库加载
  // ========================================
  const loadP5Library = useCallback(() => {
    if (typeof window.p5 !== 'undefined') {
      p5LibraryLoaded = true;
      return Promise.resolve();
    }

    if (p5LoadPromise) {
      return p5LoadPromise;
    }

    p5LoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.9.0/p5.min.js';
      script.async = true;

      script.onload = () => {
        if (typeof window.p5 !== 'undefined') {
          p5LibraryLoaded = true;
          resolve();
        } else {
          reject(new Error('p5.js 加载后未找到 window.p5'));
        }
      };

      script.onerror = () => {
        reject(new Error('p5.js script load failed'));
      };

      document.head.appendChild(script);
    });

    return p5LoadPromise;
  }, []);

  // ========================================
  // 初始化 p5.js 实例
  // ========================================
  useEffect(() => {
    if (p5InstanceRef.current) {
      try {
        p5InstanceRef.current.remove();
      } catch (e) {
        // ignore
      }
      p5InstanceRef.current = null;
    }

    isMountedRef.current = true;
    cleanupRef.current = false;

    if (wrapperRef.current) {
      wrapperRef.current.innerHTML = '';
    }

    let cancelled = false;

    loadP5Library()
      .then(() => {
        if (cancelled || cleanupRef.current) return;

        if (!wrapperRef.current) {
          console.warn('[ForceCanvas] Wrapper ref is null, aborting');
          return;
        }

        // ========================================
        // 定义 p5.js Sketch
        // ========================================
        const sketch = (p) => {
          // ========================================
          // Setup
          // ========================================
          p.setup = () => {
            if (cleanupRef.current) return;

            const allCanvases = document.querySelectorAll('canvas');
            allCanvases.forEach(canvas => {
              if (canvas.id && canvas.id.includes('defaultCanvas')) {
                canvas.remove();
              }
            });

            wrapperRef.current.innerHTML = '';

            const canvas = p.createCanvas(width, height);
            canvas.parent(wrapperRef.current);

            p.textAlign(p.CENTER, p.CENTER);
            p.textSize(12);
            p.rectMode(p.CENTER);
            p.noLoop();
          };

          // ========================================
          // Draw
          // ========================================
          p.draw = () => {
            drawScene(p);
          };

          // ========================================
          // [Phase 2 增强] 鼠标事件
          // ========================================
          p.mousePressed = () => {
            if (isPlaying) return false;

            if (p.mouseX < 0 || p.mouseX > width || p.mouseY < 0 || p.mouseY > height) {
              return false;
            }

            handleMousePressed(p);
            return false;
          };

          p.mouseDragged = () => {
            if (isPlaying) return false;

            if (p.mouseX < 0 || p.mouseX > width || p.mouseY < 0 || p.mouseY > height) {
              return false;
            }

            handleMouseDragged(p);
            return false;
          };

          p.mouseReleased = () => {
            handleMouseReleased();
            return false;
          };

          // [Phase 2 新增] 双击事件
          p.doubleClicked = () => {
            // 排除控制面板区域
            const PANEL_WIDTH = 280;
            if (p.mouseX < PANEL_WIDTH) return false;

            handleDoubleClicked(p);
            return false;
          };

          p.windowResized = () => {};
        };

        p5InstanceRef.current = new window.p5(sketch);
      })
      .catch((err) => {
        console.error('[ForceCanvas] Initialization failed:', err);
        isMountedRef.current = false;
      });

    return () => {
      cancelled = true;
      cleanupRef.current = true;

      if (p5InstanceRef.current) {
        try {
          p5InstanceRef.current.remove();
        } catch (e) {
          // ignore
        }
        p5InstanceRef.current = null;
      }

      isMountedRef.current = false;

      if (wrapperRef.current) {
        wrapperRef.current.innerHTML = '';
      }
    };
  }, [width, height, loadP5Library, isPlaying]);

  // ========================================
  // 触发重绘
  // ========================================
  useEffect(() => {
    if (p5InstanceRef.current && isMountedRef.current) {
      p5InstanceRef.current.redraw();
    }
  }, [forces, customForces, netForce, particlePosition, trajectory,
      mass, mu, inclineAngle, coordinateSystem, simulationTime,
      velocity, acceleration, showForceInfo, hoveredForce]);

  // ========================================
  // [Phase 2 新增] Shift 键监听
  // ========================================
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Shift') {
        interactionRef.current.shiftPressed = true;
        console.log('[ForceCanvas] Shift pressed: true');
        if (p5InstanceRef.current) {
          p5InstanceRef.current.redraw();
        }
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'Shift') {
        interactionRef.current.shiftPressed = false;
        console.log('[ForceCanvas] Shift pressed: false');
        if (p5InstanceRef.current) {
          p5InstanceRef.current.redraw();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // ========================================
  // 绘制场景
  // ========================================
  const drawScene = (p) => {
    const currentProps = propsRef.current;

    p.background('#f8fafc');
    labelsRef.current = [];

    p.push();

    const originX = width * 0.45;
    const originY = height * 0.55;

    // 移动到原点
    p.translate(originX, originY);

    // 如果是斜面模式，旋转整个画布
    if (currentProps.coordinateSystem === 'inclined' && currentProps.inclineAngle > 0) {
      p.rotate(-currentProps.inclineAngle * Math.PI / 180);
    }

    // 绘制地面（在旋转后的坐标系中，地面始终是水平的）
    drawGround(p);
    drawAxes(p, currentProps.coordinateSystem === 'inclined');
    drawTrajectoryLine(p, currentProps.trajectory);
    drawParticle(p, currentProps);
    drawAllForceVectors(p, currentProps.forces, currentProps.customForces);
    drawTempForceVector(p);
    drawNetForceVector(p, currentProps.netForce);

    // [修复] 在旋转坐标系中绘制标签，使其跟随箭头旋转
    drawLabelsInRotatedSystem(p, currentProps);

    p.pop();

    // 绘制吸附角度指示器（在拖拽时）
    if (interactionRef.current.isDragging && !interactionRef.current.shiftPressed) {
      drawSnapIndicators(p, originX, originY);
    }

    drawHUD(p, currentProps);
  };

  // ========================================
  // [Phase 2 新增] 绘制吸附角度指示器
  // ========================================
  const drawSnapIndicators = (p, originX, originY) => {
    const SNAP_RADIUS = 150; // 吸附指示器显示半径
    p.noStroke();
    p.fill(200, 200, 200, 100);

    // 每15度画一个小圆点
    for (let angle = 0; angle < 360; angle += SNAP_ANGLE_INCREMENT) {
      const angleRad = angle * Math.PI / 180;
      const x = originX + SNAP_RADIUS * Math.cos(angleRad);
      const y = originY - SNAP_RADIUS * Math.sin(angleRad);
      p.circle(x, y, 3);
    }
  };

  // ========================================
  // 绘制函数
  // ========================================

  const drawGround = (p) => {
    p.stroke(100);
    p.strokeWeight(2);
    // 地面线从负方向延伸到正方向，覆盖更大范围
    p.line(-width * 0.5, 0, width * 0.8, 0);

    p.stroke(200);
    p.strokeWeight(1);
    // 地面纹理也相应扩展
    for (let x = -width * 0.5; x <= width * 0.8; x += 20) {
      p.line(x, 0, x - 10, 10);
    }
  };

  // 移除 drawInclinedPlane 函数，因为现在通过旋转整个坐标系来实现斜面

  const drawAxes = (p, isInclined) => {
    const color = isInclined ? '#3b82f6' : '#6b7280';
    p.stroke(color);
    p.strokeWeight(2);

    p.line(0, 0, 80, 0);
    p.noStroke();
    p.fill(color);
    p.textSize(14);
    p.text('x', 95, 0);

    p.stroke(color);
    p.line(0, 0, 0, -80);
    p.noStroke();
    p.fill(color);
    p.text('y', 0, -95);
  };

  const drawParticle = (p, currentProps) => {
    const pixelScale = 3;
    const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

    // 小球半径（像素）
    const ballRadius = 15;

    p.push();
    // 将小球向上偏移半径，使底部而不是中心在地面上
    p.translate(offsetX, offsetY - ballRadius);

    // 质点圆
    p.fill('#1f2937');
    p.noStroke();
    p.circle(0, 0, ballRadius * 2);
    p.fill(255);
    p.textSize(14);
    p.text('m', 0, 0);

    // [Phase 2 增强] 拖拽创建时的高亮效果
    if (interactionRef.current.mode === 'creating') {
      p.noFill();
      p.stroke('#fbbf24');
      p.strokeWeight(3);
      p.circle(0, 0, ballRadius * 2 + 5);
    }

    // [新增] Shift按下时的提示效果
    if (interactionRef.current.shiftPressed && !interactionRef.current.isDragging) {
      p.noFill();
      p.stroke('#22c55e');
      p.strokeWeight(2);
      p.drawingContext.setLineDash([4, 4]);
      p.circle(0, 0, ballRadius * 2 + 10);
      p.drawingContext.setLineDash([]);
    }

    p.pop();
  };

  // ========================================
  // [Phase 2 增强] 力矢量渲染
  // ========================================
  const drawAllForceVectors = (p, forces, customForces) => {
    // 小球半径（与 drawParticle 保持一致）
    const ballRadius = 15;

    // 小球当前位置偏移
    const currentProps = propsRef.current;
    const pixelScale = 3;
    const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

    for (const force of forces) {
      // 获取自定义力数据（如果有额外信息）
      const customForce = customForces.find(cf => cf.id === force.id);
      // [修复] 按住 Shift 时，不显示悬停效果
      const isHovered = interactionRef.current.shiftPressed ? false : (hoveredForce?.id === force.id);

      // [调试] 输出状态
      if (hoveredForce?.id === force.id) {
        console.log('[ForceCanvas] Drawing force:', force.id, 'shiftPressed:', interactionRef.current.shiftPressed, 'isHovered:', isHovered);
      }

      // 力从小球球心出发（小球位置 + 向上偏移 ballRadius）
      drawForceVector(p, force, customForce, offsetX, offsetY - ballRadius, false, isHovered);
    }
  };

  /**
   * 绘制单个力矢量
   * @param {Object} p - p5 实例
   * @param {Object} force - 力的数据
   * @param {Object|null} customForce - 自定义力完整数据（含分量等）
   * @param {number} originX, originY - 原点坐标
   * @param {boolean} isTemp - 是否为临时力
   * @param {boolean} isHovered - 是否被悬停
   */
  const drawForceVector = (p, force, customForce, originX, originY, isTemp, isHovered) => {
    const angleRad = force.angle * Math.PI / 180;

    const endX = originX + force.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
    const endY = originY - force.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

    // 确定颜色
    let color = FORCE_COLORS.custom;
    if (force.type === 'gravity') color = FORCE_COLORS.gravity;
    else if (force.type === 'normal') color = FORCE_COLORS.normal;
    else if (force.type === 'friction') color = FORCE_COLORS.friction;
    else if (force.colorIndex !== undefined) {
      color = CUSTOM_COLORS[force.colorIndex % CUSTOM_COLORS.length];
    } else if (customForce?.color) {
      color = customForce.color;
    }
    if (isTemp) color = FORCE_COLORS.temp;

    // [新增] 选中状态检测
    const isSelected = interactionRef.current.selectedForceId === force.id;

    // [Phase 2 增强] 悬停效果和选中效果
    const lineWidth = isSelected ? 6 : (isHovered ? 5 : (isTemp ? 4 : 3));
    const arrowHeadSize = isSelected ? 18 : (isHovered ? 16 : 12);

    p.stroke(color);
    p.strokeWeight(lineWidth);

    // [新增] 选中时使用虚线
    if (isSelected) {
      p.drawingContext.setLineDash([8, 4]);
    }

    p.line(originX, originY, endX, endY);

    if (isSelected) {
      p.drawingContext.setLineDash([]);
    }

    // 绘制箭头
    const angle = Math.atan2(endY - originY, endX - originX);
    drawArrowHead(p, endX, endY, angle, color, arrowHeadSize);

    // [新增] 选中时在箭头末端绘制控制点
    if (isSelected) {
      p.fill(color);
      p.noStroke();
      p.circle(endX, endY, 12);
      p.fill(255);
      p.circle(endX, endY, 6);
    }

    // [Phase 2 增强] 根据开关决定标签内容
    const showInfo = propsRef.current.showForceInfo;
    const labelText = showInfo
      ? `${force.name || 'F'}: ${force.magnitude.toFixed(1)}N`
      : force.name || 'F';

    labelsRef.current.push({
      text: labelText,
      magnitude: force.magnitude,
      angle: force.angle,
      type: force.type,
      color: color,
      id: force.id,
      isHovered: isHovered,
      isSelected: isSelected
    });
  };

  const drawArrowHead = (p, x, y, angle, color, size = 12) => {
    p.fill(color);
    p.noStroke();
    p.beginShape();
    p.vertex(x, y);
    p.vertex(x - size * Math.cos(angle - Math.PI / 6),
              y - size * Math.sin(angle - Math.PI / 6));
    p.vertex(x - size * Math.cos(angle + Math.PI / 6),
              y - size * Math.sin(angle + Math.PI / 6));
    p.endShape(p.CLOSE);
  };

  const drawNetForceVector = (p, netForce) => {
    if (!netForce || netForce.magnitude < 0.1) return;

    // 小球半径
    const ballRadius = 15;

    // 小球当前位置偏移
    const currentProps = propsRef.current;
    const pixelScale = 3;
    const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

    const angleRad = netForce.angle * Math.PI / 180;
    const endX = offsetX + netForce.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
    const endY = offsetY - ballRadius - netForce.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

    p.stroke(FORCE_COLORS.net);
    p.strokeWeight(3);
    p.drawingContext.setLineDash([8, 4]);
    // 合力从小球球心出发
    p.line(offsetX, offsetY - ballRadius, endX, endY);
    p.drawingContext.setLineDash([]);

    const angle = Math.atan2(endY - (offsetY - ballRadius), endX - offsetX);
    drawArrowHead(p, endX, endY, angle, FORCE_COLORS.net);

    labelsRef.current.push({
      text: `F_net: ${netForce.magnitude.toFixed(1)}N`,
      magnitude: netForce.magnitude,
      angle: netForce.angle,
      type: 'net',
      color: FORCE_COLORS.net
    });
  };

  const drawTempForceVector = (p) => {
    if (!interactionRef.current.isDragging || !interactionRef.current.tempForce) {
      return;
    }

    // 小球半径
    const ballRadius = 15;

    // 小球当前位置偏移
    const currentProps = propsRef.current;
    const pixelScale = 3;
    const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

    const temp = interactionRef.current.tempForce;
    // 临时力从小球球心出发
    drawForceVector(p, temp, null, offsetX, offsetY - ballRadius, true, false);
  };

  const drawTrajectoryLine = (p, trajectory) => {
    if (!trajectory || trajectory.length < 2) return;

    p.noFill();
    p.strokeWeight(2);

    for (let i = 1; i < trajectory.length; i++) {
      const pt = trajectory[i];
      const prev = trajectory[i - 1];
      const alpha = Math.floor((i / trajectory.length) * 200);
      p.stroke(100, 150, 255, alpha);
      p.line(prev.x * 3, -prev.y * 3, pt.x * 3, -pt.y * 3);
    }
  };

  // ========================================
  // 标签绘制
  // ========================================

  /**
   * 在旋转后的坐标系中绘制标签（跟随箭头旋转）
   * 这个函数在 p.push()/p.pop() 之间调用，坐标系已经旋转
   */
  const drawLabelsInRotatedSystem = (p, props) => {
    if (labelsRef.current.length === 0) return;

    // 在旋转后的坐标系中，直接使用力的角度和大小计算位置
    const labelsWithPositions = labelsRef.current.map((lbl, idx) => {
      const angleRad = lbl.angle * Math.PI / 180;
      const x = lbl.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
      const y = -lbl.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);  // 注意y轴向下为正
      return { ...lbl, originalIndex: idx, x, y };
    });

    // 按角度分组，避免标签重叠
    const sorted = [...labelsWithPositions].sort((a, b) => a.angle - b.angle);
    const groups = [];
    let currentGroup = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      let angleDiff = sorted[i].angle - currentGroup[0].angle;
      if (angleDiff > 180) angleDiff -= 360;
      if (angleDiff < -180) angleDiff += 360;

      if (Math.abs(angleDiff) < 15) {
        currentGroup.push(sorted[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [sorted[i]];
      }
    }
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }

    // 计算每个标签的偏移
    const offsets = {};
    const lineHeight = 16;

    groups.forEach(group => {
      const midIndex = Math.floor(group.length / 2);
      group.forEach((item, groupIdx) => {
        const offset = (groupIdx - midIndex) * lineHeight;
        offsets[item.originalIndex] = {
          x: item.x,
          y: item.y + offset
        };
      });
    });

    // 绘制标签
    for (let i = 0; i < labelsRef.current.length; i++) {
      const label = labelsRef.current[i];
      const pos = offsets[i];

      if (!pos) continue;

      const textWidth = label.text.length * 7 + 8;
      p.fill(255, 255, 255, 200);
      p.noStroke();
      p.rectMode(p.CORNER);
      p.rect(pos.x + 6, pos.y - 7, textWidth, 14, 3);

      p.fill(label.color);
      p.noStroke();
      p.textSize(12);
      p.textAlign(p.LEFT, p.CENTER);
      p.text(label.text, pos.x + 8, pos.y);
    }
  };

  /**
   * 旧版标签绘制函数（保留用于非旋转场景）
   */
  const isLabelColliding = (label1, label2, padding = 5) => {
    const dx = label1.screenX - label2.screenX;
    const dy = label1.screenY - label2.screenY;
    const width1 = label1.text.length * 7 + 16;
    const width2 = label2.text.length * 7 + 16;
    const height = 14;

    return Math.abs(dx) < (width1 + width2) / 2 + padding &&
           Math.abs(dy) < height + padding;
  };

  const calculateLabelPositions = (labels, originX, originY, props) => {
    if (labels.length === 0) return {};

    const labelsWithPositions = labels.map((lbl, idx) => {
      const angleRad = lbl.angle * Math.PI / 180;
      const physicalX = lbl.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
      const physicalY = lbl.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

      let screenX, screenY;

      // 如果是斜面坐标系，需要旋转标签位置
      if (props.coordinateSystem === 'inclined' && props.inclineAngle > 0) {
        const rad = -props.inclineAngle * Math.PI / 180;  // 注意是负角度
        screenX = originX + physicalX * Math.cos(rad) - physicalY * Math.sin(rad);
        screenY = originY - (physicalX * Math.sin(rad) + physicalY * Math.cos(rad));
      } else {
        screenX = originX + physicalX;
        screenY = originY - physicalY;
      }

      return { ...lbl, originalIndex: idx, screenX, screenY };
    });

    const sorted = [...labelsWithPositions].sort((a, b) => a.angle - b.angle);

    const groups = [];
    let currentGroup = [sorted[0]];

    for (let i = 1; i < sorted.length; i++) {
      let angleDiff = sorted[i].angle - currentGroup[0].angle;
      if (angleDiff > 180) angleDiff -= 360;
      if (angleDiff < -180) angleDiff += 360;

      if (Math.abs(angleDiff) < 15) {
        currentGroup.push(sorted[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [sorted[i]];
      }
    }
    if (currentGroup.length > 0) {
      groups.push(currentGroup);
    }

    const offsets = {};
    const lineHeight = 16;

    groups.forEach(group => {
      const midIndex = Math.floor(group.length / 2);
      group.forEach((item, groupIdx) => {
        const offset = (groupIdx - midIndex) * lineHeight;
        offsets[item.originalIndex] = {
          screenX: item.screenX,
          screenY: item.screenY + offset
        };
      });
    });

    return offsets;
  };

  const drawLabels = (p, originX, originY, props) => {
    if (labelsRef.current.length === 0) return;

    const positions = calculateLabelPositions(labelsRef.current, originX, originY, props);

    for (let i = 0; i < labelsRef.current.length; i++) {
      const label = labelsRef.current[i];
      const pos = positions[i];

      if (!pos) continue;

      const textWidth = label.text.length * 7 + 8;
      p.fill(255, 255, 255, 200);
      p.noStroke();
      p.rectMode(p.CORNER);
      p.rect(pos.screenX + 6, pos.screenY - 7, textWidth, 14, 3);

      p.fill(label.color);
      p.noStroke();
      p.textSize(12);
      p.textAlign(p.LEFT, p.CENTER);
      p.text(label.text, pos.screenX + 8, pos.screenY);
    }
  };

  const drawHUD = (p, props) => {
    p.fill(0);
    p.noStroke();
    p.textAlign(p.LEFT, p.TOP);
    p.textSize(12);

    p.text(`质量: ${props.mass} kg`, 15, 15);
    p.text(`摩擦因数 μ: ${props.mu}`, 15, 33);
    p.text(`斜面角度: ${props.inclineAngle}°`, 15, 51);
    p.text(`坐标系: ${props.coordinateSystem === 'inclined' ? '斜面' : '地面'}`, 15, 69);

    if (props.netForce) {
      p.text(`合力: ${props.netForce.magnitude.toFixed(2)} N`, 15, 105);
    }

    // 计时器
    const simulationTime = props.simulationTime || 0;
    p.textAlign(p.RIGHT, p.TOP);
    p.textSize(16);
    p.fill(props.isPlaying ? '#22c55e' : '#6b7280');
    p.text(`⏱ ${simulationTime.toFixed(2)} s`, width - 15, 15);

    const vx = props.velocity?.x || 0;
    const vy = props.velocity?.y || 0;
    const vMag = Math.sqrt(vx * vx + vy * vy);
    p.textSize(12);
    p.fill('#6b7280');
    p.text(`v: ${vMag.toFixed(2)} m/s`, width - 15, 38);

    const px = props.particlePosition?.x || 0;
    const py = props.particlePosition?.y || 0;
    p.text(`pos: (${px.toFixed(1)}, ${py.toFixed(1)}) m`, width - 15, 55);

    // [新增] 操作提示
    p.fill(100);
    p.textAlign(p.LEFT, p.TOP);
    if (interactionRef.current.shiftPressed) {
      p.fill('#22c55e');
      p.text('按住 Shift + 从质点拖动创建力', 15, height - 20);
    } else if (interactionRef.current.selectedForceId) {
      p.fill('#3b82f6');
      p.text('已选中力，拖动箭头末端编辑 | 双击打开编辑面板', 15, height - 20);
    } else {
      p.text('点击力箭头选中 | 按住 Shift 从质点拖动创建力', 15, height - 20);
    }
  };

  // ========================================
  // [Phase 2 新增] 命中检测函数
  // ========================================

  /**
   * 将屏幕坐标转换为画布坐标（考虑旋转）
   *
   * 画布旋转：p.rotate(-inclineAngle) 顺时针旋转
   * 逆变换：需要逆时针旋转 +inclineAngle
   */
  const screenToCanvas = (screenX, screenY, originX, originY, inclineAngle) => {
    // 相对于原点的坐标
    const dx = screenX - originX;
    const dy = screenY - originY;

    // 如果有旋转，需要反向旋转来得到画布坐标
    // 画布顺时针旋转了 -inclineAngle，所以逆变换需要逆时针旋转 +inclineAngle
    if (inclineAngle > 0) {
      const rad = inclineAngle * Math.PI / 180;
      return {
        x: dx * Math.cos(rad) + dy * Math.sin(rad),
        y: -dx * Math.sin(rad) + dy * Math.cos(rad)
      };
    }

    return { x: dx, y: dy };
  };

  /**
   * 检测鼠标是否在质点上
   */
  const isMouseOnParticle = (p, originX, originY) => {
    // 质点可能因为运动而偏移
    const pixelScale = 3;
    const offsetX = (propsRef.current.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(propsRef.current.particlePosition?.y || 0) * pixelScale;

    // 小球半径
    const ballRadius = 15;

    // 将鼠标坐标转换为画布坐标
    const currentProps = propsRef.current;
    const canvasCoord = screenToCanvas(
      p.mouseX, p.mouseY,
      originX, originY,
      currentProps.coordinateSystem === 'inclined' ? currentProps.inclineAngle : 0
    );

    // 小球中心位置（向上偏移了半径）
    const particleX = offsetX;
    const particleY = offsetY - ballRadius;

    const dist = Math.sqrt((canvasCoord.x - particleX) ** 2 + (canvasCoord.y - particleY) ** 2);
    return dist <= PARTICLE_RADIUS;
  };

  /**
   * 检测鼠标是否在力箭头上
   * @param {Object} p - p5实例或包含mouseX/mouseY的对象
   * @param {Object} force - 力对象，angle应该是显示角度（已转换）
   * @param {number} originX - 画布原点X
   * @param {number} originY - 画布原点Y
   */
  const isMouseOnForceArrow = (p, force, originX, originY) => {
    // 小球半径
    const ballRadius = 15;

    // 小球当前位置偏移
    const pixelScale = 3;
    const offsetX = (propsRef.current.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(propsRef.current.particlePosition?.y || 0) * pixelScale;

    // 将鼠标坐标转换为画布坐标（旋转后的坐标系）
    const currentProps = propsRef.current;
    const canvasCoord = screenToCanvas(
      p.mouseX, p.mouseY,
      originX, originY,
      currentProps.coordinateSystem === 'inclined' ? currentProps.inclineAngle : 0
    );

    // 力从小球球心出发（在旋转后的画布坐标系中）
    const forceOriginX = offsetX;
    const forceOriginY = offsetY - ballRadius;

    // [关键修复] force.angle 是显示角度（已经根据坐标系转换过）
    // 在旋转后的画布坐标系中，直接使用显示角度计算箭头位置
    const angleRad = force.angle * Math.PI / 180;
    const endX = forceOriginX + force.magnitude * PIXELS_PER_NEWTON * Math.cos(angleRad);
    const endY = forceOriginY - force.magnitude * PIXELS_PER_NEWTON * Math.sin(angleRad);

    // [调试] 输出命中检测信息
    const distToArrowhead = Math.sqrt((canvasCoord.x - endX) ** 2 + (canvasCoord.y - endY) ** 2);
    const distToLine = pointToLineSegmentDistance(
      canvasCoord.x, canvasCoord.y,
      forceOriginX, forceOriginY,
      endX, endY
    );

    if (distToArrowhead < 50 || distToLine < 20) {
      console.log('[isMouseOnForceArrow]', force.name, {
        mouseScreen: { x: p.mouseX, y: p.mouseY },
        canvasCoord: canvasCoord,
        forceOrigin: { x: forceOriginX, y: forceOriginY },
        arrowEnd: { x: endX, y: endY },
        distToArrowhead: distToArrowhead.toFixed(1),
        distToLine: distToLine.toFixed(1),
        angle: force.angle,
        coordinateSystem: currentProps.coordinateSystem,
        inclineAngle: currentProps.inclineAngle
      });
    }

    // 检测箭头末端
    if (distToArrowhead <= ARROW_HEAD_HIT_RADIUS) return true;

    // 检测箭头线
    return distToLine <= ARROW_LINE_HIT_RADIUS;
  };

  /**
   * 查找鼠标位置命中的力
   */
  const findForceAtPosition = (p, originX, originY) => {
    const currentProps = propsRef.current;

    // 检测所有力（包括系统力和自定义力）
    for (const force of currentProps.forces || []) {
      // 需要使用 displayAngle 进行检测
      const displayAngle = force.angle;  // forces 数组中已经是显示角度

      if (isMouseOnForceArrow(p, { ...force, angle: displayAngle }, originX, originY)) {
        return force;
      }
    }
    return null;
  };

  /**
   * 坐标系角度转换（与store中相同的逻辑）
   */
  const convertAngleForDisplay = (angle, targetSystem, inclineAngle) => {
    if (targetSystem === 'ground') {
      return angle;
    } else {
      return normalizeAngle(angle - inclineAngle);
    }
  };

  /**
   * 将显示角度转换回存储角度（地面坐标系）
   */
  const convertAngleToStorage = (displayAngle, currentSystem, inclineAngle) => {
    if (currentSystem === 'ground') {
      return displayAngle;
    } else {
      return normalizeAngle(displayAngle + inclineAngle);
    }
  };

  // ========================================
  // 事件处理
  // ========================================

  const handleMousePressed = (p) => {
    const currentProps = propsRef.current;
    const originX = width * 0.45;
    const originY = height * 0.55;

    // 排除控制面板区域的点击
    const PANEL_WIDTH = 280;
    if (p.mouseX < PANEL_WIDTH) {
      return false;
    }

    console.log('[ForceCanvas] Mouse pressed, shiftPressed:', interactionRef.current.shiftPressed);

    // [修复] 按住 Shift 时，只检测质点，忽略力箭头
    if (interactionRef.current.shiftPressed) {
      console.log('[ForceCanvas] Shift mode: only detecting particle');
      // Shift 模式：只能从质点创建力
      if (isMouseOnParticle(p, originX, originY)) {
        console.log('[ForceCanvas] Particle clicked, creating force');
        const nextForceIndex = (currentProps.customForces || []).length;
        interactionRef.current = {
          mode: 'creating',
          isDragging: true,
          shiftPressed: true,
          startPos: { x: p.mouseX, y: p.mouseY },
          tempForce: { name: `F${nextForceIndex + 1}`, magnitude: 0, angle: 0 },
          selectedForceId: null
        };
        return;
      }
      // Shift 按下时，点击其他地方不做任何操作
      console.log('[ForceCanvas] Shift mode: clicked elsewhere, ignoring');
      return false;
    }

    // [正常模式] 检测力箭头点击（选中或开始编辑）
    const clickedForce = findForceAtPosition(p, originX, originY);
    if (clickedForce) {
      console.log('[ForceCanvas] Force clicked:', clickedForce.id, 'type:', clickedForce.type);

      // 只有自定义力可以编辑
      if (clickedForce.type === 'custom') {
        // 如果已经选中该力，则开始编辑
        if (interactionRef.current.selectedForceId === clickedForce.id) {
          console.log('[ForceCanvas] Already selected, starting edit');
          interactionRef.current = {
            mode: 'editing',
            targetForceId: clickedForce.id,
            selectedForceId: clickedForce.id,
            isDragging: true,
            shiftPressed: false,
            startPos: { x: p.mouseX, y: p.mouseY },
            originalForce: { ...clickedForce }
          };
        } else {
          // 否则只是选中该力（不开始拖动）
          console.log('[ForceCanvas] Selecting force:', clickedForce.id);
          interactionRef.current.selectedForceId = clickedForce.id;
          if (p5InstanceRef.current) {
            p5InstanceRef.current.redraw();
          }
        }
      }
      return;
    }

    // 点击其他区域 → 取消选中
    if (interactionRef.current.selectedForceId) {
      console.log('[ForceCanvas] Deselecting force');
      interactionRef.current.selectedForceId = null;
      if (p5InstanceRef.current) {
        p5InstanceRef.current.redraw();
      }
    }

    return false;
  };

  const handleMouseDragged = (p) => {
    if (!interactionRef.current.isDragging) return;

    // [关键修复] 排除控制面板区域的拖拽
    const PANEL_WIDTH = 280;
    if (p.mouseX < PANEL_WIDTH) {
      return;
    }

    const currentProps = propsRef.current;
    const originX = width * 0.45;
    const originY = height * 0.55;
    const mode = interactionRef.current.mode;
    const snapDisabled = interactionRef.current.shiftPressed;

    // 小球半径
    const ballRadius = 15;

    // 小球当前位置偏移
    const pixelScale = 3;
    const offsetX = (currentProps.particlePosition?.x || 0) * pixelScale;
    const offsetY = -(currentProps.particlePosition?.y || 0) * pixelScale;

    // 将鼠标坐标转换为画布坐标（考虑旋转）
    const canvasCoord = screenToCanvas(
      p.mouseX, p.mouseY,
      originX, originY,
      currentProps.coordinateSystem === 'inclined' ? currentProps.inclineAngle : 0
    );

    // 力从小球球心出发（在画布坐标系中）
    const forceOriginX = offsetX;
    const forceOriginY = offsetY - ballRadius;

    // 计算力的方向和大小（在画布坐标系中）
    const mouseX = canvasCoord.x - forceOriginX;
    const mouseY = forceOriginY - canvasCoord.y;  // 注意y轴方向

    const magnitude = Math.max(0, Math.sqrt(mouseX * mouseX + mouseY * mouseY) / PIXELS_PER_NEWTON);
    let rawAngle = (Math.atan2(mouseY, mouseX) * 180 / Math.PI + 360) % 360;

    // [Phase 2 新增] 角度吸附
    const angle = snapAngle(rawAngle, snapDisabled);

    if (mode === 'creating') {
      // 创建模式：更新临时力
      interactionRef.current.tempForce.magnitude = magnitude;
      interactionRef.current.tempForce.angle = angle;

      if (currentProps.onForceUpdate) {
        currentProps.onForceUpdate(interactionRef.current.tempForce);
      }
    } else if (mode === 'editing') {
      // [Phase 2 新增] 编辑模式：更新力
      const forceId = interactionRef.current.targetForceId;
      const originalForce = interactionRef.current.originalForce;

      // 将显示角度转换回存储角度（地面坐标系）
      const storageAngle = convertAngleToStorage(
        angle,
        currentProps.coordinateSystem,
        currentProps.inclineAngle
      );

      // 存储编辑中的力数据
      interactionRef.current.editedForce = {
        magnitude: magnitude,
        angle: storageAngle
      };

      // 实时更新store（通过回调）
      if (currentProps.onForceEditEnd) {
        currentProps.onForceEditEnd(forceId, {
          magnitude: magnitude,
          angle: storageAngle
        });
      }
    }

    if (p5InstanceRef.current) {
      p5InstanceRef.current.redraw();
    }
  };

  const handleMouseReleased = () => {
    if (!interactionRef.current.isDragging) return;

    const mode = interactionRef.current.mode;
    const currentProps = propsRef.current;

    if (mode === 'creating') {
      const tempForce = interactionRef.current.tempForce;

      if (tempForce && tempForce.magnitude >= MIN_FORCE_MAGNITUDE && currentProps.onForceAdd) {
        currentProps.onForceAdd({ ...tempForce });
      }
    } else if (mode === 'editing') {
      // [Phase 2 新增] 编辑完成：最终确认store更新
      const forceId = interactionRef.current.targetForceId;
      const edited = interactionRef.current.editedForce;

      if (edited && currentProps.onForceEditEnd) {
        currentProps.onForceEditEnd(forceId, edited);
      }
    }

    // 重置交互状态
    // [修复] 创建模式下清除选中状态，编辑模式下保留选中状态
    const selectedForceId = mode === 'creating' ? null : interactionRef.current.selectedForceId;
    const shiftPressed = interactionRef.current.shiftPressed;

    interactionRef.current = {
      mode: 'idle',
      targetForceId: null,
      selectedForceId: selectedForceId,
      isDragging: false,
      shiftPressed: shiftPressed
    };

    if (p5InstanceRef.current) {
      p5InstanceRef.current.redraw();
    }
  };

  // [Phase 2 新增] 双击处理
  const handleDoubleClicked = (p) => {
    const currentProps = propsRef.current;
    const originX = width * 0.45;
    const originY = height * 0.55;

    const clickedForce = findForceAtPosition(p, originX, originY);
    // 只有自定义力可以双击编辑
    if (clickedForce && clickedForce.type === 'custom' && currentProps.onForceEditStart) {
      currentProps.onForceEditStart(clickedForce.id);
    }
  };

  // ========================================
  // [Phase 2 新增] Tooltip 组件
  // ========================================
  const Tooltip = () => {
    if (!hoveredForce || !tooltipPos) return null;

    const fx = hoveredForce.components?.x ||
      (hoveredForce.magnitude * Math.cos(hoveredForce.angle * Math.PI / 180));
    const fy = hoveredForce.components?.y ||
      (hoveredForce.magnitude * Math.sin(hoveredForce.angle * Math.PI / 180));

    // 边界处理：防止tooltip超出画布
    const tooltipX = Math.min(tooltipPos.x + 15, width - 160);
    const tooltipY = Math.min(tooltipPos.y - 10, height - 100);

    return (
      <div
        className="force-tooltip"
        style={{
          position: 'absolute',
          left: tooltipX,
          top: tooltipY,
          background: 'rgba(31, 41, 55, 0.95)',
          color: '#fff',
          padding: '10px 12px',
          borderRadius: '8px',
          fontSize: '12px',
          lineHeight: '1.5',
          pointerEvents: 'none',
          zIndex: 1000,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          whiteSpace: 'pre-line'
        }}
      >
        <div style={{ fontWeight: 700, color: '#60a5fa', marginBottom: '4px' }}>
          {hoveredForce.name}
        </div>
        <div>大小: {hoveredForce.magnitude.toFixed(1)} N</div>
        <div>角度: {hoveredForce.angle.toFixed(0)}°</div>
        <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
          Fx: {fx.toFixed(2)} N
        </div>
        <div>Fy: {fy.toFixed(2)} N</div>
      </div>
    );
  };

  // ========================================
  // 渲染
  // ========================================
  return (
    <div
      ref={wrapperRef}
      style={{
        width: '100%',
        height: '100%',
        border: '1px solid #e5e7eb',
        borderRadius: '8px',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 0,
        pointerEvents: 'auto'
      }}
      onMouseMove={(e) => {
        // [Phase 2 新增] 处理悬停检测
        const rect = wrapperRef.current?.getBoundingClientRect();
        if (!rect) return;

        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const originX = width * 0.45;
        const originY = height * 0.55;

        // [修复] 按住 Shift 时，不检测力的悬停
        if (interactionRef.current.shiftPressed) {
          console.log('[ForceCanvas] onMouseMove: Shift pressed, clearing hover');
          setHoveredForce(null);
          setTooltipPos(null);
          return;
        }

        // 检测是否悬停在力箭头上
        let foundHovered = null;
        const currentProps = propsRef.current;

        // 检测所有力（包括系统力）
        for (const force of currentProps.forces || []) {
          const displayAngle = force.angle;  // forces 数组中已经是显示角度

          // 创建模拟的 p5 对象用于命中检测
          const mockP5 = { mouseX, mouseY };

          // 使用命中检测函数（已经处理了坐标转换）
          if (isMouseOnForceArrow(mockP5, { ...force, angle: displayAngle }, originX, originY)) {
            foundHovered = force;
            break;
          }
        }

        if (foundHovered !== hoveredForce) {
          console.log('[ForceCanvas] onMouseMove: Setting hovered force:', foundHovered?.id);
          setHoveredForce(foundHovered || null);
          if (foundHovered) {
            setTooltipPos({ x: mouseX, y: mouseY });
          }
        } else if (foundHovered) {
          setTooltipPos({ x: mouseX, y: mouseY });
        } else {
          setTooltipPos(null);
        }
      }}
      onMouseLeave={() => {
        setHoveredForce(null);
        setTooltipPos(null);
      }}
    >
      <Tooltip />
    </div>
  );
}

export default ForceCanvas;
