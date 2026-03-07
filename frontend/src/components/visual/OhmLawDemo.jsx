// ========================================
// 欧姆定律演示组件
// ========================================

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

// **修复**：添加 isLoading 和 error 参数
function OhmLawDemo({ data, isLoading, error }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !data) return;

    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    const chart = chartInstance.current;

    const { graph_data, input, results, formulas } = data;

    // 准备 I-V 曲线数据
    const voltageData = graph_data.voltages;
    const currentData = graph_data.currents;

    // 当前工作点
    const currentV = input.voltage;
    const currentI = results.current;

    const option = {
      title: {
        text: '欧姆定律 I-V 曲线',
        left: 'center',
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          return `电压: ${params[0].value[0]}V<br/>电流: ${params[0].value[1]}A`;
        },
      },
      xAxis: {
        type: 'value',
        name: '电压 (V)',
        nameLocation: 'middle',
        nameGap: 30,
        max: Math.max(...voltageData) * 1.1,
      },
      yAxis: {
        type: 'value',
        name: '电流 (A)',
        nameLocation: 'middle',
        nameGap: 40,
        max: Math.max(...currentData) * 1.1,
      },
      series: [
        {
          name: 'I-V 曲线',
          type: 'line',
          data: voltageData.map((v, i) => [v, currentData[i]]),
          smooth: true,
          lineStyle: {
            color: '#3b82f6',
            width: 3,
          },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
                { offset: 1, color: 'rgba(59, 130, 246, 0.05)' },
              ],
            },
          },
        },
        {
          name: '工作点',
          type: 'scatter',
          data: [[currentV, currentI]],
          symbolSize: 15,
          itemStyle: {
            color: '#ef4444',
          },
          label: {
            show: true,
            formatter: `(${currentV}V, ${currentI}A)`,
            position: 'top',
          },
        },
      ],
      grid: {
        left: '12%',
        right: '10%',
        bottom: '15%',
        top: '15%',
      },
    };

    chart.setOption(option);

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data]);

  useEffect(() => {
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
      }
    };
  }, []);

  // **修复**：加载状态显示
  if (isLoading) {
    return (
      <div className="visual-display-content">
        <div className="visual-header">
          <h2>欧姆定律演示</h2>
        </div>
        <div className="loading-state">正在加载数据...</div>
      </div>
    );
  }

  // **修复**：错误状态显示
  if (error) {
    return (
      <div className="visual-display-content">
        <div className="visual-header">
          <h2>欧姆定律演示</h2>
        </div>
        <div className="alert-error">
          <div className="alert-icon">⚠️</div>
          <div className="alert-content">
            <div className="alert-title">数据加载失败</div>
            <div className="alert-description">{error}</div>
          </div>
        </div>
      </div>
    );
  }

  // **修复**：确保 data 存在后再渲染
  if (!data || !data.input || !data.results) {
    return (
      <div className="visual-display-content">
        <div className="visual-header">
          <h2>欧姆定律演示</h2>
        </div>
        <div className="loading-placeholder">等待数据...</div>
      </div>
    );
  }

  return (
    <div className="visual-display-content">
      <div className="visual-header">
        <h2>欧姆定律演示</h2>
      </div>

      <div ref={chartRef} className="visual-chart" />

      <div className="visual-info">
        <div className="info-item">
          <span className="info-label">电压 (V)</span>
          <span className="info-value">{data.input.voltage}</span>
        </div>
        <div className="info-item">
          <span className="info-label">电阻 (Ω)</span>
          <span className="info-value">{data.input.resistance}</span>
        </div>
        <div className="info-item">
          <span className="info-label">电流 (A)</span>
          <span className="info-value">{data.results.current}</span>
        </div>
        <div className="info-item">
          <span className="info-label">功率 (W)</span>
          <span className="info-value">{data.results.power}</span>
        </div>
      </div>

      {/* 电路示意图 */}
      <div className="ohm-circuit-diagram">
        <div className="circuit-diagram">
          <div className="voltage-source">V = {data.input.voltage}V</div>
          <div className="wire top"></div>
          <div className="resistor">R = {data.input.resistance}Ω</div>
          <div className="wire bottom"></div>
          <div className="current-arrow">I = {data.results.current}A →</div>
        </div>
      </div>

      {data.formulas && (
        <div className="formulas">
          <div className="formula-item">{data.formulas.ohm_law}</div>
          <div className="formula-item">{data.formulas.calculation}</div>
          <div className="formula-item">{data.formulas.power}</div>
          <div className="formula-item">{data.formulas.power_calculation}</div>
        </div>
      )}
    </div>
  );
}

export default OhmLawDemo;
