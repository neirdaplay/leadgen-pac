import type { FormFlow } from './types.ts';
import pacV1 from './pac-v1.json' with { type: 'json' };

export const flows: Record<string, FormFlow> = {
  'pac-v1': pacV1 as FormFlow,
};

export function getFlow(id: string): FormFlow | undefined {
  return flows[id];
}
