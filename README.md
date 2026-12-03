# Tienda de cartas Pokémon

Tienda online de cartas Pokémon con **todas las colecciones**, imágenes reales y precios de **Cardmarket** en directo (API pública de [TCGdex](https://tcgdex.dev)).

- Los visitantes ven tus cartas en venta, exploran cualquier colección y te envían una solicitud de **compra**, **intercambio** o **cartas + dinero** por WhatsApp o email.
- Precio = precio de Cardmarket elegido (por defecto el más barato) + margen (por defecto 5 %), con un mínimo configurable. Puedes fijar un precio a mano por carta.

## Cómo gestionar la tienda
1. Abre la web y pulsa **Acceso vendedor** (al pie de la página).
2. Busca tus cartas o entra en **Colecciones** y pulsa **+** en las que tengas.
3. En el panel, ajusta cantidad, idioma, estado y precio fijo, y tu WhatsApp/email.
4. Pulsa **Publicar cambios** (la primera vez te pide una clave de GitHub; el panel explica cómo crearla).

Los datos están en `data/inventario.json` y `data/config.json`.
