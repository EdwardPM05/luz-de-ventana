# Luz de ventana

Tienda de plantas que empieza por tu ventana. Le dices hacia dónde mira, qué hay al frente y a qué distancia va la planta; calcula el sol que entra y ordena el catálogo según lo que vivirá bien ahí.

![Plano del cuarto con el sol que entra por la ventana](capturas/ventana.webp)

## Qué tiene

- **Cinco tipos de luz.** La portada muestra una planta para cada uno, de poca luz a luz intensa, y lleva al catálogo ya filtrado.
- **Un cuarto en 3D que responde.** El sol entra por la ventana con su ángulo real según la hora, el mes, la ciudad y la orientación, y proyecta la sombra de la planta. El limonero crece con esa luz: con poca pierde hojas, con sol florece, da limones que maduran y llegan mariposas. Se pueden arrastrar la planta y el sol. Si el equipo es lento baja la calidad solo; sin WebGL queda un plano dibujado.
- **Recomendación con motivo.** No solo dice "no": dice que se quemaría porque en junio recibe 4 horas de sol directo y aguanta 2.
- **Catálogo con filtros.** Tamaño, facilidad y si es segura para perros y gatos.
- **Carrito.** Con maceta a elección, envío gratis desde cierto monto y el pedido listo para copiar.
- **Varias ventanas.** Guarda la de la sala, la cocina o el cuarto con su nombre y cambia entre ellas.
- **Riego según tu ciudad.** Cada planta dice cada cuántos días toca este mes y descarga los próximos seis meses para tu calendario. En el hemisferio norte el verano cae al revés y el cálculo lo sabe.
- **Fotos reales.** Una por especie, con su autor y su licencia.

| Catálogo | Ficha |
|---|---|
| ![Catálogo](capturas/catalogo.webp) | ![Ficha de planta](capturas/ficha.webp) |

## Probarlo

```bash
npm install
npm run dev
```

## Cómo se calcula la luz

1. `sol.ts` obtiene la altura y la dirección del sol con la latitud, el día y la hora solar.
2. Para cada momento revisa si un rayo que sale de la planta pasa por el hueco de la ventana sin chocar con lo de al frente. Sumar esos momentos da las horas de sol directo de cada mes.
3. Aparte mide qué parte del cielo ve la planta, que es la luz que tiene aun sin sol directo.
4. `afinidad.ts` compara eso con lo que pide cada especie.

En Lima una ventana al norte recibe sol directo sobre todo en junio y julio, y una al este casi todo el año por la mañana. Las pruebas comprueban casos como ese contra valores conocidos, además del riego por mes y el formato del calendario.

```bash
npm test
```

## Hecho con

Astro y TypeScript, sin framework en el navegador. Las páginas salen en HTML y solo se manda el código que se usa: el cuarto en 3D (Three.js) se baja aparte, con la página ya cargada. Letra: Special Gothic.

## Lo que hay que saber

- Es una tienda de muestra: precios inventados, sin pagos.
- El cálculo supone una ventana común de 1.6 por 1.3 metros y cielo despejado. La escala de luz y los cuidados de cada planta son una guía general, no un estudio botánico.
- La hora es solar, así que puede diferir algunos minutos de la del reloj.

## Seguridad

No hay servidor ni datos personales. Lo que se guarda en el navegador se revisa al leerlo, y las páginas publicadas llevan una política que solo deja cargar archivos propios. `package.json` fuerza versiones corregidas de tres librerías que Astro trae por dentro (`css-select`, `css-what` y `domutils`).

## Fotos

Son de Wikimedia Commons, con licencia libre. Autoría, licencia y enlace están en `src/datos/fotos.json` y al pie de cada foto en su ficha.

## Licencia

MIT
