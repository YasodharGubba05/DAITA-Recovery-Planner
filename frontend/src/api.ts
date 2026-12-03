import type { PlannerResponse, SimulationRequest } from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string };
    if (body?.detail) {
      return body.detail;
    }
  } catch {
    // Ignore JSON parse errors on non-JSON responses
  }
  return `Request failed with status ${response.status}`;
}

export async function fetchBaselineOrder(): Promise<PlannerResponse> {
  const response = await fetch(`${API_BASE}/api/order`);
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as PlannerResponse;
}

export async function simulateSchedule(
  payload: SimulationRequest
): Promise<PlannerResponse> {
  const response = await fetch(`${API_BASE}/api/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as PlannerResponse;
}
