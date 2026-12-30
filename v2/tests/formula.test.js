// Correr con:  node --test v2/tests/*.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/formula.js');
const [video] = require('../js/plantillas.js');

const tiempos = Object.fromEntries(video.tiempos.map((t) => [t.id, t.valor]));
const cerca = (a, b, m = 1) => assert.ok(Math.abs(a - b) <= m, `${a} no está cerca de ${b}`);
// 80 horas cobrables justas, para que las cuentas se puedan seguir a mano
const perfil = {
  metaMinima: 700000, metaIdeal: 1100000, gastos: [{ monto: 100000 }],
  horasSemana: 80 / 0.8 / F.SEMANAS_POR_MES, horasFinde: 0, noCobrable: 20, comisiones: 0,
};
const base = { duracion: 60, crudo: 60, estilo: 'ritmo', animacion: 'no', extras: ['subtitulos', 'sonido', 'color'], grabado: '16:9', entrega: ['16:9', '9:16'], rondas: 2, gastos: 15000 };

test('valor hora: piso, medio y techo', () => {
  const v = F.valorHora(perfil);
  cerca(v.horas, 80); cerca(v.piso, 10000); cerca(v.medio, 12500); cerca(v.techo, 15000);
});
test('los gastos fijos siempre cambian el valor hora', () => {
  assert.ok(F.valorHora({ ...perfil, gastos: [{ monto: 500000 }] }).piso > F.valorHora(perfil).piso);
});
test('un gasto compartido cuenta solo la parte de uso y los equipos se reparten', () => {
  cerca(F.gastosFijos({ gastos: [{ monto: 40000, uso: 50 }], equiposValor: 1800000, equiposMeses: 36 }), 70000);
});
test('sin horas no hay valor hora ni precio', () => {
  const sin = { ...perfil, horasSemana: 0 };
  assert.equal(F.valorHora(sin), null); assert.equal(F.precio(sin, { horas: 5 }, 0), null);
});
test('comisiones: después de descontarlas queda el neto', () => cerca(F.conComisiones(70, 30) * 0.7, 70, 1e-6));
test('muchos trabajos chicos suman lo mismo que pocos grandes', () => {
  cerca(40 * F.precio(perfil, { horas: 2 }, 0).minimo, 800000); cerca(8 * F.precio(perfil, { horas: 10 }, 0).minimo, 800000);
});
test('video de 1 minuto: 8 h de trabajo + 1,6 h de cambios', () => {
  const e = video.estimar(base, tiempos);
  cerca(e.horas, 9.6, 1e-9); cerca(e.lineas.reduce((s, l) => s + l.horas, 0), e.horas, 1e-9);
  const p = F.precio(perfil, e, 1);
  cerca(p.sugerido, 9.6 * 12500 + 15000); assert.equal(p.nivel, 'intermedio'); assert.equal(p.usaReferencia, false);
});
test('20 segundos con IA: 1 h real, 2,7 h de referencia, sugerido en el medio', () => {
  const e = video.estimar({ ...base, duracion: 20, crudo: 0, animacion: 'ia', segundosAnimados: 20, extras: [], entrega: ['16:9'], rondas: 0, gastos: 0 }, tiempos);
  cerca(e.horas, 1, 1e-9); cerca(e.horasReferencia, 8 / 3, 1e-9);
  const p = F.precio(perfil, e, 2);
  cerca(p.porHoras, 15000); cerca(p.referencia, 40000); cerca(p.sugerido, 27500);
});
test('una referencia más baja que las horas nunca baja el precio', () => {
  const p = F.precio(perfil, { horas: 10, horasReferencia: 10 }, 0, 1000);
  cerca(p.sugerido, 100000); assert.equal(p.usaReferencia, false);
});
test('la animación no puede durar más que el video', () => {
  const e = video.estimar({ ...base, duracion: 20, animacion: 'manual', segundosAnimados: 500 }, tiempos);
  cerca(e.lineas.find((l) => l.nombre === 'Animación manual').horas, 8 / 3, 1e-9);
  assert.ok(!e.lineas.some((l) => l.nombre.startsWith('Edición')));
});
test('avisa al pasar de vertical a horizontal', () => assert.match(video.estimar({ ...base, grabado: '9:16', entrega: ['16:9'] }, tiempos).avisos[0], /tercio/));
