"use client";

import { useState } from "react";
import FileUploader from "../components/FileUploader";
import DataGridTable from "../components/DataGridTable";
import {
  validateClients,
  validateWorkers,
  validateTasks,
  ValidationError,
} from "../lib/validateData";
import { generateSchedule } from "../lib/scheduler";
import Papa from "papaparse";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";


export default function Home() {
  const [clients, setClients] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  const [clientErrors, setClientErrors] = useState<ValidationError[]>([]);
  const [workerErrors, setWorkerErrors] = useState<ValidationError[]>([]);
  const [taskErrors, setTaskErrors] = useState<ValidationError[]>([]);

  const [selectedError, setSelectedError] = useState<ValidationError | null>(null);
  const [schedule, setSchedule] = useState<any[]>([]);

  const [aiRules, setAiRules] = useState<any | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);


  // Rules state
  const [allocationStrategy, setAllocationStrategy] = useState("priority-based");
  const [clientPriorityWeight, setClientPriorityWeight] = useState(0.6);
  const [workerLoadBalanceWeight, setWorkerLoadBalanceWeight] = useState(0.4);
  const [maxTasksPerWorker, setMaxTasksPerWorker] = useState(5);
  const [phases, setPhases] = useState(3);
  const [notes, setNotes] = useState(
    "These are default placeholder rules. Replace with actual rule settings."
  );

  /* ---------- parsing handler ---------- */
  const handleParsedData = (type: string, data: any[]) => {
    if (type === "clients") {
      const errors = validateClients(data);
      setClients(data);
      setClientErrors(errors);
    }
    if (type === "workers") {
      const errors = validateWorkers(data);
      setWorkers(data);
      setWorkerErrors(errors);
    }
    if (type === "tasks") {
      const errors = validateTasks(data);
      setTasks(data);
      setTaskErrors(errors);
    }
  };

  const handleAISuggestRules = async () => {
  try {
    const res = await fetch("/api/suggest-rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clients, workers, tasks }),
    });

    if (!res.ok) throw new Error(`Error: ${res.statusText}`);

    const data = await res.json();
    console.log("AI Suggested Rules:", data.rules);

    // Update rules state in UI
    setAllocationStrategy(data.rules.allocationStrategy || allocationStrategy);
    setClientPriorityWeight(data.rules.clientPriorityWeight || clientPriorityWeight);
    setWorkerLoadBalanceWeight(data.rules.workerLoadBalanceWeight || workerLoadBalanceWeight);
    setMaxTasksPerWorker(data.rules.maxTasksPerWorker || maxTasksPerWorker);
    setPhases(data.rules.phases || phases);
    setNotes(data.rules.notes || notes);

  } catch (err) {
    console.error("Error fetching AI rules:", err);
    alert("Failed to get AI suggestions. Try again later.");
  }
};



  /* ---------- helper: determine dataset from error ---------- */
  function datasetForError(err: ValidationError | null) {
    if (!err) return null;
    if (clientErrors.includes(err)) {
      return {
        key: "clients",
        data: clients,
        setData: setClients,
        validate: validateClients,
        setErrors: setClientErrors,
        errors: clientErrors,
      };
    }
    if (workerErrors.includes(err)) {
      return {
        key: "workers",
        data: workers,
        setData: setWorkers,
        validate: validateWorkers,
        setErrors: setWorkerErrors,
        errors: workerErrors,
      };
    }
    if (taskErrors.includes(err)) {
      return {
        key: "tasks",
        data: tasks,
        setData: setTasks,
        validate: validateTasks,
        setErrors: setTaskErrors,
        errors: taskErrors,
      };
    }
    return null;
  }

  /* ---------- type-safe cell write helper ---------- */
  function normalizeValueForColumn(column: string, value: any) {
    const numCols = new Set([
      "PriorityLevel",
      "Duration",
      "MaxConcurrent",
      "MaxLoadPerPhase",
    ]);
    if (numCols.has(column)) {
      const n = Number(value);
      return Number.isNaN(n) ? value : n;
    }
    return value;
  }

  /* ---------- when user edits a cell directly in grid ---------- */
  const handleCellValueChanged = (
    datasetKey: "clients" | "workers" | "tasks",
    rowIndex: number,
    column: string,
    newValue: any
  ) => {
    let newData: any[] = [];
    let setData: (d: any[]) => void = () => {};
    let validateFn: (d: any[]) => ValidationError[] = () => [];
    let setErrors: (errs: ValidationError[]) => void = () => {};

    if (datasetKey === "clients") {
      newData = [...clients];
      setData = setClients;
      validateFn = validateClients;
      setErrors = setClientErrors;
    } else if (datasetKey === "workers") {
      newData = [...workers];
      setData = setWorkers;
      validateFn = validateWorkers;
      setErrors = setWorkerErrors;
    } else {
      newData = [...tasks];
      setData = setTasks;
      validateFn = validateTasks;
      setErrors = setTaskErrors;
    }

    newData[rowIndex] = { ...newData[rowIndex] };
    newData[rowIndex][column] = normalizeValueForColumn(column, newValue);

    setData(newData);
    const newErrs = validateFn(newData);
    setErrors(newErrs);

    if (
      selectedError &&
      selectedError.rowIndex === rowIndex &&
      selectedError.column === column
    ) {
      setSelectedError(null);
    }
  };

  /* ---------- suggestions generator ---------- */
  function getSuggestionForError(err: ValidationError | null) {
    if (!err) return "";
    const r = err.rowIndex;
    switch (err.type) {
      case "MissingID":
        if (err.column?.toLowerCase().includes("client")) return `C${r + 1}`;
        if (err.column?.toLowerCase().includes("worker")) return `W${r + 1}`;
        if (err.column?.toLowerCase().includes("task")) return `T${r + 1}`;
        return `${err.column?.slice(0, 1).toUpperCase()}${r + 1}`;
      case "DuplicateID":
        return `${err.message.split(":").pop()?.trim() || "ID"}_1`;
      case "PriorityOutOfRange":
        return 3;
      case "InvalidJSON":
        return "{}";
      case "InvalidSlots":
        return '[1]';
      case "InvalidDuration":
        return 1;
      case "InvalidMaxConcurrent":
        return 1;
      default:
        return "";
    }
  }

  /* ---------- apply suggestion to single cell ---------- */
  const applySuggestionToCell = (err: ValidationError | null) => {
    if (!err) return;
    const ds = datasetForError(err);
    if (!ds) return;

    const suggestion = getSuggestionForError(err);
    if (suggestion === "") {
      alert("No automatic suggestion available for this error.");
      return;
    }

    const newData = [...ds.data];
    newData[err.rowIndex] = { ...newData[err.rowIndex] };
    newData[err.rowIndex][err.column!] = normalizeValueForColumn(
      err.column || "",
      suggestion
    );

    ds.setData(newData);
    ds.setErrors(ds.validate(newData));
    setSelectedError(null);
  };

  /* ---------- apply suggestion to all similar errors ---------- */
  const applySuggestionToAllSimilar = (err: ValidationError | null) => {
    if (!err) return;
    const ds = datasetForError(err);
    if (!ds) return;

    const suggestion = getSuggestionForError(err);
    if (suggestion === "") {
      alert("No automatic suggestion available for this error type.");
      return;
    }

    const newData = [...ds.data];
    ds.errors.forEach((e) => {
      if (e.type === err.type && e.column === err.column) {
        newData[e.rowIndex] = { ...newData[e.rowIndex] };
        newData[e.rowIndex][e.column!] = normalizeValueForColumn(
          e.column || "",
          suggestion
        );
      }
    });

    ds.setData(newData);
    ds.setErrors(ds.validate(newData));
    setSelectedError(null);
  };

  /* ---------- generate schedule ---------- */
  const handleGenerateSchedule = () => {
    if (!clients.length || !workers.length || !tasks.length) {
      alert("Please upload all 3 CSV files before generating schedule.");
      return;
    }
    if (clientErrors.length || workerErrors.length || taskErrors.length) {
      alert("Please fix all validation errors before generating schedule.");
      return;
    }
    const result = generateSchedule(clients, workers, tasks);
    setSchedule(result);
  };

  /* ---------- download ---------- */
  const handleDownloadRules = () => {
    const rules = {
      allocationStrategy,
      clientPriorityWeight,
      workerLoadBalanceWeight,
      maxTasksPerWorker,
      phases,
      notes,
    };

    const blob = new Blob([JSON.stringify(rules, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "rules.json");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const handleAISuggestRule = async () => {
  if (!clients.length || !workers.length || !tasks.length) {
    alert("⚠ Please upload all 3 CSV files before asking AI to suggest rules.");
    return;
  }
  if (clientErrors.length || workerErrors.length || taskErrors.length) {
    alert("⚠ Please fix all data validation errors before asking AI for suggestions.");
    return;
  }

  try {
    const sampleData = {
      clients: clients.slice(0, 3),
      workers: workers.slice(0, 3),
      tasks: tasks.slice(0, 3),
    };

    const res = await fetch("/api/suggest-rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sampleData),
    });

    const data = await res.json();

    if (data.error) {
      alert(`❌ AI request failed: ${data.error}`);
    } else {
      setAiRules(data.rules);
      setShowAiModal(true);
    }
  } catch (err) {
    console.error("AI request failed", err);
    alert("❌ AI request failed. Check console for details.");
  }
};





  const handleDownloadCSV = () => {
    if (schedule.length === 0) {
      alert("No schedule to download. Please generate schedule first.");
      return;
    }
    const csv = Papa.unparse(schedule);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "schedule.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  /* ---------- UI render ---------- */
  return (
    <div className="p-6 space-y-8">
      <FileUploader onDataParsed={handleParsedData} />

      {/* RULES CONFIGURATION */}
      <div className="bg-gray-100 p-4 rounded shadow">
        <h2 className="text-black font-bold mb-4">⚙ Rules Configuration</h2>
        <div className="text-black grid grid-cols-2 gap-4">
          <div>
            <label>Allocation Strategy</label>
            <select
              value={allocationStrategy}
              onChange={(e) => setAllocationStrategy(e.target.value)}
              className="border p-2 w-full rounded"
            >
              <option value="priority-based">Priority Based</option>
              <option value="load-balance">Load Balance</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div>
            <label>Client Priority Weight</label>
            <input
              type="number"
              step="0.1"
              value={clientPriorityWeight}
              onChange={(e) => setClientPriorityWeight(Number(e.target.value))}
              className="border p-2 w-full rounded"
            />
          </div>
          <div>
            <label>Worker Load Balance Weight</label>
            <input
              type="number"
              step="0.1"
              value={workerLoadBalanceWeight}
              onChange={(e) => setWorkerLoadBalanceWeight(Number(e.target.value))}
              className="border p-2 w-full rounded"
            />
          </div>
          <div>
            <label>Max Tasks Per Worker</label>
            <input
              type="number"
              value={maxTasksPerWorker}
              onChange={(e) => setMaxTasksPerWorker(Number(e.target.value))}
              className="border p-2 w-full rounded"
            />
          </div>
          <div>
            <label>Phases</label>
            <input
              type="number"
              value={phases}
              onChange={(e) => setPhases(Number(e.target.value))}
              className="border p-2 w-full rounded"
            />
          </div>
          <div className="col-span-2">
            <label>Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="border p-2 w-full rounded"
            />
          </div>
        </div>
      </div>

     <div className="flex gap-4">
      <button
        onClick={handleAISuggestRule}
        className="bg-orange-500 text-white px-4 py-2 rounded hover:bg-orange-600"
      >
        🤖 AI Suggest Rules
      </button>

      <button
        onClick={handleDownloadRules}
        className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
      >
        Download Rules JSON
      </button>
    </div>


      {/* DATA GRIDS */}
      {/* Clients */}
      <div>
        <h2 className="text-lg font-bold">Clients</h2>
        <DataGridTable
          rowData={clients}
          errors={clientErrors}
          onCellErrorClick={(err) => setSelectedError(err)}
          onCellValueChanged={(r, c, v) => handleCellValueChanged("clients", r, c, v)}
        />
      </div>

      {/* Workers */}
      <div>
        <h2 className="text-lg font-bold">Workers</h2>
        <DataGridTable
          rowData={workers}
          errors={workerErrors}
          onCellErrorClick={(err) => setSelectedError(err)}
          onCellValueChanged={(r, c, v) => handleCellValueChanged("workers", r, c, v)}
        />
      </div>

      {/* Tasks */}
      <div>
        <h2 className="text-lg font-bold">Tasks</h2>
        <DataGridTable
          rowData={tasks}
          errors={taskErrors}
          onCellErrorClick={(err) => setSelectedError(err)}
          onCellValueChanged={(r, c, v) => handleCellValueChanged("tasks", r, c, v)}
        />
      </div>

      {/* BUTTONS */}
      <div className="mt-6 flex gap-4">
        <button onClick={handleGenerateSchedule} className="bg-blue-600 text-white px-4 py-2 rounded">
          Generate Schedule
        </button>
        <button onClick={handleDownloadCSV} className="bg-green-600 text-white px-4 py-2 rounded">
          Download Schedule CSV
        </button>
        
      </div>

      {/* SCHEDULE */}
      {schedule.length > 0 && (
        <div>
          <h2 className="text-lg font-bold mt-6">Generated Schedule</h2>
          <DataGridTable rowData={schedule} errors={[]} />
        </div>
      )}

      {/* ERROR POPUP */}
      {selectedError && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-300 shadow-lg p-4 rounded max-w-xs z-50">
          <div className="font-bold">Error in Row {selectedError.rowIndex + 1}</div>
          <div className="text-sm text-gray-700">{selectedError.message}</div>
          <div className="mt-2 text-green-700 font-medium">
            💡 Suggested fix:{" "}
            <span className="font-mono">{String(getSuggestionForError(selectedError))}</span>
          </div>
          <div className="flex gap-2 mt-3">
            <button className="bg-blue-500 text-white px-3 py-1 rounded" onClick={() => applySuggestionToCell(selectedError)}>
              Apply Fix
            </button>
            <button className="bg-red-500 text-white px-3 py-1 rounded" onClick={() => setSelectedError(null)}>
              Close
            </button>
          </div>
        </div>
      )}

{schedule.length > 0 && (
  <div className="mt-8">
    <h2 className="text-blue font-bold mb-9">📊 Schedule Bar Chart</h2>
    <ResponsiveContainer width="100%" height={400}>
      <BarChart
        layout="vertical"
        data={schedule.map((row) => ({
          name: `${row.TaskName} (${row.ClientName})`,
          start: Number(row.StartPhase),
          duration: Number(row.EndPhase) - Number(row.StartPhase),
        }))}
        margin={{ top: 20, right: 30, left: 150, bottom: 20 }}
      >
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" label={{ value: "Phase", position: "insideBottom", offset: -5 }} />
        <YAxis type="category" dataKey="name" width={200} />
        <Tooltip />
        <Bar dataKey="duration" fill="#8884d8" />
      </BarChart>
    </ResponsiveContainer>
  </div>
)}

{showAiModal && aiRules && (
  <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
    <div className="bg-white p-6 rounded-lg w-96 shadow-lg">
      <h2 className="text-lg font-bold mb-4">🤖 AI Suggested Rules</h2>

      <pre className="bg-gray-100 p-3 rounded text-sm text-black overflow-x-auto">
        {JSON.stringify(aiRules, null, 2)}
      </pre>

      <div className="flex justify-between mt-4">
        <button
          className="bg-green-600 text-white px-3 py-1 rounded"
          onClick={() => {
            const blob = new Blob([JSON.stringify(aiRules, null, 2)], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "ai_rules.json";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
        >
          ⬇ Download JSON
        </button>

        <button
          className="bg-red-500 text-white px-3 py-1 rounded"
          onClick={() => setShowAiModal(false)}
        >
          Close
        </button>
      </div>
    </div>
  </div>
)}


    </div>
  );
}
