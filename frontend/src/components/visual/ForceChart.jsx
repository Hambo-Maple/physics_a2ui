// ========================================
// ForceChart - 运动曲线图表组件
// 功能：使用 ECharts 显示 v-t 和 a-t 曲线
// ========================================

import React, { useRef, useEffect } from 'react';
import * as echarts from 'echarts';

function ForceChart({ trajectory, chartType = 'vt' }) {
  const chartRef = useRef(null);
  const chartInstanceRef = useRef(null);

  // 初始化图表
  useEffect(() => {
    if (!chartRef.current) return;

    chartInstanceRef.current = echarts.init(chartRef.current);

    const handleResize = () => {
      chartInstanceRef.current?.resize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chartInstanceRef.current?.dispose();
    };
  }, []);

  // 更新图表数据
  useEffect(() => {
    if (!chartInstanceRef.current) return;

    const option = getChartOption(trajectory, chartType);
    chartInstanceRef.current.setOption(option, true);
  }, [trajectory, chartType]);

  // 获取图表配置
  const getChartOption = (data, type) => {
    // 如果没有数据，返回空配置
    if (!data || data.length === 0) {
      return {
        title: {
          text: '暂无数据',
          left: 'center',
          top: 'center',
          textStyle: {
            color: '#94a3b8',
            fontSize: 14
          }
        }
      };
    }

    // 准备数据
    const timeData = data.map(p => p.t);
    let seriesData, seriesName, yAxisName, unit;

    if (type === 'vt') {
      // 速度-时间曲线
      seriesData = data.map(p => (Math.sqrt(p.vx ** 2 + p.vy ** 2)).toFixed(2));
      seriesName = '速度 v';
      yAxisName = '速度';
      unit = 'm/s';
    } else {
      // 加速度-时间曲线
      seriesData = data.map(p => (Math.sqrt(p.ax ** 2 + p.ay ** 2)).toFixed(2));
      seriesName = '加速度 a';
      yAxisName = '加速度';
      unit = 'm/s²';
    }

    // 计算范围
    const minValue = Math.min(...seriesData.map(Number));
    const maxValue = Math.max(...seriesData.map(Number));
    const padding = (maxValue - minValue) * 0.1 || 1;

    return {
      title: {
        text: type === 'vt' ? '速度-时间曲线 (v-t)' : '加速度-时间曲线 (a-t)',
        left: 'center',
        textStyle: {
          fontSize: 14,
          fontWeight: 600,
          color: '#1f2937'
        }
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'cross'
        },
        formatter: (params) => {
          if (!params || params.length === 0) return '';
          const p = params[0];
          return `
            <div style="padding: 4px;">
              <div style="font-weight: 600; margin-bottom: 4px;">时间: ${p.axisValue.toFixed(2)} s</div>
              <div>${seriesName}: ${p.data} ${unit}</div>
            </div>
          `;
        }
      },
      grid: {
        left: '15%',
        right: '10%',
        bottom: '15%',
        top: '20%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        name: '时间 (s)',
        nameLocation: 'middle',
        nameGap: 25,
        nameTextStyle: {
          fontSize: 12,
          color: '#6b7280'
        },
        data: timeData,
        axisLine: {
          lineStyle: {
            color: '#d1d5db'
          }
        },
        axisLabel: {
          color: '#6b7280',
          fontSize: 11
        }
      },
      yAxis: {
        type: 'value',
        name: `${yAxisName} (${unit})`,
        nameLocation: 'middle',
        nameGap: 40,
        nameTextStyle: {
          fontSize: 12,
          color: '#6b7280'
        },
        min: Math.max(0, minValue - padding),
        max: maxValue + padding,
        axisLine: {
          lineStyle: {
            color: '#d1d5db'
          }
        },
        axisLabel: {
          color: '#6b7280',
          fontSize: 11
        },
        splitLine: {
          lineStyle: {
            color: '#e5e7eb',
            type: 'dashed'
          }
        }
      },
      series: [
        {
          name: seriesName,
          type: 'line',
          data: seriesData,
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: {
            color: '#3b82f6',
            width: 2
          },
          itemStyle: {
            color: '#3b82f6'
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
                { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }
              ]
            }
          }
        }
      ],
      animationDuration: 300,
      animationEasing: 'cubicOut'
    };
  };

  return (
    <div
      ref={chartRef}
      className="force-chart-container"
      style={{ width: '100%', height: '100%', minHeight: '200px' }}
    />
  );
}

export default ForceChart;
