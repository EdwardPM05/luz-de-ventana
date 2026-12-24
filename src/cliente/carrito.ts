import { agregar, cambiar, ENVIO_GRATIS, leerCarrito, MAXIMO, precioLinea, resumen, totales, type Linea } from "../motor/carrito";
import { dibujar } from "../motor/dibujo";
import { maceta, planta, type MacetaId } from "../motor/plantas";
import { rutaPlanta } from "../rutas";

const CLAVE = "luz-de-ventana:carrito";
const $ = <E extends Element = HTMLElement>(s: string) => document.querySelector<E>(s)!;
const leer = (): Linea[] => {
  try {
    return leerCarrito(localStorage.getItem(CLAVE));
  } catch {
    return [];
  }
};
let lineas = leer();
const cajon = $<HTMLDialogElement>("#carrito");
const soles = (n: number) => `S/ ${n.toFixed(2)}`;

function pintar() {
  $("[data-cuenta]").textContent = String(lineas.reduce((s, l) => s + l.cant, 0));
  const t = totales(lineas);
  $("[data-lineas]").innerHTML = lineas.length
    ? `<ul>${lineas
        .map((l, i) => {
          const p = planta(l.planta)!;
          return `<li><a href="${rutaPlanta(p.id)}">${dibujar(p, l.maceta)}</a><div><b>${p.nombre}</b><small>${maceta(l.maceta)!.nombre}</small>
            <span class="cantidad"><button type="button" data-i="${i}" data-d="-1" aria-label="${l.cant === 1 ? "Quitar" : "Una menos"}: ${p.nombre}">−</button><output>${l.cant}</output><button type="button" data-i="${i}" data-d="1" ${l.cant >= MAXIMO ? "disabled" : ""} aria-label="Una más: ${p.nombre}">+</button></span></div><strong>${soles(precioLinea(l))}</strong></li>`;
        })
        .join("")}</ul>
      <dl><div><dt>Plantas y macetas</dt><dd>${soles(t.subtotal)}</dd></div><div><dt>Envío</dt><dd>${t.envio ? soles(t.envio) : "Gratis"}</dd></div><div class="total"><dt>Total</dt><dd>${soles(t.total)}</dd></div></dl>
      ${t.faltaParaGratis ? `<p>Con ${soles(t.faltaParaGratis)} más, el envío es gratis (desde ${soles(ENVIO_GRATIS)}).</p>` : ""}
      <button type="button" class="fuerte" data-copiar>Copiar el pedido</button><p class="chico">Es una tienda de muestra: no hay pago. El texto queda listo para pegarlo en un chat.</p>`
    : `<p>Todavía no eliges ninguna planta.</p>`;
}

function poner(l: Linea[]) {
  lineas = l;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(l));
  } catch {
    /* sin almacenamiento el carrito dura lo que dura la página */
  }
  pintar();
}

let reloj = 0;
export function avisar(texto: string) {
  const a = $(".aviso");
  a.textContent = texto;
  a.classList.add("ver");
  clearTimeout(reloj);
  reloj = window.setTimeout(() => a.classList.remove("ver"), 3200);
}

export function alCarrito(id: string, tiesto: MacetaId = "vivero") {
  poner(agregar(leer(), { planta: id, maceta: tiesto, cant: 1 }));
  avisar(`${planta(id)!.nombre} está en tu carrito.`);
}

document.addEventListener("click", async (e) => {
  const b = (e.target as Element).closest<HTMLElement>("button");
  if (e.target === cajon) cajon.close();
  if (!b) return;
  if ("abrirCarrito" in b.dataset) cajon.showModal();
  if ("cerrar" in b.dataset) cajon.close();
  if (b.dataset.agregar) alCarrito(b.dataset.agregar);
  if (b.dataset.i) {
    const l = lineas[Number(b.dataset.i)]!;
    poner(cambiar(lineas, l, l.cant + Number(b.dataset.d)));
    // Al redibujar se pierde el foco: vuelve al mismo botón, o al de cerrar si la línea se fue.
    (document.querySelector<HTMLElement>(`[data-i="${b.dataset.i}"][data-d="${b.dataset.d}"]:not(:disabled)`) ?? $("[data-cerrar]")).focus();
  }
  if ("copiar" in b.dataset) {
    try {
      await navigator.clipboard.writeText(resumen(lineas));
      b.textContent = "Pedido copiado";
    } catch {
      const t = document.createElement("textarea");
      t.value = resumen(lineas);
      t.readOnly = true;
      t.rows = 8;
      b.replaceWith(t);
      t.select();
    }
  }
});
addEventListener("storage", (e) => {
  if (e.key !== CLAVE) return;
  lineas = leer();
  pintar();
});
pintar();
