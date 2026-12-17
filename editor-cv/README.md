# Editor de currículum

Página para actualizar un currículum desde el móvil o el ordenador y descargarlo en PDF. No necesita servidor ni instalación: son archivos sueltos que se publican en GitHub Pages o en cualquier hosting estático.

## Cómo se usa

1. Abre el enlace privado. Sale el currículum ya relleno.
2. Cambia lo que quieras en los campos, o toca la parte de la hoja que quieras cambiar.
3. Pulsa **Descargar PDF**.

Se pueden añadir, borrar, ordenar y cambiar de columna las secciones, y modificar la foto, el color y la letra. Todo lo que se borra se recupera con **Deshacer**.

Los cambios se guardan solos, pero solo en ese navegador. El PDF descargado sirve de copia: con **Abrir un PDF hecho aquí** se sigue editando en otro dispositivo. Conviene descargarlo siempre al terminar, porque Safari puede borrar lo guardado si pasa una semana sin abrir la página.

## Publicarlo en GitHub Pages

Se publica solo esta carpeta, en una rama aparte llamada `gh-pages`. Desde la raíz del repositorio, con los cambios ya confirmados (`git commit`):

```bash
git subtree split --prefix editor-cv -b gh-pages
git push origin gh-pages
```

Después, en GitHub: **Settings → Pages → Deploy from a branch → `gh-pages` / `(root)` → Save**. En un par de minutos funciona la dirección `https://USUARIO.github.io/REPOSITORIO/`.

Para publicar cambios posteriores se repiten los dos comandos.

Otra opción sin comandos: subir esta carpeta a Cloudflare Pages o Netlify arrastrándola. En ese caso cambia la dirección, pero el final del enlace (`#k=...`) es el mismo.

## El enlace privado

Este repositorio es público, así que el currículum no está a la vista: va cifrado en `cv.enc` (AES-256). La clave es el final del enlace, a partir de `#k=`, y no está en ningún archivo del repositorio. El navegador no la envía al servidor.

- Con el enlace completo se ve el currículum. Sin la clave, sale una plantilla vacía.
- El enlace se copia y se pega, no se escribe a mano: si cambia una sola letra de la clave, no abre. Si eso pasa, la página muestra un recuadro para pegar el mensaje entero.
- **Quien tenga el enlace completo puede leer el currículum.** No hay que publicarlo ni subirlo al repositorio.
- `cv.enc` es solo el punto de partida; los cambios no se escriben ahí. Cuando ya haya un PDF descargado desde el editor, se puede borrar y todo lo demás sigue funcionando. El archivo cifrado seguirá en el historial de git.

## Probarlo en el ordenador

```bash
cd editor-cv
python3 -m http.server 8000
```

Y abrir `http://localhost:8000/`. Haciendo doble clic en `index.html` no funciona.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html`, `estilo.css` | La página y su aspecto |
| `app.js` | Campos, guardado, deshacer y foto |
| `hoja.js` | Dibuja el currículum y lo reparte en páginas A4 |
| `pdf.js` | Pasa la hoja a PDF con texto seleccionable |
| `datos.js` | Iconos y lista de letras disponibles |
| `cv.enc` | Currículum inicial, cifrado |
| `fuentes/`, `lib/` | Tipografías y jsPDF |

Licencias: jsPDF, MIT (`lib/jspdf-LICENCIA.txt`); tipografías, SIL OFL (`fuentes/LICENCIAS-OFL.txt`); iconos Material de Google, Apache 2.0.
