export const COPY_CODE_PREFIX = "PAH";
export const COPY_CODE_PATTERN = /^PAH-\d{6}$/;

export function formatCopyCode(sequence: number) {
  if (!Number.isInteger(sequence) || sequence < 1) {
    throw new Error("Copy sequence must be a positive integer");
  }

  return `${COPY_CODE_PREFIX}-${String(sequence).padStart(6, "0")}`;
}

export function isGeneratedCopyCode(value: string) {
  return COPY_CODE_PATTERN.test(value);
}

export function normalizeCopyCode(value: string) {
  return value.trim().toUpperCase();
}
