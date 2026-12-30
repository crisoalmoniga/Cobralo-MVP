/* Cobralo · pantallas. La cuenta está en formula.js y las preguntas de cada rubro en plantillas.js */
{
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // "1.500.000" -> 1500000 · "2,5" -> 2.5 · "2.5" -> 2.5
  const leer = (t) => {
    let s = String(t ?? '').replace(/[^\d.,]/g, '');
    s = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/\.(?=\d{3}(\D|$))/g, '');
    const v = parseFloat(s); return Number.isFinite(v) ? v : 0;
  };
  const numero = (v, d = 2) => Number(v || 0).toLocaleString('es-AR', { maximumFractionDigits: d });
  // Se redondea a la centena, siempre para arriba: un precio nunca queda debajo de la cuenta.
  const redondo = (v) => Math.ceil(Math.round(v * 100) / 10000) * 100;
  const plata = (v) => '$' + numero(redondo(v), 0);
  const horas = (h) => (h > 0 && h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${numero(h, 1)} h`);

  const MOTIVOS = [
    ['especial', 'Pide algo que poca gente sabe hacer'],
    ['urgente', 'Es urgente, de noche o de fin de semana'],
    ['vueltas', 'El pedido no está claro o el cliente da muchas vueltas'],
    ['riesgo', 'Si sale mal, el problema es grande'],
  ];
  const CLAVE = 'cobralo-v2';
  const plantilla = (id) => Plantillas.find((p) => p.id === id) || Plantillas[0];
  const inicio = () => {
    const p = Plantillas[0];
    return {
      paso: 'hora', ejemplo: true,
      perfil: {
        metaMinima: 900000, metaIdeal: 1400000, horasSemana: 20, horasFinde: 4, noCobrable: 20,
        gastos: [{ nombre: 'Monotributo', monto: 50000, uso: 100 }, { nombre: 'Internet', monto: 40000, uso: 50 }, { nombre: 'Programas', monto: 45000, uso: 100 }],
        equiposValor: 1800000, equiposMeses: 36, comisiones: 0, horasMinimas: 1,
      },
      rubro: p.id, respuestas: { [p.id]: Object.fromEntries(p.campos.map((c) => [c.id, c.valor])) },
      tiempos: {}, motivos: ['especial'], precioReferencia: 0,
      presupuesto: { eleccion: 'sugerido', propio: 0, miNombre: '', cliente: '', proyecto: '', sena: 50, validez: 10, notas: '' },
    };
  };
  let e = inicio();
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE));
    if (g && g.perfil && Array.isArray(g.perfil.gastos)) e = { ...e, ...g, perfil: { ...e.perfil, ...g.perfil }, presupuesto: { ...e.presupuesto, ...g.presupuesto } };
  } catch (_) { /* sin guardado previo o navegador sin almacenamiento */ }
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(e)); } catch (_) { /* sigue funcionando sin guardar */ } };

  const respuestas = () => (e.respuestas[e.rubro] ||= Object.fromEntries(plantilla(e.rubro).campos.map((c) => [c.id, c.valor])));
  const tiempos = () => ({ ...Object.fromEntries(plantilla(e.rubro).tiempos.map((t) => [t.id, t.valor])), ...e.tiempos[e.rubro] });
  const estimar = () => plantilla(e.rubro).estimar(respuestas(), tiempos());
  const calcular = (est) => Formula.precio(e.perfil, est, e.motivos.length, est.usaIA ? e.precioReferencia : 0);

  /* --- Formularios (se dibujan una vez; al tipear solo se actualizan los resultados) --- */
  function dibujarGastos() {
    $('gastos').innerHTML = e.perfil.gastos.map((g, i) => `<div class="gasto">
      <label for="g-nombre-${i}">Gasto<input id="g-nombre-${i}" data-gasto="${i}" data-k="nombre" value="${esc(g.nombre)}"></label>
      <label for="g-monto-${i}">Por mes<span class="campo"><i>$</i><input id="g-monto-${i}" data-gasto="${i}" data-k="monto" inputmode="numeric" value="${numero(g.monto)}"></span></label>
      <label for="g-uso-${i}">Para clientes<span class="campo"><input id="g-uso-${i}" data-gasto="${i}" data-k="uso" inputmode="numeric" value="${numero(g.uso)}"><i>%</i></span></label>
      <button type="button" data-quitar="${i}" aria-label="Quitar ${esc(g.nombre || 'gasto')}">×</button></div>`).join('');
  }
  function dibujarCampos() {
    const r = respuestas();
    $('campos').innerHTML = plantilla(e.rubro).campos.filter((c) => !c.si || c.si(r)).map((c) => {
      const id = 'c-' + c.id;
      if (c.tipo === 'numero') return `<label for="${id}">${esc(c.nombre)}<span class="campo">${c.unidad === 'pesos' ? '<i>$</i>' : ''}<input id="${id}" data-campo="${c.id}" inputmode="decimal" value="${numero(r[c.id])}">${c.unidad === 'pesos' ? '' : `<i>${esc(c.unidad)}</i>`}</span></label>`;
      const multiple = c.tipo === 'casillas';
      return `<fieldset><legend>${esc(c.nombre)}</legend><div class="casillas">${c.opciones.map(([v, t], i) =>
        `<label for="${id}-${i}"><input type="${multiple ? 'checkbox' : 'radio'}" id="${id}-${i}" name="${id}" data-campo="${c.id}" value="${esc(v)}" ${(multiple ? (r[c.id] || []).includes(v) : r[c.id] === v) ? 'checked' : ''}>${esc(t)}</label>`).join('')}</div></fieldset>`;
    }).join('');
  }
  function dibujarTiempos() {
    const t = tiempos();
    $('tiempos').innerHTML = plantilla(e.rubro).tiempos.map((x) => `<label class="tiempo" for="t-${x.id}">${esc(x.nombre)}<input id="t-${x.id}" data-tiempo="${x.id}" inputmode="decimal" value="${numero(t[x.id])}"></label>`).join('');
  }
  function dibujarTodo() {
    for (const k of ['metaMinima', 'metaIdeal', 'horasSemana', 'horasFinde', 'noCobrable', 'equiposValor', 'equiposMeses', 'comisiones', 'horasMinimas']) $(k).value = numero(e.perfil[k]);
    for (const k of ['miNombre', 'cliente', 'proyecto', 'sena', 'validez', 'notas']) $(k).value = e.presupuesto[k];
    $('rubro').innerHTML = Plantillas.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join('');
    $('rubro').value = e.rubro;
    $('motivos').innerHTML = MOTIVOS.map(([id, t]) => `<label for="m-${id}"><input type="checkbox" id="m-${id}" data-motivo="${id}" ${e.motivos.includes(id) ? 'checked' : ''}>${esc(t)}</label>`).join('');
    $('precioReferencia').value = e.precioReferencia ? numero(e.precioReferencia) : '';
    dibujarGastos(); dibujarCampos(); dibujarTiempos(); dibujarOpciones(); actualizar();
  }
  function dibujarOpciones() {
    const o = [['minimo', 'Mínimo', 'Por debajo de esto no llegás a tu meta'], ['sugerido', 'Sugerido', 'Según lo que pide este trabajo'], ['conMargen', 'Con margen', 'Te deja un 15% para negociar'], ['propio', 'Otro precio', 'Lo decidís vos']];
    $('opciones-precio').innerHTML = o.map(([id, t, d]) => `<label class="opcion" for="p-${id}"><input type="radio" name="precio" id="p-${id}" data-precio="${id}" ${e.presupuesto.eleccion === id ? 'checked' : ''}><span>${t}<small>${d}</small></span>${
      id === 'propio' ? `<span class="campo"><i>$</i><input id="propio" aria-label="Otro precio" inputmode="numeric" value="${e.presupuesto.propio ? numero(e.presupuesto.propio) : ''}"></span>` : `<b id="v-${id}"></b>`}</label>`).join('');
  }

  /* --- Resultados --- */
  function resultadoHora() {
    const v = Formula.valorHora(e.perfil);
    $('aviso-ejemplo').hidden = !e.ejemplo;
    if (!v) { $('res-hora').innerHTML = '<h2>Falta un dato</h2><p>Cargá cuántas horas por semana tenés para clientes.</p>'; return; }
    const s = e.perfil.horasSemana, f = e.perfil.horasFinde;
    const casos = f > 0 && s > 0 ? [['Si trabajás todo el finde', s + f], ['Si trabajás medio finde', s + f / 2], ['Si te tomás el finde', s]] : [];
    $('res-hora').innerHTML = `<h2>Tu hora vale desde</h2><p class="grande">${plata(v.piso)}</p>
      <p>Es lo que necesitás para llegar a tu mínimo vendiendo ${numero(v.horas, 0)} horas por mes.</p>
      <div class="escala"><div><span>Simple</span><b>${plata(v.piso)}</b></div><div><span>Intermedio</span><b>${plata(v.medio)}</b></div><div><span>Complejo</span><b>${plata(v.techo)}</b></div></div>
      ${casos.length ? `<h2>¿Y si descansás?</h2><ul class="lista">${casos.map(([t, h]) => `<li><span>${t}</span><b>${plata(Formula.valorHora(e.perfil, h).piso)} la hora</b></li>`).join('')}</ul>` : ''}
      <p>Tus gastos fijos suman ${plata(v.fijos)} por mes: ${plata(v.fijos / v.horas)} de cada hora.</p>
      <button type="button" data-ir="trabajo">Calcular un trabajo</button>`;
  }
  function resultadoTrabajo(est, p) {
    $('ref-ia').hidden = !est.usaIA;
    if (!p) { $('res-trabajo').innerHTML = '<h2>Falta tu valor hora</h2><p>Primero cargá tus horas y tus metas.</p><button type="button" data-ir="hora">Ir a Tu hora</button>'; return; }
    const act = (n) => (p.nivel === n ? ' class="activo"' : '');
    const v = Formula.valorHora(e.perfil);
    $('res-trabajo').innerHTML = `<h2>Precio sugerido</h2><p class="grande">${plata(p.sugerido)}</p>
      <p>${horas(p.horas)} de trabajo${p.gastos ? ` y ${plata(p.gastos)} de gastos` : ''}.${p.horas > est.horas + 1e-9 ? ' Se aplicó tu mínimo de horas por trabajo.' : ''}</p>
      ${est.avisos.map((a) => `<p class="aviso">${esc(a)}</p>`).join('')}
      <div class="escala"><div${act('simple')}><span>Simple</span><b>${plata(v.piso)}/h</b></div><div${act('intermedio')}><span>Intermedio</span><b>${plata(v.medio)}/h</b></div><div${act('complejo')}><span>Complejo</span><b>${plata(v.techo)}/h</b></div></div>
      ${est.usaIA && p.usaReferencia ? `<h2>Con IA no cobres solo la hora</h2><ul class="lista"><li><span>Por tus horas</span><b>${plata(p.porHoras)}</b></li><li><span>${e.precioReferencia ? 'Lo que vale para vos ese resultado' : 'Con la animación hecha a mano'}</span><b>${plata(p.referencia)}</b></li><li><span>Sugerido: el punto medio</span><b>${plata(p.sugerido)}</b></li></ul>` : ''}
      <h2>En qué se van las horas</h2><ul class="lista">${est.lineas.map((l) => `<li><span>${esc(l.nombre)}</span><b>${horas(l.horas)}</b></li>`).join('') || '<li>Todavía no hay horas cargadas.</li>'}</ul>
      <button type="button" data-ir="presupuesto">Armar el presupuesto</button>`;
  }
  let textoCopia = '';
  function resultadoPresupuesto(est, p) {
    const q = e.presupuesto;
    if (!p) { $('hoja').innerHTML = '<p>Primero cargá tu valor hora.</p>'; $('alerta-piso').hidden = true; textoCopia = ''; return; }
    for (const k of ['minimo', 'sugerido', 'conMargen']) $('v-' + k).textContent = plata(p[k]);
    const total = q.eleccion === 'propio' ? q.propio : redondo(p[q.eleccion]);
    const minimo = redondo(p.minimo);
    $('alerta-piso').hidden = !(total < minimo);
    $('alerta-piso').textContent = total ? `Estás ${plata(minimo - total)} por debajo de tu mínimo.` : 'Falta poner el precio.';
    const hoy = new Date(), vence = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + (q.validez || 0));
    const fecha = (d) => d.toLocaleDateString('es-AR');
    const sena = Math.min(100, q.sena || 0), montoSena = total * sena / 100;
    const pago = sena ? `${numero(sena)}% de seña para empezar ($${numero(montoSena, 0)}) y el resto contra entrega.` : 'Se paga contra entrega.';
    const cambios = 'Los cambios que no están incluidos se cotizan aparte.';
    const titulo = q.proyecto || plantilla(e.rubro).nombre;
    $('hoja').innerHTML = `<div class="quien"><span>${esc(q.miNombre || 'Tu nombre o estudio')}</span><span>${fecha(hoy)}</span></div>
      <h2>${esc(titulo)}</h2><p>${q.cliente ? `Presupuesto para ${esc(q.cliente)}` : 'Presupuesto'}</p>
      <h3>Qué incluye</h3><ul>${est.incluye.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      <h3>Precio total</h3><p class="total">$${numero(total, 0)}</p><p>${pago}</p>
      <h3>Condiciones</h3><p>${cambios}</p>${q.notas ? `<p>${esc(q.notas).replace(/\n/g, '<br>')}</p>` : ''}${q.validez ? `<p>Válido hasta el ${fecha(vence)}.</p>` : ''}`;
    textoCopia = [`*${titulo}*`, q.cliente ? `Presupuesto para ${q.cliente}` : '', '', 'Incluye:', ...est.incluye.map((i) => `- ${i}`), '', `*Total: $${numero(total, 0)}*`, pago, cambios, q.notas, q.validez ? `Válido hasta el ${fecha(vence)}.` : '', '', q.miNombre]
      .filter((l, i, a) => l || (a[i - 1] && i < a.length - 1)).join('\n').trim();
  }
  function actualizar() {
    const est = estimar(), p = calcular(est);
    resultadoHora(); resultadoTrabajo(est, p); resultadoPresupuesto(est, p);
    for (const x of ['hora', 'trabajo', 'presupuesto']) {
      $('paso-' + x).hidden = e.paso !== x;
      if (e.paso === x) $('ir-' + x).setAttribute('aria-current', 'step'); else $('ir-' + x).removeAttribute('aria-current');
    }
    $('barra').hidden = e.paso !== 'trabajo' || !p;
    if (p) $('barra').innerHTML = `<span>Sugerido: ${plata(p.sugerido)}</span><span>Presupuesto</span>`;
    guardar();
  }

  /* --- Eventos --- */
  document.addEventListener('input', ({ target: t }) => {
    const d = t.dataset;
    if (d.gasto !== undefined) { e.perfil.gastos[+d.gasto][d.k] = d.k === 'nombre' ? t.value : leer(t.value); e.ejemplo = false; }
    else if (d.tiempo) (e.tiempos[e.rubro] ||= {})[d.tiempo] = leer(t.value);
    else if (d.campo) {
      const r = respuestas();
      if (t.type === 'checkbox') r[d.campo] = [...document.querySelectorAll(`[data-campo="${d.campo}"]:checked`)].map((x) => x.value);
      else if (t.type === 'radio') { r[d.campo] = t.value; dibujarCampos(); $(t.id)?.focus(); }
      else r[d.campo] = leer(t.value);
    }
    else if (d.motivo) e.motivos = MOTIVOS.map((m) => m[0]).filter((m) => $('m-' + m).checked);
    else if (d.precio) e.presupuesto.eleccion = d.precio;
    else if (t.id === 'propio') { e.presupuesto.propio = leer(t.value); e.presupuesto.eleccion = 'propio'; $('p-propio').checked = true; }
    else if (t.id === 'precioReferencia') e.precioReferencia = leer(t.value);
    else if (t.id === 'rubro') { e.rubro = t.value; dibujarCampos(); dibujarTiempos(); }
    else if (t.id in e.perfil) { e.perfil[t.id] = leer(t.value); e.ejemplo = false; }
    else if (t.id in e.presupuesto) e.presupuesto[t.id] = ['sena', 'validez'].includes(t.id) ? leer(t.value) : t.value;
    actualizar();
  });
  // Al salir de un número se muestra ordenado: 1500000 -> 1.500.000
  document.addEventListener('focusout', ({ target: t }) => { if (t.matches?.('input[inputmode]') && t.value) t.value = numero(leer(t.value)); });
  document.addEventListener('click', ({ target }) => {
    const b = target.closest('button'); if (!b) return;
    if (b.dataset.ir) { e.paso = b.dataset.ir; actualizar(); window.scrollTo(0, 0); }
    else if (b.dataset.quitar !== undefined) { e.perfil.gastos.splice(+b.dataset.quitar, 1); e.ejemplo = false; dibujarGastos(); actualizar(); }
    else if (b.id === 'agregar-gasto') { e.perfil.gastos.push({ nombre: '', monto: 0, uso: 100 }); dibujarGastos(); actualizar(); $('g-nombre-' + (e.perfil.gastos.length - 1)).focus(); }
    else if (b.id === 'reset-tiempos') { delete e.tiempos[e.rubro]; dibujarTiempos(); actualizar(); }
    else if (b.id === 'imprimir') window.print();
    else if (b.id === 'copiar') copiar();
    else if (b.id === 'borrar') {
      if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = '¿Seguro? Tocá de nuevo para borrar'; return; }
      delete b.dataset.seguro; b.textContent = 'Borrar todo'; e = inicio(); dibujarTodo();
    }
  });
  async function copiar() {
    try { await navigator.clipboard.writeText(textoCopia); $('aviso-copia').textContent = 'Listo, ya lo podés pegar.'; }
    catch (_) {
      const a = document.createElement('textarea'); a.value = textoCopia; document.body.append(a); a.select();
      const ok = document.execCommand('copy'); a.remove();
      $('aviso-copia').textContent = ok ? 'Listo, ya lo podés pegar.' : 'No se pudo copiar. Seleccioná el texto del presupuesto a mano.';
    }
  }
  // Dentro de una vista previa embebida el navegador no deja imprimir
  if (window.self !== window.top) $('imprimir').hidden = true;
  dibujarTodo();
}
