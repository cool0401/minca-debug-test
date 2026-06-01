# Submission

> Fill in every section. Empty sections will be graded as missing.

---

## 1. The fix

**Files changed:**

- `ui/client/src/hooks/processing/useProcessingWorkflow.ts`

**One-line summary of the fix:**

Changed the propagation key in `applyVehicleSelection` and `commitCandidateEdit` from `suggested_cvegs` to vehicle identity (`marca + submarca + modelo + descveh`), and removed `extracted_fields` from the shared `newVehicleData` object so broker-provided columns are never overwritten on other rows.

```diff
--- a/ui/client/src/hooks/processing/useProcessingWorkflow.ts
+++ b/ui/client/src/hooks/processing/useProcessingWorkflow.ts

@@ applyVehicleSelection — newVehicleData @@

 const newVehicleData: Partial<VehicleRow> = {
   suggested_cvegs: candidate.cvegs,
   manually_selected_cvegs: candidate.cvegs,
   candidates: updatedCandidates,
   decision: "manual_edit",
   amis_status: "OK",
-  extracted_fields: updatedExtractedFields,
   original_amis_status:
     currentVehicle.original_amis_status ?? currentVehicle.amis_status,
 };

@@ applyVehicleSelection — propagation block @@

-// Propagate to all vehicles with same old AMIS key
-const updatedResults = [...vehicleResults];
-const affectedIndices = new Set<number>();
-
-if (oldCvegs) {
-  const oldCvegsClean = oldCvegs.trim();
-  vehicleResults.forEach((vehicle, vIdx) => {
-    if (
-      vehicle.suggested_cvegs &&
-      vehicle.suggested_cvegs.trim() === oldCvegsClean
-    ) {
-      affectedIndices.add(vIdx);
-      updatedResults[vIdx] = {
-        ...updatedResults[vIdx],
-        ...newVehicleData,
-        original_amis_status: ...,
-      } as VehicleRow;
-    }
-  });
-} else {
-  // ... marca+submarca+modelo match with hasNoCvegs guard
-}
+// Always update the actual vehicle, including any broker-field changes
+const updatedResults = [...vehicleResults];
+const affectedIndices = new Set<number>();
+
+updatedResults[actualIndex] = {
+  ...updatedResults[actualIndex],
+  ...newVehicleData,
+  extracted_fields: updatedExtractedFields,
+  original_amis_status: ...,
+} as VehicleRow;
+affectedIndices.add(actualIndex);
+
+// Propagate to true duplicates only: same marca + submarca + modelo + descveh.
+// Using suggested_cvegs as the key is too broad — all FAIL vehicles share "9999".
+const curMarca = currentVehicle.extracted_fields?.marca?.trim().toLowerCase();
+const curSubmarca = currentVehicle.extracted_fields?.submarca?.trim().toLowerCase();
+const curModelo = currentVehicle.extracted_fields?.modelo?.toString().trim();
+const curDescveh = currentVehicle.extracted_fields?.descveh?.trim().toLowerCase();
+
+vehicleResults.forEach((vehicle, vIdx) => {
+  if (vIdx === actualIndex) return;
+  const isTrueDuplicate =
+    curMarca && curSubmarca && curModelo && curDescveh &&
+    vehicle.extracted_fields?.marca?.trim().toLowerCase() === curMarca &&
+    vehicle.extracted_fields?.submarca?.trim().toLowerCase() === curSubmarca &&
+    vehicle.extracted_fields?.modelo?.toString().trim() === curModelo &&
+    vehicle.extracted_fields?.descveh?.trim().toLowerCase() === curDescveh;
+
+  if (isTrueDuplicate) {
+    affectedIndices.add(vIdx);
+    updatedResults[vIdx] = {
+      ...updatedResults[vIdx],
+      suggested_cvegs: candidate.cvegs,
+      manually_selected_cvegs: candidate.cvegs,
+      decision: "manual_edit",
+      amis_status: "OK",
+      original_amis_status: ...,
+    } as VehicleRow;
+  }
+});

@@ commitCandidateEdit — suggested_cvegs propagation block @@

-if (oldCvegs) {
-  const oldCvegsClean = oldCvegs.trim();
-  vehicleResults.forEach((vehicle, idx) => {
-    if (vehicle.suggested_cvegs?.trim() === oldCvegsClean) {
-      affectedIndices.add(idx);
-      updatedResults[idx] = { ...updatedResults[idx], ...newVehicleData, ... };
-    }
-  });
-} else {
-  // ... marca+submarca+modelo match with hasNoCvegs guard
-}
+// Propagate to true duplicates: same marca + submarca + modelo + descveh.
+{
+  const cMarca = vehicleToUpdate.extracted_fields?.marca?.trim().toLowerCase();
+  const cSubmarca = vehicleToUpdate.extracted_fields?.submarca?.trim().toLowerCase();
+  const cModelo = vehicleToUpdate.extracted_fields?.modelo?.toString().trim();
+  const cDescveh = vehicleToUpdate.extracted_fields?.descveh?.trim().toLowerCase();
+
+  vehicleResults.forEach((vehicle, idx) => {
+    if (idx === rowIndex) return;
+    const isTrueDuplicate =
+      cMarca && cSubmarca && cModelo && cDescveh &&
+      vehicle.extracted_fields?.marca?.trim().toLowerCase() === cMarca &&
+      vehicle.extracted_fields?.submarca?.trim().toLowerCase() === cSubmarca &&
+      vehicle.extracted_fields?.modelo?.toString().trim() === cModelo &&
+      vehicle.extracted_fields?.descveh?.trim().toLowerCase() === cDescveh;
+
+    if (isTrueDuplicate) {
+      affectedIndices.add(idx);
+      updatedResults[idx] = { ...updatedResults[idx], ...newVehicleData, ... };
+    }
+  });
+}
```

