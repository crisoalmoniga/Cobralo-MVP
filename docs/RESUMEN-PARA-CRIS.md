# Cobralo v2: resumen para Cris

Primera versión de la calculadora nueva, armada por Lu con Claude. Está en `v2/`. **No se modificó ningún archivo de la app actual.**

- Abrir: `v2/index.html` en el navegador. No hay nada que instalar ni compilar.
- Probar la cuenta: `node --test v2/tests/*.test.js`

## La idea

La app actual pide horas, ingresos y gastos, que es justo lo que cuesta saber. La v2 lo da vuelta:

1. **Tu hora.** Se carga una vez: metas, horas para clientes, gastos y equipos.
2. **El trabajo.** Se describe el pedido y la app estima las horas.
3. **Presupuesto.** Texto para WhatsApp o PDF, sin mostrarle las horas al cliente.

## La fórmula

```
horas cobrables = horas por semana × 52/12 × (1 − % no cobrable)
piso            = (meta mínima + gastos fijos) / horas cobrables
techo           = (meta ideal  + gastos fijos) / horas cobrables
medio           = promedio de piso y techo

precio = (horas estimadas × valor hora + gastos del trabajo) / (1 − % comisiones)
```

- **Valor hora:** hay cuatro motivos para tildar. Ninguno usa el piso, uno usa el medio, dos o más usan el techo.
- **Con IA:** el sugerido es el punto medio entre el precio por horas y una referencia. La referencia es la parte animada hecha a mano, o el precio que cargue la persona. Nunca baja del precio por horas.
- **Mínimo por trabajo:** 1 hora, ajustable.

## Archivos

| Archivo | Qué tiene |
|---|---|
| `v2/js/formula.js` | La cuenta, sin pantalla |
| `v2/js/plantillas.js` | Un objeto por rubro: preguntas, tiempos y estimación |
| `v2/js/app.js` | Pantallas y guardado en el navegador |
| `v2/tests/formula.test.js` | 11 pruebas de la cuenta |

Para sumar "Foto y video" se agrega un objeto a `plantillas.js`.

## Errores encontrados en la app actual (`js/app.js`)

| Error | Efecto |
|---|---|
| "Por hora" no usa `gastos` | Da lo mismo con $0 que con $500.000 de gastos |
| Cada modalidad usa otra cuenta (132 h, 176 h, regla 50/30/20) | Con los mismos datos, el valor hora casi se duplica |
| `new Date('AAAA-MM-DD')` se lee en UTC | En Argentina corre un día: de lunes a viernes cuenta 4 |
| "Por proyecto" reparte la meta por días, sin mirar las horas | Un proyecto de 1 h por día durante un mes carga casi el mes entero |
| `convertir` divide por la cotización que responde la API con base ARS | Con una respuesta de 0,0007 USD por peso, da millones de dólares |
| Si la API falla usa 1050 y muestra "Tasas actualizadas" | Precio en dólares equivocado sin aviso |
| Los impuestos se suman como porcentaje | Con 30% no alcanza: hay que dividir por 0,70 |
| El inicio promete exportar | No está hecho |
| El ícono apunta a `logo-cobralo.png` | El archivo está en `assets/` |

No se pudo consultar la API de cotización real; el error de conversión se probó con una respuesta simulada.

## Qué necesitamos que revises

- [ ] Si seguimos con HTML, CSS y JS sin framework o preferís otra base.
- [ ] La estructura de `plantillas.js`, antes de sumar rubros.
- [ ] Que un presupuesto pueda tener varios servicios (grabar + editar). Hoy admite uno.
- [ ] De dónde sacar el dólar. La v2 todavía trabaja solo en pesos.
- [ ] Cuentas de usuario, base de datos y pagos. Hoy todo queda en `localStorage`.
- [ ] Cuándo reemplaza a la app actual.

## Lo que todavía es un supuesto

Los tiempos de `plantillas.js` son valores de arranque. Solo dos salen de la experiencia de Lu: animación con IA (3 h por minuto, de un único caso) y animación manual (8 h por minuto, como mínimo). El 15% de margen para negociar y el 20% de tiempo no cobrable también son supuestos.

## Lo que sigue

1. Usarla con presupuestos reales y corregir los tiempos.
2. Varios servicios por presupuesto y plantilla de foto y video.
3. Logo propio en el presupuesto.
4. Registrar cuánto se tardó de verdad para mejorar la estimación.
5. Seguimiento: enviado, aceptado, cobrado.
