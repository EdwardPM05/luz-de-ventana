import { afinidad, type Veredicto } from "../motor/afinidad";
import { PLANTAS } from "../motor/plantas";
import { medir, MITAD_DE_MES, leDaElSol, perfil, sol, VENTANA, type Lugar, type Luz } from "../motor/sol";

const $ = <E extends Element = HTMLElement>(s: string) => document.querySelector<E>(s)!;
const CLAVE = "luz-de-ventana:lugar";
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"];
const RUMBOS = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
const TAPAS: Record<string, number> = { "5": 5, "25": 25, "50": 50 };

const lugar: Lugar = { latitud: -12.05, mira: 90, tapa: 5, distancia: 1 };
let mes = new Date().getMonth();
let hora = 8.5;
try {
  const g = JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
  if (Number.isFinite(g.latitud) && Math.abs(g.latitud) <= 60) lugar.latitud = g.latitud;
  if (Number.isInteger(g.mira / 45)) lugar.mira = g.mira;
  if (String(g.tapa) in TAPAS) lugar.tapa = g.tapa;
  if (g.distancia >= 0.3 && g.distancia <= 4) lugar.distancia = g.distancia;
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

function pintarEscena() {
  const p = sol(lugar.latitud, MITAD_DE_MES[mes]!, hora);
  const a = perfil(p, lugar);
  const luzDia = Math.max(0, Math.min(1, (p.altura + 6) / 22));
  $("#cielo").style.fill = `color-mix(in oklab, #9fd0ee ${Math.round(luzDia * 100)}%, #25305c)`;
  $("#cuarto").style.fill = `color-mix(in oklab, #e4ddf6 ${Math.round(35 + luzDia * 65)}%, #453d6b)`;

  const alto = Math.max(0.55, 1.55 + 1.35 * Math.tan((lugar.tapa * Math.PI) / 180));
  $("#frente").setAttribute("y", String(y(alto)));
  $("#frente").setAttribute("height", String(alto * M));
  planta.setAttribute("transform", `translate(${MURO + 14 + lugar.distancia * M} 0)`);

  // El sol se dibuja en la dirección real en que lo vería la ventana.
  const disco = $<SVGCircleElement>("#sol");
  const cy = y((VENTANA.abajo + VENTANA.arriba) / 2);
  const ver = perfil(p, { mira: lugar.mira, tapa: 0 });
  disco.style.display = ver === null ? "none" : "";
  if (ver !== null) {
    const r = (ver * Math.PI) / 180;
    const largo = Math.min(262, (cy - 34) / Math.max(0.01, Math.sin(r)));
    disco.setAttribute("cx", String(MURO - Math.cos(r) * largo));
    disco.setAttribute("cy", String(cy - Math.sin(r) * largo));
  }
  rayo.style.display = a === null ? "none" : "";
  if (a !== null) {
    const t = Math.tan((a * Math.PI) / 180);
    const cae = (h: number): [number, number] => {
      const x = h / t;
      return x <= 5.35 ? [MURO + x * M, PISO] : [MURO + 5.35 * M, y(h - 5.35 * t)];
    };
    const [x1, y1] = cae(VENTANA.arriba);
    const [x2, y2] = cae(VENTANA.abajo);
    const esquina = y1 !== PISO && y2 === PISO ? ` ${MURO + 5.35 * M},${PISO}` : "";
    rayo.setAttribute("points", `${MURO},${y(VENTANA.arriba)} ${x1},${y1}${esquina} ${x2},${y2} ${MURO},${y(VENTANA.abajo)}`);
  }
  const da = leDaElSol(p, lugar);
  const h = `${((Math.floor(hora) + 11) % 12) + 1}:${hora % 1 ? "30" : "00"} ${hora < 12 ? "a. m." : "p. m."}`;
  $("#momento").textContent =
    p.altura <= 0 ? `${h} de ${MESES[mes]}: es de noche.` : da ? `${h} de ${MESES[mes]}: el sol le da a tu planta.` : a !== null ? `${h} de ${MESES[mes]}: entra sol, pero no llega a la planta.` : ver === null ? `${h} de ${MESES[mes]}: el sol está del otro lado de la casa.` : `${h} de ${MESES[mes]}: lo de al frente tapa el sol.`;
}

// ---------- resultado y catálogo ----------
const orden: Record<Veredicto, number> = { bien: 0, justo: 1, no: 2 };
const ROTULO: Record<Veredicto, string> = { bien: "Va bien aquí", justo: "Con cuidado", no: "Aquí no" };
const lista = $("#catalogo");
const fichas = new Map([...lista.children].map((li) => [(li as HTMLElement).dataset.id!, li as HTMLElement]));

function pintarCatalogo(l: Luz) {
  const f = new FormData($<HTMLFormElement>("#filtros"));
  const busca = String(f.get("busca")).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
  const calc = PLANTAS.map((p) => ({ p, a: afinidad(p, l) }));
  calc.sort((x, z) => orden[x.a.veredicto] - orden[z.a.veredicto] || z.a.puntos - x.a.puntos);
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
    lista.append(li);
  }
  const bien = calc.filter((x) => x.a.veredicto === "bien").length;
  $("#cuantas").textContent = ver ? `${bien} de ${PLANTAS.length} plantas van bien en ese lugar. Ves ${ver}.` : "Ninguna planta cumple con todo eso. Quita algún filtro.";
}

