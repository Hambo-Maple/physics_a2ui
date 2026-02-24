// ========================================
// 牛顿定律演示组件
// ========================================

function NewtonLawsDemo({ data, isPlaying, onPlayPause }) {
  if (!data) {
    return <div className="loading-placeholder">加载中...</div>;
  }

  // 根据演示类型渲染不同组件
  const getLawComponent = () => {
    if (data.demo?.scenario?.includes('惯性') || data.demo?.scenario?.includes('冰球')) {
      return <NewtonFirstLaw data={data} isPlaying={isPlaying} onPlayPause={onPlayPause} />;
    } else if (data.demo?.scenario?.includes('推箱子')) {
      return <NewtonSecondLaw data={data} isPlaying={isPlaying} onPlayPause={onPlayPause} />;
    } else if (data.demo?.scenario?.includes('墙')) {
      return <NewtonThirdLaw data={data} />;
    }
    return <NewtonSecondLaw data={data} isPlaying={isPlaying} onPlayPause={onPlayPause} />;
  };

  return (
    <div className="visual-display-content">
      <div className="visual-header">
        <h2>{data.title}</h2>
      </div>

      <div className="newton-demo-container">
        <p className="newton-description">{data.description}</p>

        <div className="newton-demo-content">
          {getLawComponent()}
        </div>

        {data.demo?.formulas && (
          <div className="formulas">
            <div className="formula-item">{data.demo.formulas}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// 第一定律组件
function NewtonFirstLaw({ data, isPlaying, onPlayPause }) {
  return (
    <div className="newton-law-demo">
      <h3>{data.demo?.scenario || '冰球在光滑冰面上滑动'}</h3>
      <div className="demo-scenario">
        <div className="ice-rink">
          <div className={`puck ${isPlaying ? 'moving' : ''}`}>冰球</div>
        </div>
      </div>
      <p>物体在不受外力时，保持静止或匀速直线运动</p>
    </div>
  );
}

// 第二定律组件
function NewtonSecondLaw({ data, isPlaying, onPlayPause }) {
  return (
    <div className="newton-law-demo">
      <h3>{data.demo?.scenario || '推箱子'}</h3>
      <div className="demo-scenario">
        <div className="box-scenario">
          <div className="box">箱子 {data.demo?.parameters?.mass || 10}kg</div>
          <div className={`force-arrow ${isPlaying ? 'pushing' : ''}`}>
            力: {data.demo?.parameters?.force || 50}N
          </div>
        </div>
      </div>
      {data.demo?.calculation && (
        <div className="calculation">
          <p>{data.demo.calculation.acceleration}</p>
          <p>{data.demo.calculation.velocity_after_2s}</p>
        </div>
      )}
    </div>
  );
}

// 第三定律组件
function NewtonThirdLaw({ data }) {
  return (
    <div className="newton-law-demo">
      <h3>{data.demo?.scenario || '人推墙'}</h3>
      <div className="demo-scenario">
        <div className="wall-scenario">
          <div className="person">人</div>
          <div className="wall">墙</div>
          <div className="action-force">作用力</div>
          <div className="reaction-force">反作用力</div>
        </div>
      </div>
      <p>作用力与反作用力大小相等、方向相反</p>
    </div>
  );
}

export default NewtonLawsDemo;
