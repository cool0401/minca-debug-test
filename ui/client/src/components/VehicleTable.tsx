import { useState } from "react";
import type { VehicleRow } from "@/types/processing";

interface Props {
  vehicles: VehicleRow[];
  modifiedIndices: Set<number>;
  onOpenCandidates: (vehicle: VehicleRow) => void;
  onCommitCellEdit: (rowIndex: number, field: string, value: string) => void;
}

export function VehicleTable({
  vehicles,
  modifiedIndices,
  onOpenCandidates,
  onCommitCellEdit,
}: Props) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Marca</th>
            <th className="px-3 py-2">Submarca</th>
            <th className="px-3 py-2">Modelo</th>
            <th className="px-3 py-2">Descveh</th>
            <th className="px-3 py-2">VIN</th>
            <th className="px-3 py-2">CVEGS</th>
            <th className="px-3 py-2">Decision</th>
            <th className="px-3 py-2">AMIS</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map((v) => (
            <Row
              key={v.row_idx}
              vehicle={v}
              modified={modifiedIndices.has(v.index)}
              onOpenCandidates={onOpenCandidates}
              onCommitCellEdit={onCommitCellEdit}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Row({
  vehicle,
  modified,
  onOpenCandidates,
  onCommitCellEdit,
}: {
  vehicle: VehicleRow;
  modified: boolean;
  onOpenCandidates: (v: VehicleRow) => void;
  onCommitCellEdit: (rowIndex: number, field: string, value: string) => void;
}) {
  const [editingCvegs, setEditingCvegs] = useState(false);
  const [draftCvegs, setDraftCvegs] = useState<string>(
    String(vehicle.suggested_cvegs ?? ""),
  );

  const ef = vehicle.extracted_fields;
  const decisionColor =
    vehicle.amis_status === "OK"
      ? "text-green-700 bg-green-50"
      : vehicle.amis_status === "FAIL"
      ? "text-red-700 bg-red-50"
      : "text-amber-700 bg-amber-50";

  return (
    <tr
      data-testid={`vehicle-row-${vehicle.index}`}
      className={
        "border-t border-slate-100 " +
        (modified ? "bg-emerald-50/60" : "hover:bg-slate-50")
      }
    >
      <td className="px-3 py-2 text-slate-500">{vehicle.index}</td>
      <td className="px-3 py-2">{ef.marca ?? "—"}</td>
      <td className="px-3 py-2">{ef.submarca ?? "—"}</td>
      <td className="px-3 py-2 font-mono text-xs">{ef.modelo ?? "—"}</td>
      <td className="px-3 py-2">{ef.descveh ?? "—"}</td>
      <td className="px-3 py-2 font-mono text-[11px] text-slate-500">
        {ef.vin ?? "—"}
      </td>
      <td className="px-3 py-2">
        {editingCvegs ? (
          <input
            autoFocus
            className="w-24 rounded border border-slate-300 px-1.5 py-0.5 text-xs font-mono"
            value={draftCvegs}
            onChange={(e) => setDraftCvegs(e.target.value)}
            onBlur={() => {
              setEditingCvegs(false);
              if (draftCvegs.trim() !== String(vehicle.suggested_cvegs ?? "").trim()) {
                onCommitCellEdit(vehicle.index, "suggested_cvegs", draftCvegs);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") {
                setDraftCvegs(String(vehicle.suggested_cvegs ?? ""));
                setEditingCvegs(false);
              }
            }}
          />
        ) : (
          <button
            data-testid={`cvegs-cell-${vehicle.index}`}
            onClick={() => {
              setDraftCvegs(String(vehicle.suggested_cvegs ?? ""));
              setEditingCvegs(true);
            }}
            className="rounded px-1.5 py-0.5 font-mono text-xs hover:bg-slate-200"
          >
            {vehicle.suggested_cvegs ?? "—"}
          </button>
        )}
      </td>
      <td className="px-3 py-2 text-xs text-slate-600">{vehicle.decision}</td>
      <td className="px-3 py-2">
        <span className={"rounded px-1.5 py-0.5 text-xs font-medium " + decisionColor}>
          {vehicle.amis_status}
        </span>
      </td>
      <td className="px-3 py-2 text-right">
        <button
          data-testid={`open-candidates-${vehicle.index}`}
          onClick={() => onOpenCandidates(vehicle)}
          className="text-xs px-2 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50"
        >
          Ver candidatos
        </button>
      </td>
    </tr>
  );
}
