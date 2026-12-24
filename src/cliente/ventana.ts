import { afinidad, LUCES, nombreDeLuz, ROTULO, type Veredicto } from "../motor/afinidad";
import { PLANTAS } from "../motor/plantas";
import { haciaElSol, medir, MITAD_DE_MES, leDaElSol, perfil, sol, VENTANA, type Lugar, type Luz } from "../motor/sol";
import { guardarVentana, leerVentanas, lugarValido, MAX_VENTANAS, type Ventana } from "../motor/ventanas";
import { avisar } from "./carrito";
import type { Cuarto } from "./cuarto";
import { elegir } from "./elige";

const $ = <E extends Element = HTMLElement>(s: string) => document.querySelector<E>(s)!;
const CLAVE = "luz-de-ventana:lugar";
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
const RUMBOS = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
const lugar: Lugar = { latitud: -12.05, mira: 90, tapa: 5, distancia: 1 };
let mes = new Date().getMonth();
let hora = 8.5;
try {
  Object.assign(lugar, lugarValido(JSON.parse(localStorage.getItem(CLAVE) ?? "{}"), lugar));
} catch {
  /* se queda con la ventana de ejemplo */
}

// ---------- el cuarto visto de costado ----------
const M = 128; // píxeles por metro
const PISO = 420;
const MURO = 300;
const y = (m: number) => PISO - m * M;
const rayo = $<SVGPolygonElement>("#rayo");
const planta = $<SVGGElement>("#planta-escena");
const escena = $<SVGSVGElement>("#escena");
new ResizeObserver(() => pintarEscena()).observe(escena);

/** El transportador del plano: centro en el centro de la ventana. */
const RADIO = 190;
const FONDO = 700 / M;
const MEDIO = y((VENTANA.abajo + VENTANA.arriba) / 2);
const hacia = (g: number, r: number): [number, number] => [MURO - Math.cos((g * Math.PI) / 180) * r, MEDIO - Math.sin((g * Math.PI) / 180) * r];

