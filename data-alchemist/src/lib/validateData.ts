export interface ValidationError {
  type: string;
  message: string;
  rowIndex: number;
  column?: string;
}

export function validateClients(clients: any[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const ids = new Set<string>();

  clients.forEach((client, index) => {
    if (!client.ClientID) {
      errors.push({ type: 'MissingID', message: 'ClientID is missing', rowIndex: index, column: 'ClientID' });
    }
    if (ids.has(client.ClientID)) {
      errors.push({ type: 'DuplicateID', message: `Duplicate ClientID: ${client.ClientID}`, rowIndex: index, column: 'ClientID' });
    } else {
      ids.add(client.ClientID);
    }
    if (client.PriorityLevel < 1 || client.PriorityLevel > 5) {
      errors.push({ type: 'PriorityOutOfRange', message: `PriorityLevel must be 1-5`, rowIndex: index, column: 'PriorityLevel' });
    }
    try {
      JSON.parse(client.AttributesJSON);
    } catch {
      errors.push({ type: 'InvalidJSON', message: 'AttributesJSON is invalid', rowIndex: index, column: 'AttributesJSON' });
    }
  });

  return errors;
}


export function validateWorkers(workers: any[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const ids = new Set<string>();

  workers.forEach((worker, index) => {
    if (!worker.WorkerID) {
      errors.push({ type: 'MissingID', message: 'WorkerID is missing', rowIndex: index, column: 'WorkerID' });
    }
    if (ids.has(worker.WorkerID)) {
      errors.push({ type: 'DuplicateID', message: `Duplicate WorkerID: ${worker.WorkerID}`, rowIndex: index, column: 'WorkerID' });
    } else {
      ids.add(worker.WorkerID);
    }
    if (isNaN(Number(worker.MaxLoadPerPhase)) || Number(worker.MaxLoadPerPhase) < 1) {
      errors.push({ type: 'InvalidMaxLoad', message: 'MaxLoadPerPhase must be a positive number', rowIndex: index, column: 'MaxLoadPerPhase' });
    }
    try {
      JSON.parse(worker.AvailableSlots.replace(/'/g, '"'));
    } catch {
      errors.push({ type: 'InvalidSlots', message: 'AvailableSlots must be a valid JSON array', rowIndex: index, column: 'AvailableSlots' });
    }
  });

  return errors;
}

export function validateTasks(tasks: any[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const ids = new Set<string>();

  tasks.forEach((task, index) => {
    if (!task.TaskID) {
      errors.push({ type: 'MissingID', message: 'TaskID is missing', rowIndex: index, column: 'TaskID' });
    }
    if (ids.has(task.TaskID)) {
      errors.push({ type: 'DuplicateID', message: `Duplicate TaskID: ${task.TaskID}`, rowIndex: index, column: 'TaskID' });
    } else {
      ids.add(task.TaskID);
    }
    if (isNaN(Number(task.Duration)) || Number(task.Duration) < 1) {
      errors.push({ type: 'InvalidDuration', message: 'Duration must be >= 1', rowIndex: index, column: 'Duration' });
    }
    if (isNaN(Number(task.MaxConcurrent)) || Number(task.MaxConcurrent) < 1) {
      errors.push({ type: 'InvalidMaxConcurrent', message: 'MaxConcurrent must be >= 1', rowIndex: index, column: 'MaxConcurrent' });
    }
  });

  return errors;
}

