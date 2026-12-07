/**
 * data/presets.js — modulo L0 (dati puri): esempi del pannello f(z) (preset), sorgente unica.
 * © 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved.
 * Scopo: PRE = [etichetta, coefficienti c4..c0, R2, L2, radici [[re,im], molteplicità]] e TIP = suggerimenti dei pulsanti; R2 e L2 non sono letti dall'editor (valori della 2.9, conservati).
 * @reads: nessuno  @writes: nessuno
 * @emits: nessuno  @listens: nessuno
 * @provides: nessuno  @uses: nessuno
 * Import: nessuno
 * Id DOM posseduti: nessuno
 * Export: PRE, TIP
 * Test: tests/unit/presets.test.mjs (parità con la baseline 2.9 e coerenza radici/coefficienti)
 */
export const TIP=['Quattro radici simmetriche: ±1 e ±i','Tre radici reali: −1, 0 e 1','Quattro radici reali: ±1 e ±2','Radice doppia in 1 e semplice in −1: la fase gira due volte attorno a 1, Newton converge lentamente'];
export const PRE=[['z⁴ − 1',[1,0,0,0,-1],0,1.4,[[[1,0],1],[[-1,0],1],[[0,1],1],[[0,-1],1]]],['z³ − z',[0,1,0,-1,0],0,.6,[[[0,0],1],[[1,0],1],[[-1,0],1]]],['z⁴ − 5z² + 4',[1,0,-5,0,4],0,7,[[[1,0],1],[[-1,0],1],[[2,0],1],[[-2,0],1]]],['(z−1)²(z+1)',[0,1,-1,-1,1],2,1.85,[[[1,0],2],[[-1,0],1]]]];
