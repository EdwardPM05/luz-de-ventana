# Luz de ventana

Tienda de plantas que empieza por tu ventana. Le dices hacia dónde mira, qué hay al frente y a qué distancia va la planta; calcula el sol que entra y ordena el catálogo según lo que vivirá bien ahí.

![El sol entra por la ventana y se ve hasta dónde llega](capturas/ventana.webp)

## Qué tiene

- **Un cuarto que responde.** Cambia la hora, el mes o la ciudad y se ve por dónde entra el sol. La planta se puede arrastrar.
- **Recomendación con motivo.** No solo dice "no": dice que se quemaría porque en junio recibe 4 horas de sol directo y aguanta 2.
- **Catálogo con filtros.** Tamaño, facilidad y si es segura para perros y gatos.
- **Carrito.** Con maceta a elección, envío gratis desde cierto monto y el pedido listo para copiar.
- **Ilustraciones por código.** Las 18 plantas se dibujan en SVG a partir de sus datos. No hay fotos que descargar.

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

En Lima una ventana al norte recibe sol directo sobre todo en junio y julio, y una al este casi todo el año por la mañana. Las pruebas comprueban casos como ese contra valores conocidos.

```bash
npm test
```

## Hecho con

Astro y TypeScript, sin framework en el navegador. Las páginas salen en HTML y solo se manda el código que usa el cuarto y el carrito.

## Lo que hay que saber

- Es una tienda de muestra: precios inventados, sin pagos.
- El cálculo supone una ventana común de 1.6 por 1.3 metros y cielo despejado. La escala de luz y los cuidados de cada planta son una guía general, no un estudio botánico.
- La hora es solar, así que puede diferir algunos minutos de la del reloj.

## Licencia

MIT