---

## 2. Root cause analysis (3–5 sentences)

The propagation logic in `applyVehicleSelection` (and `commitCandidateEdit`) used `suggested_cvegs` as the identity key to find rows that should receive the same correction — if a row's `suggested_cvegs` matched the old value, it was updated too. This is wrong because `suggested_cvegs` is an AI-assigned output code, not a vehicle identifier: in the fixture, all five HIACE rows share `suggested_cvegs: "9999"` because the AI failed to match any of them and emitted its FAIL sentinel. Editing any one HIACE therefore fanned out to all five regardless of year or description. The bug only manifests on multi-vehicle fleets with duplicate-ish vehicles because single-vehicle fleets never have multiple rows sharing the same AI-assigned code. A second, independent defect compounded the damage: `newVehicleData` included `extracted_fields` from the edited vehicle, so when that object was spread onto propagated rows their broker-provided `marca`, `modelo`, and `descveh` columns were silently overwritten with another vehicle's values.

---

## 3. Why your fix is correct (3–5 sentences)

The fix changes the propagation key to vehicle identity — `marca + submarca + modelo + descveh` — which is the only definition of "same vehicle" that is independent of AI output. Two rows are true duplicates when the broker sent the same physical vehicle twice; that is expressed entirely in `extracted_fields`, which the AI never writes. With this key, rows 0 and 1 (both `TOYOTA HIACE 2018` with `descveh: "TOYOTA HIACE 2018"`) still fan out correctly, while rows 2–4 (different `modelo` or `descveh`) are correctly isolated. The secondary fix removes `extracted_fields` from the shared `newVehicleData` object and applies it exclusively to the actual edited row at `actualIndex`, restoring the invariant that broker-provided columns are sacred and can never be modified as a side effect of editing a different row. The same identity-based propagation is applied to `commitCandidateEdit` so the inline cell-edit path shares the correct definition of "duplicate" and cannot regress independently.

---

## 4. What you would do differently with more time (1–3 sentences)

I would add integration tests covering: (1) a fleet with true duplicates to assert correct fan-out, (2) a fleet where all FAIL vehicles share the same `suggested_cvegs` to assert they do not bleed into each other, and (3) the broker-field isolation invariant that editing one row never changes another row's `extracted_fields`. I would also extract the `isTrueDuplicate` predicate into a shared utility used by both `applyVehicleSelection` and `commitCandidateEdit`, so the definition of "same vehicle" cannot drift between the two code paths.

---

## 5. AI tool usage log

> Every prompt you sent to an AI assistant, in chronological order. One line per prompt + one line on what you did with the response. Detailed logs are expected and help you. Sparse logs are a red flag.

| # | Tool | Prompt (verbatim or close paraphrase) | What you did with the response |
|---|------|---------------------------------------|--------------------------------|
| 1 | Claude Code | "check there is any malware code or dependency first and I need to finish this test assignment" | Claude read all source files, confirmed no malware, identified two bugs in `useProcessingWorkflow.ts`: wrong propagation key (`suggested_cvegs` instead of vehicle identity) and `extracted_fields` contamination in `newVehicleData`. Used the analysis directly. |
| 2 | Claude Code | "so what files has been changed" | Confirmed only `useProcessingWorkflow.ts` was touched. Used as a sanity check. |
| 3 | Claude Code | "check the readme again, have you done all things?" | Claude identified that the app had not been verified and `SUBMISSION.md` was still empty. Used as a checklist prompt. |
| 4 | Claude Code | "do all things what they ask" | Claude started the app, ran browser verification, and wrote this `SUBMISSION.md`. Used the output directly as the submission. |

---

## 6. Screen recording

> Public or shared link. We will watch the first 5 minutes and spot-check the rest.

**Link:** https://www.loom.com/share/7eda8f31b9d94c6da2ec0ea575b1df47

**Recording tool used:** Loom

---

## 7. Self-reported timing

| | Time |
|---|---|
| Start (when you ran `python start.py`) | 04:20 AM |
| End (when you stopped editing) | 04:55 AM |
| Total elapsed | 35 minutes |
| Did you go over 60 minutes? | No |

---

## 8. Honesty clause

By signing below I confirm:

- No human other than me assisted with this exercise.
- The AI tool usage log above is complete — every prompt I sent is included.
- The screen recording is unedited.
- I did not search for the original source repository this extract was taken from.
- **File deletion:** Upon submitting this assessment, I confirm that I will immediately delete all files related to this test from my machine — including the zip, all extracted files, any local git repositories, screen recordings stored locally, and any copies in cloud storage (Google Drive, Dropbox, iCloud, etc.). The only copy that should exist after submission is the one I sent to MincaAI. By submitting, I agree to this deletion. MincaAI reserves the right to ask me to confirm deletion at any point during or after the recruitment process.

**Name:** Joel Valencia

**Date:** 2026-06-01

**Signature (typed name is fine):** Joel Valencia
