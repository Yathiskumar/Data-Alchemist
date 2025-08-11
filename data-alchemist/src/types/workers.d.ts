export interface Worker {
  WorkerID: string;
  WorkerName: string;
  Skills: string; 
  AvailableSlots: string; 
  MaxLoadPerPhase: number;
  WorkerGroup: string;
  QualificationLevel: number;
}