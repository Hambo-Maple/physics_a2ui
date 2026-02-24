// ========================================
// 电路模拟可视化组件
// ========================================

import { useState, useEffect, useRef } from 'react';
import * as echarts from 'echarts';

function CircuitChart({ data, params }) {
  const [chartInstance, setChartInstance] = useState(null);
  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !data) return;

    const chart = echarts.init(chartRef.current);
    setChartInstance(chart);

    const resistors = data.resistors || [];

    // 准备数据
    const categories = resistors.map((r, i) => `R${i + 1}`);
    const currentData = resistors.map((r) => r.current);
    const voltageData = resistors.map((r) => r.voltage_drop);
    const powerData = resistors.map((r) => r.power);

    const option = {
      title: {
        text: `${data.circuit_type === 'series' ? '串联' : '并联'}电路分析`,
        left: 'center',
      },
      tooltip: {
        trigger: 'axis',
      },
      legend: {
        data: ['电流 (A)', '电压 (V)', '功率 (W)'],
        bottom: 10,
      },
      xAxis: {
        type: 'category',
        data: categories,
      },
      yAxis: {
        type: 'value',
        name: '数值',
      },
      series: [
        {
          name: '电流 (A)',
          type: 'bar',
          data: currentData,
          itemStyle: { color: '#3b82f6' },
        },
        {
          name: '电压 (V)',
          type: 'bar',
          data: voltageData,
          itemStyle: { color: '#10b981' },
        },
        {
          name: '功率 (W)',
          type: 'line',
          data: powerData,
          itemStyle: { color: '#f59e0b' },
        },
      ],
      grid: {
        left: '10%',
        right: '10%',
        bottom: '20%',
        top: '15%',
      },
    };

    chart.setOption(option);

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [data]);

  if (!data) {
    return <div className="loading-placeholder">加载中...</div>;
  }

  const circuitType = data.circuit_type === 'series' ? '串联' : '并联';

  return (
    <div className="visual-display-content">
      <div className="visual-header">
        <h2>{circuitType}电路模拟</h2>
      </div>

      <div ref={chartRef} className="visual-chart" />

      <div className="visual-info">
        <div className="info-item">
          <span className="info-label">电源电压</span>
          <span className="info-value">{data.source_voltage}V</span>
        </div>
        <div className="info-item">
          <span className="info-label">总电阻</span>
          <span className="info-value">{data.total_resistance}Ω</span>
        </div>
        <div className="info-item">
          <span className="info-label">总电流</span>
          <span className="info-value">{data.total_current}A</span>
        </div>
        <div className="info-item">
          <span className="info-label">总功率</span>
          <span className="info-value">{data.total_power}W</span>
        </div>
      </div>

      {/* 电阻详情 */}
      <div className="resistors-detail">
        <h4>各电阻详情</h4>
        <table className="resistors-table">
          <thead>
            <tr>
              <th>电阻</th>
              <th>阻值 (Ω)</th>
              <th>电流 (A)</th>
              <th>电压 (V)</th>
              <th>功率 (W)</th>
            </tr>
          </thead>
          <tbody>
            {data.resistors?.map((r, i) => (
              <tr key={i}>
                <td>R{i + 1}</td>
                <td>{r.resistance}</td>
                <td>{r.current}</td>
                <td>{r.voltage_drop}</td>
                <td>{r.power}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.formulas && (
        <div className="formulas">
          <div className="formula-item">{data.formulas.total_resistance}</div>
          <div className="formula-item">{data.formulas.current}</div>
          <div className="formula-item">{data.formulas.power}</div>
        </div>
      )}
    </div>
  );
}

export default CircuitChart;
