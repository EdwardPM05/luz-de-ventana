import { BufferAttribute, CanvasTexture, CatmullRomCurve3, Color, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, LatheGeometry, type Material, Matrix4, Mesh, MeshDepthMaterial, MeshLambertMaterial, MeshPhongMaterial, Object3D, PlaneGeometry, ShaderChunk, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BROTES, EN_FLOR, etapa, type Vida } from "../motor/crecimiento";

/** Azar con semilla: el árbol sale igual en cada visita. */
export function azar(semilla: number) {
  let s = semilla;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function lienzo(ancho: number, alto: number, pintar: (c: CanvasRenderingContext2D) => void) {
  const l = document.createElement("canvas");
  l.width = ancho;
  l.height = alto;
  pintar(l.getContext("2d")!);
  const t = new CanvasTexture(l);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const TIERRA = 0.34;
/** Lo que comparten la madera, las hojas y sus sombras: la brisa dobla más lo que está más alto. */
const aire = { uT: { value: 0 }, uBrisa: { value: 1 }, uTiron: { value: 0 }, uCrece: { value: 0 }, uCaida: { value: 0 } };
const VIENTO = /* glsl */ `
uniform float uT, uBrisa, uTiron, uCrece, uCaida;
vec3 viento(vec3 p){
  float h = max(p.y - ${TIERRA.toFixed(2)}, 0.0), k = h * h;
  p.x += k * (uBrisa * 0.04 * (0.4 + 0.6 * sin(uT * 1.1 + p.x * 1.4) + 0.35 * sin(uT * 2.3 + p.z * 2.2 + p.y)) + uTiron);
  p.z += k * uBrisa * 0.028 * sin(uT * 0.9 + p.y * 2.0 + p.x);
  return p;
}`;
const HOJA = /* glsl */ `
attribute vec2 aHoja; // cuándo nace, fase
float aleteo(){ return uBrisa * (0.55 * sin(uT * (1.6 + aHoja.y * 1.5) + aHoja.y * 40.0) + 0.28 * sin(uT * (3.9 + aHoja.y) + aHoja.y * 90.0)); }`;

/** Agrega el viento a un material (y al que dibuja su sombra). */
function mecer<M extends Material>(m: M, hoja: boolean): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, aire);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${VIENTO}${hoja ? HOJA : ""}`)
      .replace("#include <project_vertex>", "vec4 enArbol = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nenArbol = instanceMatrix * enArbol;\n#endif\nenArbol.xyz = viento(enArbol.xyz);\nvec4 mvPosition = modelViewMatrix * enArbol;\ngl_Position = projectionMatrix * mvPosition;")
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = modelMatrix * enArbol;");
    if (hoja) {
      s.vertexShader = s.vertexShader
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(vec3(normal.x, normal.y - position.y * aleteo() * 0.34, normal.z));")
        .replace("#include <begin_vertex>", "vec3 transformed = position;\ntransformed.z += position.y * position.y * (aleteo() * 0.17 - uCaida * 0.6);\ntransformed.x += position.y * aleteo() * 0.05;\ntransformed *= smoothstep(aHoja.x, aHoja.x + 0.16, uCrece);");
      // A contraluz la hoja deja pasar el sol y se ve más clara y amarilla.
      s.fragmentShader = s.fragmentShader.replace(
        "#include <lights_phong_pars_fragment>",
        ShaderChunk.lights_phong_pars_fragment
          .replace("float dotNL = saturate( dot( geometryNormal, directLight.direction ) );", "float haz = dot(geometryNormal, directLight.direction);\nfloat dotNL = saturate(haz);")
          .replace("vec3 irradiance = dotNL * directLight.color;", "vec3 irradiance = (dotNL + 0.75 * saturate(-haz) * vec3(1.25, 1.2, 0.35)) * directLight.color;"),
      );
    }
  };
  m.customProgramCacheKey = () => (hoja ? "hoja" : "rama");
  return m;
}

const perfil = (p: [number, number][], lados: number) => new LatheGeometry(p.map(([x, y]) => new Vector2(x, y)), lados);
/** Pinta toda una geometría de un color para poder unirla con otras. */
function tenir<G extends LatheGeometry | SphereGeometry | PlaneGeometry>(g: G, color: string): G {
  const c = new Color(color);
  g.setAttribute("color", new BufferAttribute(new Float32Array(Array.from({ length: g.attributes.position!.count }, () => [c.r, c.g, c.b]).flat()), 3));
  return g;
}

function formaDeHoja() {
  const g = new PlaneGeometry(1, 1, 2, 6);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + 0.5;
    const w = t < 0.05 ? 0.02 : 0.29 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85) + 0.004;
    const x = p.getX(i) * 2 * w;
    p.setXYZ(i, x, t, Math.abs(x) * 0.42 - t * t * 0.2);
  }
  g.computeVertexNormals();
  return g;
}
const pintaHoja = () =>
  lienzo(64, 128, (c) => {
    const f = c.createLinearGradient(0, 0, 64, 0);
    f.addColorStop(0, "#5f9a45");
    f.addColorStop(0.5, "#3f7f38");
    f.addColorStop(1, "#5f9a45");
    c.fillStyle = f;
    c.fillRect(0, 0, 64, 128);
    c.strokeStyle = "rgb(190 222 140 / 0.55)";
    c.lineWidth = 1.2;
    for (let y = 14; y < 128; y += 13) {
      c.beginPath();
      for (const s of [-1, 1]) {
        c.moveTo(32, y);
        c.quadraticCurveTo(32 + s * 14, y - 5, 32 + s * 30, y - 17);
      }
      c.stroke();
    }
    c.strokeStyle = "#c6df94";
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(32, 128);
    c.lineTo(32, 0);
    c.stroke();
  });

interface Brote {
  p: Vector3;
  fase: number;
  /** De botón (0) a limón maduro (1). */
  t: number;
  /** Hasta aquí crece rápido al aparecer; después, a su ritmo. */
  inicio: number;
  colgado: number;
  cae: { p: Vector3; v: Vector3; giro: number; hace: number } | null;
}

export type Arbol = ReturnType<typeof crearArbol>;
export function crearArbol() {
  const r = azar(77);
  const grupo = new Group();
  const v = new Vector3();
  const arriba = new Vector3(0, 1, 0);

  // ---------- madera ----------
  const tronco = new CatmullRomCurve3([new Vector3(0, TIERRA - 0.02, 0), new Vector3(0.025, 0.52, 0.01), new Vector3(-0.015, 0.7, 0), new Vector3(0.01, 0.92, 0)]);
  const tubos = [new TubeGeometry(tronco, 8, 0.021, 7)];
  const ramitas: { curva: CatmullRomCurve3; fuera: number }[] = [];
  const RAMAS = 8;
  for (let i = 0; i < RAMAS; i++) {
    const a = i * 2.4 + r() * 0.4;
    const nace = tronco.getPoint(0.55 + 0.45 * (i / RAMAS));
    const sube = 0.25 + 0.75 * (i / RAMAS);
    const largo = 0.5 - 0.14 * (i / RAMAS);
    const fuera = new Vector3(Math.cos(a), 0, Math.sin(a));
    const rama = new CatmullRomCurve3([nace, nace.clone().addScaledVector(fuera, largo * 0.5).addScaledVector(arriba, largo * sube * 0.4), nace.clone().addScaledVector(fuera, largo * (1.05 - sube * 0.5)).addScaledVector(arriba, largo * sube * 1.05)]);
    tubos.push(new TubeGeometry(rama, 6, 0.0105, 5));
    for (let j = 0; j < 5; j++) {
      const u = 0.35 + 0.65 * (j / 4);
      const q = rama.getPoint(u);
      const giro = j * 2.4 + r() * 2;
      const d = rama.getTangent(u).multiplyScalar(0.55).add(new Vector3(Math.cos(giro), 0.15 + r() * 0.75, Math.sin(giro)).multiplyScalar(0.8)).addScaledVector(fuera, 0.3).normalize();
      const l = 0.17 + r() * 0.11;
      const curva = new CatmullRomCurve3([q, q.clone().addScaledVector(d, l * 0.55), q.clone().addScaledVector(d, l).addScaledVector(arriba, -0.02)]);
      tubos.push(new TubeGeometry(curva, 3, 0.0052, 4));
      ramitas.push({ curva, fuera: u });
    }
  }
  const madera = new Mesh(mergeGeometries(tubos)!, mecer(new MeshLambertMaterial({ color: "#7a6146" }), false));
  madera.customDepthMaterial = mecer(new MeshDepthMaterial(), false);

  // ---------- hojas ----------
  const POR_RAMITA = 9;
  const n = ramitas.length * POR_RAMITA;
  const forma = formaDeHoja();
  const datos = new Float32Array(n * 2);
  const hojas = new InstancedMesh(forma, mecer(new MeshPhongMaterial({ map: pintaHoja(), side: DoubleSide, specular: "#4d5a45", shininess: 34 }), true), n);
  hojas.customDepthMaterial = mecer(new MeshDepthMaterial({ side: DoubleSide }), true);
  const m = new Matrix4();
  const tono = new Color();
  // Se reparten salteadas para que, con menos hojas, la copa siga pareja.
  const turno = Array.from({ length: n }, (_, i) => i).sort((a, b) => ((a * 0.618) % 1) - ((b * 0.618) % 1));
  turno.forEach((i, sitio) => {
    const { curva, fuera } = ramitas[Math.floor(i / POR_RAMITA)]!;
    const k = i % POR_RAMITA;
    const u = 0.12 + 0.88 * (k / (POR_RAMITA - 1));
    const q = curva.getPoint(u);
    const g = i * 2.39996;
    const tangente = curva.getTangent(u);
    const lado = new Vector3(Math.cos(g), Math.sin(g) * 0.6 + 0.12, Math.sin(g)).cross(tangente).normalize();
    const y = tangente.multiplyScalar(k === POR_RAMITA - 1 ? 1.4 : 0.45).add(lado).addScaledVector(arriba, 0.12).normalize();
    const z = new Vector3(q.x * 0.9, 0.75, q.z * 0.9).addScaledVector(v.set(r() - 0.5, r() - 0.5, r() - 0.5), 0.7);
    z.addScaledVector(y, -z.dot(y)).normalize();
    const x = new Vector3().crossVectors(y, z);
    const l = 0.135 + r() * 0.075;
    m.makeBasis(x.multiplyScalar(l), y.multiplyScalar(l), z.multiplyScalar(l)).setPosition(q);
    hojas.setMatrixAt(sitio, m);
    datos.set([Math.min(0.99, 0.4 * fuera + 0.6 * r()), r()], sitio * 2);
    // Los brotes de la punta son más tiernos.
    hojas.setColorAt(sitio, tono.setHSL(0.27 - 0.05 * u * r(), 0.35 + 0.3 * r(), 0.62 + 0.2 * r()));
  });
  forma.setAttribute("aHoja", new InstancedBufferAttribute(datos, 2));
  hojas.frustumCulled = false;

  // ---------- flores y limones ----------
  const petalos = Array.from({ length: 5 }, (_, i) => {
    const g = new PlaneGeometry(1, 1, 2, 3);
    const p = g.attributes.position!;
    for (let k = 0; k < p.count; k++) {
      const t = p.getY(k) + 0.5;
      const x = p.getX(k) * 0.72 * Math.sin(Math.PI * Math.min(0.94, 0.14 + t * 0.8));
      p.setXYZ(k, x, 0.08 + t, 0.32 * t * t);
    }
    g.computeVertexNormals();
    return tenir(g.rotateZ((i / 5) * Math.PI * 2), "#fffdf4");
  });
  const flores = new InstancedMesh(mergeGeometries([...petalos, tenir(new SphereGeometry(0.2, 6, 5).translate(0, 0, 0.16), "#ffc22e")])!, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide, emissive: "#fff8e6", emissiveIntensity: 0.22 }), BROTES);
  const limones = new InstancedMesh(perfil([[0, -0.142], [0.011, -0.138], [0.017, -0.127], [0.034, -0.112], [0.05, -0.088], [0.056, -0.062], [0.05, -0.036], [0.033, -0.015], [0.013, -0.004], [0.0035, 0], [0.003, 0.05]], 12).translate(0, -0.045, 0), new MeshPhongMaterial({ specular: "#6a6650", shininess: 30, emissive: "#6b5a00", emissiveIntensity: 0.22 }), BROTES);
  flores.frustumCulled = limones.frustumCulled = false;

  const puntas = ramitas.map(({ curva }) => curva.getPoint(1)).sort((a, b) => b.z + b.y * 0.25 - (a.z + a.y * 0.25));
  const elegidas: Vector3[] = [];
  for (const cerca of [0.17, 0.1, 0]) for (const p of puntas) if (elegidas.length < BROTES && !elegidas.includes(p) && elegidas.every((q) => q.distanceTo(p) > cerca)) elegidas.push(p);
  const brotes: Brote[] = elegidas.map((p, i) => ({ p: p.clone().add(new Vector3(p.x * 0.06, -0.012, p.z * 0.06 + 0.02)), fase: r() * 6.28, t: 0, inicio: [0.98, 0.26, 0.74, 0.5, 0.9, 0.2][i % 6]!, colgado: r() * 14, cae: null }));
  // Los primeros en aparecer con poco sol quedan repartidos por la copa.
  brotes.sort((a, b) => Math.sin(a.fase * 9) - Math.sin(b.fase * 9));

  // ---------- maceta ----------
  const barro = new MeshLambertMaterial({ color: "#c0673f" });
  const maceta = new Mesh(perfil([[0, 0.03], [0.15, 0.03], [0.155, 0.04], [0.2, 0.29], [0.222, 0.29], [0.226, 0.36], [0.2, 0.36], [0.196, 0.32]], 28), barro);
  const plato = new Mesh(perfil([[0, 0.004], [0.2, 0.004], [0.225, 0.035], [0.21, 0.035], [0.19, 0.016]], 28), barro);
  const tierra = new Mesh(perfil([[0.2, TIERRA - 0.005], [0.1, TIERRA + 0.012], [0, TIERRA + 0.018]], 16), new MeshLambertMaterial({ color: "#3a2a1e", side: DoubleSide }));

  grupo.add(madera, hojas, flores, limones, maceta, plato, tierra);
  for (const o of [madera, hojas, flores, limones, maceta, plato, tierra]) o.castShadow = o.receiveShadow = true;

  /** El mismo viento del sombreador, para lo que se mueve desde aquí. */
  const mecido = (p: Vector3, a: Vector3) => {
    const h = Math.max(p.y - TIERRA, 0);
    const k = h * h;
    const t = aire.uT.value;
    const b = aire.uBrisa.value;
    return a.set(p.x + k * (b * 0.04 * (0.4 + 0.6 * Math.sin(t * 1.1 + p.x * 1.4) + 0.35 * Math.sin(t * 2.3 + p.z * 2.2 + p.y)) + aire.uTiron.value), p.y, p.z + k * b * 0.028 * Math.sin(t * 0.9 + p.y * 2 + p.x));
  };
  const o = new Object3D();
  const VERDE = new Color("#6da032");
  const MADURO = new Color("#ffe03c");
  const palida = new Color("#d9cf86");
  const BLANCO = new Color("#ffffff");

  return {
    grupo,
    aire,
    brotes,
    /** De noche los limones no brillan solos. */
    deDia: (d: number) => ((limones.material as MeshPhongMaterial).emissiveIntensity = 0.08 + 0.42 * d),
    mecido,
    /** Con menos hojas pesa menos; las que se quitan están repartidas por toda la copa. */
    aligerar: (parte: number) => (hojas.count = Math.round(n * parte)),
    soltar(b: Brote) {
      if (b.cae || b.t < 0.55) return false;
      b.cae = { p: mecido(b.p, new Vector3()), v: new Vector3((Math.random() - 0.3) * 0.5, 0.2, 0.25 + Math.random() * 0.35), giro: 0, hace: 0 };
      return true;
    },
    actualizar(dt: number, luz: Vida, alInstante = false) {
      const suave = alInstante ? 1 : 1 - Math.exp(-dt * 1.1);
      aire.uCrece.value += (luz.hojas * 1.16 - aire.uCrece.value) * suave;
      aire.uCaida.value += (luz.caida - aire.uCaida.value) * suave;
      (hojas.material as MeshPhongMaterial).color.lerpColors(BLANCO, palida, aire.uCaida.value * 0.8);
      brotes.forEach((b, i) => {
        const vive = i < luz.brotes && aire.uCrece.value > 0.6;
        const fin = luz.frutos ? 1 : EN_FLOR;
        if (alInstante) b.t = vive ? Math.min(fin, b.inicio) : 0;
        else if (!vive || b.t > fin) b.t = Math.max(vive ? fin : 0, b.t - dt * 0.4);
        else b.t = Math.min(fin, b.t + dt * (b.t < b.inicio ? 0.26 : (luz.ritmo / 30) * (0.7 + 0.1 * (i % 6))));
        if (b.t >= 1 && !b.cae) {
          b.colgado += dt;
          if (b.colgado > 16) this.soltar(b);
        }
        const e = etapa(b.t);
        mecido(b.p, o.position);
        // flor
        o.rotation.set(-0.5 + b.p.y * 0.35, Math.atan2(b.p.x, b.p.z + 0.25), b.fase + Math.sin(aire.uT.value * 1.4 + b.fase) * 0.12);
        o.scale.setScalar(0.001 + 0.05 * e.flor);
        o.updateMatrix();
        flores.setMatrixAt(i, o.matrix);
        // limón: cuelga y se balancea como un péndulo
        let talla = e.fruto;
        o.rotation.set(Math.sin(aire.uT.value * 1.3 + b.fase) * 0.07 * aire.uBrisa.value, b.fase, Math.sin(aire.uT.value * 1.7 + b.fase * 2) * 0.1 * aire.uBrisa.value - aire.uTiron.value * 1.6);
        if (b.cae) {
          const c = b.cae;
          c.hace += dt;
          c.v.y -= 9.8 * dt;
          c.p.addScaledVector(c.v, dt);
          if (c.p.y < 0.056) {
            c.p.y = 0.056;
            c.v.y = c.v.y < -0.7 ? -c.v.y * 0.36 : 0;
            c.v.x *= 1 - Math.min(1, dt * 2.2);
            c.v.z *= 1 - Math.min(1, dt * 2.2);
          }
          c.giro += Math.hypot(c.v.x, c.v.z) * dt * 16;
          o.position.copy(c.p);
          o.rotation.set(0, Math.atan2(c.v.x, c.v.z) + 1.57, 0);
          const acostado = Math.min(1, c.hace * 2.4);
          o.rotateZ(1.5 * acostado);
          o.rotateY(c.giro);
          o.translateY(0.115 * acostado);
          talla *= 1 - Math.max(0, Math.min(1, (c.hace - 7) / 1.2));
          if (c.hace > 8.2) Object.assign(b, { cae: null, t: 0, inicio: 0, colgado: Math.random() * 12 });
        }
        o.scale.setScalar(Math.max(0.0001, talla));
        o.updateMatrix();
        limones.setMatrixAt(i, o.matrix);
        limones.setColorAt(i, tono.lerpColors(VERDE, MADURO, e.madurez));
      });
      flores.instanceMatrix.needsUpdate = limones.instanceMatrix.needsUpdate = true;
      limones.instanceColor!.needsUpdate = true;
    },
  };
}
