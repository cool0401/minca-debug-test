/**
 * useProcessingWorkflow.ts
 *
 * Central hook for the vehicle processing workflow shared by Review.tsx and
 * SubirArchivo.tsx. Manages all shared state and handlers for the 3-step
 * Claveteo -> Cobertura -> Layout flow.
 *
 * @author Minca AI Team
 */

import { useCallback, useState } from "react";
import { useToast } from "@/lib/toast";
import { apiClient } from "@/lib/api";
import {
  TOAST_DURATION,
  type AmisCandidate,
  type VehicleRow,
} from "@/types/processing";

// =============================================================================
// HOOK
// =============================================================================

export function useProcessingWorkflow() {
  const { toast } = useToast();

  // ---------------------------------------------------------------------------
  // VEHICLE TABLE STATE
  // ---------------------------------------------------------------------------
  const [vehicleResults, setVehicleResults] = useState<VehicleRow[]>([]);
  const [isLoadingFleet, setIsLoadingFleet] = useState(true);

  // ---------------------------------------------------------------------------
  // VALIDATION / DIRTY STATE
  // ---------------------------------------------------------------------------
  const [isValidated, setIsValidated] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [modifiedVehicles, setModifiedVehicles] = useState<Set<number>>(
    new Set(),
  );

  // ---------------------------------------------------------------------------
  // CANDIDATES MODAL STATE
  // ---------------------------------------------------------------------------
  const [showCandidatesModal, setShowCandidatesModal] = useState(false);
  const [selectedVehicleForModal, setSelectedVehicleForModal] =
    useState<VehicleRow | null>(null);
  const [selectedCandidateIndex, setSelectedCandidateIndex] = useState(0);

  // ===========================================================================
  // FLEET LOAD / RESET
  // ===========================================================================

  const loadFleet = useCallback(async () => {
    setIsLoadingFleet(true);
    try {
      const fleet = await apiClient.getFleet();
      setVehicleResults(fleet);
      setModifiedVehicles(new Set());
      setHasUnsavedChanges(false);
    } catch (err) {
      toast({
        title: "Error cargando flota",
        description: String(err),
        duration: TOAST_DURATION,
      });
    } finally {
      setIsLoadingFleet(false);
    }
  }, [toast]);

  const resetFleet = useCallback(async () => {
    await apiClient.resetFleet();
    await loadFleet();
    // Clear every piece of UI state so a previously-opened modal, a selected
    // candidate, or a stale validation flag can't bleed into the next session.
    setSelectedVehicleForModal(null);
    setShowCandidatesModal(false);
    setSelectedCandidateIndex(0);
    setIsValidated(false);
    toast({ title: "Fixture reseteado", duration: 1500 });
  }, [loadFleet, toast]);

  // ===========================================================================
  // APPLY VEHICLE SELECTION (candidates modal -> "Aplicar")
  // ===========================================================================

  /**
   * Shared helper: apply a candidate selection to the vehicle results,
   * propagate to matching vehicles, submit correction, and update state.
   */
  const applyVehicleSelection = useCallback(
    (candidate: AmisCandidate) => {
      if (!selectedVehicleForModal) return;

      const actualIndex = vehicleResults.findIndex(
        (v) =>
          v.index !== undefined
            ? v.index === selectedVehicleForModal.index
            : v.row_idx === selectedVehicleForModal.row_idx,
      );
      if (actualIndex === -1) return;

      const currentVehicle = vehicleResults[actualIndex];
      const oldCvegs = currentVehicle.suggested_cvegs;

      const updatedCandidates = [
        candidate,
        ...(selectedVehicleForModal.candidates || []).filter(
          (c: AmisCandidate) => String(c.cvegs) !== String(candidate.cvegs),
        ),
      ];

      // Update extracted_fields.modelo if candidate has a year
      // and the vehicle is missing one (e.g. FAIL vehicles with no año).
      const candidateModelo = candidate.modelo;
      const currentModelo = currentVehicle.extracted_fields?.modelo;
      const updatedExtractedFields =
        candidateModelo && !currentModelo
          ? {
              ...currentVehicle.extracted_fields,
              modelo: String(candidateModelo),
            }
          : currentVehicle.extracted_fields;

      const newVehicleData: Partial<VehicleRow> = {
        suggested_cvegs: candidate.cvegs,
        manually_selected_cvegs: candidate.cvegs,
        candidates: updatedCandidates,
        decision: "manual_edit",
        amis_status: "OK",
        original_amis_status:
          currentVehicle.original_amis_status ?? currentVehicle.amis_status,
      };

      // Submit correction (fire and forget). "FAIL" is used as a sentinel when
      // the AI had no original suggestion (oldCvegs null/empty): those are the
      // most valuable corrections — the human knows what the model doesn't —
      // and the service stores them identically to regular corrections.
      const description =
        currentVehicle.extracted_fields?.descveh ||
        currentVehicle.extracted_fields?.marca ||
        "";
      const year = parseInt(currentVehicle.extracted_fields?.modelo as string);
      const newCvegs = candidate.cvegs;
      const oldCvegsTrimmed = oldCvegs?.trim();
      const originalForSubmission = oldCvegsTrimmed || "FAIL";

      if (
        newCvegs &&
        originalForSubmission !== newCvegs &&
        description &&
        !isNaN(year) &&
        year > 0
      ) {
        apiClient
          .submitVehicleCorrection(
            {
              description,
              year,
              marca: currentVehicle.extracted_fields?.marca,
              submarca: currentVehicle.extracted_fields?.submarca,
              tipveh: currentVehicle.extracted_fields?.tipveh,
            },
            originalForSubmission,
            newCvegs,
          )
          .catch(() => {});
      }

      // Always update the actual vehicle, including any broker-field changes
      const updatedResults = [...vehicleResults];
      const affectedIndices = new Set<number>();

      updatedResults[actualIndex] = {
        ...updatedResults[actualIndex],
        ...newVehicleData,
        extracted_fields: updatedExtractedFields,
        original_amis_status:
          updatedResults[actualIndex].original_amis_status ??
          updatedResults[actualIndex].amis_status,
      } as VehicleRow;
      affectedIndices.add(actualIndex);

      // Propagate to true duplicates only: same marca + submarca + modelo + descveh.
      // Using suggested_cvegs as the key is too broad — all FAIL vehicles share "9999".
      const curMarca = currentVehicle.extracted_fields?.marca?.trim().toLowerCase();
      const curSubmarca = currentVehicle.extracted_fields?.submarca?.trim().toLowerCase();
      const curModelo = currentVehicle.extracted_fields?.modelo?.toString().trim();
      const curDescveh = currentVehicle.extracted_fields?.descveh?.trim().toLowerCase();

      vehicleResults.forEach((vehicle, vIdx) => {
        if (vIdx === actualIndex) return;
        const vMarca = vehicle.extracted_fields?.marca?.trim().toLowerCase();
        const vSubmarca = vehicle.extracted_fields?.submarca?.trim().toLowerCase();
        const vModelo = vehicle.extracted_fields?.modelo?.toString().trim();
        const vDescveh = vehicle.extracted_fields?.descveh?.trim().toLowerCase();

        const isTrueDuplicate =
          curMarca && curSubmarca && curModelo && curDescveh &&
          vMarca === curMarca &&
          vSubmarca === curSubmarca &&
          vModelo === curModelo &&
          vDescveh === curDescveh;

        if (isTrueDuplicate) {
          affectedIndices.add(vIdx);
          updatedResults[vIdx] = {
            ...updatedResults[vIdx],
            suggested_cvegs: candidate.cvegs,
            manually_selected_cvegs: candidate.cvegs,
            decision: "manual_edit",
            amis_status: "OK",
            original_amis_status:
              updatedResults[vIdx].original_amis_status ??
              updatedResults[vIdx].amis_status,
          } as VehicleRow;
        }
      });

      setVehicleResults(updatedResults);
      setSelectedCandidateIndex(0);
      setHasUnsavedChanges(true);
      setModifiedVehicles((prev) => {
        const newSet = new Set(prev);
        affectedIndices.forEach((idx) => newSet.add(idx));
        return newSet;
      });
      setSelectedVehicleForModal(updatedResults[actualIndex]);
      setShowCandidatesModal(false);

      toast({
        title: "Candidato aplicado",
        description: `${affectedIndices.size} vehículo(s) actualizado(s)`,
        duration: 2000,
      });
    },
    [vehicleResults, selectedVehicleForModal, toast],
  );

  // ===========================================================================
  // COMMIT CANDIDATE EDIT (inline cell edit in the table)
  // ===========================================================================

  /**
   * Commits an inline cell edit in the vehicle table. Handles the AMIS-side
   * fields (suggested_cvegs, descveh_amis) and the broker-input fields
   * (modelo, descveh, marca). The suggested_cvegs branch is the only one
   * that propagates — the others are local row updates.
   */
  const commitCandidateEdit = useCallback(
    (rowIndex: number, field: string, value: string) => {
      const currentVehicle = vehicleResults[rowIndex];
      if (!currentVehicle) return;

      // Find the best candidate index — mirrors the display logic.
      // Must update the same candidate the UI shows, not always candidates[0],
      // because the backend may return candidates in non-score order.
      const findDisplayedCandidateIdx = (vehicle: VehicleRow): number => {
        const cands = vehicle.candidates;
        if (!cands?.length) return 0;
        if (vehicle.manually_selected_cvegs) {
          const idx = cands.findIndex(
            (c) => String(c.cvegs) === String(vehicle.manually_selected_cvegs),
          );
          if (idx >= 0) return idx;
        }
        let best = 0;
        for (let i = 1; i < cands.length; i++) {
          if ((cands[i].score ?? 0) > (cands[best].score ?? 0)) best = i;
        }
        return best;
      };

      const displayedIdx = findDisplayedCandidateIdx(currentVehicle);

      // Compare old vs new value — don't mark as modified if unchanged
      let oldValue = "";
      if (field === "descveh_amis") {
        oldValue =
          currentVehicle.candidates?.[displayedIdx]?.descveh?.toString() || "";
      } else if (field === "suggested_cvegs") {
        oldValue = currentVehicle.suggested_cvegs?.toString() || "";
      } else if (field === "modelo") {
        oldValue = currentVehicle.extracted_fields?.modelo?.toString() || "";
      } else if (field === "descveh") {
        oldValue = currentVehicle.extracted_fields?.descveh?.toString() || "";
      } else if (field === "marca") {
        oldValue = currentVehicle.extracted_fields?.marca?.toString() || "";
      }

      if (value.trim() === oldValue.trim()) return;

      const updatedResults = [...vehicleResults];
      const vehicleToUpdate = updatedResults[rowIndex];
      const affectedIndices = new Set<number>([rowIndex]);

      if (field === "descveh_amis") {
        const updatedCandidates = [...(vehicleToUpdate.candidates || [])];
        if (updatedCandidates[displayedIdx]) {
          updatedCandidates[displayedIdx] = {
            ...updatedCandidates[displayedIdx],
            descveh: value,
          };
        } else {
          updatedCandidates.push({ descveh: value });
        }
        updatedResults[rowIndex] = {
          ...vehicleToUpdate,
          candidates: updatedCandidates,
        };
      } else if (field === "modelo") {
        updatedResults[rowIndex] = {
          ...vehicleToUpdate,
          extracted_fields: {
            ...vehicleToUpdate.extracted_fields,
            modelo: value.trim() || null,
          },
        };
      } else if (field === "descveh") {
        updatedResults[rowIndex] = {
          ...vehicleToUpdate,
          extracted_fields: {
            ...vehicleToUpdate.extracted_fields,
            descveh: value.trim() || null,
          },
        };
      } else if (field === "marca") {
        updatedResults[rowIndex] = {
          ...vehicleToUpdate,
          extracted_fields: {
            ...vehicleToUpdate.extracted_fields,
            marca: value.trim() || null,
          },
        };
      } else if (field === "suggested_cvegs") {
        const oldCvegs = vehicleToUpdate.suggested_cvegs;
        const matchingCandidate = vehicleToUpdate.candidates?.find(
          (candidate) => candidate.cvegs?.trim() === value.trim(),
        );

        const claveChanged = value.trim() !== oldCvegs?.trim();

        let newVehicleData: Partial<VehicleRow> = {
          suggested_cvegs: value,
          decision: "manual_edit",
          amis_status:
            claveChanged && value.trim().length > 0
              ? "OK"
              : vehicleToUpdate.amis_status,
          // Always update manually_selected_cvegs so display reflects the latest edit.
          // Previously only set when !matchingCandidate, which left stale values
          // that "locked" the display to the old manually_selected_cvegs.
          manually_selected_cvegs: value,
          original_amis_status:
            vehicleToUpdate.original_amis_status ?? vehicleToUpdate.amis_status,
        };

        if (matchingCandidate) {
          // Move selected candidate to top, deduplicate by cvegs
          const updatedCandidates = [
            matchingCandidate,
            ...(vehicleToUpdate.candidates || []).filter(
              (c) => String(c.cvegs).trim() !== value.trim(),
            ),
          ];
          newVehicleData = {
            ...newVehicleData,
            candidates: updatedCandidates,
          };
        }

        // Submit correction (fire and forget)
        // "FAIL" sentinel captures corrections for vehicles the AI couldn't
        // originally match — those carry the highest learning signal and were
        // being silently dropped by the previous `oldCvegsTrimmed &&` gate.
        const description =
          vehicleToUpdate.extracted_fields?.descveh ||
          vehicleToUpdate.extracted_fields?.marca ||
          "";
        const year = parseInt(
          vehicleToUpdate.extracted_fields?.modelo as string,
        );
        const newCvegs = value.trim();
        const oldCvegsTrimmed = oldCvegs?.trim();
        const originalForSubmission = oldCvegsTrimmed || "FAIL";

        if (
          newCvegs &&
          originalForSubmission !== newCvegs &&
          description &&
          !isNaN(year) &&
          year > 0
        ) {
          apiClient
            .submitVehicleCorrection(
              {
                description,
                year,
                marca: vehicleToUpdate.extracted_fields?.marca,
                submarca: vehicleToUpdate.extracted_fields?.submarca,
                tipveh: vehicleToUpdate.extracted_fields?.tipveh,
              },
              originalForSubmission,
              newCvegs,
            )
            .catch((error) => {
              console.error(
                "[CORRECTIONS] Failed to submit (direct cell edit):",
                error,
              );
            });
        }

        // Propagate to true duplicates: same marca + submarca + modelo + descveh.
        // Using suggested_cvegs as the key is too broad — all FAIL vehicles share "9999".
        {
          const cMarca = vehicleToUpdate.extracted_fields?.marca?.trim().toLowerCase();
          const cSubmarca = vehicleToUpdate.extracted_fields?.submarca?.trim().toLowerCase();
          const cModelo = vehicleToUpdate.extracted_fields?.modelo?.toString().trim();
          const cDescveh = vehicleToUpdate.extracted_fields?.descveh?.trim().toLowerCase();

          vehicleResults.forEach((vehicle, idx) => {
            if (idx === rowIndex) return;
            const vMarca = vehicle.extracted_fields?.marca?.trim().toLowerCase();
            const vSubmarca = vehicle.extracted_fields?.submarca?.trim().toLowerCase();
            const vModelo = vehicle.extracted_fields?.modelo?.toString().trim();
            const vDescveh = vehicle.extracted_fields?.descveh?.trim().toLowerCase();

            const isTrueDuplicate =
              cMarca && cSubmarca && cModelo && cDescveh &&
              vMarca === cMarca &&
              vSubmarca === cSubmarca &&
              vModelo === cModelo &&
              vDescveh === cDescveh;

            if (isTrueDuplicate) {
              affectedIndices.add(idx);
              updatedResults[idx] = {
                ...updatedResults[idx],
                ...newVehicleData,
                original_amis_status:
                  updatedResults[idx].original_amis_status ??
                  updatedResults[idx].amis_status,
              } as VehicleRow;
            }
          });
        }
      }

      setVehicleResults(updatedResults);
      setHasUnsavedChanges(true);
      setModifiedVehicles((prev) => {
        const newSet = new Set(prev);
        affectedIndices.forEach((idx) => newSet.add(idx));
        return newSet;
      });
      setIsValidated(false);
    },
    [vehicleResults],
  );

  // ===========================================================================
  // SAVE VEHICLE CHANGES (placeholder — not used in this exercise)
  // ===========================================================================

  const handleSaveVehicleChanges = useCallback(async () => {
    if (modifiedVehicles.size === 0) return;
    toast({
      title: "Cambios guardados",
      description: `${modifiedVehicles.size} vehículo(s) actualizado(s)`,
      duration: TOAST_DURATION,
    });
    setHasUnsavedChanges(false);
    setModifiedVehicles(new Set());
  }, [modifiedVehicles, toast]);

  // ===========================================================================
  // RETURN
  // ===========================================================================

  return {
    // fleet
    vehicleResults,
    setVehicleResults,
    isLoadingFleet,
    loadFleet,
    resetFleet,

    // dirty state
    isValidated,
    hasUnsavedChanges,
    modifiedVehicles,

    // candidates modal
    showCandidatesModal,
    setShowCandidatesModal,
    selectedVehicleForModal,
    setSelectedVehicleForModal,
    selectedCandidateIndex,
    setSelectedCandidateIndex,

    // edit handlers
    applyVehicleSelection,
    commitCandidateEdit,
    handleSaveVehicleChanges,
  };
}
