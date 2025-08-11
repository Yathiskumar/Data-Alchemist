export interface Task {
  TaskID: string;
  TaskName: string;
  Category: string;
  Duration: number; 
  RequiredSkills: string; 
  PreferredPhases: string; 
  MaxConcurrent: number;
}
