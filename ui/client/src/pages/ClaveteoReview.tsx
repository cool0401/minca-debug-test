import { useEffect } from "react";
import { useProcessingWorkflow } from "@/hooks/processing/useProcessingWorkflow";
import { VehicleTable } from "@/components/VehicleTable";
import { CandidatesModal } from "@/components/CandidatesModal";

export default function ClaveteoReview() {
  const wf = useProcessingWorkflow();

  useEffect(() => {
    wf.loadFleet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (wf.isLoadingFleet) {
    return (
      <div className="text-sm text-slate-500">Cargando flota…</div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Flota cargada — {wf.vehicleResults.length} vehículos
          </h2>
          <p className="text-xs text-slate-500">
            Haz click en una fila para ver candidatos AMIS o edita el campo CVEGS directamente.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {wf.hasUnsavedChanges && (
            <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded">
              cambios sin guardar
            </span>
          )}
          <button
            onClick={() => wf.resetFleet()}
            className="text-xs px-3 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-50"
          >
            Reset fixture
          </button>
        </div>
      </div>

      <VehicleTable
        vehicles={wf.vehicleResults}
        modifiedIndices={wf.modifiedVehicles}
        onOpenCandidates={(v) => {
          wf.setSelectedVehicleForModal(v);
          wf.setShowCandidatesModal(true);
        }}
        onCommitCellEdit={wf.commitCandidateEdit}
      />

      {wf.showCandidatesModal && wf.selectedVehicleForModal && (
        <CandidatesModal
          vehicle={wf.selectedVehicleForModal}
          onClose={() => wf.setShowCandidatesModal(false)}
          onApply={(c) => wf.applyVehicleSelection(c)}
        />
      )}
    </div>
  );
}
