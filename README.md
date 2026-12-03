# Tienda de cartas Pokémon

Tienda online de cartas Pokémon con **todas las colecciones**, imágenes reales y precios de **Cardmarket** en directo (API pública de [TCGdex](https://tcgdex.dev)).

- Los visitantes ven tus cartas en venta, exploran cualquier colección y te envían una solicitud de **compra**, **intercambio** o **cartas + dinero** por WhatsApp o email.
- Precio = precio de Cardmarket elegido (por defecto el más barato) + margen (por defecto 5 %), con un mínimo configurable. Puedes fijar un precio a mano por carta.

## Cómo gestionar la tienda
1. Abre la web y pulsa **Acceso vendedor** (al pie de la página).
2. Busca tus cartas o entra en **Colecciones** y pulsa **+** en las que tengas.
3. En el panel, ajusta cantidad, idioma, estado y precio fijo, y tu WhatsApp/email.
4. Pulsa **Publicar cambios**.

## Seguridad
- **Acceso vendedor con contraseña.** La primera vez pegas una clave de GitHub (fine-grained, solo este repositorio, solo *Contents: Read and write*, con caducidad) y eliges una contraseña de 10+ caracteres. La clave se guarda **cifrada** en tu navegador (AES-GCM 256, clave derivada con PBKDF2-SHA256 y 600.000 iteraciones) y solo se descifra con tu contraseña.
- Lo que de verdad protege la tienda es esa clave: sin ella nadie puede cambiar nada, aunque abra el panel o lea el código.
- Intentos fallidos con espera creciente, bloqueo automático tras 30 minutos sin uso y botón «Bloquear panel».
- Política de seguridad de contenido (CSP) estricta, sin scripts de terceros, todos los datos externos validados y escapados, y protección contra que otra web incruste la tienda.
- Recomendado: activa la verificación en dos pasos en tu cuenta de GitHub y renueva la clave cuando caduque.

Los datos están en `data/inventario.json` y `data/config.json`.
