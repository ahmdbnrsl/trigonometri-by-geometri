export interface VisualizationSettingsState {
  showReferenceTriangle: boolean;
  showGrid: boolean;
  showAxisNumbers: boolean;
  showSideNames: boolean;
  showExactValues: boolean;
  showDecimalApprox: boolean;
  showMainAngleArc: boolean;
  showReferenceAngleArc: boolean;
  showArcLength: boolean;
}

export const DEFAULT_VIS_SETTINGS: VisualizationSettingsState = {
  showReferenceTriangle: true,
  showGrid: true,
  showAxisNumbers: true,
  showSideNames: true,
  showExactValues: true,
  showDecimalApprox: true,
  showMainAngleArc: true,
  showReferenceAngleArc: true,
  showArcLength: false,
};
