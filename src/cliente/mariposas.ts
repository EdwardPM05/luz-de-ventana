import { CapsuleGeometry, DoubleSide, Group, Mesh, MeshLambertMaterial, type Scene, Shape, ShapeGeometry, Vector3 } from "three";
import { lienzo } from "./arbol";

/** Limoneras (Heraclides thoas): negras con banda amarilla, viven de los cítricos. */
function ala() {
  const s = new Shape();
  s.moveTo(0, 0.12);
  s.bezierCurveTo(0.25, 0.48, 0.68, 0.82, 1, 0.76);
  s.bezierCurveTo(1.03, 0.58, 0.84, 0.28, 0.66, 0.08);
  s.bezierCurveTo(0.76, -0.12, 0.7, -0.38, 0.54, -0.52);
  s.lineTo(0.5, -0.84);
  s.bezierCurveTo(0.47, -0.95, 0.36, -0.94, 0.37, -0.82);
  s.lineTo(0.37, -0.58);
  s.bezierCurveTo(0.22, -0.62, 0.06, -0.46, 0, -0.2);
  const g = new ShapeGeometry(s, 6);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), (p.getY(i) + 1) / 2);
  return g.rotateX(Math.PI / 2); // acostada: x hacia afuera, z hacia adelante
}
const dibujo = () =>
  lienzo(128, 256, (c) => {
    const punto = (x: number, z: number, a: number, b: number, giro = 0) => {
      c.beginPath();
      c.ellipse(x * 128, (1 - (z + 1) / 2) * 256, a * 128, b * 128, giro, 0, 7);
      c.fill();
    };
    c.fillStyle = "#17120d";
    c.fillRect(0, 0, 128, 256);
    c.fillStyle = "#ffc72b";
    for (const [x, z, a, b] of [[0.88, 0.62, 0.04, 0.035], [0.77, 0.5, 0.055, 0.05], [0.65, 0.36, 0.075, 0.065], [0.52, 0.2, 0.1, 0.085], [0.38, 0.04, 0.13, 0.1], [0.24, -0.12, 0.16, 0.11], [0.12, -0.24, 0.13, 0.08]] as const) punto(x, z, a, b, 0.6);
    for (const [x, z] of [[0.62, -0.22], [0.56, -0.36], [0.46, -0.47], [0.33, -0.48], [0.43, -0.85]] as const) punto(x, z, 0.045, 0.035);
    c.fillStyle = "#d8552b";
    punto(0.2, -0.42, 0.045, 0.03);
    c.strokeStyle = "#17120d";
    c.lineWidth = 2.4;
    for (const [x, z] of [[0.95, 0.7], [0.88, 0.45], [0.72, 0.18], [0.64, -0.3], [0.4, -0.56]] as const) {
      c.beginPath();
      c.moveTo(4, 128 - 8);
      c.lineTo(x * 128, (1 - (z + 1) / 2) * 256);
      c.stroke();
    }
  });

type Estado = "oculta" | "asoma" | "vuela" | "posada" | "seva";
export interface Lugares {
  /** Dónde está ahora un brote de la copa. */
  brote(i: number, a: Vector3): Vector3;
  centro: Vector3;
}

