/**
 * API client for the vehicle-codifier service.
 *
 * All requests go through the Vite dev proxy at `/api/*` which forwards
 * to the FastAPI backend.
 */

import type { AmisCandidate, VehicleRow } from "@/types/processing";

const BASE = "/api";

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "content-type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface CorrectionInput {
  description: string;
  year: number;
  marca?: string | null;
  submarca?: string | null;
  tipveh?: string | null;
}

export interface CorrectionRecord {
  hash: string;
  input: CorrectionInput;
  original_cvegs: string;
  new_cvegs: string;
}

export const apiClient = {
  getFleet: (): Promise<VehicleRow[]> => http("/v2/fleet"),

  getCandidates: (rowIdx: number): Promise<AmisCandidate[]> =>
    http(`/v2/fleet/${rowIdx}/candidates`),

  resetFleet: (): Promise<{ status: string }> =>
    http("/v2/fleet/reset", { method: "POST" }),

  submitVehicleCorrection: (
    input: CorrectionInput,
    originalCvegs: string,
    newCvegs: string,
  ): Promise<CorrectionRecord> =>
    http("/v2/corrections", {
      method: "POST",
      body: JSON.stringify({
        input,
        original_cvegs: originalCvegs,
        new_cvegs: newCvegs,
      }),
    }),

  listCorrections: (): Promise<CorrectionRecord[]> => http("/v2/corrections"),
};
