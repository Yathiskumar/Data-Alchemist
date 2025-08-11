import { AgGridReact } from 'ag-grid-react';
import { ModuleRegistry, AllCommunityModule, ColDef, CellStyle } from 'ag-grid-community';
import { ValidationError } from '../lib/validateData';
import { useState } from 'react';

import 'ag-grid-community/styles/ag-grid.css';
import 'ag-grid-community/styles/ag-theme-alpine.css';

ModuleRegistry.registerModules([AllCommunityModule]);

interface DataGridTableProps {
  rowData: any[];
  errors: ValidationError[];
  onCellErrorClick?: (error: ValidationError) => void;
  onCellValueChanged?: (rowIndex: number, column: string, newValue: any) => void;
}

export default function DataGridTable({ rowData, errors, onCellErrorClick, onCellValueChanged }: DataGridTableProps) {
  if (!rowData || rowData.length === 0) return null;

  const [gridApi, setGridApi] = useState<any>(null);

  const columnDefs: ColDef[] = Object.keys(rowData[0]).map((field) => ({
    headerName: field,
    field,
    editable: true,
    cellStyle: (params): CellStyle => {
      const hasError = errors.some(
        (err) => err.rowIndex === params.rowIndex && err.column === field
      );
      return hasError
        ? { backgroundColor: '#ffcccc', color: 'black', cursor: 'pointer' }
        : {};
    },
    onCellClicked: (params) => {
      const err = errors.find(
        (e) => e.rowIndex === params.rowIndex && e.column === field
      );
      if (err && onCellErrorClick) {
        onCellErrorClick(err);
      }
    },
  }));

  const onGridReady = (params: any) => {
    setGridApi(params.api);
  };

  const handleCellValueChanged = (params: any) => {
    if (onCellValueChanged) {
      onCellValueChanged(params.rowIndex, params.colDef.field!, params.newValue);
    }
  };

  return (
    <div className="ag-theme-alpine" style={{ height: 400, width: '100%' }}>
      <AgGridReact
        rowData={rowData}
        columnDefs={columnDefs}
        defaultColDef={{
          resizable: true,
          sortable: true,
          editable: true,
        }}
        onGridReady={onGridReady}
        onCellValueChanged={handleCellValueChanged}
      />
    </div>
  );
}
