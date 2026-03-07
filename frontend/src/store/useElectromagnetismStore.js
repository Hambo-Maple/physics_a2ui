// ========================================
// useElectromagnetismStore.js
// Zustand store for electromagnetic particle motion simulation
// ========================================

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

const useElectromagnetismStore = create(
  devtools(
    (set, get) => ({
      // ========================================
      // Field Configuration
      // ========================================
      fieldConfig: {
        type: 'uniform-magnetic', // 'uniform-electric' | 'uniform-magnetic' | 'combined' | 'point-charge'
        E: [0, 0, 0], // Electric field [Ex, Ey, Ez] (N/C)
        B: [0, 0, 0.1], // Magnetic field [Bx, By, Bz] (T)
      },

      // ========================================
      // Particle Configuration
      // ========================================
      particleConfig: {
        q: 1.6e-19, // Charge (C) - default: proton
        m: 1.67e-27, // Mass (kg) - default: proton
        v0: [1e6, 0, 0], // Initial velocity [vx, vy, vz] (m/s)
        pos0: [0, 0, 0], // Initial position [x, y, z] (m)
      },

      // ========================================
      // Simulation Status
      // ========================================
      simStatus: {
        playing: false,
        currentStep: 0,
        trajectoryData: null, // Full trajectory from backend
        canvasScale: 1e-6, // meters per pixel
        dt: 1e-9, // time step (s)
        maxSteps: 5000,
      },

      // ========================================
      // Derived State (Auto-calculated)
      // ========================================
      derived: {
        gyroradius: 0, // R = mv/(qB)
        period: 0, // T = 2πm/(qB)
        angularFrequency: 0, // ω = qB/m
        speed: 0, // v = √(vx²+vy²+vz²)
      },

      // ========================================
      // UI State
      // ========================================
      loading: false,
      error: null,

      // ========================================
      // Actions: Field Configuration
      // ========================================
      updateFieldConfig: (updates) => {
        set((state) => {
          const newFieldConfig = { ...state.fieldConfig, ...updates };
          const newDerived = calculateDerived(state.particleConfig, newFieldConfig);

          return {
            fieldConfig: newFieldConfig,
            derived: newDerived,
          };
        });
      },

      setFieldType: (type) => {
        set((state) => ({
          fieldConfig: { ...state.fieldConfig, type },
        }));
      },

      setElectricField: (E) => {
        set((state) => {
          const newFieldConfig = { ...state.fieldConfig, E };
          const newDerived = calculateDerived(state.particleConfig, newFieldConfig);

          return {
            fieldConfig: newFieldConfig,
            derived: newDerived,
          };
        });
      },

      setMagneticField: (B) => {
        set((state) => {
          const newFieldConfig = { ...state.fieldConfig, B };
          const newDerived = calculateDerived(state.particleConfig, newFieldConfig);

          return {
            fieldConfig: newFieldConfig,
            derived: newDerived,
          };
        });
      },

      // ========================================
      // Actions: Particle Configuration
      // ========================================
      updateParticleConfig: (updates) => {
        set((state) => {
          const newParticleConfig = { ...state.particleConfig, ...updates };
          const newDerived = calculateDerived(newParticleConfig, state.fieldConfig);

          return {
            particleConfig: newParticleConfig,
            derived: newDerived,
          };
        });
      },

      setCharge: (q) => {
        set((state) => {
          const newParticleConfig = { ...state.particleConfig, q };
          const newDerived = calculateDerived(newParticleConfig, state.fieldConfig);

          return {
            particleConfig: newParticleConfig,
            derived: newDerived,
          };
        });
      },

      setMass: (m) => {
        set((state) => {
          const newParticleConfig = { ...state.particleConfig, m };
          const newDerived = calculateDerived(newParticleConfig, state.fieldConfig);

          return {
            particleConfig: newParticleConfig,
            derived: newDerived,
          };
        });
      },

      setInitialVelocity: (v0) => {
        set((state) => {
          const newParticleConfig = { ...state.particleConfig, v0 };
          const newDerived = calculateDerived(newParticleConfig, state.fieldConfig);

          return {
            particleConfig: newParticleConfig,
            derived: newDerived,
          };
        });
      },

      setInitialPosition: (pos0) => {
        set((state) => ({
          particleConfig: { ...state.particleConfig, pos0 },
        }));
      },

      // ========================================
      // Actions: Simulation Control
      // ========================================
      setSimulationPlaying: (playing) => {
        set((state) => ({
          simStatus: { ...state.simStatus, playing },
        }));
      },

      setCurrentStep: (step) => {
        set((state) => ({
          simStatus: { ...state.simStatus, currentStep: step },
        }));
      },

      setTrajectoryData: (data) => {
        set((state) => ({
          simStatus: { ...state.simStatus, trajectoryData: data },
        }));
      },

      resetSimulation: () => {
        set((state) => ({
          simStatus: {
            ...state.simStatus,
            playing: false,
            currentStep: 0,
            trajectoryData: null,
          },
        }));
      },

      // ========================================
      // Actions: Preset Scenarios
      // ========================================
      loadPreset: (presetName) => {
        const presets = {
          'velocity-selector': {
            fieldConfig: {
              type: 'combined',
              E: [0, 100, 0], // 100 N/C upward
              B: [0, 0, 0.1], // 0.1 T into page
            },
            particleConfig: {
              q: 1.6e-19, // proton
              m: 1.67e-27,
              v0: [1000, 0, 0], // 1000 m/s rightward
              pos0: [0, 0, 0],
            },
          },
          'cyclotron': {
            fieldConfig: {
              type: 'uniform-magnetic',
              E: [0, 0, 0],
              B: [0, 0, 1.0], // 1 T
            },
            particleConfig: {
              q: 1.6e-19, // proton
              m: 1.67e-27,
              v0: [1e5, 0, 0], // 100 km/s
              pos0: [0, 0, 0],
            },
          },
          'magnetic-deflection': {
            fieldConfig: {
              type: 'uniform-magnetic',
              E: [0, 0, 0],
              B: [0, 0, 0.1], // 0.1 T
            },
            particleConfig: {
              q: 1.6e-19, // proton
              m: 1.67e-27,
              v0: [1e6, 0, 0], // 1000 km/s
              pos0: [0, 0, 0],
            },
          },
          'electron-circular': {
            fieldConfig: {
              type: 'uniform-magnetic',
              E: [0, 0, 0],
              B: [0, 0, 0.01], // 0.01 T
            },
            particleConfig: {
              q: -1.6e-19, // electron
              m: 9.11e-31,
              v0: [1e7, 0, 0], // 10,000 km/s
              pos0: [0, 0, 0],
            },
          },
        };

        const preset = presets[presetName];
        if (preset) {
          set((state) => {
            const newDerived = calculateDerived(preset.particleConfig, preset.fieldConfig);
            return {
              fieldConfig: preset.fieldConfig,
              particleConfig: preset.particleConfig,
              derived: newDerived,
              simStatus: {
                ...state.simStatus,
                playing: false,
                currentStep: 0,
                trajectoryData: null,
              },
            };
          });
        }
      },

      // ========================================
      // Actions: Loading & Error
      // ========================================
      setLoading: (loading) => set({ loading }),
      setError: (error) => set({ error }),
      clearError: () => set({ error: null }),
    }),
    { name: 'ElectromagnetismStore' }
  )
);

// ========================================
// Helper: Calculate Derived State
// ========================================
function calculateDerived(particleConfig, fieldConfig) {
  const { q, m, v0 } = particleConfig;
  const { B } = fieldConfig;

  // Calculate speed: v = √(vx²+vy²+vz²)
  const speed = Math.sqrt(v0[0] ** 2 + v0[1] ** 2 + v0[2] ** 2);

  // Calculate B magnitude
  const B_mag = Math.sqrt(B[0] ** 2 + B[1] ** 2 + B[2] ** 2);

  // Only calculate if q≠0 and B≠0
  if (Math.abs(q) > 1e-30 && B_mag > 1e-10) {
    // Gyroradius: R = mv/(qB)
    const gyroradius = (m * speed) / (Math.abs(q) * B_mag);

    // Period: T = 2πm/(qB)
    const period = (2 * Math.PI * m) / (Math.abs(q) * B_mag);

    // Angular frequency: ω = qB/m
    const angularFrequency = (Math.abs(q) * B_mag) / m;

    return {
      gyroradius,
      period,
      angularFrequency,
      speed,
    };
  }

  return {
    gyroradius: 0,
    period: 0,
    angularFrequency: 0,
    speed,
  };
}

export default useElectromagnetismStore;
