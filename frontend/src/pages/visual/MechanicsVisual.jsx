// ========================================
// 力学可视化页面组件
// 功能：独立访问，无需对话上下文，支持多种力学场景
// ========================================

import { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Pause, RotateCcw, Download, Settings, ZoomIn } from 'lucide-react';
import { Link } from 'react-router-dom';
import { visualAPI } from '@api';
import { useVisualStore } from '@store';
import ProjectileChart from '@components/visual/ProjectileChart';
import ForceAnalysisChart from '@components/visual/ForceAnalysisChart';
import NewtonLawsDemo from '@components/visual/NewtonLawsDemo';
import '@styles/visual.css';

// 场景配置
const SCENARIOS = {
  projectile: {
    id: 'projectile',
    name: '平抛运动',
    component: ProjectileChart,
    defaultParams: { v0: 10, angle: 45, height: 0, g: 9.8 },
    paramSchema: [
      { key: 'v0', label: '初速度', unit: 'm/s', min: 1, max: 50, step: 1 },
      { key: 'angle', label: '发射角度', unit: '°', min: 0, max: 90, step: 1 },
      { key: 'height', label: '初始高度', unit: 'm', min: 0, max: 100, step: 1 },
      { key: 'g', label: '重力加速度', unit: 'm/s²', min: 1, max: 20, step: 0.1 },
    ],
  },
  'force-analysis': {
    id: 'force-analysis',
    name: '受力分析',
    component: ForceAnalysisChart,
    defaultParams: { mass: 1, forces: [{ magnitude: 10, angle: 0 }] },
  },
  newton: {
    id: 'newton',
    name: '牛顿定律',
    component: NewtonLawsDemo,
    defaultParams: { lawType: 'second' },
  },
};

