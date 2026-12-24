import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, DirectionalLight, DoubleSide, ExtrudeGeometry, HemisphereLight, Mesh, MeshBasicMaterial, MeshLambertMaterial, NeutralToneMapping, Path, PerspectiveCamera, Plane, PlaneGeometry, PointLight, Points, Raycaster, RepeatWrapping, Scene, ShaderChunk, ShaderMaterial, Shape, SpotLight, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer } from "three";
import { rampa, vida } from "../motor/crecimiento";
import { VENTANA, type Luz } from "../motor/sol";
import { azar, crearArbol, lienzo } from "./arbol";
import { crearMariposas } from "./mariposas";

type Tres = [number, number, number];
export interface Momento {
  altura: number;
  haciaSol: Tres;
  /** El sol cruza la ventana / toca la planta. */
  entra: boolean;
  da: boolean;
  tapa: number;
  distancia: number;
  luz: Luz;
  /** Recorrido del sol de ese día, mientras está frente a la ventana. */
  recorrido: { hora: number; dir: Tres }[];
}
interface Avisos {
  alMover(metros: number): void;
  alCambiarHora(hora: number): void;
}

// El cuarto, en metros. La ventana está en x = 0 y mira hacia -x; quien mira está en +z.
const LARGO = 5.7;
const FONDO = -1.6;
const FRENTE = 1.1;
const ALTO = 2.9;
const MURO = 0.22;
const MITAD = VENTANA.ancho / 2;
const CENTRO = new Vector3(0, (VENTANA.abajo + VENTANA.arriba) / 2, 0);
/** La copa va un poco más grande que un limonero de maceta real, para que se lea. */
const TALLA = 1.2;

// La luz solo puede entrar por la ventana: fuera del mapa de sombras, todo está en sombra.
ShaderChunk.shadowmap_pars_fragment = ShaderChunk.shadowmap_pars_fragment.replaceAll("float shadow = 1.0;", "float shadow = 0.0;");