function pintarEscena() {
  const p = sol(lugar.latitud, MITAD_DE_MES[mes]!, hora);
  const a = perfil(p, lugar);
  const dia = Math.max(0, Math.min(1, (p.altura + 6) / 22));
  $("#cielo").style.fill = `color-mix(in oklab, #d5dfe2 ${Math.round(dia * 100)}%, #1c262d)`;
  // El cuarto se aclara con la luz que de verdad entra.
  $("#cuarto").style.fill = `color-mix(in oklab, #46564d ${Math.round(luz.nivel * 10 * dia)}%, #171f1b)`;

  // Lo de al frente llega justo al ángulo que tapa.
  const alto = Math.max(0, 1.55 + (156 / M) * Math.tan((lugar.tapa * Math.PI) / 180));
  $("#frente").style.display = lugar.tapa < 10 ? "none" : "";
  $("#pisos").setAttribute("y", String(y(alto)));
  for (const r of $("#frente").children) {
    r.setAttribute("y", String(y(alto)));
    r.setAttribute("height", String(alto * M));
  }
  const px = MURO + 14 + lugar.distancia * M;
  planta.setAttribute("transform", `translate(${px} 0)`);
  // Si no cabe el cuarto entero se encuadran la ventana y la planta; si la planta se aleja, la vista la sigue.
  const ancho = Math.max(500, Math.min(1000, (500 * escena.clientWidth) / Math.max(1, escena.clientHeight)));
  // Si sobra alto, se ve más cielo.
  const altura = Math.max(470, (ancho * escena.clientHeight) / Math.max(1, escena.clientWidth));
  escena.setAttribute("viewBox", `${ancho === 1000 ? 0 : Math.max(Math.min(92, 1000 - ancho), Math.min(1000 - ancho, px + 150 - ancho))} ${470 - altura} ${ancho} ${altura}`);
  escena.style.setProperty("--k", String(ancho / Math.max(1, escena.clientWidth)));

  // El sol se dibuja en la dirección real en que lo vería la ventana.
  const ver = perfil(p, { mira: lugar.mira, tapa: 0 });
  for (const s of ["#sol", "#visual", "#angulo"]) $(s).style.display = ver === null ? "none" : "";
  if (ver !== null) {
    const [sx, sy] = hacia(ver, RADIO);
    $("#sol").setAttribute("cx", String(sx));
    $("#sol").setAttribute("cy", String(sy));
    $("#visual").setAttribute("d", `M${sx} ${sy}L${MURO} ${MEDIO}`);
    const [tx, ty] = hacia(ver, 118);
    const letrero = $("#angulo");
    letrero.textContent = `${Math.round(ver)}°`;
    letrero.setAttribute("x", String(tx));
    letrero.setAttribute("y", String(ty - 10));
    letrero.classList.toggle("noche", dia < 0.45);
  }
  rayo.style.display = a === null ? "none" : "";
  if (a !== null) {
    const t = Math.tan((a * Math.PI) / 180);
    const cae = (h: number): [number, number] => {
      const x = h / t;
      return x <= FONDO ? [MURO + x * M, PISO] : [MURO + FONDO * M, y(h - FONDO * t)];
    };
    const [x1, y1] = cae(VENTANA.arriba);
    const [x2, y2] = cae(VENTANA.abajo);
    const esquina = y1 !== PISO && y2 === PISO ? ` ${MURO + FONDO * M},${PISO}` : "";
    rayo.setAttribute("points", `${MURO},${y(VENTANA.arriba)} ${x1},${y1}${esquina} ${x2},${y2} ${MURO},${y(VENTANA.abajo)}`);
  }
  const da = leDaElSol(p, lugar);
  const h = `${((Math.floor(hora) + 11) % 12) + 1}:${hora % 1 ? "30" : "00"} ${hora < 12 ? "a. m." : "p. m."}`;
  const estado = p.altura <= 0 ? "De noche" : da ? "Sol directo en la planta" : a !== null ? "Entra sol, no llega a la planta" : ver === null ? "Sol del otro lado de la casa" : "Tapado por lo de al frente";
  const b = document.createElement("b");
  b.textContent = estado;
  $("#momento").replaceChildren(`${h}, ${MESES[mes]}`, b);
  $("#momento").classList.toggle("da", da);
  planta.classList.toggle("da", da);

  // En la brújula: el borde es el horizonte y el centro, justo arriba.
  const marca = $("#sol-rumbo");
  const lejos = 47 * (1 - Math.max(0, p.altura) / 90);
  marca.style.left = `${50 + Math.sin((p.azimut * Math.PI) / 180) * lejos}%`;
  marca.style.top = `${50 - Math.cos((p.azimut * Math.PI) / 180) * lejos}%`;
  marca.classList.toggle("noche", p.altura <= 0);

  cuarto?.poner({
    altura: p.altura,
    haciaSol: haciaElSol(p, lugar.mira),
    entra: a !== null,
    da,
    tapa: lugar.tapa,
    distancia: lugar.distancia,
    luz,
    recorrido: Array.from({ length: 57 }, (_, i) => 5 + i / 4).flatMap((h) => {
      const q = sol(lugar.latitud, MITAD_DE_MES[mes]!, h);
      return perfil(q, { mira: lugar.mira, tapa: 0 }) === null ? [] : [{ hora: h, dir: haciaElSol(q, lugar.mira) }];
    }),
  });
}

// ---------- el cuarto en 3D ----------
// Se baja con la página ya quieta y cerca de verse. Sin WebGL queda el dibujo.
const enCalma = () =>
  new Promise<void>((listo) => {
    const esperar = () => ("requestIdleCallback" in window ? requestIdleCallback(() => listo(), { timeout: 1500 }) : setTimeout(listo, 300));
    if (document.readyState === "complete") esperar();
    else addEventListener("load", esperar, { once: true });
  });
const caja = $("#cuarto3d");
let cuarto: Cuarto | null = null;
let luz = medir(lugar);
const mirar = new IntersectionObserver(
  async ([e]) => {
    if (!e!.isIntersecting) return;
    mirar.disconnect();
    try {
      await enCalma();
      const { montar } = await import("./cuarto");
      cuarto = await montar(caja, {
        alMover(m) {
          if (m === lugar.distancia) return;
          lugar.distancia = m;
          dist.value = String(m);
          todo();
        },
        alCambiarHora(h) {
          hora = h;
          horaIn.value = String(h);
          pintarEscena();
        },
      });
      pintarEscena();
    } catch {
      caja.querySelector("canvas")?.remove(); // sigue el dibujo
    }
  },
  { rootMargin: "700px" },
);
mirar.observe(caja);

// ---------- resultado y catálogo ----------
const orden: Record<Veredicto, number> = { bien: 0, justo: 1, no: 2 };
const lista = $("#catalogo");
const fichas = new Map([...lista.children].map((li) => [(li as HTMLElement).dataset.id!, li as HTMLElement]));

