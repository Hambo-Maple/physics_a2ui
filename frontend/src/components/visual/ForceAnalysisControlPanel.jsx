// ========================================
// ForceAnalysisControlPanel - 环境参数控制面板
//
// [Phase 3 更新] - 自定义力交互重写
// - 添加力信息显示开关
// - 简化的内联编辑器（无展开/折叠）
// - 数量限制处理
// - 集成 CustomForceDrawer
// ========================================

import React, { useState } from 'react';
import { useForceAnalysisStore } from '@store/useForceAnalysisStore';
import CustomForceDrawer from '@components/visual/CustomForceDrawer';
import { PARAMETER_RANGES } from '@utils/PhysicsEngine';

// ========================================
// 常量定义
// ========================================

// 自定义力的颜色序列（与 store 保持一致）
const CUSTOM_COLORS = [
  '#3b82f6', '#06b6d4', '#14b8a6', '#84cc16', '#eab308',
  '#f97316', '#ec4899', '#8b5cf6', '#6366f1', '#0ea5e9'
];

function getForceColor(index) {
  return CUSTOM_COLORS[index % CUSTOM_COLORS.length];
}

// ========================================
// 控制面板组件
// ========================================
function ForceAnalysisControlPanel() {
  // [修复] 使用解构模式订阅 store 状态（与 CustomForceDrawer 和 ForceAnalysisInteractive 保持一致）
  const {
    // 状态
    customForces,
    coordinateSystem,
    inclineAngle,
    maxCustomForces,
    showForceInfo,
    mass,
    mu,
    isPlaying,
    isPaused,
    simulationTime,
    netForce,
    velocity,
    acceleration,
    position,
    normalForce,
    trajectory,
    // Actions
    setMass,
    setMu,
    setInclineAngle,
    addCustomForce,
    updateCustomForce,
    deleteCustomForce,
    setShowForceInfo,
    toggleCoordinateSystem,
    startSimulation,
    resetSimulation,
    clearCustomForces,
    pauseSimulation,
    resumeSimulation
  } = useForceAnalysisStore();

  // [调试] 添加渲染计数器
  const renderCountRef = React.useRef(0);
  renderCountRef.current += 1;
  console.log('[ControlPanel] Component rendered, count:', renderCountRef.current, 'customForces.length:', customForces.length);

  // ========================================
  // 本地状态
  // ========================================
  const [localMass, setLocalMass] = useState(mass);
  const [localMu, setLocalMu] = useState(mu);
  const [localInclineAngle, setLocalInclineAngle] = useState(inclineAngle);
  const [activeTab, setActiveTab] = useState('params');

  // [新增] 编辑状态映射（避免输入框失去焦点）
  const [editingStates, setEditingStates] = useState({});

  // ========================================
  // 同步 store
  // ========================================
  const syncStore = () => {
    setLocalMass(mass);
    setLocalMu(mu);
    setLocalInclineAngle(inclineAngle);
  };

  // 监听 store 变化
  React.useEffect(() => {
    syncStore();
  }, [mass, mu, inclineAngle]);

  // 监听 customForces 变化，同步编辑状态
  // [修复] 只在力的ID列表变化时初始化，避免用户输入时被重置
  const forceIdsRef = React.useRef('');

  React.useEffect(() => {
    const currentIds = customForces.map(f => f.id).join(',');

    console.log('[ControlPanel] useEffect triggered, currentIds:', currentIds, 'prevIds:', forceIdsRef.current);

    // 只有当力的ID列表变化时才重新初始化编辑状态
    if (currentIds !== forceIdsRef.current) {
      console.log('[ControlPanel] ID list changed, reinitializing states');
      forceIdsRef.current = currentIds;

      const newStates = {};
      customForces.forEach((force) => {
        // 根据当前坐标系计算显示角度
        const displayAngle = coordinateSystem === 'inclined'
          ? (force.angle - inclineAngle + 360) % 360
          : force.angle;

        newStates[force.id] = {
          name: force.name,
          magnitude: force.magnitude,
          angle: displayAngle
        };
      });
      console.log('[ControlPanel] New states:', newStates);
      setEditingStates(newStates);
    } else {
      // ID列表没变，但需要同步数值变化（拖动画布时）
      // 只更新数值，不重置整个状态对象（避免打断用户输入）
      setEditingStates(prev => {
        const updated = { ...prev };
        let hasChanges = false;

        customForces.forEach((force) => {
          if (updated[force.id]) {
            const displayAngle = coordinateSystem === 'inclined'
              ? (force.angle - inclineAngle + 360) % 360
              : force.angle;

            // 只有当数值真正变化时才更新（避免输入时的抖动）
            const magDiff = Math.abs(updated[force.id].magnitude - force.magnitude);
            const angleDiff = Math.abs(updated[force.id].angle - displayAngle);

            console.log(`[ControlPanel] Force ${force.id}: magDiff=${magDiff.toFixed(2)}, angleDiff=${angleDiff.toFixed(2)}`);

            if (magDiff > 0.01 || angleDiff > 0.5) {
              console.log(`[ControlPanel] Updating force ${force.id}: mag ${updated[force.id].magnitude} -> ${force.magnitude}, angle ${updated[force.id].angle} -> ${displayAngle}`);
              updated[force.id] = {
                ...updated[force.id],
                magnitude: force.magnitude,
                angle: displayAngle
              };
              hasChanges = true;
            }
          }
        });

        console.log('[ControlPanel] hasChanges:', hasChanges);
        return hasChanges ? updated : prev;
      });
    }
  }, [customForces, coordinateSystem, inclineAngle]);

  // 获取自定义力数组
  // const customForces = customForces || []; // 已经从 store 获取了

  // ========================================
  // 更新函数
  // ========================================
  const updateMass = (newMass) => {
    setLocalMass(newMass);
    setMass(newMass);
  };

  const updateMu = (newMu) => {
    setLocalMu(newMu);
    setMu(newMu);
  };

  const updateIncline = (newIncline) => {
    setLocalInclineAngle(newIncline);
    setInclineAngle(newIncline);
  };

  // ========================================
  // [Phase 3 新增] 自定义力管理
  // ========================================

  /**
   * 添加新力
   */
  const handleAddForce = () => {
    const success = addCustomForce({
      name: `F${customForces.length + 1}`,
      magnitude: 50,
      angle: 0
    });

    if (!success) {
      alert('已达到最大自定义力数量（30个）');
    }
  };

  /**
   * [修复] 更新力（仅在 onBlur 或 Enter 时调用）
   * 注意：调用此函数前应先更新 editingStates
   */
  const handleUpdateForce = (forceId, updates) => {
    updateCustomForce(forceId, updates);
  };

  /**
   * [新增] 输入框 onChange - 只更新本地状态
   */
  const handleInputChange = (forceId, field, value) => {
    setEditingStates(prev => ({
      ...prev,
      [forceId]: {
        ...prev[forceId],
        [field]: value
      }
    }));
  };

  /**
   * [新增] 输入框失去焦点或按 Enter 时保存
   */
  const handleInputCommit = (forceId, field, value) => {
    const currentEditState = editingStates[forceId];
    if (!currentEditState) return;

    const updates = {};

    if (field === 'name') {
      updates.name = value || `F${customForces.findIndex(f => f.id === forceId) + 1}`;
    } else if (field === 'magnitude') {
      const val = parseFloat(value);
      if (!isNaN(val) && val >= 0 && val <= 500) {
        updates.magnitude = val;
        // 同步更新本地状态
        setEditingStates(prev => ({
          ...prev,
          [forceId]: {
            ...prev[forceId],
            magnitude: val
          }
        }));
      }
    } else if (field === 'angle') {
      const val = parseFloat(value);
      if (!isNaN(val) && val >= 0 && val < 360) {
        // 转换显示角度到存储角度
        const storageAngle = coordinateSystem === 'inclined'
          ? (val + inclineAngle) % 360
          : val;
        updates.angle = storageAngle;
        // 同步更新本地状态（保持显示角度）
        setEditingStates(prev => ({
          ...prev,
          [forceId]: {
            ...prev[forceId],
            angle: val
          }
        }));
      }
    }

    if (Object.keys(updates).length > 0) {
      handleUpdateForce(forceId, updates);
    }
  };

  /**
   * 删除力
   */
  const handleDeleteForce = (forceId) => {
    const force = customForces.find(f => f.id === forceId);
    if (force && confirm(`确定要删除力 "${force.name}" 吗？`)) {
      deleteCustomForce(forceId);
      // 从编辑状态中移除
      setEditingStates(prev => {
        const newStates = { ...prev };
        delete newStates[forceId];
        return newStates;
      });
    }
  };

  // ========================================
  // 样式
  // ========================================
  const containerStyle = {
    width: '100%',
    height: '100%',
    background: '#ffffff',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  };

  const headerStyle = {
    display: 'flex',
    borderBottom: '1px solid #e5e7eb',
  };

  const tabStyle = (isActive) => ({
    flex: 1,
    padding: '12px',
    border: 'none',
    background: isActive ? '#3b82f6' : 'transparent',
    color: isActive ? '#ffffff' : '#6b7280',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500',
  });

  const contentStyle = {
    flex: 1,
    overflowY: 'auto',
    padding: '16px',
    pointerEvents: 'auto',  // 确保面板接收事件
    position: 'relative',
    zIndex: 100  // 确保面板在画布之上
  };

  const sectionStyle = {
    marginBottom: '16px',
    padding: '16px',
    background: '#f9fafb',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
  };

  const sectionTitle = {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: '600',
  };

  const buttonGridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(60px, 1fr))',
    gap: '6px',
    marginBottom: '8px',
  };

  const buttonStyle = (isActive) => ({
    padding: '6px 8px',
    background: isActive ? '#3b82f6' : '#e5e7eb',
    color: isActive ? '#ffffff' : '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
  });

  // ========================================
  // 渲染
  // ========================================
  return (
    <div style={containerStyle}>
      {/* Tab */}
      <div style={headerStyle}>
        <button style={tabStyle(activeTab === 'params')} onClick={() => setActiveTab('params')}>
          参数配置
        </button>
        <button style={tabStyle(activeTab === 'data')} onClick={() => setActiveTab('data')}>
          数据监控
        </button>
      </div>

      {/* 内容 */}
      <div
        style={contentStyle}
        onMouseDown={(e) => {
          // 阻止所有鼠标事件冒泡到画布
          e.stopPropagation();
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {activeTab === 'params' ? (
          <>
            {/* 质量 */}
            <div style={sectionStyle}>
              <h4 style={sectionTitle}>质量: {mass} kg</h4>
              <input
                type="range"
                min={PARAMETER_RANGES.mass.min}
                max={PARAMETER_RANGES.mass.max}
                step={PARAMETER_RANGES.mass.step}
                value={mass}
                onChange={(e) => updateMass(parseFloat(e.target.value))}
                style={{ width: '100%', marginBottom: '8px' }}
              />
              <div style={buttonGridStyle}>
                {[1, 5, 10, 20, 50, 100].map(v => (
                  <button
                    key={v}
                    style={buttonStyle(mass === v)}
                    onClick={() => updateMass(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* 摩擦因数 */}
            <div style={sectionStyle}>
              <h4 style={sectionTitle}>摩擦因数 μ: {mu.toFixed(2)}</h4>
              <input
                type="range"
                min={PARAMETER_RANGES.mu.min}
                max={PARAMETER_RANGES.mu.max}
                step={PARAMETER_RANGES.mu.step}
                value={mu}
                onChange={(e) => updateMu(parseFloat(e.target.value))}
                style={{ width: '100%', marginBottom: '8px' }}
              />
              <div style={buttonGridStyle}>
                {[0, 0.1, 0.2, 0.3, 0.5, 0.7, 1.0].map(v => (
                  <button
                    key={v}
                    style={buttonStyle(Math.abs(mu - v) < 0.01)}
                    onClick={() => updateMu(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            {/* 斜面角度 */}
            <div style={sectionStyle}>
              <h4 style={sectionTitle}>斜面角度: {inclineAngle}°</h4>
              <input
                type="range"
                min={PARAMETER_RANGES.inclineAngle.min}
                max={PARAMETER_RANGES.inclineAngle.max}
                step={PARAMETER_RANGES.inclineAngle.step}
                value={inclineAngle}
                onChange={(e) => updateIncline(parseFloat(e.target.value))}
                style={{ width: '100%', marginBottom: '8px' }}
              />
              <div style={buttonGridStyle}>
                {[0, 5, 10, 15, 20, 30, 45].map(v => (
                  <button
                    key={v}
                    style={buttonStyle(inclineAngle === v)}
                    onClick={() => updateIncline(v)}
                  >
                    {v}°
                  </button>
                ))}
              </div>
            </div>

            {/* 坐标系 */}
            <div style={sectionStyle}>
              <h4 style={sectionTitle}>坐标系</h4>
              <button
                style={{
                  ...buttonStyle(coordinateSystem === 'ground'),
                  width: '100%',
                  padding: '10px'
                }}
                onClick={toggleCoordinateSystem}
              >
                {coordinateSystem === 'ground' ? '地面坐标系' : '斜面坐标系'}
              </button>
            </div>

            {/* [Phase 3 新增] 力信息显示开关 */}
            <div style={sectionStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '600' }}>画布力信息</h4>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={showForceInfo}
                    onChange={(e) => setShowForceInfo(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  显示大小
                </label>
              </div>
              <div style={{ fontSize: '12px', color: '#6b7280' }}>
                开启后画布上的力箭头将显示大小信息
              </div>
            </div>

            {/* [Phase 3 重写] 自定义力管理 */}
            <div style={sectionStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '600' }}>
                  自定义力 ({customForces.length}/{maxCustomForces})
                </h4>
                <button
                  onClick={handleAddForce}
                  disabled={customForces.length >= maxCustomForces}
                  style={{
                    padding: '6px 12px',
                    background: customForces.length >= maxCustomForces ? '#d1d5db' : '#22c55e',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: customForces.length >= maxCustomForces ? 'not-allowed' : 'pointer',
                    fontSize: '13px',
                    fontWeight: '500'
                  }}
                  title={customForces.length >= maxCustomForces ? '已达到最大数量' : '添加新力'}
                >
                  + 添加力
                </button>
              </div>

              {/* 提示 */}
              {customForces.length === 0 && (
                <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: '13px', padding: '16px' }}>
                  点击"添加力"按钮，或在画布上点击质点并拖拽创建力
                </div>
              )}

              {/* 力列表 */}
              {customForces.map((force) => {
                const color = getForceColor(force.colorIndex);
                // [修复] 使用本地编辑状态，避免输入框失去焦点
                const editState = editingStates[force.id] || {
                  name: force.name,
                  magnitude: force.magnitude,
                  angle: coordinateSystem === 'inclined'
                    ? (force.angle - inclineAngle + 360) % 360
                    : force.angle
                };

                return (
                  <div
                    key={force.id}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      padding: '12px',
                      background: '#ffffff',
                      border: `2px solid ${color}`,
                      borderRadius: '8px',
                      marginBottom: '10px'
                    }}
                  >
                    {/* 名称输入 */}
                    <div style={{ marginBottom: '10px' }} onClick={(e) => e.stopPropagation()}>
                      <input
                        type="text"
                        value={editState.name}
                        onChange={(e) => handleInputChange(force.id, 'name', e.target.value)}
                        onFocus={(e) => e.stopPropagation()}
                        onBlur={(e) => {
                          e.stopPropagation();
                          handleInputCommit(force.id, 'name', e.target.value);
                        }}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === 'Enter') {
                            e.target.blur();
                          }
                        }}
                        style={{
                          width: '100%',
                          padding: '6px 8px',
                          fontSize: '14px',
                          fontWeight: '600',
                          border: '1px solid #d1d5db',
                          borderRadius: '4px',
                          color: color,
                          boxSizing: 'border-box'
                        }}
                      />
                    </div>

                    {/* 大小和角度输入 */}
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '10px' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '11px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                          大小 (N)
                        </label>
                        <input
                          type="number"
                          value={Math.round(editState.magnitude)}
                          onChange={(e) => handleInputChange(force.id, 'magnitude', e.target.value)}
                          onFocus={(e) => e.stopPropagation()}
                          onBlur={(e) => {
                            e.stopPropagation();
                            handleInputCommit(force.id, 'magnitude', e.target.value);
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') {
                              e.target.blur();
                            }
                          }}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            fontSize: '14px',
                            border: '1px solid #d1d5db',
                            borderRadius: '4px',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '11px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>
                          角度 (°)
                        </label>
                        <input
                          type="number"
                          value={Math.round(editState.angle)}
                          onChange={(e) => handleInputChange(force.id, 'angle', e.target.value)}
                          onFocus={(e) => e.stopPropagation()}
                          onBlur={(e) => {
                            e.stopPropagation();
                            handleInputCommit(force.id, 'angle', e.target.value);
                          }}
                          onKeyDown={(e) => {
                            e.stopPropagation();
                            if (e.key === 'Enter') {
                              e.target.blur();
                            }
                          }}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            fontSize: '14px',
                            border: '1px solid #d1d5db',
                            borderRadius: '4px',
                            boxSizing: 'border-box'
                          }}
                        />
                      </div>
                    </div>

                    {/* 删除按钮 */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteForce(force.id);
                      }}
                      style={{
                        width: '100%',
                        padding: '8px',
                        background: '#fee2e2',
                        color: '#dc2626',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '13px',
                        fontWeight: '500'
                      }}
                    >
                      删除此力
                    </button>
                  </div>
                );
              })}
            </div>

            {/* 模拟控制 */}
            <div style={sectionStyle}>
              <h4 style={sectionTitle}>模拟控制</h4>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  style={{
                    ...buttonStyle(true),
                    background: isPlaying && !isPaused ? '#ef4444' : '#22c55e',
                    width: 'auto',
                    padding: '10px 16px'
                  }}
                  onClick={() => {
                    if (!isPlaying) startSimulation();
                    else if (isPaused) resumeSimulation();
                    else pauseSimulation();
                  }}
                >
                  {isPlaying && !isPaused ? '⏸ 暂停' : isPaused ? '▶ 继续' : '▶ 播放'}
                </button>
                <button
                  style={{ ...buttonStyle(true), background: '#6b7280', width: 'auto', padding: '10px 16px' }}
                  onClick={() => resetSimulation()}
                  disabled={!isPlaying && trajectory.length === 0}
                >
                  ↺ 重置
                </button>
              </div>
            </div>
          </>
        ) : (
          // 数据监控
          <>
            {/* 计时器卡片 */}
            <div style={{
              ...sectionStyle,
              background: isPlaying ? '#f0fdf4' : '#f9fafb',
              borderColor: isPlaying ? '#22c55e' : '#e5e7eb',
            }}>
              <div style={{ textAlign: 'center', padding: '8px' }}>
                <div style={{ fontSize: '12px', color: '#6b7280', marginBottom: '4px' }}>模拟时间</div>
                <div style={{
                  fontSize: '32px',
                  fontWeight: '700',
                  color: isPlaying ? '#22c55e' : '#1f2937',
                  fontFamily: 'monospace',
                }}>
                  {simulationTime.toFixed(2)} s
                </div>
                <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                  {isPlaying ? '模拟进行中...' : simulationTime > 0 ? '已暂停' : '等待开始'}
                </div>
              </div>
            </div>

            <div style={sectionStyle}>
              <h4 style={sectionTitle}>实时数值</h4>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '8px',
              }}>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>合力 F_net</div>
                  <div style={{ fontSize: '16px', fontWeight: '600' }}>
                    {netForce ? netForce.magnitude.toFixed(2) : '0.00'} N
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>ΣFx</div>
                  <div style={{ fontSize: '16px', fontWeight: '600' }}>
                    {netForce ? netForce.fx.toFixed(2) : '0.00'} N
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>ΣFy</div>
                  <div style={{ fontSize: '16px', fontWeight: '600' }}>
                    {netForce ? netForce.fy.toFixed(2) : '0.00'} N
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>加速度</div>
                  <div style={{ fontSize: '16px', fontWeight: '600' }}>
                    {acceleration ? Math.sqrt(acceleration.x ** 2 + acceleration.y ** 2).toFixed(2) : '0.00'} m/s²
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>速度</div>
                  <div style={{ fontSize: '16px', fontWeight: '600' }}>
                    {Math.sqrt(velocity.x ** 2 + velocity.y ** 2).toFixed(2)} m/s
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>正压力 N</div>
                  <div style={{ fontSize: '16px', fontWeight: '600' }}>
                    {normalForce.toFixed(2)} N
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>位置</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    ({position?.x.toFixed(1) || 0}, {position?.y.toFixed(1) || 0}) m
                  </div>
                </div>
              </div>
            </div>

            {/* 运动状态详情 */}
            <div style={sectionStyle}>
              <h4 style={sectionTitle}>运动状态</h4>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '8px',
              }}>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>vx</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    {velocity?.x.toFixed(2) || 0} m/s
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>vy</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    {velocity?.y.toFixed(2) || 0} m/s
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>|v|</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    {Math.sqrt((velocity?.x || 0) ** 2 + (velocity?.y || 0) ** 2).toFixed(2)} m/s
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>ax</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    {acceleration?.x.toFixed(2) || 0} m/s²
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>ay</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    {acceleration?.y.toFixed(2) || 0} m/s²
                  </div>
                </div>
                <div style={{ padding: '10px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>|a|</div>
                  <div style={{ fontSize: '14px', fontWeight: '600' }}>
                    {Math.sqrt((acceleration?.x || 0) ** 2 + (acceleration?.y || 0) ** 2).toFixed(2)} m/s²
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* [Phase 3 新增] 编辑抽屉 */}
      <CustomForceDrawer />
    </div>
  );
}

export default ForceAnalysisControlPanel;
