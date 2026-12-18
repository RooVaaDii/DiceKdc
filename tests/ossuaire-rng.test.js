import { describe, expect, it } from './ossuaire-expect.js';
import { createRng } from '../js/ossuaire/core/rng.js';
describe('rng', () => {
    it('est déterministe pour une graine donnée', () => {
        const a = createRng(42), b = createRng(42);
        const xs = Array.from({ length: 20 }, () => a.int(1, 6));
        expect(Array.from({ length: 20 }, () => b.int(1, 6))).toEqual(xs);
        expect(xs.every((x) => x >= 1 && x <= 6)).toBe(true);
    });
});