const FUERA = new Vector3(-2.6, 2.7, -0.3);
export function crearMariposas(escena: Scene, cuantas: number) {
  const forma = ala();
  const pintura = dibujo();
  const piel = new MeshLambertMaterial({ map: pintura, side: DoubleSide, emissive: "#ffffff", emissiveMap: pintura, emissiveIntensity: 0.25 });
  const cuerpo = new CapsuleGeometry(0.07, 0.62, 3, 6).rotateX(Math.PI / 2);
  const negro = new MeshLambertMaterial({ color: "#1c1510" });
  const a = new Vector3();
  const b = new Vector3();
  const todas = Array.from({ length: cuantas }, (_, i) => {
    const g = new Group();
    const der = new Mesh(forma, piel);
    const izq = new Mesh(forma, piel);
    izq.scale.x = -1;
    g.add(der, izq, new Mesh(cuerpo, negro));
    g.traverse((x) => (x.castShadow = true));
    g.visible = false;
    escena.add(g);
    return { g, der, izq, i, estado: "oculta" as Estado, espera: 0.5 + i * 1.1, v: new Vector3(), destino: new Vector3(), brote: -1, fase: i * 1.7, bate: 0, talla: 0.15 + 0.025 * ((i * 7) % 3), rumbo: i * 2 };
  });
  type Una = (typeof todas)[number];

  const otroRumbo = (m: Una, l: Lugares) => {
    m.espera = 1 + Math.random() * 1.8;
    if (Math.random() < 0.38 && !todas.some((x) => x !== m && x.brote === m.i * 3)) m.brote = (m.i * 3 + Math.floor(Math.random() * 3) * 5) % 20;
    else {
      m.brote = -1;
      const g = Math.random() * 6.28;
      m.destino.set(l.centro.x + Math.cos(g) * (0.55 + Math.random() * 0.6), 0.95 + Math.random() * 1.15, Math.max(-1.1, Math.sin(g) * 0.75 + 0.2));
      m.destino.x = Math.max(0.3, m.destino.x);
    }
  };
  return {
    todas,
    /** Salen volando las que estaban posadas. */
    espantar() {
      for (const m of todas) if (m.estado === "posada") Object.assign(m, { estado: "vuela", brote: -1, espera: 0 });
    },
    limite: cuantas,
    actualizar(dt: number, visitas: number, l: Lugares, quietas = false) {
      for (const m of todas) {
        const quiere = m.i < Math.min(visitas, this.limite);
        m.espera -= dt;
        if (m.estado === "oculta") {
          if (!quiere || (m.espera > 0 && !quietas)) continue;
          // Nacen entre las hojas, con las alas cerradas.
          m.brote = (m.i * 4 + 1) % 20;
          m.estado = quietas ? "posada" : "asoma";
          m.espera = 1.1;
          m.g.visible = true;
          m.g.scale.setScalar(quietas ? m.talla : 0.001);
        }
        if (!quiere && m.estado !== "seva") {
          m.estado = "seva";
          m.brote = -1;
          m.destino.set(0.25, 1.6, 0);
        }
        m.fase += dt;
        let alas: number;
        if (m.estado === "asoma" || m.estado === "posada") {
          l.brote(m.brote, a);
          m.g.position.lerp(a.add(b.set(0, 0.035, 0.03)), m.estado === "asoma" || quietas ? 1 : 1 - Math.exp(-dt * 9));
          const crece = Math.min(1, m.g.scale.x / m.talla + dt * 1.4);
          m.g.scale.setScalar(m.talla * crece);
          alas = m.estado === "asoma" ? 1.35 : 0.75 + 0.55 * Math.sin(m.fase * 2.1);
          m.g.rotation.set(-0.35, m.rumbo, 0, "YXZ");
          if (m.espera <= 0 && !quietas) {
            m.estado = "vuela";
            m.v.set(0, 0.7, 0.3);
            m.brote = -1;
            otroRumbo(m, l);
            m.brote = -1;
          }
        } else {
          if (m.estado === "vuela") {
            if (m.brote >= 0) {
              l.brote(m.brote, m.destino).add(b.set(0, 0.035, 0.03));
              if (m.g.position.distanceTo(m.destino) < 0.07) {
                m.estado = "posada";
                m.espera = 2.5 + Math.random() * 4;
              } else if (m.espera < -4) otroRumbo(m, l);
            } else if (m.espera <= 0) otroRumbo(m, l);
          } else if (m.g.position.distanceTo(m.destino) < 0.25) {
            if (m.destino.x < 0) {
              m.estado = "oculta";
              m.espera = m.i * 0.7;
              m.g.visible = false;
              continue;
            }
            m.destino.copy(FUERA);
          }
          // Vuelo a saltos: aletea fuerte, planea un instante y corrige.
          const lejos = a.subVectors(m.destino, m.g.position);
          const d = lejos.length();
          lejos.multiplyScalar(Math.min(1, 0.95 / Math.max(d, 0.01)) * (d < 0.35 ? 2.6 : 3.2));
          m.v.add(lejos.multiplyScalar(dt));
          m.v.x += Math.sin(m.fase * 3.1 + m.i) * dt * 1.5;
          m.v.y += Math.sin(m.fase * 4.7 + m.i * 2) * dt * 2.3;
          m.v.z += Math.cos(m.fase * 2.7 + m.i) * dt * 1.5;
          m.v.multiplyScalar(Math.exp(-dt * (d < 0.35 ? 3.4 : 2)));
          m.g.position.addScaledVector(m.v, dt);
          const fuerza = 0.62 + 0.38 * Math.sin(m.fase * 1.9 + m.i);
          m.bate += dt * (24 + 22 * fuerza);
          alas = 0.42 + (0.45 + 0.4 * fuerza) * Math.sin(m.bate);
          m.g.position.y -= Math.cos(m.bate) * 0.35 * dt * fuerza;
          let g = Math.atan2(m.v.x, m.v.z) - m.rumbo;
          g = ((((g + Math.PI) % 6.2832) + 6.2832) % 6.2832) - Math.PI;
          m.rumbo += g * Math.min(1, dt * 5);
          m.g.rotation.set(-0.45 - m.v.y * 0.3, m.rumbo, -g * 0.35, "YXZ");
          m.g.scale.setScalar(Math.min(m.talla, m.g.scale.x + dt * 0.2));
        }
        m.der.rotation.z = alas;
        m.izq.rotation.z = -alas;
      }
    },
  };
}
export type Mariposas = ReturnType<typeof crearMariposas>;
