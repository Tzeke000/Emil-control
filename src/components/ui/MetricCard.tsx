interface Props {
  label: string;
  value: string | number;
  helper?: string;
}

export function MetricCard({ label, value, helper }: Props) {
  return (
    <article className="rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-sm">
      <p className="text-xs uppercase tracking-widest text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-100">{value}</p>
      {helper ? <p className="mt-1 text-sm text-slate-500">{helper}</p> : null}
    </article>
  );
}