const marcar = (escala: Element, nivel: number) => [...escala.children].forEach((z, i) => z.classList.toggle("tuya", i === Math.min(9, Math.floor(nivel))));
let elegida: number | null = null; // uno de los cinco tipos de luz, en lugar de la ventana medida

function pintarCatalogo(medida: Luz) {
  const l = elegida === null ? medida : LUCES[elegida]!.luz;
  const f = new FormData($<HTMLFormElement>("#filtros"));
  const busca = String(f.get("busca")).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const calc = PLANTAS.map((p) => ({ p, a: afinidad(p, l) }));
  const modo = String(f.get("orden"));
  const extra = (x: (typeof calc)[number], z: (typeof calc)[number]) => (modo === "precio" ? x.p.precio - z.p.precio : modo === "riego" ? z.p.riego[0] - x.p.riego[0] : 0);
  calc.sort((x, z) => orden[x.a.veredicto] - orden[z.a.veredicto] || extra(x, z) || z.a.puntos - x.a.puntos);
  let ver = 0;
  for (const { p, a } of calc) {
    const li = fichas.get(p.id)!;
    const nombre = `${p.nombre} ${p.cientifico}`.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    const si = nombre.includes(busca) && (!f.has("mascotas") || p.mascotas) && (!f.has("facil") || p.facil) && (!f.get("talla") || p.talla === f.get("talla")) && (f.has("todas") || busca !== "" || a.veredicto !== "no");
    li.hidden = !si;
    if (si) ver++;
    li.dataset.veredicto = a.veredicto;
    li.querySelector("[data-rotulo]")!.textContent = ROTULO[a.veredicto];
    li.querySelector("[data-razon]")!.textContent = a.razon;
    marcar(li.querySelector("[data-escala]")!, l.nivel);
    li.querySelector("[data-escala]")!.setAttribute("aria-label", `De 0 a 10, pide luz de ${p.luz[0]} a ${p.luz[1]}. Tienes ${l.nivel.toFixed(1)}.`);
    lista.append(li);
  }
  const bien = calc.filter((x) => x.a.veredicto === "bien").length;
  $("#cuantas").textContent = ver ? `${bien} de ${PLANTAS.length} van bien ${elegida === null ? "en tu ventana" : `con ${LUCES[elegida]!.nombre.toLowerCase()}`}` : "Sin resultados";
  $("#mi-ventana").hidden = elegida === null;
}

let rumbo = lugar.mira;
function pintarResultado() {
  const l = (luz = medir(lugar));
  $("#nivel").textContent = nombreDeLuz(l.nivel);
  marcar($(".medida .zonas"), l.nivel);
  const top = l.meses.indexOf(l.pico);
  $("#puntaje").textContent = l.nivel.toFixed(1);
  $("#horas").textContent = l.pico < 0.15 ? "Ninguno" : `${l.horas.toFixed(1)} h`;
  $("#pico").textContent = l.pico < 0.15 ? "Ninguno" : `${MESES[top]!.replace(/^./, (c) => c.toUpperCase())}, ${l.pico.toFixed(1)} h`;
  const tope = Math.max(3, l.pico);
  [...$("#meses").children].forEach((b, i) => {
    b.querySelector("span")!.textContent = l.meses[i]!.toFixed(1);
    (b.querySelector("i") as HTMLElement).style.setProperty("--v", String(l.meses[i]! / tope));
    b.setAttribute("aria-pressed", String(i === mes));
    b.setAttribute("aria-label", `${MESES[i]}: ${l.meses[i]!.toFixed(1)} horas de sol directo`);
  });
  $("#mira").textContent = RUMBOS[lugar.mira / 45]!;
  rumbo += ((((lugar.mira - rumbo) % 360) + 540) % 360) - 180; // gira por el lado más corto
  $("#aguja").style.rotate = `${rumbo}deg`;
  $("#dist-valor").textContent = `${lugar.distancia.toFixed(1)} m`;
  pintarCatalogo(l);
  pintarVentanas();
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lugar));
  } catch {
    /* no se recuerda, pero funciona */
  }
}
const todo = () => {
  elegida = null;
  pintarResultado();
  pintarEscena();
};

