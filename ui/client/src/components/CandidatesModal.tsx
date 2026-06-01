import type { AmisCandidate, VehicleRow } from "@/types/processing";
import { formatCurrency, formatScore } from "@/utils/format";

interface Props {
  vehicle: VehicleRow;
  onClose: () => void;
  onApply: (candidate: AmisCandidate) => void;
}

export function CandidatesModal({ vehicle, onClose, onApply }: Props) {
  const candidates = vehicle.candidates ?? [];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-6">
      <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <div className="text-sm font-semibold text-slate-900">
              Candidatos AMIS — fila {vehicle.index}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {vehicle.extracted_fields.marca}{" "}
              {vehicle.extracted_fields.submarca}{" "}
              {vehicle.extracted_fields.modelo} ·{" "}
              {vehicle.extracted_fields.descveh}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-3">
          {candidates.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">
              Sin candidatos
            </div>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-3">CVEGS</th>
                  <th className="py-2 pr-3">Descveh</th>
                  <th className="py-2 pr-3">Modelo</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Suma asegurada</th>
                  <th className="py-2 pr-3"></th>
                </tr>
              </thead>
              <tbody>
                {candidates.map((c, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="py-2 pr-3 font-mono text-xs">{c.cvegs}</td>
                    <td className="py-2 pr-3">{c.descveh}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{c.modelo}</td>
                    <td className="py-2 pr-3">{formatScore(c.score ?? null)}</td>
                    <td className="py-2 pr-3">{formatCurrency(c.sumabas ?? null)}</td>
                    <td className="py-2 pr-3 text-right">
                      <button
                        data-testid={`apply-candidate-${vehicle.index}-${c.cvegs}`}
                        onClick={() => onApply(c)}
                        className="text-xs px-2.5 py-1 rounded bg-blue-600 text-white hover:bg-blue-700"
                      >
                        Aplicar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
