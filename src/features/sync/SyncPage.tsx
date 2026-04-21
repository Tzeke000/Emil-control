import { MissionState } from "../../types/models";

interface Props {
  state: MissionState;
  onGenerate: () => void;
  onCopy: (text: string) => void;
  onSave: (content: string, extension: "txt" | "json") => void;
  onMarkInjected: (packetId: string) => void;
}

export function SyncPage({ state, onGenerate, onCopy, onSave, onMarkInjected }: Props) {
  const latest = state.syncPackets[0] ?? null;

  return (
    <div className="space-y-4">
      <section>
        <h2 className="text-xl font-semibold">Sync Packet Generator</h2>
        <p className="mt-1 text-sm text-slate-400">
          Generate structured state to inject back into Emil with priorities, blockers, recovery, and next actions.
        </p>
      </section>
      <section className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onGenerate}
          className="rounded-md border border-blue-700 bg-blue-700 px-3 py-2 text-sm font-medium hover:bg-blue-600"
        >
          Generate Sync Packet
        </button>
        <button
          type="button"
          onClick={() => latest && onCopy(latest.text)}
          className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
          disabled={!latest}
        >
          Copy Sync Packet
        </button>
        <button
          type="button"
          onClick={() => latest && onSave(latest.text, "txt")}
          className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
          disabled={!latest}
        >
          Save Sync Packet
        </button>
        <button
          type="button"
          onClick={() => latest && onMarkInjected(latest.id)}
          className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700"
          disabled={!latest}
        >
          Mark Injected
        </button>
      </section>

      {latest ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h3 className="text-sm uppercase tracking-wider text-slate-400">Readable Text Format</h3>
            <pre className="mt-3 max-h-[500px] overflow-auto whitespace-pre-wrap text-xs text-slate-200">
              {latest.text}
            </pre>
          </article>
          <article className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h3 className="text-sm uppercase tracking-wider text-slate-400">JSON Format</h3>
            <div className="mb-2 flex gap-2">
              <button
                type="button"
                className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
                onClick={() => onCopy(latest.json)}
              >
                Copy JSON
              </button>
              <button
                type="button"
                className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-xs hover:bg-slate-700"
                onClick={() => onSave(latest.json, "json")}
              >
                Save JSON
              </button>
            </div>
            <pre className="max-h-[500px] overflow-auto whitespace-pre-wrap text-xs text-slate-200">{latest.json}</pre>
          </article>
        </section>
      ) : (
        <p className="rounded-xl border border-slate-800 bg-slate-900 p-4 text-sm text-slate-400">
          No packet generated yet.
        </p>
      )}
    </div>
  );
}
