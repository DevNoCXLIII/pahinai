export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-[0.14em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 font-display text-3xl leading-none tabular text-ink">
        {value}
      </dd>
    </div>
  );
}
