/** Lista desplegable propia: se maneja con ratón, dedo o teclado y avisa con un evento `input`, como un campo normal. */
const sinTildes = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const partes = (raiz: Element) => ({ boton: raiz.querySelector("button")!, lista: raiz.querySelector("ul")!, campo: raiz.querySelector("input")!, opciones: [...raiz.querySelectorAll<HTMLElement>("[role=option]")] });

/** Cambia lo elegido sin avisar. Si el valor no está en la lista, queda la primera opción. */
export function elegir(campo: HTMLInputElement, valor: string) {
  const { boton, opciones } = partes(campo.closest("[data-elige]")!);
  const o = opciones.find((x) => x.dataset.valor === valor) ?? opciones[0]!;
  for (const x of opciones) x.setAttribute("aria-selected", String(x === o));
  campo.value = o.dataset.valor!;
  boton.firstElementChild!.textContent = o.textContent;
}

for (const raiz of document.querySelectorAll("[data-elige]")) {
  const { boton, lista, campo, opciones } = partes(raiz);
  let activa = 0;
  let escrito = "";
  let reloj = 0;
  const abierta = () => !lista.hidden;
  const marcar = (i: number) => {
    activa = Math.max(0, Math.min(opciones.length - 1, i));
    opciones.forEach((o, k) => o.classList.toggle("activa", k === activa));
    boton.setAttribute("aria-activedescendant", opciones[activa]!.id);
    if (abierta()) opciones[activa]!.scrollIntoView({ block: "nearest" });
  };
  const abrir = () => {
    lista.hidden = false;
    boton.setAttribute("aria-expanded", "true");
    const c = boton.getBoundingClientRect();
    lista.classList.toggle("arriba", c.bottom + lista.offsetHeight > innerHeight && c.top > lista.offsetHeight);
    marcar(opciones.findIndex((o) => o.dataset.valor === campo.value));
  };
  const cerrar = () => {
    lista.hidden = true;
    boton.setAttribute("aria-expanded", "false");
    boton.removeAttribute("aria-activedescendant");
  };
  const tomar = () => {
    const nuevo = opciones[activa]!.dataset.valor!;
    cerrar();
    if (nuevo === campo.value) return;
    elegir(campo, nuevo);
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  };
  boton.addEventListener("click", () => (abierta() ? cerrar() : abrir()));
  boton.addEventListener("blur", cerrar);
  // Sin esto, tocar la lista le quita el foco al botón y se cierra antes de elegir.
  lista.addEventListener("pointerdown", (e) => e.preventDefault());
  lista.addEventListener("mousedown", (e) => e.preventDefault());
  lista.addEventListener("pointermove", (e) => {
    const i = opciones.indexOf((e.target as Element).closest<HTMLElement>("[role=option]")!);
    if (i >= 0 && i !== activa) marcar(i);
  });
  lista.addEventListener("click", (e) => {
    const i = opciones.indexOf((e.target as Element).closest<HTMLElement>("[role=option]")!);
    if (i < 0) return;
    marcar(i);
    tomar();
  });
  boton.addEventListener("keydown", (e) => {
    const paso: Record<string, number> = { ArrowDown: activa + 1, ArrowUp: activa - 1, Home: 0, End: opciones.length - 1, PageDown: activa + 5, PageUp: activa - 5 };
    if (e.key in paso) {
      e.preventDefault();
      if (abierta()) marcar(paso[e.key]!);
      else abrir();
    } else if (abierta() && (e.key === "Enter" || (e.key === " " && !escrito))) {
      e.preventDefault();
      tomar();
    } else if (abierta() && e.key === "Escape") {
      e.preventDefault();
      cerrar();
    } else if (abierta() && e.key === "Tab") tomar();
    else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      clearTimeout(reloj);
      reloj = window.setTimeout(() => (escrito = ""), 600);
      escrito += sinTildes(e.key);
      if (!abierta()) abrir();
      const i = opciones.findIndex((o) => sinTildes(o.textContent!).startsWith(escrito));
      if (i >= 0) marcar(i);
    }
  });
}
