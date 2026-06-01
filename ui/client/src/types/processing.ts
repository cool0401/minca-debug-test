/**
 * Shared types for the vehicle processing workflow.
 */

export const TOAST_DURATION = 2500;
export const ITEMS_PER_PAGE = 50;

export interface CellRef {
  index: number;
  field: string;
}

/**
 * AMIS catalog candidate. Shape of items in `vehicle.candidates`.
 */
export interface AmisCandidate {
  marca?: string;
  submarca?: string;
  descveh?: string;
  cvegs?: string;
  modelo?: string | number;
  score?: number | null;
  sumabas?: number | null;
  [key: string]: unknown;
}

export interface ExtractedFields {
  marca?: string | null;
  submarca?: string | null;
  modelo?: string | null;
  descveh?: string | null;
  vin?: string | null;
  tipveh?: string | null;
}

export interface VehicleRow {
  index: number;
  row_idx: number;
  extracted_fields: ExtractedFields;
  suggested_cvegs?: string | null;
  manually_selected_cvegs?: string | null;
  decision: string;
  amis_status: string;
  original_amis_status?: string | null;
  candidates?: AmisCandidate[];
}
