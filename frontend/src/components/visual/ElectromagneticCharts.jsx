// ========================================
// ElectromagneticCharts.jsx
// ECharts components for electromagnetic motion data visualization
// ========================================

import React from 'react';
import ReactECharts from 'echarts-for-react';

/**
 * Velocity-Time Chart
 * Displays vx, vy, vz vs time
 */
export function VelocityTimeChart({ trajectoryData, currentStep }) {
  if (!trajectoryData) {
    return <div className="chart-placeholder">No data available</div>;
  }

  const { points, velocities } = trajectoryData;
  const displayData = velocities.slice(0, currentStep + 1);
  const timeData = points.slice(0, currentStep + 1).map((p) => p.t);

  const option = {
    title: {
      text: 'Velocity vs Time',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const time = params[0].axisValue;
        let result = `Time: ${parseFloat(time).toExponential(2)} s<br/>`;
        params.forEach((param) => {
          result += `${param.seriesName}: ${parseFloat(param.value).toExponential(2)} m/s<br/>`;
        });
        return result;
      },
    },
    legend: {
      data: ['vx', 'vy', 'vz'],
      bottom: 0,
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: timeData,
      name: 'Time (s)',
      axisLabel: {
        formatter: (value) => parseFloat(value).toExponential(1),
      },
    },
    yAxis: {
      type: 'value',
      name: 'Velocity (m/s)',
      axisLabel: {
        formatter: (value) => value.toExponential(1),
      },
    },
    series: [
      {
        name: 'vx',
        type: 'line',
        data: displayData.map((v) => v.vx),
        smooth: true,
        lineStyle: { color: '#ef4444' },
        itemStyle: { color: '#ef4444' },
        showSymbol: false,
      },
      {
        name: 'vy',
        type: 'line',
        data: displayData.map((v) => v.vy),
        smooth: true,
        lineStyle: { color: '#22c55e' },
        itemStyle: { color: '#22c55e' },
        showSymbol: false,
      },
      {
        name: 'vz',
        type: 'line',
        data: displayData.map((v) => v.vz),
        smooth: true,
        lineStyle: { color: '#3b82f6' },
        itemStyle: { color: '#3b82f6' },
        showSymbol: false,
      },
    ],
  };

  return <ReactECharts option={option} style={{ height: '300px', width: '100%' }} />;
}

/**
 * Position-Time Chart
 * Displays x, y vs time
 */
export function PositionTimeChart({ trajectoryData, currentStep }) {
  if (!trajectoryData) {
    return <div className="chart-placeholder">No data available</div>;
  }

  const { points } = trajectoryData;
  const displayData = points.slice(0, currentStep + 1);
  const timeData = displayData.map((p) => p.t);

  const option = {
    title: {
      text: 'Position vs Time',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const time = params[0].axisValue;
        let result = `Time: ${parseFloat(time).toExponential(2)} s<br/>`;
        params.forEach((param) => {
          result += `${param.seriesName}: ${parseFloat(param.value).toExponential(2)} m<br/>`;
        });
        return result;
      },
    },
    legend: {
      data: ['x', 'y'],
      bottom: 0,
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: timeData,
      name: 'Time (s)',
      axisLabel: {
        formatter: (value) => parseFloat(value).toExponential(1),
      },
    },
    yAxis: {
      type: 'value',
      name: 'Position (m)',
      axisLabel: {
        formatter: (value) => value.toExponential(1),
      },
    },
    series: [
      {
        name: 'x',
        type: 'line',
        data: displayData.map((p) => p.x),
        smooth: true,
        lineStyle: { color: '#ef4444' },
        itemStyle: { color: '#ef4444' },
        showSymbol: false,
      },
      {
        name: 'y',
        type: 'line',
        data: displayData.map((p) => p.y),
        smooth: true,
        lineStyle: { color: '#22c55e' },
        itemStyle: { color: '#22c55e' },
        showSymbol: false,
      },
    ],
  };

  return <ReactECharts option={option} style={{ height: '300px', width: '100%' }} />;
}

/**
 * Energy-Time Chart
 * Displays kinetic energy vs time
 */
