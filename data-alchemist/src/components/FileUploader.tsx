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
    <div className="flex gap-4">
      <label>
        Clients:
        <input type="file" accept=".csv,.xlsx" onChange={(e) => handleFile(e, 'clients')} />
      </label>
      <label>
        Workers:
        <input type="file" accept=".csv,.xlsx" onChange={(e) => handleFile(e, 'workers')} />
      </label>
      <label>
        Tasks:
        <input type="file" accept=".csv,.xlsx" onChange={(e) => handleFile(e, 'tasks')} />
      </label>
    </div>
  );
}
