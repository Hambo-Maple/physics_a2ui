// ========================================
// ForceAnalysisInteractive - 交互式受力分析页面
//
// [Phase 2 增强] - 自定义力交互重写
// - 连接新的 customForces 和相关 actions
// - 添加 Drawer 状态管理
// ========================================

import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Settings } from 'lucide-react';
import ForceCanvas from '@components/visual/ForceCanvas';
import ForceAnalysisControlPanel from '@components/visual/ForceAnalysisControlPanel';
import CustomForceDrawer from '@components/visual/CustomForceDrawer';
import { useForceAnalysisStore } from '@store/useForceAnalysisStore';
import '@styles/visual.css';

function ForceAnalysisInteractive() {
  // ========================================
  // [Phase 2 更新] 从 store 获取新的状态和方法
  // ========================================
  const {
    mass,
    mu,
    inclineAngle,
    coordinateSystem,
    forces,
    customForces,              // [新增] 独立的自定义力数组
    position,
    velocity,
    acceleration,
    trajectory,
    netForce,
    isPlaying,
    simulationTime,
    showForceInfo,             // [新增] 力信息显示开关
    // 新的 actions
    addCustomForce,
    updateCustomForce,
    deleteCustomForce,
    setShowForceInfo,
    setEditingForceId,
    // 兼容旧版
    addForce,
    updateForce,
    initializeForces,
    resetSimulation
  } = useForceAnalysisStore();

  const initializedRef = useRef(false);
  const [showPanel, setShowPanel] = useState(true);

  // ========================================
  // 初始化
  // ========================================
  useEffect(() => {
    if (!initializedRef.current) {
      console.log('[ForceAnalysisInteractive] Initializing...');
      initializedRef.current = true;
      resetSimulation();
      initializeForces();
    }
    return () => {
      console.log('[ForceAnalysisInteractive] Cleanup');
    };
  }, [initializeForces, resetSimulation]);

  // ========================================
  // [Phase 2 更新] 事件处理函数
  // ========================================

  /**
   * 画布拖拽时的临时更新（仅用于视觉反馈）
   */
  const handleForceUpdate = (force) => {
    // 这里可以添加临时状态用于实时预览
    console.log('[ForceAnalysisInteractive] Temp force update:', force);
  };

  /**
   * [Phase 2 更新] 添加自定义力（画布拖拽完成）
   */
  const handleForceAdd = (force) => {
    if (force.magnitude >= MIN_FORCE_MAGNITUDE) {
      console.log('[ForceAnalysisInteractive] Adding custom force:', force);

      // 调用新的 addCustomForce 方法
      const success = addCustomForce({
        name: force.name,
        magnitude: Math.round(force.magnitude * 10) / 10,  // 保留一位小数
        angle: Math.round(force.angle)
      });

      if (!success) {
        alert('已达到最大自定义力数量（30个）');
      }
    }
  };

  /**
   * [Phase 2 新增] 双击力箭头打开编辑面板
   */
  const handleForceEditStart = (forceId) => {
    console.log('[ForceAnalysisInteractive] Edit force:', forceId);
    setEditingForceId(forceId);
  };

  /**
   * [Phase 2 新增] 力编辑完成（画布拖拽编辑）
   */
  const handleForceEditEnd = (forceId, updates) => {
    console.log('[ForceAnalysisInteractive] Force edit end:', forceId, updates);
    updateCustomForce(forceId, updates);
  };

  // ========================================
  // 渲染
  // ========================================
  return (
    <div className="visual-page">
      {/* 页面头部 */}
      <div className="visual-header">
        <Link to="/visual/mechanics" className="back-button">
          <ArrowLeft size={20} />
          返回
        </Link>
        <h1>受力分析 - 交互式</h1>
        <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
          <button
            className="icon-button"
            onClick={() => setShowPanel(!showPanel)}
            title="切换面板"
          >
            <Settings size={20} />
          </button>
        </div>
      </div>

      {/* 页面内容 */}
      <div className="visual-content">
        {/* 控制面板 */}
        {showPanel && (
          <aside className="params-panel">
            <ForceAnalysisControlPanel />
          </aside>
        )}

        {/* 画布区域 */}
        <main className="visual-display" style={{ position: 'relative' }}>
          <ForceCanvas
            key="force-canvas"
            mass={mass}
            mu={mu}
            inclineAngle={inclineAngle}
            coordinateSystem={coordinateSystem}
            forces={forces}
            customForces={customForces}              // [新增] 传递自定义力数组
            particlePosition={position}
            velocity={velocity}
            acceleration={acceleration}
            trajectory={trajectory}
            netForce={netForce}
            isPlaying={isPlaying}
            simulationTime={simulationTime}
            showForceInfo={showForceInfo}            // [新增] 传递力信息开关
            onForceUpdate={handleForceUpdate}
            onForceAdd={handleForceAdd}
            onForceEditStart={handleForceEditStart}  // [新增] 双击编辑回调
            onForceEditEnd={handleForceEditEnd}    // [新增] 编辑完成回调
            width={1400}
            height={800}
          />
        </main>
      </div>

      {/* 使用说明 */}
      <div className="force-analysis-tips">
        <h4>操作提示</h4>
        <ul>
          <li><strong>创建力：</strong>按住 Shift 键，从质点拖动创建新的力矢量</li>
          <li><strong>选中力：</strong>点击力箭头进行选中（选中后显示虚线和控制点）</li>
          <li><strong>编辑力：</strong>选中力后，拖动箭头末端的控制点调整大小和方向（15°吸附）</li>
          <li><strong>精确编辑：</strong>双击力箭头打开编辑面板，进行精确数值调整</li>
          <li><strong>查看信息：</strong>悬停在力箭头上查看详细分量信息</li>
          <li><strong>控制面板：</strong>使用右侧面板调整环境参数和查看实时数据</li>
          <li><strong>运动模拟：</strong>点击"播放"按钮观察物体在合力作用下的运动</li>
        </ul>
      </div>

      {/* [Phase 3 新增] 自定义力编辑抽屉 */}
      <CustomForceDrawer />
    </div>
  );
}

// ========================================
// 常量定义
// ========================================
const MIN_FORCE_MAGNITUDE = 1;  // 创建力的最小大小（N）

export default ForceAnalysisInteractive;
