// ========================================
// 力学可视化页面组件
// 功能：独立访问，无需对话上下文，支持多种力学场景
// ========================================

import { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Play, Pause, RotateCcw, Download, Settings } from 'lucide-react';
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

  const {
    parameters,
    setParameters,
    resetParameters,
    setVisualizationData,
    visualizationData,
    setLoading,
    setError,
    clearError,
  } = useVisualStore();

  const [isPlaying, setIsPlaying] = useState(false);
  const [showParams, setShowParams] = useState(true);

  const scenarioConfig = SCENARIOS[currentScenarioId];
  const ScenarioComponent = scenarioConfig?.component;

  // 初始化参数
  useEffect(() => {
    if (scenarioConfig) {
      setParameters(scenarioConfig.defaultParams);
    }
  }, [currentScenarioId, scenarioConfig]);

  // 更新可视化数据
  const updateVisualization = async () => {
    if (!scenarioConfig) return;

    setLoading(true);
    clearError();

    try {
      let data;
      switch (currentScenarioId) {
        case 'projectile':
          data = await visualAPI.getProjectileMotion(parameters);
          break;
        case 'force-analysis':
          data = await visualAPI.getForceAnalysis(parameters);
          break;
        case 'newton':
          data = await visualAPI.getNewtonLawsDemo(parameters.lawType);
          break;
        default:
          throw new Error('未知场景');
      }

      setVisualizationData(data);
    } catch (err) {
      setError(err.message || '获取可视化数据失败');
    } finally {
      setLoading(false);
    }
  };

  // 初始加载
  useEffect(() => {
    updateVisualization();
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
        <button
          className="icon-button"
          onClick={() => setShowParams(!showParams)}
          title="参数设置"
        >
          <Settings size={20} />
        </button>
      </div>

      <div className="visual-content">
        {/* 参数控制面板 */}
        {showParams && scenarioConfig.paramSchema && (
          <aside className="params-panel">
            <h3>参数设置</h3>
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
                      value={parameters[param.key] || param.min}
                      onChange={(e) => handleParamChange(param.key, e.target.value)}
                    />
                    <input
                      type="number"
                      min={param.min}
                      max={param.max}
                      step={param.step}
                      value={parameters[param.key] || param.min}
                      onChange={(e) => handleParamChange(param.key, e.target.value)}
                      className="param-number"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="params-actions">
              <button className="btn btn-primary" onClick={updateVisualization}>
                更新
              </button>
              <button className="btn btn-secondary" onClick={handleReset}>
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
          {ScenarioComponent && (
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
