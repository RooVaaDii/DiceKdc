// Porté du prototype Ossuaire (TypeScript) : ne pas changer de règle sans relancer l'équilibrage (docs/ossuaire/BALANCE.md).
/** mulberry32 : un pas, retourne [valeur dans [0,1), nouvel état]. */
export function step(state) {
    let t = (state + 0x6d2b79f5) | 0;
    const next = t;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next];
}
/** RNG autonome à partir d'une graine (tests, génération hors run). */
export function createRng(seed) {
    let s = seed | 0;
    const next = () => {
        const [v, n] = step(s);
        s = n;
        return v;
    };
    return { ...api(next), state: () => s };
}
/**
 * RNG lié à une run : chaque tirage avance run.rngState, ce qui garde la run
 * reproductible et sérialisable. À utiliser partout dans core/.
 */
export function runRng(run) {
    return api(() => {
        const [v, n] = step(run.rngState);
        run.rngState = n;
        return v;
    });
}
function api(next) {
    const int = (min, max) => min + Math.floor(next() * (max - min + 1));
    return {
        next,
        int,
        pick: (arr) => {
            if (arr.length === 0)
                throw new Error('rng.pick sur un tableau vide');
            return arr[int(0, arr.length - 1)];
        },
        shuffle: (arr) => {
            for (let i = arr.length - 1; i > 0; i--) {
                const j = int(0, i);
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            return arr;
        },
        chance: (p) => next() < p,
    };
}
export function newUid(run, prefix) {
    run.uidCounter += 1;
    return `${prefix}${run.uidCounter}`;
}