export function EnergyTimeChart({ trajectoryData, currentStep, mass }) {
  if (!trajectoryData) {
    return <div className="chart-placeholder">No data available</div>;
  }

  const { points, velocities } = trajectoryData;
  const displayData = velocities.slice(0, currentStep + 1);
  const timeData = points.slice(0, currentStep + 1).map((p) => p.t);

  // Calculate kinetic energy: KE = ½mv²
  const energyData = displayData.map((v) => {
    const speed = Math.sqrt(v.vx ** 2 + v.vy ** 2 + v.vz ** 2);
    return 0.5 * mass * speed ** 2;
  });

  const option = {
    title: {
      text: 'Kinetic Energy vs Time',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const time = params[0].axisValue;
        const energy = params[0].value;
        return `Time: ${parseFloat(time).toExponential(2)} s<br/>KE: ${parseFloat(energy).toExponential(2)} J`;
      },
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '10%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: timeData,
      name: 'Time (s)',
      axisLabel: {
        formatter: (value) => parseFloat(value).toExponential(1),
      },
    },
    yAxis: {
      type: 'value',
      name: 'Energy (J)',
      axisLabel: {
        formatter: (value) => value.toExponential(1),
      },
    },
    series: [
      {
        name: 'Kinetic Energy',
        type: 'line',
        data: energyData,
        smooth: true,
        lineStyle: { color: '#a855f7' },
        itemStyle: { color: '#a855f7' },
        areaStyle: { color: 'rgba(168, 85, 247, 0.1)' },
        showSymbol: false,
      },
    ],
  };

  return <ReactECharts option={option} style={{ height: '300px', width: '100%' }} />;
}

/**
 * XY Trajectory Chart
 * Displays 2D trajectory in x-y plane
 */
export function TrajectoryXYChart({ trajectoryData, currentStep }) {
  if (!trajectoryData) {
    return <div className="chart-placeholder">No data available</div>;
  }

  const { points } = trajectoryData;
  const displayData = points.slice(0, currentStep + 1);

  const option = {
    title: {
      text: 'Trajectory (X-Y Plane)',
      left: 'center',
      textStyle: { fontSize: 14 },
    },
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        const [x, y] = params.value;
        return `x: ${parseFloat(x).toExponential(2)} m<br/>y: ${parseFloat(y).toExponential(2)} m`;
      },
    },
    grid: {
      left: '10%',
      right: '10%',
      top: '15%',
      bottom: '10%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      name: 'x (m)',
      axisLabel: {
        formatter: (value) => value.toExponential(1),
      },
    },
    yAxis: {
      type: 'value',
      name: 'y (m)',
      axisLabel: {
        formatter: (value) => value.toExponential(1),
      },
    },
    series: [
      {
        name: 'Trajectory',
        type: 'line',
        data: displayData.map((p) => [p.x, p.y]),
        smooth: false,
        lineStyle: { color: '#3b82f6', width: 2 },
        itemStyle: { color: '#3b82f6' },
        showSymbol: false,
        markPoint: {
          data: [
            { coord: [displayData[0].x, displayData[0].y], name: 'Start', itemStyle: { color: '#22c55e' } },
            {
              coord: [displayData[displayData.length - 1].x, displayData[displayData.length - 1].y],
              name: 'Current',
              itemStyle: { color: '#ef4444' },
            },
          ],
        },
      },
    ],
  };

  return <ReactECharts option={option} style={{ height: '400px', width: '100%' }} />;
}

/**
 * Combined Charts Component
 * Displays all charts in a grid layout
 */
export function ElectromagneticCharts({ trajectoryData, currentStep, mass }) {
  return (
    <div className="electromagnetic-charts" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
      <VelocityTimeChart trajectoryData={trajectoryData} currentStep={currentStep} />
      <PositionTimeChart trajectoryData={trajectoryData} currentStep={currentStep} />
      <EnergyTimeChart trajectoryData={trajectoryData} currentStep={currentStep} mass={mass} />
      <TrajectoryXYChart trajectoryData={trajectoryData} currentStep={currentStep} />
    </div>
  );
}

export default ElectromagneticCharts;
