import { describe, expect, it } from 'vitest';
import { flows } from '../../src/forms/index.ts';

describe('étapes affichées des formulaires', () => {
  for (const flow of Object.values(flows)) {
    it(`${flow.id} : chaque question appartient à une seule étape, dans l'ordre`, () => {
      if (!flow.etapes) return;
      const regroupees = flow.etapes.flatMap((e) => e.steps);
      expect(regroupees).toEqual(flow.steps.map((s) => s.id));
      for (const e of flow.etapes) {
        expect(e.titre.length).toBeGreaterThan(0);
        expect(e.steps.length).toBeGreaterThan(0);
      }
    });

    it(`${flow.id} : 4 étapes au plus, pour un parcours qui paraît court`, () => {
      expect((flow.etapes ?? flow.steps).length).toBeLessThanOrEqual(4);
    });
  }
});