// ---------- controles ----------
const ciudad = $<HTMLInputElement>("#ciudad");
const dist = $<HTMLInputElement>("#distancia");
const horaIn = $<HTMLInputElement>("#hora");
horaIn.value = String(hora);
function ponerControles() {
  elegir(ciudad, String(lugar.latitud));
  dist.value = String(lugar.distancia);
  $<HTMLInputElement>(`[name="mira"][value="${lugar.mira}"]`).checked = true;
  $<HTMLInputElement>(`[name="tapa"][value="${lugar.tapa}"]`).checked = true;
}
ponerControles();

// ---------- varias ventanas de la misma casa ----------
const CLAVE_V = "luz-de-ventana:ventanas";
let ventanas: Ventana[] = [];
try {
  ventanas = leerVentanas(localStorage.getItem(CLAVE_V), lugar);
} catch {
  /* sin almacenamiento no se guardan */
}
function pintarVentanas() {
  const igual = (v: Ventana) => JSON.stringify(v.lugar) === JSON.stringify(lugarValido(lugar, lugar));
  $("#ventanas").replaceChildren(
    ...ventanas.flatMap((v, i) => {
      const ir = document.createElement("button");
      ir.type = "button";
      ir.textContent = v.nombre;
      ir.setAttribute("aria-pressed", String(igual(v)));
      ir.onclick = () => {
        Object.assign(lugar, v.lugar);
        ponerControles();
        todo();
      };
      const quitar = document.createElement("button");
      quitar.type = "button";
      quitar.className = "quitar";
      quitar.textContent = "×";
      quitar.setAttribute("aria-label", `Olvidar ${v.nombre}`);
      quitar.onclick = () => ponerVentanas(ventanas.filter((_, k) => k !== i));
      const s = document.createElement("span");
      s.append(ir, quitar);
      return [s];
    }),
  );
}
function ponerVentanas(l: Ventana[]) {
  ventanas = l;
  try {
    localStorage.setItem(CLAVE_V, JSON.stringify(l));
  } catch {
    /* dura lo que dura la página */
  }
  pintarVentanas();
}
$<HTMLFormElement>("#guardar").addEventListener("submit", (e) => {
  e.preventDefault();
  const campo = $<HTMLInputElement>('#guardar [name="nombre"]');
  const nombre = campo.value.trim() || "Sala";
  const nuevas = guardarVentana(ventanas, nombre, lugar);
  if (nuevas === ventanas) return avisar(`Ya tienes ${MAX_VENTANAS} ventanas: quita una para guardar otra`);
  ponerVentanas(nuevas);
  campo.value = "";
  avisar(`Ventana guardada: ${nombre}`);
});

$("#ventana").addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
  if (t.closest("#guardar")) return;
  if (t === horaIn) {
    hora = Number(t.value);
    return pintarEscena();
  }
  if (t.name === "mira") lugar.mira = Number(t.value);
  if (t.name === "tapa") lugar.tapa = Number(t.value);
  if (t.id === "ciudad") lugar.latitud = Number(t.value);
  if (t === dist) lugar.distancia = Number(t.value);
  todo();
});
$("#meses").addEventListener("click", (e) => {
  const b = (e.target as Element).closest("button");
  if (!b) return;
  mes = [...$("#meses").children].indexOf(b);
  todo();
});
$(".luces").addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLElement>("[data-luz]");
  if (!a) return;
  elegida = Number(a.dataset.luz);
  pintarCatalogo(medir(lugar));
});
$("#mi-ventana").addEventListener("click", () => {
  elegida = null;
  pintarCatalogo(medir(lugar));
});
$("#filtros").addEventListener("input", () => pintarCatalogo(medir(lugar)));
$("#filtros").addEventListener("submit", (e) => e.preventDefault());

// La planta se arrastra por el cuarto.
let agarra = false;
escena.addEventListener("pointerdown", (e) => {
  if (!(e.target as Element).closest("#planta-escena")) return;
  agarra = true;
  escena.setPointerCapture(e.pointerId);
});
escena.addEventListener("pointermove", (e) => {
  if (!agarra) return;
  const c = escena.getBoundingClientRect();
  const vb = escena.viewBox.baseVal;
  const k = c.width / vb.width;
  const x = (e.clientX - c.left - c.width / 2) / k + vb.x + vb.width / 2;
  lugar.distancia = Math.max(0.3, Math.min(4, Math.round(((x - MURO - 14) / M) * 10) / 10));
  dist.value = String(lugar.distancia);
  todo();
});
for (const n of ["pointerup", "pointercancel"]) escena.addEventListener(n, () => (agarra = false));

todo();