function MechanicsVisual() {
  const [searchParams] = useSearchParams();
  const scenarioParam = searchParams.get('scenario');

  // 从 URL 或默认获取当前场景
  const currentScenarioId = scenarioParam || 'projectile';

  // **关键修改点**：从store获取更多状态（loading, error）
  const {
    parameters,
    setParameters,
    resetParameters,
    setVisualizationData,
    visualizationData,
    loading,
    error,
    setLoading,
    setError,
    clearError,
  } = useVisualStore();

  const [isPlaying, setIsPlaying] = useState(false);
  const [showParams, setShowParams] = useState(true);

  // **新增**：图表组件的 ref，用于调用重置比例尺方法
  const chartRef = useRef(null);

  const scenarioConfig = SCENARIOS[currentScenarioId];
  const ScenarioComponent = scenarioConfig?.component;

  // **新增**：重置比例尺到自适应
  const handleResetZoom = () => {
    if (chartRef.current && chartRef.current.resetZoom) {
      chartRef.current.resetZoom();
    }
  };

  // 初始化参数 - **修复时序问题**
  useEffect(() => {
    if (scenarioConfig) {
      const defaultParams = scenarioConfig.defaultParams;
      setParameters(defaultParams);
      console.log('[初始化] 设置默认参数:', defaultParams);
    }
  }, [currentScenarioId]);

  // 更新可视化数据
  // **关键修改点**：添加详细的错误处理和参数验证
  const updateVisualization = async (paramsToUse = null) => {
    if (!scenarioConfig) return;

    // **修复**：优先使用传入的参数，如果没有则使用场景默认参数，最后才用 store 中的参数
    const effectiveParams = paramsToUse || scenarioConfig.defaultParams || parameters;

    console.log('[API调用] paramsToUse:', paramsToUse);
    console.log('[API调用] scenarioConfig.defaultParams:', scenarioConfig.defaultParams);
    console.log('[API调用] parameters:', parameters);
    console.log('[API调用] effectiveParams:', effectiveParams);

    // **关键修改点**：参数验证（针对平抛运动场景）
    if (currentScenarioId === 'projectile') {
      const { v0, angle, height, g } = effectiveParams;
      console.log('[验证] v0:', v0, 'angle:', angle, 'height:', height, 'g:', g);

      if (!v0 || v0 <= 0) {
        console.error('[验证失败] v0 无效:', v0);
        setError('初速度必须大于 0');
        return;
      }
      if (angle < 0 || angle > 90) {
        setError('发射角度必须在 0-90 度之间');
        return;
      }
      if (height < 0) {
        setError('初始高度不能为负数');
        return;
      }
      if (g <= 0) {
        setError('重力加速度必须大于 0');
        return;
      }
    }

    setLoading(true);
    clearError();

    try {
      let data;
      switch (currentScenarioId) {
        case 'projectile':
          data = await visualAPI.getProjectileMotion(effectiveParams);
          break;
        case 'force-analysis':
          data = await visualAPI.getForceAnalysis(effectiveParams);
          break;
        case 'newton':
          data = await visualAPI.getNewtonLawsDemo(effectiveParams.lawType);
          break;
        default:
          throw new Error('未知场景');
      }

      // **关键修改点**：记录后端返回数据用于调试
      console.log('[平抛运动] 后端返回数据:', data);

      setVisualizationData(data);
    } catch (err) {
      // **关键修改点**：详细错误信息
      console.error('[平抛运动] API调用失败:', err);
      const errorMsg = err.response?.data?.detail || err.message || '无法连接到后端服务，请确认后端已启动';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // **修复**：初始加载 - 当场景改变时重新加载数据
  // 不依赖 parameters，直接使用场景的默认参数
  useEffect(() => {
    if (scenarioConfig && scenarioConfig.defaultParams) {
      updateVisualization(scenarioConfig.defaultParams);
    }
  }, [currentScenarioId]);

  // 处理参数变化
  const handleParamChange = (key, value) => {
    setParameters({ [key]: parseFloat(value) });
  };

  // 重置参数
  const handleReset = () => {
    resetParameters();
    if (scenarioConfig) {
      setParameters(scenarioConfig.defaultParams);
    }
    updateVisualization();
  };

  // 导出数据
  const handleExport = () => {
    const dataStr = JSON.stringify(parameters, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mechanics-${currentScenarioId}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!scenarioConfig) {
    return (
      <div className="visual-page">
        <div className="visual-header">
          <Link to="/visual" className="back-button">
            <ArrowLeft size={20} />
            返回
          </Link>
        </div>
        <div className="error-state">场景不存在</div>
      </div>
    );
  }

  return (
    <div className="visual-page">
      <div className="visual-header">
        <Link to="/visual" className="back-button">
          <ArrowLeft size={20} />
          返回
        </Link>
        <h1>力学可视化 - {scenarioConfig.name}</h1>
        <div style={{ display: 'flex', gap: '0.5rem', marginLeft: 'auto' }}>
          {/* **新增**：比例尺自适应按钮（仅平抛运动） */}
          {currentScenarioId === 'projectile' && (
            <button
              className="icon-button"
              onClick={handleResetZoom}
              title="比例尺自适应"
            >
              <ZoomIn size={20} />
            </button>
          )}
          <button
            className="icon-button"
            onClick={() => setShowParams(!showParams)}
            title="参数设置"
          >
            <Settings size={20} />
          </button>
        </div>
      </div>

      <div className="visual-content">
        {/* 参数控制面板 */}
        {showParams && scenarioConfig.paramSchema && (
          <aside className="params-panel">
            <h3>参数设置</h3>
            {/* **关键修改点**：添加错误显示区域 */}
            {error && currentScenarioId === 'projectile' && (
              <div className="params-error">
                <span className="error-icon">⚠️</span>
                <span className="error-text">{error}</span>
              </div>
            )}

            <div className="params-list">
              {scenarioConfig.paramSchema.map((param) => (
                <div key={param.key} className="param-item">
                  <label>
                    {param.label} ({param.unit})
                  </label>
                  <div className="param-control">
                    <input
                      type="range"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={parameters[param.key] ?? scenarioConfig.defaultParams?.[param.key] ?? param.min}
                      onChange={(e) => handleParamChange(param.key, e.target.value)}
                    />
                    <input
                      type="number"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={parameters[param.key] ?? scenarioConfig.defaultParams?.[param.key] ?? param.min}
                      onChange={(e) => handleParamChange(param.key, e.target.value)}
                      className="param-number"
                    />
                  </div>
                  {/* **关键修改点**：显示参数范围提示 */}
                  <span className="param-hint">
                    范围: {param.min} - {param.max} {param.unit}
                  </span>
                </div>
              ))}
            </div>

            <div className="params-actions">
              {/* **修复**：点击更新时合并默认参数和当前参数 */}
              <button
                className="btn btn-primary"
                onClick={() => updateVisualization({ ...scenarioConfig.defaultParams, ...parameters })}
                disabled={loading}
              >
                {loading ? '加载中...' : '更新'}
              </button>
              <button className="btn btn-secondary" onClick={handleReset} disabled={loading}>
                <RotateCcw size={16} />
                重置
              </button>
              <button className="btn btn-secondary" onClick={handleExport}>
                <Download size={16} />
                导出
              </button>
            </div>
          </aside>
        )}

        {/* 可视化展示区域 */}
        <main className="visual-display">
          {/* **关键修改点**：传递loading和error状态给子组件 */}
          {ScenarioComponent && currentScenarioId === 'projectile' && (
            <ScenarioComponent
              ref={chartRef}
              data={visualizationData}
              isLoading={loading}
              error={error}
              isPlaying={isPlaying}
              onPlayPause={() => setIsPlaying(!isPlaying)}
            />
          )}
          {/* 其他场景保持原有传参方式 */}
          {ScenarioComponent && currentScenarioId !== 'projectile' && (
            <ScenarioComponent
              data={visualizationData}
              isPlaying={isPlaying}
              onPlayPause={() => setIsPlaying(!isPlaying)}
            />
          )}
        </main>
      </div>

      {/* 场景选择器 */}
      <nav className="scenario-selector">
        <span>场景:</span>
        {Object.entries(SCENARIOS).map(([id, config]) => (
          <Link
            key={id}
            to={`/visual/mechanics?scenario=${id}`}
            className={`scenario-tab ${id === currentScenarioId ? 'active' : ''}`}
          >
            {config.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default MechanicsVisual;
