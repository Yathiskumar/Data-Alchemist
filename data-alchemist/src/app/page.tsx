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
import ScheduleChart from "../components/ScheduleChart";

export default function Home() {
  const [clients, setClients] = useState<any[]>([]);
  const [workers, setWorkers] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  const [clientErrors, setClientErrors] = useState<ValidationError[]>([]);
  const [workerErrors, setWorkerErrors] = useState<ValidationError[]>([]);
  const [taskErrors, setTaskErrors] = useState<ValidationError[]>([]);

  const [selectedError, setSelectedError] = useState<ValidationError | null>(
    null
  );

  const [schedule, setSchedule] = useState<any[]>([]);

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

  const handleAutoFix = (error: ValidationError) => {
    const { rowIndex, column } = error;
    if (!column) return;

    if (error.type === "MissingID") {
      if (error.column === "ClientID") {
        clients[rowIndex][column] = `C${rowIndex + 1}`;
        setClients([...clients]);
        setClientErrors(validateClients(clients));
      } else if (error.column === "WorkerID") {
        workers[rowIndex][column] = `W${rowIndex + 1}`;
        setWorkers([...workers]);
        setWorkerErrors(validateWorkers(workers));
      } else if (error.column === "TaskID") {
        tasks[rowIndex][column] = `T${rowIndex + 1}`;
        setTasks([...tasks]);
        setTaskErrors(validateTasks(tasks));
      }
    } else if (error.type === "PriorityOutOfRange") {
      clients[rowIndex][column] = 3;
      setClients([...clients]);
      setClientErrors(validateClients(clients));
    }
  };

  const handleGenerateSchedule = () => {
    console.log("📅 Generate Schedule clicked");
    console.log("Clients:", clients.length, "Workers:", workers.length, "Tasks:", tasks.length);

    if (!clients.length || !workers.length || !tasks.length) {
      alert("Please upload all 3 CSV files before generating schedule.");
      return;
    }

    if (clientErrors.length || workerErrors.length || taskErrors.length) {
      alert("Please fix all validation errors before generating schedule.");
      return;
    }

    const result = generateSchedule(clients, workers, tasks);
    console.log("✅ Generated Schedule:", result);
    setSchedule(result);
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

  return (
    <div className="p-6 space-y-8">
      <FileUploader onDataParsed={handleParsedData} />

      {/* Clients */}
      <div>
        <h2 className="text-lg font-bold">Clients</h2>
        <DataGridTable
          rowData={clients}
          errors={clientErrors}
          onCellErrorClick={(err) => {
            setSelectedError(err);
            handleAutoFix(err);
          }}
        />
      </div>

      {/* Workers */}
      <div>
        <h2 className="text-lg font-bold">Workers</h2>
        <DataGridTable
          rowData={workers}
          errors={workerErrors}
          onCellErrorClick={(err) => {
            setSelectedError(err);
            handleAutoFix(err);
          }}
        />
      </div>

      {/* Tasks */}
      <div>
        <h2 className="text-lg font-bold">Tasks</h2>
        <DataGridTable
          rowData={tasks}
          errors={taskErrors}
          onCellErrorClick={(err) => {
            setSelectedError(err);
            handleAutoFix(err);
          }}
        />
      </div>

      {/* Step 13 & 14 Buttons */}
      <div className="mt-6 flex gap-4">
        <button
          onClick={handleGenerateSchedule}
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          Generate Schedule
        </button>
        <button
          onClick={handleDownloadCSV}
          className="bg-green-600 text-white px-4 py-2 rounded"
        >
          Download Schedule CSV
        </button>
      </div>

      {/* Schedule Output */}
      {schedule.length > 0 && (
        <div>
          <h2 className="text-lg font-bold mt-6">Generated Schedule</h2>
          <DataGridTable rowData={schedule} errors={[]} />
        </div>
      )}

      {/* Error popup */}
      {selectedError && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-300 shadow-lg p-4 rounded max-w-xs">
          <div className="font-bold">
            Error in Row {selectedError.rowIndex + 1}
          </div>
          <div className="text-sm text-gray-700">{selectedError.message}</div>
          <div className="mt-2 text-green-700 font-medium">
            💡 Suggestion: Auto-fixed or ready for manual edit.
          </div>
          <button
            className="mt-3 bg-red-500 text-white px-3 py-1 rounded"
            onClick={() => setSelectedError(null)}
          >
            Close
          </button>
        </div>
      )}

      {schedule.length > 0 && (
      <>
        <div>
          <h2 className="text-lg font-bold mt-6">Generated Schedule</h2>
          <DataGridTable rowData={schedule} errors={[]} />
        </div>
        <ScheduleChart data={schedule} />
      </>
    )}

    </div>
  );
}
