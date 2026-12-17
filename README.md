# Formación

Proyectos de aprendizaje y herramientas propias.

## Qué hay

| Carpeta | Qué es | Cómo se abre |
|---|---|---|
| [`editor-cv/`](editor-cv/README.md) | Página para editar un currículum y descargarlo en PDF | https://pmherrar01.github.io/formacion/ |
| [`captacion-web/`](captacion-web/README.md) | Portfolio con tres webs de ejemplo y programa de envío de correos para Mac | `python3 -m http.server 8000 -d captacion-web/portfolio` y entrar en http://localhost:8000 |
| `cv/` | Currículum de Pablo y lista de empresas y ofertas | Doble clic en el PDF |
| `proyectos/DevTrack/` | API con Express y Prisma, y web con React | `npm install` y `npm run dev` en cada una de sus dos carpetas |
| `proyectos/helpdesk/` | API con Spring Boot y web con React | `npm install` y `npm run dev` en `frontend-helpdesk` |
| `proyectos/geestor tareas/` | Gestor de tareas en Laravel, Java y Spring Boot | Ver cada carpeta |
| `proyectos/proyectoAle/` | Base de datos e imágenes de una tienda | |

## Descargarlo en el Mac

### Sin Terminal

1. Entra en https://github.com/pmherrar01/formacion
2. Pulsa **Code → Download ZIP**.
3. Abre el ZIP con doble clic. Sale la carpeta `formacion-main`.

Así se puede ver todo, pero no se pueden subir cambios.

### Con Terminal

La primera vez:

```bash
cd ~/Desktop
git clone https://github.com/pmherrar01/formacion.git
```

Si el Mac pide instalar las herramientas de desarrollo, acepta y repite el segundo comando cuando acabe.

Las demás veces, para traer lo último:

```bash
cd ~/Desktop/formacion
git pull
```

## Lo que no está en GitHub

Este repositorio es público, así que esto se queda fuera y hay que copiarlo a mano de un ordenador a otro:

| Qué | Dónde va | Para qué hace falta |
|---|---|---|
| `contactos.csv` y `mensajes/` | `captacion-web/envio/` | Enviar los correos de captación |
| `cv_n/` | `cv/` | Documentos privados |
| `.env` | `proyectos/DevTrack/devtrack-api/` | Arrancar la API. Lleva `SERVERPORT`, `DATABASE_URL` y `JWT_SECRET` |

Las carpetas `node_modules/` tampoco están: las crea `npm install`.

## Publicar cambios del editor

Se explica en [su guía](editor-cv/README.md#publicarlo-en-github-pages).
