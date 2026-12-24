const base = import.meta.env.BASE_URL.replace(/\/$/, "");
export const ruta = (r = "index.html") => `${base}/${r}`;
export const rutaPlanta = (id: string) => ruta(`planta/${id}.html`);
