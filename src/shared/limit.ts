/** Largest file "Export to clipboard" may produce, in MB (1024 × 1024 bytes). */
export const isExportLimit = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 2000
