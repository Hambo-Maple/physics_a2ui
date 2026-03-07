// ========================================
// 路由配置模块
// 功能：定义应用路由结构
// ========================================

import { createBrowserRouter, Navigate } from 'react-router-dom';

// Layout
import App from './App';

// Pages
import HomePage from '@pages/HomePage';
import VisualHome from '@pages/visual/VisualHome';
import MechanicsVisual from '@pages/visual/MechanicsVisual';
import ElectromagnetismVisual from '@pages/visual/ElectromagnetismVisual';
import ForceAnalysisInteractive from '@pages/visual/ForceAnalysisInteractive';
import ElectromagneticMotionPage from '@pages/visual/ElectromagneticMotionPage';

// Error Page
import ErrorPage from '@pages/ErrorPage';

// ========================================
// 路由配置
// ========================================

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'visual',
        element: <VisualHome />,
      },
      {
        path: 'visual/mechanics',
        element: <MechanicsVisual />,
      },
      {
        path: 'visual/electromagnetism',
        element: <ElectromagnetismVisual />,
      },
      {
        path: 'visual/mechanics/force-interactive',
        element: <ForceAnalysisInteractive />,
      },
      {
        path: 'visual/electromagnetism/electromagnetic-motion',
        element: <ElectromagneticMotionPage />,
      },
      // 兜底重定向
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);

// ========================================
// 场景子路由配置（用于组件内部导航）
// ========================================

export const mechanicsScenarios = [
  { id: 'projectile', name: '平抛运动', path: '/visual/mechanics?scenario=projectile' },
  { id: 'force-analysis', name: '受力分析', path: '/visual/mechanics?scenario=force-analysis' },
  { id: 'force-interactive', name: '交互式受力分析', path: '/visual/mechanics/force-interactive' },
  { id: 'newton', name: '牛顿定律', path: '/visual/mechanics?scenario=newton' },
];

export const electromagnetismScenarios = [
  { id: 'electric-field', name: '电场线', path: '/visual/electromagnetism?scenario=electric-field' },
  { id: 'circuit', name: '电路模拟', path: '/visual/electromagnetism?scenario=circuit' },
  { id: 'ohm', name: '欧姆定律', path: '/visual/electromagnetism?scenario=ohm' },
  { id: 'electromagnetic-motion', name: '带电粒子运动', path: '/visual/electromagnetism/electromagnetic-motion' },
];

export default router;
