export interface Rule {
  type: string; 
  tasks?: string[];
  clientGroup?: string;
  workerGroup?: string;
  minCommonSlots?: number;
  maxSlotsPerPhase?: number;
  allowedPhases?: number[];
  regex?: string;
  parameters?: Record<string, any>;
}
