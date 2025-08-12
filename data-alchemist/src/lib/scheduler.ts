export function generateSchedule(clients: any[], workers: any[], tasks: any[]) {
  let schedule: any[] = [];
  let workerPhaseLoad: Record<string, Record<number, number>> = {};
  let taskPhaseCount: Record<string, Record<number, number>> = {};

  // Sort clients by priority (lower number = higher priority)
  const sortedClients = [...clients].sort(
    (a, b) => a.PriorityLevel - b.PriorityLevel
  );

  for (const client of sortedClients) {
    // Split & clean requested tasks
    const requestedTasks = (client.RequestedTaskIDs || "")
      .split(",")
      .map((t: string) => t.trim())
      .filter(Boolean);

    for (const taskId of requestedTasks) {
      const task = tasks.find((t) => t.TaskID === taskId);
      if (!task) continue; // Skip invalid TaskID

      // Find workers with all required skills
      const taskSkills = (task.RequiredSkills || "")
        .split(",")
        .map((s: string) => s.trim());

      const matchingWorkers = workers.filter((w) => {
        const workerSkills = (w.Skills || "")
          .split(",")
          .map((s: string) => s.trim());
        return taskSkills.every((skill: any) => workerSkills.includes(skill));
      });

      let assigned = false;

      // Try each worker until one can take the task
      for (const worker of matchingWorkers) {
        // Parse available slots
        let availablePhases: number[] = [];
        try {
          availablePhases = JSON.parse(worker.AvailableSlots);
        } catch {
          if (typeof worker.AvailableSlots === "string" && worker.AvailableSlots.includes("-")) {
            const [start, end] = worker.AvailableSlots.split("-").map(Number);
            availablePhases = Array.from({ length: end - start + 1 }, (_, i) => start + i);
          } else {
            availablePhases = [Number(worker.AvailableSlots)];
          }
        }

        // Parse preferred phases
        let preferredPhases: number[] = [];
        if (Array.isArray(task.PreferredPhases)) {
          preferredPhases = task.PreferredPhases;
        } else if (typeof task.PreferredPhases === "string") {
          if (task.PreferredPhases.includes("-")) {
            const [start, end] = task.PreferredPhases.split("-").map(Number);
            preferredPhases = Array.from({ length: end - start + 1 }, (_, i) => start + i);
          } else {
            try {
              preferredPhases = JSON.parse(task.PreferredPhases);
            } catch {
              preferredPhases = [Number(task.PreferredPhases)];
            }
          }
        }

        // Valid phases = intersection of available slots & preferred phases
        const validPhases = preferredPhases.length
          ? availablePhases.filter((p) => preferredPhases.includes(p))
          : availablePhases;

        for (const phase of validPhases) {
          // Check worker load
          if (
            (workerPhaseLoad[worker.WorkerID]?.[phase] || 0) >=
            Number(worker.MaxLoadPerPhase || 1)
          )
            continue;

          // Check task concurrency
          if (
            (taskPhaseCount[task.TaskID]?.[phase] || 0) >=
            Number(task.MaxConcurrent || 1)
          )
            continue;

          const startPhase = phase;
          const endPhase = startPhase + (Number(task.Duration) - 1);

          schedule.push({
            ScheduleID: `S${schedule.length + 1}`,
            ClientID: client.ClientID,
            ClientName: client.ClientName,
            WorkerID: worker.WorkerID,
            WorkerName: worker.WorkerName,
            TaskID: task.TaskID,
            TaskName: task.TaskName,
            StartPhase: startPhase,
            EndPhase: endPhase,
          });

          // Update load tracking for all phases in task duration
          for (let p = startPhase; p <= endPhase; p++) {
            workerPhaseLoad[worker.WorkerID] =
              workerPhaseLoad[worker.WorkerID] || {};
            workerPhaseLoad[worker.WorkerID][p] =
              (workerPhaseLoad[worker.WorkerID][p] || 0) + 1;

            taskPhaseCount[task.TaskID] = taskPhaseCount[task.TaskID] || {};
            taskPhaseCount[task.TaskID][p] =
              (taskPhaseCount[task.TaskID][p] || 0) + 1;
          }

          assigned = true;
          break; // Stop after assigning
        }

        if (assigned) break; // Stop trying workers for this task
      }
    }
  }

  return schedule;
}
