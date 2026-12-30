/* Cobralo · plantillas por rubro.
   Agregar un rubro = agregar un objeto acá. La cuenta y las pantallas no cambian.
   Cada plantilla tiene:
     tiempos  números que cada persona puede ajustar ("Mis tiempos")
     campos   preguntas del formulario
     estimar  (respuestas, tiempos) -> { lineas, horas, horasReferencia, gastos, incluye, avisos, usaIA } */
(function (raiz) {
  'use strict';
  const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };

  const edicionVideo = {
    id: 'edicion-video',
    nombre: 'Edición de video',
    // Valores iniciales. "ia" sale de un caso real; "manual" es el mínimo que dio una editora; el resto son supuestos.
    tiempos: [
      { id: 'crudo', nombre: 'Ver y elegir, por hora de crudo', valor: 1.5 },
      { id: 'cortes', nombre: 'Cortes simples, por minuto final', valor: 1 },
      { id: 'ritmo', nombre: 'Con ritmo, textos y gráfica, por minuto final', valor: 3 },
      { id: 'ia', nombre: 'Animación con IA, por minuto', valor: 3 },
      { id: 'manual', nombre: 'Animación manual, por minuto', valor: 8 },
      { id: 'subtitulos', nombre: 'Subtítulos, por minuto final', valor: 0.5 },
      { id: 'sonido', nombre: 'Corrección de sonido, por minuto final', valor: 0.5 },
      { id: 'color', nombre: 'Corrección de color, por minuto final', valor: 0.5 },
      { id: 'formato', nombre: 'Cada formato extra', valor: 1 },
      { id: 'busqueda', nombre: 'Buscar stock o hacer pruebas', valor: 1 },
      { id: 'ronda', nombre: 'Cada ronda de cambios, en % de las horas', valor: 10 },
    ],
    campos: [
      { id: 'duracion', tipo: 'numero', nombre: 'Duración final', unidad: 'segundos', valor: 60 },
      { id: 'crudo', tipo: 'numero', nombre: 'Material crudo', unidad: 'minutos', valor: 60 },
      { id: 'estilo', tipo: 'opciones', nombre: 'Tipo de edición', valor: 'ritmo',
        opciones: [['cortes', 'Cortes simples'], ['ritmo', 'Con ritmo, textos y gráfica']] },
      { id: 'animacion', tipo: 'opciones', nombre: 'Animación', valor: 'no',
        opciones: [['no', 'No lleva'], ['ia', 'Con IA'], ['manual', 'Manual']] },
      { id: 'segundosAnimados', tipo: 'numero', nombre: '¿Cuánto es animado?', unidad: 'segundos', valor: 20, si: (r) => r.animacion !== 'no' },
      { id: 'extras', tipo: 'casillas', nombre: 'También hay que hacer',
        opciones: [['subtitulos', 'Subtítulos'], ['sonido', 'Sonido'], ['color', 'Color']], valor: ['subtitulos', 'sonido', 'color'] },
      { id: 'grabado', tipo: 'opciones', nombre: 'Se grabó en', valor: '16:9', opciones: [['16:9', '16:9'], ['9:16', '9:16'], ['1:1', '1:1']] },
      { id: 'entrega', tipo: 'casillas', nombre: 'Se entrega en', valor: ['16:9', '9:16'], opciones: [['16:9', '16:9'], ['9:16', '9:16'], ['1:1', '1:1'], ['4:5', '4:5']] },
      { id: 'rondas', tipo: 'numero', nombre: 'Rondas de cambios incluidas', unidad: 'rondas', valor: 2 },
      { id: 'gastos', tipo: 'numero', nombre: 'Stock, música, locución o créditos de IA', unidad: 'pesos', valor: 15000 },
    ],
    estimar(r, t) {
      const minutos = n(r.duracion) / 60;
      const animados = r.animacion === 'no' ? 0 : Math.min(minutos, n(r.segundosAnimados) / 60);
      const editados = minutos - animados;
      const lineas = [];
      const sumar = (nombre, horas) => { if (horas > 0) lineas.push({ nombre, horas }); };

      sumar('Ver y elegir material', n(r.crudo) / 60 * n(t.crudo));
      sumar(r.estilo === 'cortes' ? 'Cortes simples' : 'Edición con ritmo y gráfica', editados * n(t[r.estilo]));
      sumar(r.animacion === 'ia' ? 'Animación con IA' : 'Animación manual', animados * n(t[r.animacion]));
      const extras = r.extras || [];
      sumar('Subtítulos', extras.includes('subtitulos') ? minutos * n(t.subtitulos) : 0);
      sumar('Sonido', extras.includes('sonido') ? minutos * n(t.sonido) : 0);
      sumar('Color', extras.includes('color') ? minutos * n(t.color) : 0);
      const entrega = r.entrega || [];
      sumar('Formatos extra', Math.max(0, entrega.length - 1) * n(t.formato));
      sumar('Buscar stock o hacer pruebas', n(r.gastos) ? n(t.busqueda) : 0);

      const base = lineas.reduce((s, l) => s + l.horas, 0);
      const factorRondas = 1 + n(r.rondas) * n(t.ronda) / 100;
      sumar('Rondas de cambios', base * (factorRondas - 1));

      const horas = base * factorRondas;
      const usaIA = r.animacion === 'ia' && animados > 0;
      // Lo mismo, pero con la parte animada hecha a mano: es la referencia del precio con IA.
      const horasReferencia = usaIA ? (base + animados * Math.max(0, n(t.manual) - n(t.ia))) * factorRondas : horas;

      const avisos = [];
      if (r.grabado === '9:16' && entrega.includes('16:9')) avisos.push('Si recortás un video vertical a horizontal queda cerca de un tercio de la imagen. Avisale al cliente antes de cotizar.');
      if (r.grabado === '16:9' && entrega.includes('9:16')) avisos.push('Si recortás un video horizontal a vertical queda cerca de un tercio de la imagen. Revisá que lo importante entre en cuadro.');
      if (!entrega.length) avisos.push('Falta elegir en qué formato se entrega.');

      const extrasTexto = { subtitulos: 'subtítulos', sonido: 'corrección de sonido', color: 'corrección de color' };
      const incluye = [
        `Edición de un video de ${duracionTexto(n(r.duracion))}`,
        ...(animados ? [usaIA ? 'Animación realizada con herramientas de inteligencia artificial' : 'Animación manual'] : []),
        ...extras.map((e) => mayuscula(extrasTexto[e])),
        ...(entrega.length ? [`Entrega en ${entrega.join(', ')}`] : []),
        n(r.rondas) ? `${n(r.rondas)} ${n(r.rondas) === 1 ? 'ronda' : 'rondas'} de cambios` : 'Sin rondas de cambios',
      ];
      return { lineas, horas, horasReferencia, gastos: n(r.gastos), incluye, avisos, usaIA };
    },
  };

  const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function duracionTexto(s) {
    const m = Math.floor(s / 60), r = Math.round(s % 60);
    return [m ? `${m} ${m === 1 ? 'minuto' : 'minutos'}` : '', r ? `${r} segundos` : ''].filter(Boolean).join(' y ') || '0 segundos';
  }

  const lista = [edicionVideo];
  if (typeof module !== 'undefined' && module.exports) module.exports = lista;
  else raiz.Plantillas = lista;
})(typeof window !== 'undefined' ? window : globalThis);
