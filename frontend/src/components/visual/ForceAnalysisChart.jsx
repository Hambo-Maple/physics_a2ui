// ========================================
// 受力分析可视化组件
// ========================================

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

function ForceAnalysisChart({ data, isPlaying, onPlayPause }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !data) return;

    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    const chart = chartInstance.current;

    // 准备力矢量数据
    const forces = data.forces || [];
    const netForce = data.net_force || {};
    const acceleration = data.acceleration || {};

    // 创建箭头数据
    const arrowData = forces.map((f, i) => ({
      value: [f.fx, f.fy],
      name: `力 ${i + 1}`,
      itemStyle: { color: `hsl(${i * 60}, 70%, 50%)` },
    }));

    // 添加合力箭头
    arrowData.push({
      value: [netForce.fx, netForce.fy],
      name: '合力',
      lineStyle: { type: 'dashed', width: 3 },
      itemStyle: { color: '#ef4444' },
    });

    const option = {
      title: {
        text: '受力分析图',
        left: 'center',
      },
      tooltip: {
        formatter: (params) => {
          return `${params.name}</>Fx: ${params.value[0].toFixed(2)} N<br/>Fy: ${params.value[1].toFixed(2)} N`;
        },
      },
      xAxis: {
        type: 'value',
        name: 'Fx (N)',
        nameLocation: 'middle',
        nameGap: 30,
        axisLine: { onZero: true },
      },
      yAxis: {
        type: 'value',
        name: 'Fy (N)',
        nameLocation: 'middle',
        nameGap: 40,
        axisLine: { onZero: true },
      },
      series: [
        {
          type: 'scatter',
          coordinateSystem: 'cartesian2d',
          symbolSize: 20,
          data: [[0, 0]],
          itemStyle: { color: '#6b7280' },
          label: {
            show: true,
            formatter: '物体',
            position: 'bottom',
          },
        },
        {
          type: 'lines',
          coordinateSystem: 'cartesian2d',
          data: arrowData.map((arrow) => ({
            coords: [[0, 0], arrow.value],
            lineStyle: arrow.lineStyle || { width: 2 },
            label: {
              show: true,
              formatter: arrow.name,
              position: 'end',
            },
          })),
          lineStyle: {
            curveness: 0,
          },
        },
      ],
      grid: {
        left: '15%',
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

  if (!data) {
    return <div className="loading-placeholder">加载中...</div>;
  }

  return (
    <div className="visual-display-content">
      <div className="visual-header">
        <h2>受力分析</h2>
      </div>

      <div ref={chartRef} className="visual-chart" />

      <div className="visual-info">
        <div className="info-item">
          <span className="info-label">合力大小</span>
          <span className="info-value">{data.net_force?.magnitude}N</span>
        </div>
        <div className="info-item">
          <span className="info-label">合力方向</span>
          <span className="info-value">{data.net_force?.angle}°</span>
        </div>
        <div className="info-item">
          <span className="info-label">加速度</span>
          <span className="info-value">{data.acceleration?.magnitude}m/s²</span>
        </div>
      </div>

      {data.formulas && (
        <div className="formulas">
          <div className="formula-item">{data.formulas.newton_second_law}</div>
          <div className="formula-item">{data.formulas.net_force}</div>
          <div className="formula-item">{data.formulas.acceleration}</div>
        </div>
      )}
    </div>
  );
}

export default ForceAnalysisChart;
