export function stringValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

export function numberValue(formData: FormData, key: string) {
  const value = Number(stringValue(formData, key));
  return Number.isFinite(value) ? value : 0;
}

export function commaList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}
