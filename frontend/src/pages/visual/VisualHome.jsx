// ========================================
// 可视化首页组件
// 功能：展示可视化分类（力学/电磁学），选择进入具体可视化页面
// ========================================

import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import '@styles/visual.css';

function VisualHome() {
  const categories = [
    {
      id: 'mechanics',
      name: '力学',
      icon: '⚙️',
      description: '探索物体的运动规律和受力情况',
      scenarios: [
        { id: 'projectile', name: '平抛运动', description: '模拟物体平抛运动轨迹' },
        { id: 'force-analysis', name: '受力分析', description: '分析物体受力情况' },
        { id: 'force-interactive', name: '交互式受力分析', description: '交互式探索物体受力与运动', isDirect: true },
        { id: 'newton', name: '牛顿定律', description: '牛顿三大定律演示' },
      ],
    },
    {
      id: 'electromagnetism',
      name: '电磁学',
      icon: '⚡',
      description: '理解电场、电路和电磁现象',
      scenarios: [
        { id: 'electric-field', name: '电场线', description: '显示电荷产生的电场线分布' },
        { id: 'circuit', name: '电路模拟', description: '串联/并联电路模拟' },
        { id: 'ohm', name: '欧姆定律', description: '欧姆定律演示' },
      ],
    },
  ];

  return (
    <div className="visual-home-page">
      <div className="visual-home-container">
        <header className="visual-home-header">
          <Sparkles size={32} />
          <div>
            <h1>物理可视化</h1>
            <p>通过交互式演示深入理解物理概念</p>
          </div>
        </header>

        <div className="categories-grid">
          {categories.map((category) => (
            <div key={category.id} className="category-card">
              <div className="category-header">
                <span className="category-icon">{category.icon}</span>
                <h2>{category.name}</h2>
              </div>
              <p className="category-description">{category.description}</p>

              <ul className="scenario-list">
                {category.scenarios.map((scenario) => (
                  <li key={scenario.id} className="scenario-item">
                    <Link
                      to={scenario.isDirect ? `/visual/${category.id}/${scenario.id}` : `/visual/${category.id}`}
                      className="scenario-link"
                    >
                      <div className="scenario-info">
                        <span className="scenario-name">{scenario.name}</span>
                        <span className="scenario-desc">{scenario.description}</span>
                      </div>
                      <ArrowRight size={18} />
                    </Link>
                  </li>
                ))}
              </ul>

              <Link
                to={`/visual/${category.id}`}
                className="category-enter-btn"
              >
                进入 {category.name} 可视化
                <ArrowRight size={18} />
              </Link>
            </div>
          ))}
        </div>

        <div className="visual-home-footer">
          <p>💡 提示：你也可以在对话中让 AI 推荐相关可视化演示</p>
        </div>
      </div>
    </div>
  );
}

export default VisualHome;
