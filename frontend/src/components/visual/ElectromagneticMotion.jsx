// ========================================
// ElectromagneticMotion.jsx
// p5.js visualization for charged particle motion in electromagnetic fields
// ========================================

import React, { useEffect, useRef, useState } from 'react';
import p5 from 'p5';
import useElectromagnetismStore from '@store/useElectromagnetismStore';
import { worldToCanvas } from '@utils/physicsCalculations';

function ElectromagneticMotion({ width = 800, height = 600 }) {
  const canvasRef = useRef(null);
  const p5Instance = useRef(null);

  const {
    fieldConfig,
    particleConfig,
    simStatus,
    derived,
    setCurrentStep,
    setSimulationPlaying,
  } = useElectromagnetismStore();

  const [showVectors, setShowVectors] = useState(true);
  const [showTrail, setShowTrail] = useState(true);
  const [trailLength, setTrailLength] = useState(100);

  useEffect(() => {
    if (!canvasRef.current) return;

    const sketch = (p) => {
      let worldBounds = { xMin: -1e-3, xMax: 1e-3, yMin: -1e-3, yMax: 1e-3 };

      p.setup = () => {
        p.createCanvas(width, height);
        p.frameRate(60);
      };

      p.draw = () => {
        p.background(255);

        // Update world bounds if trajectory data available
        if (simStatus.trajectoryData?.metadata?.world_bounds) {
          worldBounds = simStatus.trajectoryData.metadata.world_bounds;
        }

        // Draw field lines
        drawFieldLines(p, fieldConfig, worldBounds);

        // Draw trajectory trail
        if (showTrail && simStatus.trajectoryData) {
          drawTrajectory(p, simStatus.trajectoryData, simStatus.currentStep, worldBounds, trailLength);
        }

        // Draw current particle position
        if (simStatus.trajectoryData && simStatus.currentStep < simStatus.trajectoryData.points.length) {
          const point = simStatus.trajectoryData.points[simStatus.currentStep];
          const velocity = simStatus.trajectoryData.velocities[simStatus.currentStep];
          const force = simStatus.trajectoryData.forces[simStatus.currentStep];

          drawParticle(p, point, particleConfig.q, worldBounds);

          // Draw force vectors
          if (showVectors) {
            drawVectors(p, point, velocity, force, worldBounds);
          }
        }

        // Draw scale indicator
        drawScaleIndicator(p, worldBounds);

        // Draw info panel
        drawInfoPanel(p, simStatus, derived);

        // Auto-advance simulation if playing
        if (simStatus.playing && simStatus.trajectoryData) {
          const nextStep = simStatus.currentStep + 1;
          if (nextStep < simStatus.trajectoryData.points.length) {
            setCurrentStep(nextStep);
          } else {
            setSimulationPlaying(false);
          }
        }
      };

      // ========================================
      // Field Line Rendering
      // ========================================
      function drawFieldLines(p, config, bounds) {
        const { type, E, B } = config;

        if (type === 'uniform-electric' || type === 'combined') {
          drawUniformElectricField(p, E, bounds);
        }

        if (type === 'uniform-magnetic' || type === 'combined') {
          drawUniformMagneticField(p, B, bounds);
        }

        if (type === 'point-charge') {
          // TODO: Implement point charge field rendering
        }
      }

      function drawUniformElectricField(p, E, bounds) {
        const E_mag = Math.sqrt(E[0] ** 2 + E[1] ** 2);
        if (E_mag < 1e-10) return;

        p.stroke(255, 77, 79, 100); // Red with transparency
        p.strokeWeight(2);

        const spacing = 40; // pixels
        const arrowLength = 30;

        for (let x = 0; x < width; x += spacing) {
          for (let y = 0; y < height; y += spacing) {
            const angle = Math.atan2(E[1], E[0]);
            const endX = x + arrowLength * Math.cos(angle);
            const endY = y - arrowLength * Math.sin(angle); // Flip y

            p.line(x, y, endX, endY);

            // Arrow head
            const headSize = 6;
            const headAngle = Math.PI / 6;
            p.line(
              endX,
              endY,
              endX - headSize * Math.cos(angle - headAngle),
              endY + headSize * Math.sin(angle - headAngle)
            );
            p.line(
              endX,
              endY,
              endX - headSize * Math.cos(angle + headAngle),
              endY + headSize * Math.sin(angle + headAngle)
            );
          }
        }
      }

      function drawUniformMagneticField(p, B, bounds) {
        const B_mag = Math.sqrt(B[0] ** 2 + B[1] ** 2 + B[2] ** 2);
        if (B_mag < 1e-10) return;

        const spacing = 40;
        const symbolSize = 8;

        // Determine direction (into or out of page)
        const isOutOfPage = B[2] > 0;

        p.stroke(24, 144, 255); // Blue
        p.strokeWeight(2);
        p.noFill();

        for (let x = spacing / 2; x < width; x += spacing) {
          for (let y = spacing / 2; y < height; y += spacing) {
            if (isOutOfPage) {
              // Dot (⊙) - field out of page
              p.fill(24, 144, 255);
              p.circle(x, y, symbolSize);
            } else {
              // Cross (⊗) - field into page
              p.line(x - symbolSize / 2, y - symbolSize / 2, x + symbolSize / 2, y + symbolSize / 2);
              p.line(x - symbolSize / 2, y + symbolSize / 2, x + symbolSize / 2, y - symbolSize / 2);
            }
          }
        }
      }

      // ========================================
      // Particle Rendering
      // ========================================
      function drawParticle(p, point, charge, bounds) {
        const [canvasX, canvasY] = worldToCanvas(point.x, point.y, bounds, width, height);

        const isPositive = charge > 0;
        const radius = 10;

        if (isPositive) {
          // Positive charge: red solid circle
          p.fill(239, 68, 68);
          p.stroke(220, 38, 38);
          p.strokeWeight(2);
          p.circle(canvasX, canvasY, radius * 2);
        } else {
          // Negative charge: green hollow circle
          p.noFill();
          p.stroke(34, 197, 94);
          p.strokeWeight(2);
          p.circle(canvasX, canvasY, radius * 2);
        }
      }

      // ========================================
      // Trajectory Rendering
      // ========================================
      function drawTrajectory(p, data, currentStep, bounds, maxLength) {
        const points = data.points;
        const startIdx = Math.max(0, currentStep - maxLength);

        p.noFill();
        p.strokeWeight(2);

        for (let i = startIdx; i < currentStep; i++) {
          const point = points[i];
          const nextPoint = points[i + 1];
          if (!nextPoint) continue;

          // Fade older trail segments
          const age = currentStep - i;
          const opacity = Math.max(10, 255 * (1 - age / maxLength));

          p.stroke(100, 100, 255, opacity);

          const [x1, y1] = worldToCanvas(point.x, point.y, bounds, width, height);
          const [x2, y2] = worldToCanvas(nextPoint.x, nextPoint.y, bounds, width, height);

          p.line(x1, y1, x2, y2);
        }
      }

      // ========================================
      // Vector Rendering
      // ========================================
      function drawVectors(p, point, velocity, force, bounds) {
        const [canvasX, canvasY] = worldToCanvas(point.x, point.y, bounds, width, height);

        const scale = simStatus.trajectoryData?.metadata?.scale || 1e-6;

        // Velocity vector (green)
        const v_mag = velocity.v_mag;
        const v_scale = 50 / (v_mag || 1); // Scale to ~50px
        drawArrow(
          p,
          canvasX,
          canvasY,
          canvasX + velocity.vx * v_scale,
          canvasY - velocity.vy * v_scale,
          [34, 197, 94],
          'v'
        );

        // Force vector (yellow for electric, purple for magnetic)
        const f_mag = force.F_mag;
        const f_scale = 100 / (f_mag || 1e-18); // Scale to ~100px
        drawArrow(
          p,
          canvasX,
          canvasY,
          canvasX + force.Fx * f_scale,
          canvasY - force.Fy * f_scale,
          [168, 85, 247],
          'F'
        );
      }

      function drawArrow(p, x1, y1, x2, y2, color, label) {
        p.stroke(...color);
        p.strokeWeight(2);
        p.line(x1, y1, x2, y2);

        // Arrow head
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const headSize = 8;
        const headAngle = Math.PI / 6;

        p.line(
          x2,
          y2,
          x2 - headSize * Math.cos(angle - headAngle),
          y2 - headSize * Math.sin(angle - headAngle)
        );
        p.line(
          x2,
          y2,
          x2 - headSize * Math.cos(angle + headAngle),
          y2 - headSize * Math.sin(angle + headAngle)
        );

        // Label
        p.noStroke();
        p.fill(...color);
        p.textSize(12);
        p.textAlign(p.CENTER);
        p.text(label, x2 + 15, y2 - 5);
      }

      // ========================================
      // UI Elements
      // ========================================
      function drawScaleIndicator(p, bounds) {
        const scale = simStatus.trajectoryData?.metadata?.scale || 1e-6;
        const scaleText = formatScale(scale);

        p.fill(0);
        p.noStroke();
        p.textSize(12);
        p.textAlign(p.LEFT);
        p.text(`Scale: ${scaleText}`, 10, height - 10);
      }

      function drawInfoPanel(p, status, derived) {
        if (!status.trajectoryData) return;

        const currentPoint = status.trajectoryData.points[status.currentStep];
        if (!currentPoint) return;

        const info = [
          `Time: ${currentPoint.t.toExponential(2)} s`,
          `Step: ${status.currentStep} / ${status.trajectoryData.points.length}`,
          derived.gyroradius > 0 ? `R: ${derived.gyroradius.toExponential(2)} m` : '',
          derived.period > 0 ? `T: ${derived.period.toExponential(2)} s` : '',
        ].filter(Boolean);

        p.fill(255, 255, 255, 200);
        p.noStroke();
        p.rect(10, 10, 200, info.length * 20 + 10);

        p.fill(0);
        p.textSize(12);
        p.textAlign(p.LEFT);
        info.forEach((line, i) => {
          p.text(line, 15, 25 + i * 20);
        });
      }

      function formatScale(scale) {
        if (scale >= 1) return `1px = ${scale.toFixed(2)}m`;
        if (scale >= 1e-3) return `1px = ${(scale * 1e3).toFixed(2)}mm`;
        if (scale >= 1e-6) return `1px = ${(scale * 1e6).toFixed(2)}μm`;
        return `1px = ${scale.toExponential(2)}m`;
      }
    };

    p5Instance.current = new p5(sketch, canvasRef.current);

    return () => {
      if (p5Instance.current) {
        p5Instance.current.remove();
      }
    };
  }, [width, height, fieldConfig, particleConfig, simStatus, derived, showVectors, showTrail, trailLength]);

  return (
    <div className="electromagnetic-motion">
      <div ref={canvasRef} />
      <div className="controls" style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
        <label>
          <input
            type="checkbox"
            checked={showVectors}
            onChange={(e) => setShowVectors(e.target.checked)}
          />
          Show Vectors
        </label>
        <label>
          <input
            type="checkbox"
            checked={showTrail}
            onChange={(e) => setShowTrail(e.target.checked)}
          />
          Show Trail
        </label>
        <label>
          Trail Length:
          <input
            type="range"
            min="10"
            max="500"
            value={trailLength}
            onChange={(e) => setTrailLength(parseInt(e.target.value))}
            style={{ marginLeft: '5px' }}
          />
          {trailLength}
        </label>
      </div>
    </div>
  );
}

export default ElectromagneticMotion;
