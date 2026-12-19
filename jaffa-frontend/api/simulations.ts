import type { SimulationRequest, SimulationResult } from './types'
import { apiUrl } from './config'

export async function runSimulation(request: SimulationRequest): Promise<SimulationResult> {
  const response = await fetch(apiUrl('/v1/simulations'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  if (!response.ok) {
    const body: { detail?: string | { msg?: string }[] } = await response.json().catch(() => ({}));
    const message = typeof body.detail === 'string' ? body.detail
      : Array.isArray(body.detail) ? body.detail.map((item) => item.msg).filter(Boolean).join('; ') : '';
    throw new Error(message || `Simulation failed (${response.status}). Please try again.`);
  }
  return response.json();
}
