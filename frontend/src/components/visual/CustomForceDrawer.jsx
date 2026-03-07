// ========================================
// CustomForceDrawer.jsx - 自定义力编辑抽屉
//
// [Phase 3 重写] - 简洁版，使用原生 HTML/CSS
// - 支持编辑模式
// - 实时分量计算
// - 坐标系感知
// ========================================

import React, { useEffect, useState } from 'react';
import { useForceAnalysisStore } from '@store/useForceAnalysisStore';

function CustomForceDrawer() {
  // ========================================
  // Store 状态
  // ========================================
  const {
    editingForceId,           // 当前编辑的力ID
    customForces,             // 所有自定义力
    coordinateSystem,         // 当前坐标系
    inclineAngle,             // 斜面角度
    updateCustomForce,        // 更新力
    deleteCustomForce,        // 删除力
    setEditingForceId         // 关闭抽屉
  } = useForceAnalysisStore();

  // ========================================
  // 本地状态
  // ========================================
  const [name, setName] = useState('');
  const [magnitude, setMagnitude] = useState(50);
  const [angle, setAngle] = useState(0);

  // 当前编辑的力
  const currentForce = editingForceId
    ? customForces.find(f => f.id === editingForceId)
    : null;

  // 是否为编辑模式
  const isEditMode = editingForceId !== null;

  // ========================================
  // 同步力数据到表单
  // ========================================
  useEffect(() => {
    if (currentForce) {
      setName(currentForce.name || '');
      setMagnitude(currentForce.magnitude || 50);

      // 根据当前坐标系显示角度
      const displayAngle = convertAngleForDisplay(
        currentForce.angle,
        coordinateSystem,
        inclineAngle
      );
      setAngle(displayAngle);
    } else {
      // 创建模式：默认值
      setName(`F${customForces.length + 1}`);
      setMagnitude(50);
      setAngle(0);
    }
  }, [editingForceId, coordinateSystem, inclineAngle]);

  // ========================================
  // 工具函数
  // ========================================

  function convertAngleForDisplay(angle, targetSystem, inclineAngle) {
    if (targetSystem === 'ground') {
      return angle;
    } else {
      let result = angle - inclineAngle;
      if (result < 0) result += 360;
      if (result >= 360) result -= 360;
      return result;
    }
  }

  function convertAngleToStorage(displayAngle, currentSystem, inclineAngle) {
    if (currentSystem === 'ground') {
      return displayAngle;
    } else {
      let result = displayAngle + inclineAngle;
      if (result >= 360) result -= 360;
      return result;
    }
  }

  function calculateComponents(mag, ang) {
    const angleRad = ang * Math.PI / 180;
    return {
      x: mag * Math.cos(angleRad),
      y: mag * Math.sin(angleRad)
    };
  }

  // ========================================
  // 事件处理
  // ========================================

  const handleSave = () => {
    if (magnitude <= 0) {
      alert('力的大小必须大于 0');
      return;
    }

    if (angle < 0 || angle >= 360) {
      alert('角度必须在 0-360° 之间');
      return;
    }

    const storageAngle = convertAngleToStorage(angle, coordinateSystem, inclineAngle);

    if (isEditMode && currentForce) {
      updateCustomForce(currentForce.id, {
        name: name || currentForce.name,
        magnitude: magnitude,
        angle: storageAngle
      });
    }

    setEditingForceId(null);
  };

  const handleCancel = () => {
    setEditingForceId(null);
  };

  const handleDelete = () => {
    if (!currentForce) return;

    if (confirm(`确定要删除力 "${currentForce.name}" 吗？`)) {
      deleteCustomForce(currentForce.id);
      setEditingForceId(null);
    }
  };

  // ========================================
  // 计算实时显示数据
  // ========================================
  const components = calculateComponents(magnitude, angle);
  const coordinateLabel = coordinateSystem === 'ground' ? '地面坐标系' : '斜面坐标系';

  // ========================================
  // 渲染
  // ========================================
  if (!isEditMode) {
    return null;
  }

  return (
    <div
      className="custom-force-drawer-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'stretch'
      }}
      onClick={handleCancel}
    >
      <div
        className="custom-force-drawer"
        style={{
          width: '400px',
          maxWidth: '90%',
          background: '#ffffff',
          boxShadow: '-4px 0 20px rgba(0, 0, 0, 0.15)',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideIn 0.25s ease-out'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '600' }}>
            编辑自定义力
          </h2>
          <button
            onClick={handleCancel}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6b7280',
              padding: '0',
              lineHeight: 1
            }}
          >
            ×
          </button>
        </div>

        {/* 内容 */}
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '20px'
        }}>
          {/* 坐标系提示 */}
          <div style={{
            padding: '10px 12px',
            background: '#f0f9ff',
            border: '1px solid #bae6fd',
            borderRadius: '6px',
            marginBottom: '20px',
            fontSize: '13px',
            color: '#0369a1'
          }}>
            当前使用 <strong>{coordinateLabel}</strong>
            {coordinateSystem === 'inclined' && ` (斜面角度: ${inclineAngle}°)`}
          </div>

          {/* 力名称 */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              marginBottom: '8px',
              color: '#374151'
            }}>
              力名称
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如: F₁"
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* 大小 */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '8px'
            }}>
              <label style={{
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151'
              }}>
                大小
              </label>
              <span style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#3b82f6'
              }}>
                {magnitude.toFixed(1)} N
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="200"
              step="0.1"
              value={magnitude}
              onChange={(e) => setMagnitude(parseFloat(e.target.value))}
              style={{
                width: '100%',
                marginBottom: '8px'
              }}
            />
            <input
              type="number"
              min="0"
              max="200"
              step="0.1"
              value={magnitude}
              onChange={(e) => setMagnitude(parseFloat(e.target.value) || 0)}
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* 角度 */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: '8px'
            }}>
              <label style={{
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151'
              }}>
                角度
              </label>
              <span style={{
                fontSize: '14px',
                fontWeight: '600',
                color: '#3b82f6'
              }}>
                {angle.toFixed(0)}°
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="360"
              step="1"
              value={angle}
              onChange={(e) => setAngle(parseFloat(e.target.value) || 0)}
              style={{
                width: '100%',
                marginBottom: '8px'
              }}
            />
            <input
              type="number"
              min="0"
              max="360"
              step="1"
              value={angle}
              onChange={(e) => setAngle(parseFloat(e.target.value) || 0)}
              style={{
                width: '100%',
                padding: '10px 12px',
                fontSize: '14px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                boxSizing: 'border-box'
              }}
            />
          </div>

          {/* 分量显示 */}
          <div style={{
            padding: '14px',
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            marginBottom: '20px'
          }}>
            <div style={{
              fontSize: '13px',
              color: '#6b7280',
              marginBottom: '8px'
            }}>
              分量计算
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '14px'
            }}>
              <span style={{ color: '#6b7280' }}>Fx:</span>
              <span style={{
                fontFamily: 'monospace',
                fontWeight: '600'
              }}>
                {components.x.toFixed(2)} N
              </span>
            </div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '14px',
              marginTop: '4px'
            }}>
              <span style={{ color: '#6b7280' }}>Fy:</span>
              <span style={{
                fontFamily: 'monospace',
                fontWeight: '600'
              }}>
                {components.y.toFixed(2)} N
              </span>
            </div>
          </div>

          {/* 物理公式提示 */}
          <div style={{
            padding: '12px',
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '6px',
            fontSize: '12px',
            color: '#92400e',
            lineHeight: '1.5'
          }}>
            <div style={{ fontWeight: '600', marginBottom: '4px' }}>计算公式：</div>
            <div>Fx = F × cos(θ)</div>
            <div>Fy = F × sin(θ)</div>
          </div>
        </div>

        {/* 底部按钮 */}
        <div style={{
          padding: '16px 20px',
          borderTop: '1px solid #e5e7eb',
          display: 'flex',
          gap: '12px'
        }}>
          <button
            onClick={handleCancel}
            style={{
              flex: 1,
              padding: '10px',
              background: '#f3f4f6',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            取消
          </button>
          <button
            onClick={handleSave}
            style={{
              flex: 1,
              padding: '10px',
              background: '#3b82f6',
              color: '#ffffff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            确认
          </button>
          <button
            onClick={handleDelete}
            style={{
              padding: '10px 16px',
              background: '#fee2e2',
              color: '#dc2626',
              border: '1px solid #fecaca',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            删除
          </button>
        </div>
      </div>

      {/* 动画样式 */}
      <style>{`
        @keyframes slideIn {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
}

export default CustomForceDrawer;
