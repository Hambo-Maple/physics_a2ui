// ========================================
// 电磁学可视化页面组件
// 功能：独立访问，无需对话上下文，支持多种电磁学场景
// ========================================

import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Download, Settings } from 'lucide-react';
import { visualAPI } from '@api';
import { useVisualStore } from '@store';
import ElectricFieldChart from '@components/visual/ElectricFieldChart';
import CircuitChart from '@components/visual/CircuitChart';
import OhmLawDemo from '@components/visual/OhmLawDemo';
import '@styles/visual.css';

// 场景配置
const SCENARIOS = {
  'electric-field': {
    id: 'electric-field',
    name: '电场线',
    component: ElectricFieldChart,
    defaultParams: {
      charges: [
        { q: 1e-6, x: -2, y: 0 },
        { q: -1e-6, x: 2, y: 0 },
      ],
      grid_size: 50,
    },
  },
  circuit: {
    id: 'circuit',
    name: '电路模拟',
    component: CircuitChart,
    defaultParams: {
      voltage: 12,
      resistors: [10, 20, 30],
      circuit_type: 'series',
    },
    paramSchema: [
      { key: 'voltage', label: '电压', unit: 'V', min: 1, max: 24, step: 1 },
      { key: 'circuit_type', label: '电路类型', options: ['series', 'parallel'] },
    ],
  },
  ohm: {
    id: 'ohm',
    name: '欧姆定律',
    component: OhmLawDemo,
    defaultParams: { voltage: 12, resistance: 10 },
    paramSchema: [
      { key: 'voltage', label: '电压', unit: 'V', min: 1, max: 24, step: 1 },
      { key: 'resistance', label: '电阻', unit: 'Ω', min: 1, max: 100, step: 1 },
    ],
  },
};

function ElectromagnetismVisual() {
  const [searchParams] = useSearchParams();
  const scenarioParam = searchParams.get('scenario');

  // 从 URL 或默认获取当前场景
  const currentScenarioId = scenarioParam || 'ohm';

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

  const [showParams, setShowParams] = useState(true);

  const scenarioConfig = SCENARIOS[currentScenarioId];
  const ScenarioComponent = scenarioConfig?.component;

  // 初始化参数 - **修复时序问题**
  useEffect(() => {
    if (scenarioConfig) {
      const defaultParams = scenarioConfig.defaultParams;
      setParameters(defaultParams);
      console.log('[电磁学-初始化] 设置默认参数:', defaultParams);
    }
  }, [currentScenarioId]);

  // 更新可视化数据 - **修复时序问题**
  const updateVisualization = async (paramsToUse = null) => {
    if (!scenarioConfig) return;

    // **修复**：使用传入的参数或当前 store 中的参数
    const effectiveParams = paramsToUse || parameters;

    console.log('[电磁学-API调用] 当前参数:', effectiveParams);

    setLoading(true);
    clearError();

    try {
      let data;
      switch (currentScenarioId) {
        case 'electric-field':
          data = await visualAPI.getElectricField(effectiveParams);
          break;
        case 'circuit':
          data = await visualAPI.getCircuitSimulation(effectiveParams);
          break;
        case 'ohm':
          data = await visualAPI.getOhmLawDemo(effectiveParams);
          break;
        default:
          throw new Error('未知场景');
      }

      console.log('[电磁学] 后端返回数据:', data);
      setVisualizationData(data);
    } catch (err) {
      console.error('[电磁学] API调用失败:', err);
      const errorMsg = err.response?.data?.detail || err.message || '无法连接到后端服务';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  // **修复**：初始加载 - 直接使用场景默认参数
  useEffect(() => {
    if (scenarioConfig && scenarioConfig.defaultParams) {
      updateVisualization(scenarioConfig.defaultParams);
    }
  }, [currentScenarioId]);

  // 处理参数变化
  const handleParamChange = (key, value) => {
    let parsedValue = value;
    if (key === 'voltage' || key === 'resistance') {
      parsedValue = parseFloat(value);
    }
    setParameters({ [key]: parsedValue });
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
    a.download = `electromagnetism-${currentScenarioId}-${Date.now()}.json`;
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
        <h1>电磁学可视化 - {scenarioConfig.name}</h1>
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

                  {param.options ? (
                    <select
                      value={parameters[param.key] || param.options[0]}
                      onChange={(e) => handleParamChange(param.key, e.target.value)}
                      className="param-select"
                    >
                      {param.options.map((option) => (
                        <option key={option} value={option}>
                          {option === 'series' ? '串联' : '并联'}
                        </option>
                      ))}
                    </select>
                  ) : (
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
                  )}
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
          {ScenarioComponent && currentScenarioId === 'ohm' && (
            <ScenarioComponent
              data={visualizationData}
              isLoading={loading}
              error={error}
            />
          )}
          {ScenarioComponent && currentScenarioId !== 'ohm' && (
            <ScenarioComponent
              data={visualizationData}
              params={parameters}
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
            to={`/visual/electromagnetism?scenario=${id}`}
            className={`scenario-tab ${id === currentScenarioId ? 'active' : ''}`}
          >
            {config.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export default ElectromagnetismVisual;
