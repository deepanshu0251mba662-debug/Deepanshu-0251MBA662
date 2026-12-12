import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { ParsedDataset } from '../types/analytics';

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_ROWS_IN_MEMORY = 100000;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function normalizeCellValue(val: unknown): string | number | boolean | null {
  if (val === undefined || val === null) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    const hours = val.getUTCHours();
    const mins = val.getUTCMinutes();
    const secs = val.getUTCSeconds();
    if (hours === 0 && mins === 0 && secs === 0) {
      return val.toISOString().slice(0, 10);
    }
    return val.toISOString().replace('T', ' ').slice(0, 19);
  }
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'boolean') {
    return val;
  }
  const str = String(val);
  if (str.trim() === '') return null;
  return str;
}

function deduplicateHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((header, idx) => {
    const base = header.trim() || `Column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

export async function parseDatasetFile(
  file: File,
  requestedSheet?: string
): Promise<ParsedDataset> {
  if (!file) {
    throw new Error('No file was provided.');
  }

  if (file.size === 0) {
    throw new Error(`The file "${file.name}" is empty (0 bytes).`);
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File "${file.name}" (${formatFileSize(file.size)}) exceeds the 50 MB upload limit.`
    );
  }

  const lowerName = file.name.toLowerCase();
  const extMatch = lowerName.match(/\.(csv|xlsx|xls)$/);
  if (!extMatch) {
    const actualExt = lowerName.includes('.') ? `.${lowerName.split('.').pop()}` : 'unknown';
    throw new Error(
      `Unsupported file format (${actualExt}). Please upload a valid CSV (.csv) or Excel (.xlsx, .xls) file.`
    );
  }

  const fileType = extMatch[1] as 'csv' | 'xlsx' | 'xls';

  if (fileType === 'csv') {
    return parseCsvFile(file);
  }

  return parseExcelFile(file, fileType, requestedSheet);
}

export function parseCsvText(
  csvText: string,
  fileName: string,
  fileSize?: number
): Promise<ParsedDataset> {
  return new Promise((resolve, reject) => {
    if (!csvText || !csvText.trim()) {
      reject(new Error(`The CSV file "${fileName}" contains no readable text.`));
      return;
    }

    Papa.parse<string[]>(csvText, {
      header: false,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          reject(new Error(`CSV parsing failed: ${results.errors[0].message}`));
          return;
        }

        const rawMatrix = results.data;
        if (!rawMatrix || rawMatrix.length < 2) {
          reject(
            new Error(
              `The CSV file "${fileName}" must contain a header row and at least one data row.`
            )
          );
          return;
        }

        const headers = deduplicateHeaders(rawMatrix[0].map((cell) => String(cell ?? '')));
        if (headers.length === 0) {
          reject(new Error(`No columns were detected in "${fileName}".`));
          return;
        }

        const dataRowsRaw = rawMatrix.slice(1);
        const totalDetectedRows = dataRowsRaw.length;
        const truncated = totalDetectedRows > MAX_ROWS_IN_MEMORY;
        const boundedRows = truncated ? dataRowsRaw.slice(0, MAX_ROWS_IN_MEMORY) : dataRowsRaw;

        const rows: Record<string, string | number | boolean | null>[] = new Array(
          boundedRows.length
        );

        for (let r = 0; r < boundedRows.length; r++) {
          const srcRow = boundedRows[r];
          const obj: Record<string, string | number | boolean | null> = {};
          for (let c = 0; c < headers.length; c++) {
            obj[headers[c]] = normalizeCellValue(srcRow[c]);
          }
          rows[r] = obj;
        }

        resolve({
          fileName,
          fileSize: fileSize ?? new Blob([csvText]).size,
          fileType: 'csv',
          sheetNames: ['CSV'],
          activeSheet: 'CSV',
          headers,
          rows,
          totalRows: rows.length,
          totalColumns: headers.length,
          truncatedForMemory: truncated,
        });
      },
      error: (err: Error) => {
        reject(new Error(`Failed to parse CSV "${fileName}": ${err.message}`));
      },
    });
  });
}

async function parseCsvFile(file: File): Promise<ParsedDataset> {
  const text = await file.text();
  return parseCsvText(text, file.name, file.size);
}

async function parseExcelFile(
  file: File,
  fileType: 'xlsx' | 'xls',
  requestedSheet?: string
): Promise<ParsedDataset> {
  let workbook: XLSX.WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: true,
      dateNF: 'yyyy-mm-dd',
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Corrupted workbook';
    throw new Error(`Unable to read Excel file "${file.name}": ${msg}`);
  }

  const sheetNames = workbook.SheetNames;
  if (!sheetNames || sheetNames.length === 0) {
    throw new Error(`Excel workbook "${file.name}" contains no worksheets.`);
  }

  let activeSheet = requestedSheet && sheetNames.includes(requestedSheet) ? requestedSheet : '';
  if (!activeSheet) {
    // Pick the first non-empty worksheet
    for (const name of sheetNames) {
      const ws = workbook.Sheets[name];
      if (ws && ws['!ref']) {
        activeSheet = name;
        break;
      }
    }
    if (!activeSheet) activeSheet = sheetNames[0];
  }

  const worksheet = workbook.Sheets[activeSheet];
  if (!worksheet || !worksheet['!ref']) {
    throw new Error(`Worksheet "${activeSheet}" in "${file.name}" is empty.`);
  }

  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: null,
    blankrows: false,
  });

  if (!rawMatrix || rawMatrix.length < 2) {
    throw new Error(
      `Worksheet "${activeSheet}" must contain a header row and at least one data row.`
    );
  }

  const headerRow = rawMatrix[0] as unknown[];
  const headers = deduplicateHeaders(headerRow.map((h) => String(h ?? '')));

  if (headers.length === 0) {
    throw new Error(`No columns detected in worksheet "${activeSheet}".`);
  }

  const dataRowsRaw = rawMatrix.slice(1);
  const truncated = dataRowsRaw.length > MAX_ROWS_IN_MEMORY;
  const boundedRows = truncated ? dataRowsRaw.slice(0, MAX_ROWS_IN_MEMORY) : dataRowsRaw;

  const rows: Record<string, string | number | boolean | null>[] = new Array(boundedRows.length);
  for (let r = 0; r < boundedRows.length; r++) {
    const srcRow = boundedRows[r] as unknown[];
    const obj: Record<string, string | number | boolean | null> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = normalizeCellValue(srcRow ? srcRow[c] : null);
    }
    rows[r] = obj;
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    fileType,
    sheetNames,
    activeSheet,
    headers,
    rows,
    totalRows: rows.length,
    totalColumns: headers.length,
    truncatedForMemory: truncated,
  };
}
