# Flex Six

Página web que muestra el historial de partidas Flex de LoL del grupo.
Solo cuenta las partidas jugadas por al menos 5 de los 6 jugadores.
Muestra campeones, enfrentamientos, duos y los LP que falta a cada uno para Master en Flex.

## Archivos

| Archivo | Para qué sirve |
| --- | --- |
| `index.html` | La página. Es la que se abre. |
| `styles.css` | El diseño. |
| `app.js` | Lee la API de Riot y calcula las estadísticas. |
| `demo.js` | Datos de ejemplo para el botón "Ver ejemplo". |
| `config.js` | Opcional: la llave de Riot. Déjalo vacío. |
| `.nojekyll` | Archivo vacío que GitHub Pages necesita. No lo borres. |

## Cómo subirlo a GitHub Pages

1. Entra a github.com y crea un repositorio nuevo. Ponle `flex-six`. Márcalo **Public**.
2. En el repositorio, pulsa **Add file** y luego **Upload files**.
3. Arrastra **todo el contenido de esta carpeta** (los archivos, no la carpeta).
   Comprueba que `index.html` quede en la raíz, no dentro de otra carpeta.
4. Pulsa **Commit changes**.
5. Entra a **Settings** (arriba), luego **Pages** (menú de la izquierda).
6. En **Source** elige **Deploy from a branch**. En **Branch** elige `main` y `/ (root)`.
   Pulsa **Save**.
7. Espera 1 o 2 minutos. Recarga la página de Pages: arriba aparece el enlace
   `https://TU-USUARIO.github.io/flex-six/`.

## Cómo usarla

1. Abre el enlace.
2. Pulsa **Conectar datos**.
3. Pega tu llave de Riot (`RGAPI-...`) y elige el servidor del grupo (por defecto LAS).
4. Pulsa **Analizar partidas**. Tarda 2 o 3 minutos con una llave de desarrollo.
5. Para ver el diseño sin llave, pulsa **Ver ejemplo**.

## Sobre la llave de Riot

- Se saca gratis en <https://developer.riotgames.com>. Caduca cada 24 horas.
- La página la guarda solo en tu navegador, no en el repositorio.
- **No pongas la llave en `config.js` si el repositorio es público.** Cualquiera la vería
  y Riot la bloquea. Si quieres usarla así, deja el repositorio privado.
- Las llamadas van directo del navegador a Riot. Riot permite esto, no hace falta servidor.

## Límites

- La llave de desarrollo permite unas 100 lecturas cada 2 minutos. Por eso el límite de velocidad
  y la caché en el navegador.
- Si la carga se corta, pulsa **Analizar partidas** otra vez: lo ya leído queda guardado.
