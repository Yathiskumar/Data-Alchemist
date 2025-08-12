import React from 'react';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';

interface Props {
  onDataParsed: (type: string, data: any[]) => void;
}

export default function FileUploader({ onDataParsed }: Props) {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    if (file.name.endsWith('.xlsx')) {
      reader.onload = (evt) => {
        const wb = XLSX.read(evt.target?.result, { type: 'binary' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws);
        onDataParsed(type, data);
      };
      reader.readAsBinaryString(file);
    } else {
      Papa.parse(file, {
        header: true,
        complete: (results) => {
          onDataParsed(type, results.data as any[]);
        },
      });
    }
  };

  return (
  <div className="flex gap-8">
    {/* Clients Upload */}
    <label className="flex items-center gap-2 text-gray-200">
      Clients:
      <input
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => handleFile(e, "clients")}
        className="file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-blue-600 file:text-white
                  hover:file:bg-blue-700
                  cursor-pointer"
      />
    </label>

    {/* Workers Upload */}
    <label className="flex items-center gap-2 text-gray-200">
      Workers:
      <input
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => handleFile(e, "workers")}
        className="file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-green-600 file:text-white
                  hover:file:bg-green-700
                  cursor-pointer"
      />
    </label>

    {/* Tasks Upload */}
    <label className="flex items-center gap-2 text-gray-200">
      Tasks:
      <input
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => handleFile(e, "tasks")}
        className="file:mr-4 file:py-2 file:px-4
                  file:rounded-md file:border-0
                  file:text-sm file:font-semibold
                  file:bg-purple-600 file:text-white
                  hover:file:bg-purple-700
                  cursor-pointer"
      />
    </label>
  </div>
);

}