const texto = (n: number) => (n < 2.5 ? "Poca luz" : n < 4.5 ? "Luz suave" : n < 6.5 ? "Luz media" : n < 8 ? "Mucha luz" : "Luz intensa");
function pintarResultado() {
  const l = medir(lugar);
  $("#nivel").textContent = texto(l.nivel);
  $("#nivel-barra").style.width = `${l.nivel * 10}%`;
  const top = l.meses.indexOf(l.pico);
  $("#horas").textContent = l.pico < 0.15 ? "El sol no llega directo a ese lugar en ningún mes." : `Con cielo despejado recibe ${l.horas.toFixed(1)} h de sol directo al día en promedio. El mes con más es ${MESES[top]}, con ${l.pico.toFixed(1)} h.`;
  const tope = Math.max(3, l.pico);
  [...$("#meses").children].forEach((b, i) => {
    (b.querySelector("i") as HTMLElement).style.height = `${(l.meses[i]! / tope) * 100}%`;
    b.setAttribute("aria-pressed", String(i === mes));
    b.setAttribute("aria-label", `${MESES[i]}: ${l.meses[i]!.toFixed(1)} horas de sol directo`);
  });
  $("#mira").textContent = `Mira al ${RUMBOS[lugar.mira / 45]}`;
  $("#aguja").style.rotate = `${lugar.mira}deg`;
  $("#dist-valor").textContent = `${lugar.distancia.toFixed(1)} m`;
  pintarCatalogo(l);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lugar));
  } catch {
    /* no se recuerda, pero funciona */
  }
}
const todo = () => {
  pintarEscena();
  pintarResultado();
};

// ---------- controles ----------
const ciudad = $<HTMLSelectElement>("#ciudad");
const dist = $<HTMLInputElement>("#distancia");
const horaIn = $<HTMLInputElement>("#hora");
ciudad.value = String(lugar.latitud);
if (ciudad.selectedIndex < 0) ciudad.selectedIndex = 0;
dist.value = String(lugar.distancia);
horaIn.value = String(hora);
$<HTMLInputElement>(`[name="mira"][value="${lugar.mira}"]`).checked = true;
$<HTMLInputElement>(`[name="tapa"][value="${lugar.tapa}"]`).checked = true;

$("#ventana").addEventListener("input", (e) => {
  const t = e.target as HTMLInputElement;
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
  const k = Math.max(c.width / vb.width, c.height / vb.height); // la escena se recorta como background-size: cover
  const x = (e.clientX - c.left - c.width / 2) / k + vb.width / 2;
  lugar.distancia = Math.max(0.3, Math.min(4, Math.round(((x - MURO - 14) / M) * 10) / 10));
  dist.value = String(lugar.distancia);
  todo();
});
for (const n of ["pointerup", "pointercancel"]) escena.addEventListener(n, () => (agarra = false));

todo();
