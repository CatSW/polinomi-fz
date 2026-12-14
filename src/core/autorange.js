/**
 * core/autorange.js — nucleo L1: finestra R e quota |f| iniziali per una nuova f(z) (funzioni pure, nessuno stato, nessun DOM).
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: R contiene radici ed estremi reali con un margine che dipende dal grado (più ampio per i gradi bassi); la quota |f| sta sopra
 *   tutti i valori critici, così {|f| = quota} è una sola curva chiusa, e sotto il 65% del massimo di |f| sul disco di raggio R.
 * @reads: l'analisi di getAnalysis() (degree, roots, crit.values, crit.realExtrema)  @writes: nessuno
 * @emits / @listens / @provides / @uses: nessuno
 * Import: nessuno
 * Id DOM posseduti: nessuno
 * Export: autoPad, autoR, critMax, autoLevel
 * Test: tests/unit/autorange.test.mjs
 */
const degOf = an => Math.max(1, an.degree || 1);

/** Margine moltiplicativo di R sul massimo modulo tra radici ed estremi reali: 2.0 al grado 2, -0.12 per grado, minimo 1.25; 1.6 sotto il grado 2. */
export const autoPad = deg => deg >= 2 ? Math.max(1.25, 2.0 - 0.12 * (deg - 2)) : 1.6;

/** R iniziale in [0.5, 10] (1.6 se radici ed estremi sono tutti nell'origine). */
export function autoR(an) {
  let m = 0;
  for (const r of an.roots) m = Math.max(m, Math.hypot(r[0], r[1]));
  for (const p of an.crit.realExtrema) m = Math.max(m, Math.abs(p.x));
  return Math.max(.5, Math.min(10, m > 0 ? Math.ceil(m * autoPad(degOf(an)) * 10) / 10 : 1.6));
}

/** Massimo dei valori critici |f(c)| (0 senza punti critici). */
export const critMax = an => an.crit.values.length ? Math.max(...an.crit.values) : 0;

/** Quota |f| iniziale; mm = massimo di |f| sul dominio corrente (almeno 0.1). */
export function autoLevel(an, mm) {
  const cv = critMax(an), deg = degOf(an);
  return cv > 0 ? Math.min(mm * .65, Math.max(cv * 1.05, cv * (deg <= 2 ? 1.5 : 1.35))) : Math.min(mm * .45, Math.max(.5, mm * .35));
}
