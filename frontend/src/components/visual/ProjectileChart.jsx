// ========================================
// 平抛运动可视化组件
// ========================================

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

function ProjectileChart({ data, isPlaying, onPlayPause }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !data) return;

    // 初始化图表
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    const chart = chartInstance.current;

    // 准备数据
    const trajectory = data.trajectory || [];
    const xAxis = trajectory.map((p) => p.x);
    const yAxis = trajectory.map((p) => p.y);

    // 配置选项
    const option = {
      title: {
        text: '平抛运动轨迹',
        left: 'center',
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const point = trajectory[params[0].dataIndex];
          if (!point) return '';
          return `时间: ${point.t}s<br/>
                  x: ${point.x}m<br/>
                  y: ${point.y}m<br/>
                  vx: ${point.vx}m/s<br/>
                  vy: ${point.vy}m/s`;
        },
      },
      xAxis: {
        type: 'value',
        name: 'x (m)',
        nameLocation: 'middle',
        nameGap: 30,
      },
      yAxis: {
        type: 'value',
        name: 'y (m)',
        nameLocation: 'middle',
        nameGap: 40,
      },
      series: [
        {
          name: '轨迹',
          type: 'line',
          data: trajectory.map((p) => [p.x, p.y]),
          smooth: true,
          lineStyle: {
            color: '#3b82f6',
            width: 2,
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
          markLine: {
            data: [{ type: 'max', name: '最大高度' }],
          },
        },
      ],
      grid: {
        left: '15%',
        right: '10%',
        bottom: '15%',
        top: '15%',
      },
      animationDuration: isPlaying ? 2000 : 500,
    };

    chart.setOption(option);

    // 响应式
    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, isPlaying]);

  // 清理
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
        <h2>平抛运动</h2>
        <button className="btn btn-secondary" onClick={onPlayPause}>
          {isPlaying ? '暂停' : '播放'}
        </button>
      </div>

      <div ref={chartRef} className="visual-chart" />

      <div className="visual-info">
        <div className="info-item">
          <span className="info-label">飞行时间</span>
          <span className="info-value">{data.flight_time}s</span>
        </div>
        <div className="info-item">
          <span className="info-label">最大高度</span>
          <span className="info-value">{data.max_height}m</span>
        </div>
        <div className="info-item">
          <span className="info-label">射程</span>
          <span className="info-value">{data.range}m</span>
        </div>
      </div>

      {data.formulas && (
        <div className="formulas">
          <div className="formula-item">{data.formulas.x}</div>
          <div className="formula-item">{data.formulas.y}</div>
        </div>
      )}
    </div>
  );
}

export default ProjectileChart;
