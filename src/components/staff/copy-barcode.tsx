"use client";

import Barcode from "react-barcode";

export function CopyBarcode({ value }: { value: string }) {
  return (
    <Barcode
      value={value}
      format="CODE128"
      width={1.45}
      height={46}
      displayValue
      fontSize={12}
      margin={0}
      background="transparent"
      lineColor="currentColor"
    />
  );
}
