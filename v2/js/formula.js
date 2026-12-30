/* Cobralo · la cuenta. Sin pantalla ni navegador: solo números, para poder probarla.
   Todos los montos en pesos. Todas las tasas en porcentaje (20 = 20%). */
(function (raiz) {
  'use strict';

  const SEMANAS_POR_MES = 52 / 12;
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };

  /** Gastos fijos del mes: lista de { monto, uso } + equipos repartidos en su vida útil. */
  function gastosFijos(p) {
    const lista = (p.gastos || []).reduce((t, g) => t + num(g.monto) * (g.uso === undefined ? 100 : num(g.uso)) / 100, 0);
    const equipos = num(p.equiposValor) / Math.max(1, num(p.equiposMeses));
    return lista + equipos;
  }

  /** Horas del mes que de verdad se cobran. */
  function horasCobrables(horasSemana, noCobrable) {
    return num(horasSemana) * SEMANAS_POR_MES * (1 - Math.min(90, num(noCobrable)) / 100);
  }

  /** Valor hora: piso (para la meta mínima), techo (para la ideal) y medio.
      Devuelve null si no hay horas: no se puede dividir por cero. */
  function valorHora(p, horasSemana) {
    const semana = horasSemana === undefined ? num(p.horasSemana) + num(p.horasFinde) : horasSemana;
    const horas = horasCobrables(semana, p.noCobrable);
    if (!horas) return null;
    const fijos = gastosFijos(p);
    const piso = (num(p.metaMinima) + fijos) / horas;
    const techo = (Math.max(num(p.metaMinima), num(p.metaIdeal)) + fijos) / horas;
    return { horas, fijos, piso, medio: (piso + techo) / 2, techo };
  }

  /** 0 motivos = simple (piso), 1 = intermedio (medio), 2 o más = complejo (techo). */
  function nivel(motivos) {
    return motivos >= 2 ? 'complejo' : motivos === 1 ? 'intermedio' : 'simple';
  }

  /** Para que quede `neto` después de comisiones e impuestos sobre lo facturado,
      se divide por (1 - tasa). Sumar el porcentaje no alcanza. */
  function conComisiones(neto, tasa) {
    return neto / (1 - Math.min(90, num(tasa)) / 100);
  }

  /** Precio de un trabajo.
      estimacion: { horas, horasReferencia, gastos }
      horasReferencia: lo que llevaría sin IA. Igual a `horas` si no hay IA.
      precioReferencia: opcional, lo que la persona ya sabe que vale ese resultado. */
  function precio(perfil, estimacion, motivos, precioReferencia) {
    const vh = valorHora(perfil);
    if (!vh) return null;
    const n = nivel(motivos);
    const tarifa = { simple: vh.piso, intermedio: vh.medio, complejo: vh.techo }[n];
    const horas = Math.max(num(estimacion.horas), num(perfil.horasMinimas));
    const gastos = num(estimacion.gastos);
    const final = (trabajo) => conComisiones(trabajo + gastos, perfil.comisiones);

    const porHoras = horas * tarifa;
    const porReferencia = num(precioReferencia) || Math.max(horas, num(estimacion.horasReferencia)) * tarifa;
    const usaReferencia = porReferencia > porHoras + 0.5;
    const trabajo = usaReferencia ? (porHoras + porReferencia) / 2 : porHoras;

    return {
      nivel: n, tarifa, horas, gastos, usaReferencia,
      minimo: final(horas * vh.piso),
      porHoras: final(porHoras),
      referencia: final(Math.max(porHoras, porReferencia)),
      sugerido: final(trabajo),
      conMargen: final(trabajo) * 1.15,
    };
  }

  const api = { SEMANAS_POR_MES, gastosFijos, horasCobrables, valorHora, nivel, conComisiones, precio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.Formula = api;
})(typeof window !== 'undefined' ? window : globalThis);
