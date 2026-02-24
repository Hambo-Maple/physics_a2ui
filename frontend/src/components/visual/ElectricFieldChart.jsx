// ========================================
// 电场线可视化组件
// ========================================

import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';

function ElectricFieldChart({ data, params }) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  useEffect(() => {
    if (!chartRef.current || !data) return;

    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }

    const chart = chartInstance.current;

    const { grid, electric_field, charges } = data;

    // 创建矢量场数据
    const vectorData = [];
    const xLen = grid.x.length;
    const yLen = grid.y.length;

    for (let i = 0; i < yLen; i++) {
      for (let j = 0; j < xLen; j++) {
        const idx = i * xLen + j;
        vectorData.push([
          j,
          i,
          electric_field.ex_norm[idx] || 0,
          electric_field.ey_norm[idx] || 0,
        ]);
      }
    }

    const option = {
      title: {
        text: '电场线分布',
        left: 'center',
      },
      tooltip: {
        formatter: (params) => {
          const x = grid.x[params.value[0]];
          const y = grid.y[params.value[1]];
          return `位置: (${x.toFixed(1)}, ${y.toFixed(1)})</br>E: (${params.value[2].toFixed(2)}, ${params.value[3].toFixed(2)})`;
        },
      },
      xAxis: {
        type: 'category',
        data: grid.x.map((x) => x.toFixed(1)),
        axisLine: { onZero: true },
      },
      yAxis: {
        type: 'category',
        data: grid.y.map((y) => y.toFixed(1)),
        axisLine: { onZero: true },
      },
      visualMap: {
        show: true,
        min: 0,
        max: 1,
        dimension: 2,
        inRange: {
          color: ['#3b82f6', '#ef4444'],
        },
      },
      series: [
        {
          type: 'custom',
          renderItem: (params, api) => {
            const x = api.value(0);
            const y = api.value(1);
            const ex = api.value(2);
            const ey = api.value(3);

            const pointX = api.coord([x, y])[0];
            const pointY = api.coord([x, y])[1];

            const magnitude = Math.sqrt(ex * ex + ey * ey);
            if (magnitude < 0.01) return;

            const arrowLength = Math.min(magnitude * 15, 20);
            const angle = Math.atan2(ey, ex);

            return {
              type: 'line',
              shape: {
                x1: pointX,
                y1: pointY,
                x2: pointX + Math.cos(angle) * arrowLength,
                y2: pointY - Math.sin(angle) * arrowLength,
              },
              style: {
                stroke: magnitude > 0.5 ? '#ef4444' : '#3b82f6',
                lineWidth: 1,
              },
            };
          },
          data: vectorData,
          z: 100,
        },
        // 绘制电荷位置
        {
          type: 'scatter',
          data: charges.map((c) => [
            grid.x.findIndex((x) => Math.abs(x - c.x) < 0.5),
            grid.y.findIndex((y) => Math.abs(y - c.y) < 0.5),
          ]),
          symbolSize: 30,
          itemStyle: {
            color: (params) => {
              const charge = charges[params.dataIndex];
              return charge.q > 0 ? '#ef4444' : '#3b82f6';
            },
          },
          label: {
            show: true,
            formatter: (params) => {
              const charge = charges[params.dataIndex];
              return charge.q > 0 ? '+' : '-';
            },
            fontSize: 18,
            fontWeight: 'bold',
            color: 'white',
          },
        },
      ],
      grid: {
        left: '10%',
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
        <h2>电场线分布</h2>
      </div>

      <div ref={chartRef} className="visual-chart" />

      {data.formulas && (
        <div className="formulas">
          <div className="formula-item">{data.formulas.electric_field}</div>
          <div className="formula-item">{data.formulas.potential}</div>
          <div className="formula-item">{data.formulas.coulomb_constant}</div>
        </div>
      )}
    </div>
  );
}

export default ElectricFieldChart;
