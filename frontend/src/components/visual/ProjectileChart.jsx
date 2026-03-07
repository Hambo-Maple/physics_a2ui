// ========================================
// 平抛运动可视化组件
// **关键修改点**：
// 1. 添加错误处理 - 显示后端不可达错误
// 2. Y轴正常坐标系 - 0在底部（地面），高度向上递增
// 3. 添加加载状态显示
// 4. 优化ECharts配置 - 坐标轴标注物理含义
// 5. 添加比例尺自适应功能
// ========================================

import { useEffect, useRef, useImperativeHandle, forwardRef, useLayoutEffect, useState } from 'react';
import * as echarts from 'echarts';

function ProjectileChart({ data, isLoading, error, isPlaying, onPlayPause }, ref) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);
  const [isDomReady, setIsDomReady] = useState(false);

  // **新增**：暴露重置比例尺的方法给父组件
  useImperativeHandle(ref, () => ({
    resetZoom: () => {
      if (chartInstance.current) {
        chartInstance.current.dispatchAction({
          type: 'dataZoom',
          start: 0,
          end: 100,
        });
        console.log('[ProjectileChart] 比例尺已重置');
      }
    }
  }));

  // **修复**：当 DOM 准备好后设置标志
  useEffect(() => {
    if (chartRef.current && !isDomReady) {
      setIsDomReady(true);
    }
  });

  useEffect(() => {
    // **调试日志**
    console.log('[ProjectileChart] useEffect 触发', { chartRef: !!chartRef.current, data, isDomReady });

    if (!chartRef.current) {
      console.warn('[ProjectileChart] chartRef.current 为 null，等待 DOM...');
      // **修复**：等待 DOM 准备好
      const timer = setTimeout(() => {
        if (chartRef.current) {
          setIsDomReady(true);
        }
      }, 50);
      return () => clearTimeout(timer);
    }

    if (!data) {
      console.warn('[ProjectileChart] data 为 null');
      return;
    }

    // **调试日志**：检查数据结构
    console.log('[ProjectileChart] data.trajectory:', data.trajectory);

    // 初始化图表
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
      console.log('[ProjectileChart] ECharts 实例已创建');
    }

    const chart = chartInstance.current;

    // 准备数据
    const trajectory = data.trajectory || [];
    console.log('[ProjectileChart] 轨迹点数量:', trajectory.length);

    // **调试日志**：检查第一个轨迹点
    if (trajectory.length > 0) {
      console.log('[ProjectileChart] 第一个点:', trajectory[0]);
      console.log('[ProjectileChart] 最后一个点:', trajectory[trajectory.length - 1]);
    }

    const xAxis = trajectory.map((p) => p.x);
    const yAxis = trajectory.map((p) => p.y);

    // 计算数据范围
    const xMax = Math.max(...xAxis, data.range || 10);
    const yMax = Math.max(...yAxis, data.max_height || 10);

    // 配置选项
    const option = {
      title: {
        text: '平抛运动轨迹',
        left: 'center',
      },
      // **新增**：工具栏 - 包含缩放、还原等功能
      toolbox: {
        show: true,
        feature: {
          dataZoom: {
            yAxisIndex: 'none',
            title: { zoom: '区域缩放', back: '还原缩放' },
          },
          restore: { title: '还原' },
          saveAsImage: { title: '保存图片' },
        },
        right: 20,
        top: 10,
      },
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const point = trajectory[params[0].dataIndex];
          if (!point) return '';
          // **修改**：最多显示6位小数
          const fmt = (val) => {
            const num = parseFloat(val);
            return Number.isInteger(num) ? num : num.toFixed(6);
          };
          return `时间: ${fmt(point.t)}s<br/>
                  x: ${fmt(point.x)}m<br/>
                  y: ${fmt(point.y)}m<br/>
                  vx: ${fmt(point.vx)}m/s<br/>
                  vy: ${fmt(point.vy)}m/s`;
        },
      },
      // **新增**：区域缩放组件 - 允许用户拖动调节坐标轴范围
      dataZoom: [
        {
          type: 'slider',
          show: true,
          xAxisIndex: [0],
          start: 0,
          end: 100,
          // 与图表区域对齐
          left: '8%',
          right: '15%',
          bottom: 5,
          height: 18,
          handleSize: '80%',
          textStyle: { fontSize: 11 },
          borderColor: '#ddd',
          fillerColor: 'rgba(59, 130, 246, 0.2)',
          backgroundColor: '#f5f5f5',
          showDetail: true,
        },
        {
          type: 'slider',
          show: true,
          yAxisIndex: [0],
          // 放在图表右侧外侧
          right: 5,
          start: 0,
          end: 100,
          width: 18,
          handleSize: '80%',
          textStyle: { fontSize: 11 },
          borderColor: '#ddd',
          fillerColor: 'rgba(59, 130, 246, 0.2)',
          backgroundColor: '#f5f5f5',
          showDetail: true,
        },
        {
          type: 'inside',
          xAxisIndex: [0],
          start: 0,
          end: 100,
        },
        {
          type: 'inside',
          yAxisIndex: [0],
          start: 0,
          end: 100,
        },
      ],
      xAxis: {
        type: 'value',
        name: '水平位移 (m)',
        nameLocation: 'middle',
        nameGap: 30,
        min: 0,
        max: xMax * 1.1, // 留出10%边距
      },
      yAxis: {
        type: 'value',
        name: '高度 (m)',
        nameLocation: 'middle',
        nameGap: 40,
        // **正常坐标系**：0 在底部（地面），高度向上递增
        min: 0,
        max: yMax * 1.1, // 留出10%边距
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
        left: '8%',   // **减少左边距**，让图表向左移动
        right: '15%', // 为右侧 dataZoom 留出空间
        bottom: '25%', // 为底部 dataZoom 和 X 轴标签留出更多空间
        top: '18%',   // 为顶部 toolbox 留出空间
        containLabel: true,
      },
      animationDuration: isPlaying ? 2000 : 500,
    };

    // **修改**：更新图表时保留 dataZoom 状态（不重置比例尺）
    // 只替换 series, xAxis, yAxis, title，保留 dataZoom
    chart.setOption(option, {
      replaceMerge: ['series', 'xAxis', 'yAxis', 'title', 'tooltip', 'grid', 'toolbox'],
    });
    console.log('[ProjectileChart] ECharts setOption 已调用');

    // **修复**：确保图表正确渲染，强制 resize
    setTimeout(() => {
      chart.resize();
      console.log('[ProjectileChart] 图表 resize 已调用');
    }, 100);

    // 响应式
    const handleResize = () => {
      console.log('[ProjectileChart] 窗口 resize');
      chart.resize();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [data, isPlaying, isDomReady]);

  // 清理
  useEffect(() => {
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
        console.log('[ProjectileChart] 图表实例已销毁');
      }
    };
  }, []);

  // **关键修改点**：加载状态显示
  if (isLoading) {
    return (
      <div className="visual-display-content">
        <div className="visual-header">
          <h2>平抛运动</h2>
        </div>
        <div className="loading-state">正在加载数据...</div>
      </div>
    );
  }

  // **关键修改点**：错误状态显示 - 使用原生HTML样式
  if (error) {
    return (
      <div className="visual-display-content">
        <div className="visual-header">
          <h2>平抛运动</h2>
        </div>
        <div className="alert-error">
          <div className="alert-icon">⚠️</div>
          <div className="alert-content">
            <div className="alert-title">数据加载失败</div>
            <div className="alert-description">{error}</div>
          </div>
        </div>
        <div className="error-hint">
          <p>请确认：</p>
          <ul>
            <li>后端服务已启动（http://localhost:8000）</li>
            <li>API端点可访问（/api/visual/mechanics/projectile）</li>
            <li>网络连接正常</li>
          </ul>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="visual-display-content">
        <div className="visual-header">
          <h2>平抛运动</h2>
        </div>
        <div className="loading-placeholder">等待数据...</div>
      </div>
    );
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
          <span className="info-value">
            {Number.isInteger(data.flight_time) ? data.flight_time : data.flight_time.toFixed(6)}s
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">最大高度</span>
          <span className="info-value">
            {Number.isInteger(data.max_height) ? data.max_height : data.max_height.toFixed(6)}m
          </span>
        </div>
        <div className="info-item">
          <span className="info-label">射程</span>
          <span className="info-value">
            {Number.isInteger(data.range) ? data.range : data.range.toFixed(6)}m
          </span>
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

export default forwardRef(ProjectileChart);