export async function montar(caja: HTMLElement, avisos: Avisos) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "Cuarto en 3D con un limonero y el sol que entra por la ventana");
  const render = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const gl = render.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  const sinPlaca = /swiftshader|llvmpipe|software|basic render/i.test(placa);
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const memoria = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;

  // Se arma por partes para que la página siga respondiendo mientras tanto.
  const respiro = () => new Promise((r) => setTimeout(r));
  await respiro();
  render.toneMapping = NeutralToneMapping;
  render.shadowMap.enabled = true;
  render.shadowMap.autoUpdate = false;

  const escena = new Scene();
  const camara = new PerspectiveCamera(22, 1, 1, 40);

  // ---------- cuarto ----------
  const blanco = new MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
  const cielorraso = new MeshLambertMaterial({ color: "#a9b8ae", emissive: "#8fa197", emissiveIntensity: 0.16 });
  const yeso = new MeshLambertMaterial({ color: "#e9ebe6" });
  const pared = new MeshLambertMaterial({ color: "#8ea596" });
  const corte = new MeshLambertMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.5 });
  const tinta = new MeshBasicMaterial({ color: "#101613", toneMapped: false });
  const caja3 = (x: number, y: number, z: number, ancho: number, alto: number, hondo: number, m: MeshLambertMaterial | MeshBasicMaterial | (MeshLambertMaterial | MeshBasicMaterial)[], sombra = true) => {
    const c = new Mesh(new BoxGeometry(ancho, alto, hondo), m);
    c.position.set(x, y, z);
    c.castShadow = sombra;
    c.receiveShadow = true;
    escena.add(c);
    return c;
  };
  const conHueco = (x0: number, x1: number, y0: number, y1: number) => {
    const s = new Shape([new Vector2(x0, y0), new Vector2(x1, y0), new Vector2(x1, y1), new Vector2(x0, y1)]);
    s.holes.push(new Path([new Vector2(-MITAD, VENTANA.abajo), new Vector2(MITAD, VENTANA.abajo), new Vector2(MITAD, VENTANA.arriba), new Vector2(-MITAD, VENTANA.arriba)]));
    return s;
  };
  const muro = new Mesh(new ExtrudeGeometry(conHueco(-FRENTE, -FONDO, 0, ALTO), { depth: MURO, bevelEnabled: false }), [pared, corte]);
  muro.rotation.y = Math.PI / 2;
  muro.position.x = -MURO;
  muro.castShadow = muro.receiveShadow = true;
  // Tapa invisible y enorme: que ningún rayo rodee la pared.
  const tapon = new Mesh(new ExtrudeGeometry(conHueco(-9, 9, -6, 9), { depth: 0.02, bevelEnabled: false }), new MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  tapon.rotation.y = Math.PI / 2;
  tapon.position.x = -MURO / 2;
  tapon.castShadow = true;
  escena.add(muro, tapon);

  const r = azar(5);
  const madera = lienzo(512, 512, (c) => {
    for (let f = 0; f < 8; f++) {
      let x = -r() * 300;
      while (x < 512) {
        const l = 220 + r() * 160;
        c.fillStyle = `hsl(${30 + r() * 5} ${27 + r() * 9}% ${55 + r() * 8}%)`;
        c.fillRect(x, f * 64, l, 64);
        c.strokeStyle = "rgb(60 38 20 / 0.13)";
        for (let k = 0; k < 7; k++) {
          const y = f * 64 + 5 + r() * 54;
          c.beginPath();
          c.moveTo(x, y);
          c.bezierCurveTo(x + l * 0.3, y + r() * 9 - 4, x + l * 0.7, y + r() * 9 - 4, x + l, y);
          c.stroke();
        }
        c.fillStyle = "rgb(35 22 12 / 0.55)";
        c.fillRect(x, f * 64, 1.6, 64);
        x += l;
      }
      c.fillRect(0, f * 64, 512, 1.6);
    }
  });
  madera.wrapS = madera.wrapT = RepeatWrapping;
  madera.repeat.set(3.4, 1.7);
  caja3(LARGO / 2, -1, (FRENTE + FONDO) / 2, LARGO, 2, FRENTE - FONDO, [tinta, tinta, new MeshLambertMaterial({ map: madera }), tinta, tinta, tinta], false);
  caja3(LARGO / 2, ALTO / 2, FONDO - 0.06, LARGO + MURO * 2, ALTO, 0.12, pared, false);
  caja3(LARGO + 0.06, ALTO / 2, (FRENTE + FONDO) / 2, 0.12, ALTO, FRENTE - FONDO, pared, false);
  caja3((LARGO - MURO) / 2, ALTO + 0.07, (FRENTE + FONDO) / 2, LARGO + MURO, 0.14, FRENTE - FONDO, [yeso, blanco, blanco, cielorraso, blanco, blanco], false);
  caja3(LARGO / 2, 0.05, FONDO + 0.012, LARGO, 0.1, 0.024, yeso, false);
  caja3(0.012, 0.05, (FRENTE + FONDO) / 2, 0.024, 0.1, FRENTE - FONDO, yeso, false);
  // marco, parteluz y alféizar
  const X = -MURO / 2;
  for (const z of [-MITAD + 0.02, 0, MITAD - 0.02]) caja3(X, CENTRO.y, z, 0.05, VENTANA.arriba - VENTANA.abajo, 0.04, yeso);
  for (const y of [VENTANA.abajo + 0.02, 1.76, VENTANA.arriba - 0.02]) caja3(X, y, 0, 0.05, 0.035, VENTANA.ancho, yeso);
  caja3(-0.04, VENTANA.abajo - 0.02, 0, MURO + 0.2, 0.04, VENTANA.ancho + 0.16, corte);

  // cada metro, una raya en el piso que llega hasta la regla del canto
  const raya = new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.3, depthWrite: false });
  for (let m = 1; m < LARGO; m++) {
    const l = new Mesh(new PlaneGeometry(0.012, FRENTE - FONDO - 0.03), raya);
    l.rotation.x = -Math.PI / 2;
    l.position.set(m, 0.002, (FRENTE + FONDO) / 2 + 0.015);
    escena.add(l);
  }
  // regla en el canto del piso
  const pintaRegla = (c: CanvasRenderingContext2D) => {
    c.fillStyle = "#101613";
    c.fillRect(0, 0, 2048, 96);
    c.fillStyle = "#a9b6af";
    c.font = '400 34px "Special Gothic Variable", sans-serif';
    c.textAlign = "center";
    for (let m = 1; m < LARGO; m++) c.fillText(`${m} m`, (m / LARGO) * 2048, 54);
    for (let m = 0; m <= LARGO * 10; m++) c.fillRect((m / 10 / LARGO) * 2048 - 1, 0, 2.5, m % 10 ? (m % 5 ? 7 : 12) : 19);
  };
  const regla = lienzo(2048, 96, pintaRegla);
  const canto = new Mesh(new PlaneGeometry(LARGO, LARGO * (96 / 2048)), new MeshBasicMaterial({ map: regla, toneMapped: false }));
  canto.position.set(LARGO / 2, -LARGO * (48 / 2048) - 0.001, FRENTE + 0.002);
  escena.add(canto);
  void document.fonts.load('38px "Special Gothic Variable"').then(() => {
    pintaRegla((regla.image as HTMLCanvasElement).getContext("2d")!);
    regla.needsUpdate = true;
  });

  await respiro();
  // ---------- afuera ----------
  const cielo = new ShaderMaterial({
    uniforms: { alto: { value: new Color() }, bajo: { value: new Color() } },
    vertexShader: "varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy * 2.0, 0.9999, 1.0); }",
    fragmentShader: "uniform vec3 alto, bajo; varying vec2 q; void main(){ gl_FragColor = vec4(mix(bajo, alto, smoothstep(0.1, 0.95, q.y)), 1.0);\n#include <colorspace_fragment>\n}",
    depthWrite: false,
  });
  const fondo = new Mesh(new PlaneGeometry(1, 1), cielo);
  fondo.frustumCulled = false;
  fondo.renderOrder = -1;
  escena.add(fondo);
  const vereda = new MeshBasicMaterial({ color: "#c2cbc8" });
  caja3(-4, -1.04, (FRENTE + FONDO) / 2, 8, 2, FRENTE - FONDO, [tinta, tinta, vereda, tinta, tinta, tinta], false);

  // Lo de al frente: su filo llega justo al ángulo que tapa.
  const X_FRENTE = -1.15;
  const vidrios = lienzo(128, 128, (c) => {
    c.fillStyle = "#9fb0b1";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#dbe5e6";
    for (const x of [18, 78]) c.fillRect(x, 26, 32, 66);
  });
  vidrios.wrapS = vidrios.wrapT = RepeatWrapping;
  const fachada = new MeshBasicMaterial({ map: vidrios });
  const costado = new MeshBasicMaterial({ color: "#8b9c9e" });
  const alturaDe = (tapa: number) => CENTRO.y + 0.12 + Math.abs(X_FRENTE) * Math.tan((tapa * Math.PI) / 180);
  const edificio = caja3(X_FRENTE, 0, -0.4, 0.8, 1, 1.8, [costado, costado, costado, costado, fachada, costado], false);
  const casa = caja3(X_FRENTE, 0, -0.4, 0.8, 1, 1.8, [costado, costado, costado, costado, new MeshBasicMaterial({ color: "#9fb0b1" }), costado], false);
  const techo = new Mesh(new ExtrudeGeometry(new Shape([new Vector2(-0.5, 0), new Vector2(0.5, 0), new Vector2(0, 0.4)]), { depth: 1.96, bevelEnabled: false }), [new MeshBasicMaterial({ color: "#b0603f" }), new MeshBasicMaterial({ color: "#96502f" })]);
  techo.position.set(X_FRENTE, 0, -1.38);
  escena.add(techo);
  const alturaEdificio = alturaDe(50);
  edificio.scale.y = alturaEdificio;
  edificio.position.y = alturaEdificio / 2;
  vidrios.repeat.set(1, alturaEdificio / 0.62);
  const alturaCasa = alturaDe(25) - 0.34;
  casa.scale.y = alturaCasa;
  casa.position.y = alturaCasa / 2;
  techo.position.y = alturaCasa;

  // ---------- sol ----------
  const halo = lienzo(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, "rgb(255 196 60 / 0.95)");
    g.addColorStop(0.3, "rgb(255 196 60 / 0.35)");
    g.addColorStop(1, "rgb(255 196 60 / 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const brillo = new Sprite(new SpriteMaterial({ map: halo, depthWrite: false, toneMapped: false }));
  brillo.scale.setScalar(1.05);
  const disco = new Mesh(new CircleGeometry(0.13, 40), new MeshBasicMaterial({ color: "#ffb81c", toneMapped: false }));
  const PASOS = 60;
  const puntos = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(PASOS * 3), 3));
  const camino = new Points(puntos, new ShaderMaterial({
    uniforms: { px: { value: 1 }, tono: { value: new Color() } },
    vertexShader: "uniform float px; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = 3.4 * px; }",
    fragmentShader: "uniform vec3 tono; void main(){ if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(tono, 1.0);\n#include <colorspace_fragment>\n}",
  }));
  camino.frustumCulled = false;
  camino.position.copy(CENTRO);
  /** A cuánto de la ventana se dibuja el sol; en pantallas angostas, más cerca para que quepa. */
  let lejosSol = 1.95;
  escena.add(brillo, disco, camino);

  const luzSol = new DirectionalLight("#fff", 0);
  luzSol.castShadow = true;
  Object.assign(luzSol.shadow.camera, { left: -1.14, right: 1.14, top: 1.14, bottom: -1.14, near: 0.2, far: 14 });
  luzSol.shadow.mapSize.setScalar(1024);
  luzSol.shadow.normalBias = 0.012;
  luzSol.shadow.bias = -0.0006;
  luzSol.shadow.radius = 2.4;
  luzSol.target.position.copy(CENTRO);
  // Claridad del cielo: nace en la ventana y se apaga con la distancia, haya sol directo o no.
  const claridad = new SpotLight("#dcebf2", 0, 0, 1.565, 0.4, 1.15);
  claridad.position.set(-0.12, CENTRO.y + 0.1, 0);
  claridad.target.position.set(2.4, 0.75, 0);
  // Lo que rebota del piso donde cae el sol.
  const rebote = new PointLight("#ffdcae", 0, 0, 1.5);
  const ambiente = new HemisphereLight("#eaf2f0", "#8d8878", 1);
  escena.add(luzSol, luzSol.target, claridad, claridad.target, rebote, ambiente);

  // La luz en el aire: un rayo por cada vidrio, con la dirección del sol.
  const VIDRIOS = [[VENTANA.abajo, 1.742], [1.778, VENTANA.arriba]].flatMap(([y0, y1]) => [[-MITAD, -0.02], [0.02, MITAD]].map(([z0, z1]) => [[y0, z0], [y1, z0], [y1, z1], [y0, z1]] as [number, number][]));
  const volumen = (cuantos: number, color: string, cerca: number, lejos: number) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(cuantos * 8 * 3), 3));
    g.setAttribute("largo", new BufferAttribute(new Float32Array(Array.from({ length: cuantos }, () => [0, 0, 0, 0, 1, 1, 1, 1]).flat()), 1));
    g.setIndex(Array.from({ length: cuantos }, (_, k) => [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7].map((n) => n + k * 8)).flat());
    const fuerza = { value: 0 };
    const m = new Mesh(g, new ShaderMaterial({
      uniforms: { fuerza, color: { value: new Color(color) } },
      vertexShader: "attribute float largo; varying float l; void main(){ l = largo; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform float fuerza; uniform vec3 color; varying float l; void main(){ gl_FragColor = vec4(color, fuerza * mix(${cerca.toFixed(3)}, ${lejos.toFixed(3)}, pow(l, 0.7)));\n#include <colorspace_fragment>\n}`,
      transparent: true, depthWrite: false, side: DoubleSide,
    }));
    m.frustumCulled = false;
    escena.add(m);
    return { m, fuerza, p: g.attributes.position as BufferAttribute };
  };
  const rayos = volumen(4, "#fff0c4", 0.21, 0.05);
  const fuerza = rayos.fuerza;
  const destello = new Sprite(new SpriteMaterial({ map: halo, depthWrite: false, toneMapped: false, color: "#fff4dc", opacity: 0 }));
  destello.position.set(0.06, CENTRO.y, 0);
  destello.scale.setScalar(3.1);
  escena.add(destello);
  const MOTAS = 110;
  const polvoG = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(Array.from({ length: MOTAS * 3 }, () => Math.random())), 3));
  const polvoU = { fuerza, t: { value: 0 }, dir: { value: new Vector3() }, px: { value: 1 } };
  const polvo = new Points(polvoG, new ShaderMaterial({
    uniforms: polvoU,
    vertexShader: `uniform float t, px; uniform vec3 dir; varying float a;
      void main(){
        float d = position.z * 3.6;
        vec3 p = vec3(0.0, mix(${VENTANA.abajo.toFixed(2)}, ${VENTANA.arriba.toFixed(2)}, fract(position.x + t * 0.006)), mix(-${MITAD.toFixed(2)}, ${MITAD.toFixed(2)}, fract(position.y + 0.02 * sin(t * 0.2 + position.x * 30.0)))) - dir * d;
        p.y += 0.03 * sin(t * 0.5 + position.y * 40.0);
        a = step(0.02, p.y) * step(p.z, ${FRENTE.toFixed(2)}) * step(${FONDO.toFixed(2)}, p.z) * (0.4 + 0.6 * sin(t * 0.8 + position.x * 60.0));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (1.2 + 1.4 * position.y) * px;
      }`,
    fragmentShader: "uniform float fuerza; varying float a; void main(){ if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(1.0, 0.9, 0.66, max(0.0, a) * fuerza * 0.75); }",
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  }));
  polvo.frustumCulled = false;
  escena.add(polvo);

  await respiro();
  // ---------- vida ----------
  const arbol = crearArbol();
  arbol.grupo.scale.setScalar(TALLA);
  escena.add(arbol.grupo);
  await respiro();
  const mariposas = crearMariposas(escena, 5);
  await respiro();
  const centro = new Vector3();
  const lugares = {
    centro,
    brote: (i: number, a: Vector3) => arbol.mecido(arbol.brotes[i % arbol.brotes.length]!.p, a).multiplyScalar(TALLA).add(arbol.grupo.position),
  };
  let ahora: Momento | null = null;
  const dir = new Vector3(-0.95, 0.12, -0.3).normalize();
  let x = 1;
  let vx = 0;
  let tiron = 0;
  let vTiron = 0;
  let solar = 0;
  let dia = 0;
  const NOCHE = [new Color("#0d141a"), new Color("#1f2b33")] as const;
  const ALBA = [new Color("#9db4bd"), new Color("#f4c98c")] as const;
  const DIA = [new Color("#a9c3cb"), new Color("#e3ebea")] as const;
  const tono = new Color();
  const mezcla = (i: 0 | 1, altura: number, a: Color) => (altura < 8 ? a.lerpColors(NOCHE[i], ALBA[i], rampa(-7, 6, altura)) : a.lerpColors(ALBA[i], DIA[i], rampa(8, 26, altura)));

  const destino = new Vector3();
  const v = new Vector3();
  function iluminar(dt: number) {
    const m = ahora!;
    const k = quieto ? 1 : 1 - Math.exp(-dt * 3.2);
    dir.lerp(destino.fromArray(m.haciaSol), k).normalize();
    const altura = (Math.asin(dir.y) * 180) / Math.PI;
    dia += (rampa(-6, 16, m.altura) - dia) * k;
    solar += ((m.entra ? 1 : 0) - solar) * k;
    const nivel = m.luz.nivel / 10;

    luzSol.position.copy(CENTRO).addScaledVector(dir, 3);
    luzSol.color.set("#ffb765").lerp(tono.set("#fff5e0"), rampa(4, 34, altura));
    luzSol.intensity = 17 * solar * rampa(-1, 9, altura);
    claridad.intensity = 1.1 * (1 - dia) + (6 + 11 * nivel) * dia;
    claridad.color.set("#6f8fb8").lerp(tono.lerpColors(ALBA[1], DIA[1], rampa(4, 24, altura)), dia);
    // El cielo brilla más del lado del sol, aunque el sol no entre: la claridad gira con él todo el día.
    claridad.target.position.copy(CENTRO).add(v.set(1.1, -0.15 - 0.85 * Math.max(0, dir.y), -1.7 * dir.z).normalize().multiplyScalar(3));
    destello.material.opacity = 0.42 * solar;
    arbol.deDia(dia);
    corte.emissiveIntensity = 0.1 + 0.4 * dia;
    ambiente.intensity = 0.95 + (0.5 * nivel - 0.25) * dia + 0.12 * solar;
    ambiente.color.set("#7f9ab5").lerp(tono.set("#eef3ee"), dia);
    mezcla(0, altura, cielo.uniforms.alto!.value as Color);
    mezcla(1, altura, cielo.uniforms.bajo!.value as Color);
    vereda.color.set("#28333a").lerp(tono.set("#c2cbc8"), dia);
    // El sol también da en la cara del edificio que lo mira.
    fachada.color.set("#46545c").lerp(tono.set("#ffffff").multiplyScalar(0.72 + 0.34 * Math.max(0, dir.z)), dia);
    costado.color.set("#2c383f").lerp(tono.set("#8b9c9e").multiplyScalar(0.8 + 0.75 * Math.max(0, dir.x)), dia);

    disco.position.copy(CENTRO).addScaledVector(dir, lejosSol);
    brillo.position.copy(disco.position);
    disco.visible = brillo.visible = dir.x < -0.03 && altura > -4;
    disco.quaternion.copy(camara.quaternion);
    (camino.material as ShaderMaterial).uniforms.tono!.value.set("#5d6e78").lerp(tono.set("#5f7378"), dia);

    fuerza.value = solar * rampa(-1, 10, altura);
    rayos.m.visible = polvo.visible = fuerza.value > 0.01;
    polvoU.dir.value.copy(dir);
    const p = rayos.p;
    const llega = (y: number, z: number) => Math.min(y / Math.max(dir.y, 0.01), LARGO / Math.max(-dir.x, 0.01), dir.z > 0 ? (z - FONDO) / dir.z : dir.z < 0 ? (FRENTE - z) / -dir.z : 99);
    VIDRIOS.forEach((esquinas, k) =>
      esquinas.forEach(([y, z], i) => {
        const t = llega(y, z);
        p.setXYZ(k * 8 + i, 0, y, z);
        p.setXYZ(k * 8 + i + 4, -dir.x * t, y - dir.y * t, z - dir.z * t);
      }),
    );
    const t = llega(CENTRO.y, 0);
    rebote.position.set(Math.min(LARGO - 0.4, -dir.x * t), Math.max(0.3, CENTRO.y - dir.y * t), -dir.z * t * 0.8);
    rebote.intensity = 2.6 * fuerza.value;
    p.needsUpdate = true;
  }

  // ---------- encuadre ----------
  const GIRO = 0.36;
  let giro = GIRO;
  let giroPedido = GIRO;
  let alza = 0.075;
  let alzaPedida = 0.075;
  let mira = 1.2;
  let ancho = 1;
  let alto = 1;
  function encuadrar(dt: number, alInstante = false) {
    const visible = 3.62;
    const w = (visible * ancho) / alto;
    const izquierda = -Math.max(0.3 * w, Math.min(1.8, 0.46 * w));
    lejosSol = Math.max(1.4, Math.min(1.95, 0.45 * w));
    camino.scale.setScalar(lejosSol);
    const pide = Math.max(izquierda + w / 2, x + 1 - w / 2);
    const k = alInstante ? 1 : 1 - Math.exp(-dt * 4);
    mira += (Math.min(pide, Math.max(izquierda + w / 2, LARGO - 0.3 - w / 2)) - mira) * k;
    giro += (giroPedido - giro) * k;
    alza += (alzaPedida - alza) * k;
    const lejos = visible / 2 / Math.tan((camara.fov * Math.PI) / 360);
    v.set(mira, visible / 2 - 0.62, 0);
    camara.position.set(v.x + Math.sin(giro) * Math.cos(alza) * lejos, v.y + Math.sin(alza) * lejos, Math.cos(giro) * Math.cos(alza) * lejos);
    camara.lookAt(v);
  }

  // ---------- fluidez ----------
  /** 0 completa; 1 y 2 más liviana; 3 sin tarjeta de video. Baja sola si el equipo no llega y vuelve a subir si fue pasajero. */
  let calidad = -1;
  /** La mejor que este equipo aguanta: si al subir vuelve a trabarse, ya no se intenta más. */
  let mejorPosible = sinPlaca ? 3 : 0;
  let subio = false;
  let buenos = 0;
  let cada = 1;
  let tope = 0;
  function ponerCalidad(n: number) {
    calidad = n;
    const px = [Math.min(devicePixelRatio, 1.75), 1, 0.75, 0.55][n]!;
    render.setPixelRatio(px);
    render.setSize(ancho, alto, false);
    (camino.material as ShaderMaterial).uniforms.px!.value = polvoU.px.value = Math.max(1, px);
    cada = [1, 2, 4, 6][n]!;
    tope = [0, 0, 32, 50][n]!;
    arbol.aligerar([1, 1, 0.7, 0.5][n]!);
    mariposas.limite = [5, 5, 4, 3][n]!;
    polvoG.setDrawRange(0, [MOTAS, MOTAS, 40, 0][n]!);
    const mapa = [1024, 1024, 512, 512][n]!;
    if (luzSol.shadow.mapSize.x !== mapa) {
      luzSol.shadow.mapSize.setScalar(mapa);
      luzSol.shadow.map?.dispose();
      luzSol.shadow.map = null;
    }
    render.shadowMap.needsUpdate = true;
    caja.dataset.calidad = String(n);
  }
  let pedido = 0;
  let ultimo = 0;
  let cuadros = 0;
  let suma = 0;
  let medidos = 0;
  let despierto = 0;
  let aLaVista = false;
  let muyLento = false;

  function pintar(dt: number) {
    const m = ahora!;
    const antes = x;
    x += (m.distancia - x) * (quieto ? 1 : 1 - Math.exp(-dt * 9));
    vx = (x - antes) / Math.max(dt, 0.001);
    // Al moverla, la copa se queda atrás y rebota.
    vTiron += (-vx * 0.16 - tiron) * 90 * dt - vTiron * 5.5 * dt;
    tiron = Math.max(-0.22, Math.min(0.22, tiron + vTiron * dt));
    arbol.aire.uTiron.value = quieto ? 0 : tiron;
    arbol.aire.uT.value += dt;
    polvoU.t.value += dt;
    arbol.grupo.position.x = x;
    centro.set(x, 1.15, 0);
    encuadrar(dt);
    iluminar(dt);
    arbol.actualizar(dt, vida(m.luz), quieto);
    mariposas.actualizar(dt, m.da ? 5 : m.entra ? 2 : 0, lugares, quieto);
    if (Math.abs(vx) > 0.8) mariposas.espantar();
    if (cuadros++ % cada === 0) render.shadowMap.needsUpdate = true;
    render.render(escena, camara);
  }
  function cuadro(t: number) {
    pedido = 0;
    if (!aLaVista || document.hidden || !ahora) return;
    if ((quieto || muyLento) && t > despierto) return;
    pedido = requestAnimationFrame(cuadro);
    const paso = t - ultimo;
    if (paso < tope - 6) return;
    ultimo = t;
    pintar(Math.min(0.06, paso / 1000));
    // Se mide de a 45 cuadros; el primer grupo no cuenta porque ahí se preparan los materiales.
    if (paso < 400) {
      suma += paso;
      if (++medidos === 45) {
        const medio = suma / 45;
        medidos = suma = 0;
        if (cuadros <= 60) return;
        if (medio > Math.max(24, tope * 1.5)) {
          buenos = 0;
          if (subio) mejorPosible = calidad + 1;
          subio = false;
          if (calidad < 3) ponerCalidad(calidad + 1);
          else if (medio > 110) muyLento = sinPlaca;
        } else if (++buenos >= 3 && calidad > mejorPosible) {
          // Quizá fue un tirón pasajero (otra ventana encima, el equipo ocupado): se prueba una más alta.
          buenos = 0;
          subio = true;
          ponerCalidad(calidad - 1);
        } else if (buenos >= 6) subio = false;
      }
    }
  }
  const andar = () => {
    despierto = performance.now() + 2500;
    if (pedido || !aLaVista || !ahora) return;
    ultimo = performance.now() - 16;
    pedido = requestAnimationFrame(cuadro);
  };
  new IntersectionObserver(([e]) => {
    aLaVista = e!.isIntersecting;
    andar();
  }).observe(caja);
  document.addEventListener("visibilitychange", andar);
  new ResizeObserver(() => {
    ancho = Math.max(1, caja.clientWidth);
    alto = Math.max(1, caja.clientHeight);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    render.setSize(ancho, alto, false);
    if (ahora) {
      encuadrar(0, true);
      pintar(0.001);
    }
    andar();
  }).observe(caja);
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    aLaVista = false;
    caja.classList.remove("viva");
  });

  // ---------- manos ----------
  const raton = new Vector2();
  const mirada = new Raycaster();
  const plano = new Plane(new Vector3(0, 0, 1), 0);
  const toca = new Vector3();
  const apuntar = (e: PointerEvent) => {
    const c = canvas.getBoundingClientRect();
    raton.set(((e.clientX - c.left) / c.width) * 2 - 1, 1 - ((e.clientY - c.top) / c.height) * 2);
    mirada.setFromCamera(raton, camara);
  };
  const enPantalla = (p: Vector3) => Math.hypot(((v.copy(p).project(camara).x - raton.x) * ancho) / 2, ((v.y - raton.y) * alto) / 2);
  const limonTocado = () => arbol.brotes.find((b) => b.t > 0.55 && !b.cae && enPantalla(arbol.mecido(b.p, toca).setY(b.p.y - 0.06).multiplyScalar(TALLA).add(arbol.grupo.position)) < 24);
  const queHay = (): "sol" | "planta" | null => {
    if (disco.visible && ahora!.altura > 0 && enPantalla(disco.position) < 34) return "sol";
    const cerca = (y: number, radio: number) => mirada.ray.distanceToPoint(toca.set(x, y, 0)) < radio;
    return cerca(1.2, 0.72) || cerca(0.28, 0.34) ? "planta" : null;
  };
  let agarra: "sol" | "planta" | "vista" | null = null;
  let desde = { x: 0, y: 0, giro: 0, alza: 0, planta: 0, hora: -1 };
  let seMovio = false;
  canvas.addEventListener("pointerdown", (e) => {
    if (!ahora || e.button) return;
    apuntar(e);
    agarra = queHay() ?? "vista";
    seMovio = false;
    mirada.ray.intersectPlane(plano, toca);
    desde = { x: e.clientX, y: e.clientY, giro: giroPedido, alza: alzaPedida, planta: toca.x - x, hora: -1 };
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("agarra");
    andar();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!ahora) return;
    apuntar(e);
    if (!agarra) {
      const q = limonTocado() ? "limon" : queHay();
      canvas.style.cursor = q === "limon" ? "pointer" : q ? "grab" : "";
      return;
    }
    if (Math.hypot(e.clientX - desde.x, e.clientY - desde.y) > 5) seMovio = true;
    if (!seMovio) return;
    if (agarra === "planta" && mirada.ray.intersectPlane(plano, toca)) avisos.alMover(Math.max(0.3, Math.min(4, Math.round((toca.x - desde.planta) * 10) / 10)));
    else if (agarra === "vista") {
      giroPedido = Math.max(-0.1, Math.min(0.95, desde.giro - ((e.clientX - desde.x) / ancho) * 1.8));
      if (e.pointerType === "mouse") alzaPedida = Math.max(0, Math.min(0.5, desde.alza + ((e.clientY - desde.y) / alto) * 0.9));
    } else if (agarra === "sol") {
      let mejor = Infinity;
      let hora = -1;
      for (const q of ahora.recorrido) {
        const d = enPantalla(toca.copy(CENTRO).addScaledVector(destino.fromArray(q.dir), lejosSol));
        if (d < mejor) [mejor, hora] = [d, Math.round(q.hora * 2) / 2];
      }
      if (hora >= 0 && hora !== desde.hora) avisos.alCambiarHora((desde.hora = hora));
    }
    andar();
  });
  for (const n of ["pointerup", "pointercancel"] as const)
    canvas.addEventListener(n, () => {
      if (n === "pointerup" && agarra && !seMovio) {
        const b = limonTocado();
        if (b) arbol.soltar(b);
        else if (agarra === "planta") {
          vTiron += 1.3;
          mariposas.espantar();
        }
      }
      agarra = null;
      canvas.classList.remove("agarra");
      andar();
    });

  ponerCalidad(sinPlaca ? 3 : navigator.hardwareConcurrency <= 4 || memoria <= 4 || matchMedia("(pointer: coarse)").matches ? 1 : 0);
  caja.append(canvas);
  // Los materiales se preparan antes de mostrar nada, sin frenar la página.
  luzSol.intensity = 1;
  await render.compileAsync(escena, camara);

  return {
    escena,
    poner(m: Momento) {
      const nuevo = !ahora;
      ahora = m;
      casa.visible = techo.visible = m.tapa === 25;
      edificio.visible = m.tapa === 50;
      const p = puntos.attributes.position as BufferAttribute;
      m.recorrido.slice(0, PASOS).forEach((q, i) => p.setXYZ(i, ...q.dir));
      p.needsUpdate = true;
      puntos.setDrawRange(0, Math.min(PASOS, m.recorrido.length));
      if (nuevo) {
        x = m.distancia;
        encuadrar(0, true);
        pintar(0.001);
        caja.classList.add("viva");
      }
      andar();
    },
  };
}
export type Cuarto = Awaited<ReturnType<typeof montar>>;
