export type Forma = "espada" | "colgante" | "costilla" | "pluma" | "roseta" | "ovalada" | "rayada" | "moneda" | "cinta" | "lanza";

export interface Planta {
  id: string;
  nombre: string;
  cientifico: string;
  precio: number;
  /** Rango de luz en que vive bien, en la escala de 0 a 10 de `medir`. */
  luz: [number, number];
  /** Horas de sol directo al día que aguanta sin quemarse. */
  sol: number;
  /** Cada cuántos días se riega en verano y en invierno. */
  riego: [number, number];
  /** Segura si un perro o un gato la muerde. */
  mascotas: boolean;
  facil: boolean;
  talla: "chica" | "mediana" | "grande";
  forma: Forma;
  hojas: number;
  verdes: [string, string];
  texto: string;
  ojo: string;
}

const V = { hondo: ["#1f5a3a", "#2f7a4d"], vivo: ["#2f8047", "#55a55a"], azul: ["#3d7a68", "#6aa592"], claro: ["#5c9a3c", "#8dbf56"], gris: ["#5f8f7a", "#93b8a2"] } as const satisfies Record<string, [string, string]>;

export const PLANTAS: Planta[] = [
  { id: "sansevieria", nombre: "Lengua de suegra", cientifico: "Dracaena trifasciata", precio: 45, luz: [1, 9], sol: 4, riego: [14, 28], mascotas: false, facil: true, talla: "mediana", forma: "espada", hojas: 9, verdes: [...V.hondo], texto: "Aguanta casi todo: rincones oscuros, viajes largos y olvidos. Crece despacio y hacia arriba, así que cabe en cualquier esquina.", ojo: "El exceso de agua la pudre. Si dudas, no la riegues." },
  { id: "potus", nombre: "Potus", cientifico: "Epipremnum aureum", precio: 28, luz: [2, 8], sol: 1.5, riego: [7, 12], mascotas: false, facil: true, talla: "mediana", forma: "colgante", hojas: 17, verdes: [...V.claro], texto: "Cuelga de una repisa o trepa por un tutor. Con una rama en un vaso de agua tienes otra planta en dos semanas.", ojo: "Con poca luz pierde las manchas amarillas, pero sigue sana." },
  { id: "zamioculca", nombre: "Zamioculca", cientifico: "Zamioculcas zamiifolia", precio: 59, luz: [1, 7.5], sol: 1, riego: [16, 30], mascotas: false, facil: true, talla: "mediana", forma: "pluma", hojas: 8, verdes: [...V.hondo], texto: "Guarda agua en sus raíces y vive donde otras no. Sus hojas brillan como recién lustradas.", ojo: "Hojas amarillas quieren decir demasiada agua." },
  { id: "aglaonema", nombre: "Aglaonema", cientifico: "Aglaonema commutatum", precio: 42, luz: [2, 6.5], sol: 0.5, riego: [8, 14], mascotas: false, facil: true, talla: "chica", forma: "rayada", hojas: 11, verdes: [...V.gris], texto: "Hojas plateadas para dar vida a un pasillo o a una oficina sin ventana cercana.", ojo: "No le gustan las corrientes de aire frío." },
  { id: "espatifilo", nombre: "Cuna de Moisés", cientifico: "Spathiphyllum wallisii", precio: 38, luz: [3, 7], sol: 0.5, riego: [5, 9], mascotas: false, facil: true, talla: "mediana", forma: "lanza", hojas: 15, verdes: [...V.vivo], texto: "Florece bajo techo y avisa cuando tiene sed: se cae entera y se levanta a las pocas horas de regarla.", ojo: "El sol directo le deja manchas marrones." },
  { id: "calatea", nombre: "Calatea orbifolia", cientifico: "Goeppertia orbifolia", precio: 72, luz: [3, 6.5], sol: 0, riego: [5, 8], mascotas: true, facil: false, talla: "mediana", forma: "rayada", hojas: 10, verdes: [...V.azul], texto: "Hojas redondas con rayas de plata que se levantan de noche y bajan de día.", ojo: "Pide humedad y agua sin mucho cloro. Déjala reposar antes de regar." },
  { id: "helecho", nombre: "Helecho de Boston", cientifico: "Nephrolepis exaltata", precio: 35, luz: [4, 7.5], sol: 1, riego: [3, 5], mascotas: true, facil: false, talla: "mediana", forma: "pluma", hojas: 17, verdes: [...V.claro], texto: "Una melena verde para el baño o la cocina, donde el aire es más húmedo.", ojo: "Si la tierra se seca del todo, suelta las hojas." },
  { id: "monstera", nombre: "Costilla de Adán", cientifico: "Monstera deliciosa", precio: 95, luz: [4, 8.5], sol: 2, riego: [7, 13], mascotas: false, facil: true, talla: "grande", forma: "costilla", hojas: 8, verdes: [...V.hondo], texto: "Cada hoja nueva sale con más cortes que la anterior. En dos años llena una esquina entera.", ojo: "Sin luz suficiente saca hojas chicas y sin cortes." },
  { id: "cinta", nombre: "Cinta", cientifico: "Chlorophytum comosum", precio: 22, luz: [3.5, 8.5], sol: 2, riego: [6, 10], mascotas: true, facil: true, talla: "chica", forma: "cinta", hojas: 26, verdes: [...V.claro], texto: "Echa hijitos colgando que puedes regalar. La más agradecida para empezar.", ojo: "Las puntas marrones suelen ser por el cloro del agua." },
  { id: "peperomia", nombre: "Peperomia", cientifico: "Peperomia obtusifolia", precio: 30, luz: [3.5, 7.5], sol: 1, riego: [9, 15], mascotas: true, facil: true, talla: "chica", forma: "moneda", hojas: 17, verdes: [...V.vivo], texto: "Compacta y de hojas carnosas. Entra en un escritorio y no pide poda.", ojo: "Prefiere una maceta chica: le gusta estar apretada." },
  { id: "pilea", nombre: "Planta del dinero china", cientifico: "Pilea peperomioides", precio: 36, luz: [4.5, 8], sol: 1.5, riego: [7, 11], mascotas: true, facil: true, talla: "chica", forma: "moneda", hojas: 21, verdes: [...V.claro], texto: "Hojas como monedas que giran hacia la ventana. Da retoños para compartir.", ojo: "Gírala cada semana o crecerá de un solo lado." },
  { id: "areca", nombre: "Palmera areca", cientifico: "Dypsis lutescens", precio: 110, luz: [5, 9], sol: 3, riego: [5, 9], mascotas: true, facil: true, talla: "grande", forma: "pluma", hojas: 12, verdes: [...V.vivo], texto: "Una palmera de interior de verdad. Separa ambientes sin tapar la luz.", ojo: "Le afecta el aire muy seco: rocía sus hojas." },
  { id: "hoya", nombre: "Flor de cera", cientifico: "Hoya carnosa", precio: 48, luz: [5, 8.5], sol: 2.5, riego: [10, 18], mascotas: true, facil: true, talla: "mediana", forma: "colgante", hojas: 20, verdes: [...V.hondo], texto: "Trepadora de hojas gruesas. Con luz y paciencia da racimos de flores que huelen de noche.", ojo: "No cortes los tallos sin hojas: ahí vuelve a florecer." },
  { id: "gomero", nombre: "Gomero", cientifico: "Ficus elastica", precio: 78, luz: [5, 9], sol: 3, riego: [8, 14], mascotas: false, facil: true, talla: "grande", forma: "ovalada", hojas: 13, verdes: ["#2a4a3c", "#4b6f55"], texto: "Hojas grandes, casi negras. Límpialas con un paño húmedo y crece el doble.", ojo: "Si lo mueves de sitio puede soltar algunas hojas." },
  { id: "lyrata", nombre: "Ficus lyrata", cientifico: "Ficus lyrata", precio: 130, luz: [6, 9.5], sol: 3.5, riego: [8, 13], mascotas: false, facil: false, talla: "grande", forma: "ovalada", hojas: 16, verdes: [...V.vivo], texto: "El arbolito de las revistas. Necesita una buena ventana y que no lo cambien de lugar.", ojo: "Es exigente: ni muy seco ni muy mojado." },
  { id: "aloe", nombre: "Sábila", cientifico: "Aloe vera", precio: 25, luz: [6.5, 10], sol: 6, riego: [14, 28], mascotas: false, facil: true, talla: "chica", forma: "espada", hojas: 14, verdes: [...V.gris], texto: "Hojas gruesas llenas de gel. Quiere sol y que te olvides de ella.", ojo: "Acostúmbrala de a pocos al sol fuerte." },
  { id: "jade", nombre: "Árbol de jade", cientifico: "Crassula ovata", precio: 40, luz: [6.5, 10], sol: 6, riego: [14, 25], mascotas: false, facil: true, talla: "chica", forma: "moneda", hojas: 24, verdes: [...V.azul], texto: "Un arbolito que puede durar décadas. Con sol, el borde de sus hojas se pone rojo.", ojo: "Riega solo cuando la tierra esté seca por completo." },
  { id: "echeveria", nombre: "Echeveria", cientifico: "Echeveria elegans", precio: 16, luz: [7, 10], sol: 7, riego: [12, 25], mascotas: true, facil: true, talla: "chica", forma: "roseta", hojas: 26, verdes: ["#6f9f96", "#a9cbbf"], texto: "Una roseta perfecta para el alféizar. Barata, resistente y se reproduce de una hoja.", ojo: "Sin sol se estira y pierde la forma." },
];
export const planta = (id: string) => PLANTAS.find((p) => p.id === id);

export const MACETAS = [
  { id: "vivero", nombre: "Bolsa de vivero", color: "#3a3f3c", precio: 0 },
  { id: "barro", nombre: "Barro", color: "#b8623f", precio: 14 },
  { id: "blanca", nombre: "Cerámica blanca", color: "#f4f2ec", precio: 26 },
  { id: "azul", nombre: "Cerámica azul", color: "#3f5fb0", precio: 26 },
] as const;
export type MacetaId = (typeof MACETAS)[number]["id"];
export const maceta = (id: string) => MACETAS.find((m) => m.id === id);
