// src/lib/scheduler.ts

interface Client {
  ClientID: string;
  PriorityLevel: number;
  RequestedTaskIDs: string;
}

interface Worker {
  WorkerID: string;
  AvailableSlots: string; // stored as JSON string, e.g. ["S1","S2"]
  MaxConcurrent: number;
}

interface Task {
  TaskID: string;
  Duration: number;
}

export interface ScheduleRow {
  ClientID: string;
  TaskID: string;
  WorkerID: string;
  SlotID: string;
}
// lib/scheduler.ts
export function generateSchedule(clients: any[], workers: any[], tasks: any[]) {
  const schedule: any[] = [];

  if (!clients.length || !workers.length || !tasks.length) {
    console.warn("⚠️ Missing data in scheduler.");
    return schedule;
  }

  console.log("📅 Starting schedule generation...");

  let workerIndex = 0;
  let taskIndex = 0;

  clients.forEach((client, idx) => {
    // Pick a worker and task in round-robin fashion
    const worker = workers[workerIndex];
    const task = tasks[taskIndex];

    if (worker && task) {
      schedule.push({
        ScheduleID: `S${idx + 1}`,
        ClientID: client.ClientID || `C${idx + 1}`,
        ClientName: client.ClientName || "Unknown Client",
        WorkerID: worker.WorkerID || `W${workerIndex + 1}`,
        WorkerName: worker.WorkerName || "Unknown Worker",
        TaskID: task.TaskID || `T${taskIndex + 1}`,
        TaskName: task.TaskName || "Unknown Task",
        Phase: 1,
      });
    }

    // Move to next worker and task
    workerIndex = (workerIndex + 1) % workers.length;
    taskIndex = (taskIndex + 1) % tasks.length;
  });

  console.log("✅ Schedule generated with", schedule.length, "rows.");
  return schedule;
}
