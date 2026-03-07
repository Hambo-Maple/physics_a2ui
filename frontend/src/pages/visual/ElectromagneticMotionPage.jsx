// ========================================
// ElectromagneticMotionPage.jsx
// Full page component for electromagnetic particle motion visualization
// Integrates controls, p5.js canvas, and ECharts
// ========================================

import React, { useState } from 'react';
import { Play, Pause, RotateCcw, Download } from 'lucide-react';
import useElectromagnetismStore from '@store/useElectromagnetismStore';
import ElectromagneticMotion from '@components/visual/ElectromagneticMotion';
import { ElectromagneticCharts } from '@components/visual/ElectromagneticCharts';
import { visualAPI } from '@api';
import { PARTICLE_PRESETS } from '@utils/physicsCalculations';

function ElectromagneticMotionPage() {
  const {
    fieldConfig,
    particleConfig,
    simStatus,
    derived,
    loading,
    error,
    updateFieldConfig,
    updateParticleConfig,
    setSimulationPlaying,
    setCurrentStep,
    setTrajectoryData,
    resetSimulation,
    loadPreset,
    setLoading,
    setError,
    clearError,
  } = useElectromagnetismStore();

  const [showCharts, setShowCharts] = useState(true);

  // ========================================
  // Fetch Trajectory from Backend
  // ========================================
  const fetchTrajectory = async () => {
    clearError();
    setLoading(true);

    try {
      const params = {
        field_type: fieldConfig.type,
        E_vector: fieldConfig.E,
        B_vector: fieldConfig.B,
        particle_q: particleConfig.q,
        particle_m: particleConfig.m,
        v0_vector: particleConfig.v0,
        pos0_vector: particleConfig.pos0,
        dt: simStatus.dt,
        max_steps: simStatus.maxSteps,
        canvas_width: 800,
        canvas_height: 600,
      };

      console.log('[ElectromagneticMotion] Fetching trajectory with params:', params);

      const data = await visualAPI.getElectromagneticPath(params);

      console.log('[ElectromagneticMotion] Received trajectory data:', data);

      setTrajectoryData(data);
      setCurrentStep(0);

      // Show warnings if any
      if (data.warnings && data.warnings.length > 0) {
        console.warn('[ElectromagneticMotion] Warnings:', data.warnings);
        alert('警告:\n' + data.warnings.join('\n'));
      }
    } catch (err) {
      console.error('[ElectromagneticMotion] Failed to fetch trajectory:', err);
      setError(err.detail || err.message || '无法获取轨迹数据');
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // Playback Controls
  // ========================================
  const handlePlayPause = () => {
    if (!simStatus.trajectoryData) {
      fetchTrajectory();
      return;
    }
    setSimulationPlaying(!simStatus.playing);
  };

  const handleReset = () => {
    resetSimulation();
  };

  const handleExport = () => {
    if (!simStatus.trajectoryData) return;

    const dataStr = JSON.stringify(simStatus.trajectoryData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `electromagnetic-trajectory-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ========================================
  // Render
  // ========================================
  return (
    <div className="electromagnetic-motion-page" style={{ padding: '20px' }}>
      <h1>电磁场带电粒子运动</h1>

      {error && (
        <div style={{ padding: '10px', background: '#fee', border: '1px solid #fcc', borderRadius: '4px', marginBottom: '20px' }}>
          错误: {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: '20px' }}>
        {/* Left Panel: Controls */}
        <div className="control-panel" style={{ background: '#f9fafb', padding: '20px', borderRadius: '8px' }}>
          <h3>参数设置</h3>

          {/* Preset Scenarios */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>预设场景</label>
            <select
              onChange={(e) => loadPreset(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}
            >
              <option value="">选择预设...</option>
              <option value="velocity-selector">速度选择器</option>
              <option value="cyclotron">回旋加速器</option>
              <option value="magnetic-deflection">磁偏转</option>
              <option value="electron-circular">电子圆周运动</option>
            </select>
          </div>

          {/* Particle Presets */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>粒子类型</label>
            <select
              onChange={(e) => {
                const preset = PARTICLE_PRESETS[e.target.value];
                if (preset) {
                  updateParticleConfig({ q: preset.q, m: preset.m });
                }
              }}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}
            >
              <option value="">选择粒子...</option>
              <option value="proton">质子 (p⁺)</option>
              <option value="electron">电子 (e⁻)</option>
              <option value="alpha">α粒子</option>
              <option value="deuteron">氘核 (d⁺)</option>
            </select>
          </div>

          {/* Field Type */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>场类型</label>
            <select
              value={fieldConfig.type}
              onChange={(e) => updateFieldConfig({ type: e.target.value })}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}
            >
              <option value="uniform-electric">匀强电场</option>
              <option value="uniform-magnetic">匀强磁场</option>
              <option value="combined">复合场</option>
              <option value="point-charge">点电荷</option>
            </select>
          </div>

          {/* Magnetic Field */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>磁场 Bz (T)</label>
            <input
              type="number"
              step="0.01"
              value={fieldConfig.B[2]}
              onChange={(e) => updateFieldConfig({ B: [0, 0, parseFloat(e.target.value) || 0] })}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}
            />
          </div>

          {/* Electric Field */}
          {(fieldConfig.type === 'uniform-electric' || fieldConfig.type === 'combined') && (
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>电场 Ey (N/C)</label>
              <input
                type="number"
                step="10"
                value={fieldConfig.E[1]}
                onChange={(e) => updateFieldConfig({ E: [0, parseFloat(e.target.value) || 0, 0] })}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}
              />
            </div>
          )}

          {/* Initial Velocity */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>初速度 vx (m/s)</label>
            <input
              type="number"
              step="1e5"
              value={particleConfig.v0[0]}
              onChange={(e) => updateParticleConfig({ v0: [parseFloat(e.target.value) || 0, 0, 0] })}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}
            />
          </div>

          {/* Derived Values */}
          {derived.gyroradius > 0 && (
            <div style={{ marginTop: '20px', padding: '10px', background: '#fffbeb', borderRadius: '4px', fontSize: '12px' }}>
              <div><strong>理论值:</strong></div>
              <div>回旋半径: {derived.gyroradius.toExponential(2)} m</div>
              <div>周期: {derived.period.toExponential(2)} s</div>
              <div>角频率: {derived.angularFrequency.toExponential(2)} rad/s</div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={fetchTrajectory}
              disabled={loading}
              style={{
                padding: '10px',
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '500',
              }}
            >
              {loading ? '计算中...' : '计算轨迹'}
            </button>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handlePlayPause}
                disabled={!simStatus.trajectoryData}
                style={{
                  flex: 1,
                  padding: '10px',
                  background: simStatus.playing ? '#ef4444' : '#22c55e',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: simStatus.trajectoryData ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                }}
              >
                {simStatus.playing ? <><Pause size={16} /> 暂停</> : <><Play size={16} /> 播放</>}
              </button>

              <button
                onClick={handleReset}
                disabled={!simStatus.trajectoryData}
                style={{
                  padding: '10px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: simStatus.trajectoryData ? 'pointer' : 'not-allowed',
                }}
              >
                <RotateCcw size={16} />
              </button>

              <button
                onClick={handleExport}
                disabled={!simStatus.trajectoryData}
                style={{
                  padding: '10px',
                  background: '#6b7280',
                  color: 'white',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: simStatus.trajectoryData ? 'pointer' : 'not-allowed',
                }}
              >
                <Download size={16} />
              </button>
            </div>
          </div>

          {/* Toggle Charts */}
          <div style={{ marginTop: '20px' }}>
            <label>
              <input
                type="checkbox"
                checked={showCharts}
                onChange={(e) => setShowCharts(e.target.checked)}
              />
              {' '}显示图表
            </label>
          </div>
        </div>

        {/* Right Panel: Visualization */}
        <div className="visualization-panel">
          <ElectromagneticMotion width={800} height={600} />

          {showCharts && simStatus.trajectoryData && (
            <div style={{ marginTop: '20px' }}>
              <ElectromagneticCharts
                trajectoryData={simStatus.trajectoryData}
                currentStep={simStatus.currentStep}
                mass={particleConfig.m}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ElectromagneticMotionPage;
