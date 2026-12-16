# Captación de clientes web

Material para ofrecer webs a negocios de Extremadura que no tienen, o que la tienen caída o muy antigua: un portfolio con tres webs de ejemplo, 178 negocios con un mensaje para cada uno y un programa de envío para Mac.

## Por dónde empezar

1. [Publica el portfolio](#1-publicar-el-portfolio) en Cloudflare Pages.
2. [Llama y pide permiso](#2-llamar-y-pedir-permiso), empezando por los de prioridad A.
3. [Envía el mensaje](#3-enviar-desde-el-mac) a los que digan que sí.

No mandes los correos sin haber llamado antes. [Aquí está el motivo](#por-qué-hay-que-pedir-permiso).

## Qué hay en cada carpeta

| Ruta | Qué es | ¿Se sube a GitHub? |
|---|---|---|
| `portfolio/index.html` | Tu página, con los tres ejemplos y tu contacto | Sí |
| `portfolio/casa-rural/`, `restaurante/`, `rutas/` | Las webs de ejemplo. Los negocios son inventados | Sí |
| `portfolio/img/`, `portfolio/fonts/` | Fotos y tipografías | Sí |
| `envio/Enviar correos.command` | Lo que se abre con doble clic en el Mac | Sí |
| `envio/enviar.py` | El programa | Sí |
| `envio/contactos.csv` | Los 178 negocios | **No** |
| `envio/mensajes/` | Un archivo de texto por negocio | **No** |
| `envio/config.ini`, `enviados.csv`, `bajas.txt` | Los crea el programa al usarlo | **No** |

Lo que no se sube está en `.gitignore`, porque son correos y teléfonos de personas. Por eso **clonar el repositorio en otro ordenador no trae los contactos ni los mensajes**: hay que copiar la carpeta `captacion-web` entera con un USB, AirDrop o similar. Haz también una copia de seguridad, porque GitHub no la tiene.

## 1. Publicar el portfolio

Es gratis en [Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/direct-upload/).

1. Crea una cuenta en https://dash.cloudflare.com
2. Entra en Workers & Pages → Create → Pages y elige subir los archivos (drag and drop).
3. Pon un nombre corto, por ejemplo `pabloherrera`. Si está libre, la dirección será `https://pabloherrera.pages.dev`.
4. Arrastra la carpeta `portfolio` y publica.
5. Abre la dirección en el móvil y prueba las tres webs.

Para cambiar algo, edita los archivos y vuelve a subir la carpeta al mismo proyecto. Un proyecto creado así no se puede conectar después a GitHub; para eso habría que crear otro.

### Ver y editar las webs en tu ordenador

```bash
python3 -m http.server 8000 -d portfolio
```

Después abre http://localhost:8000. Cada web es un solo `index.html` con su CSS y su JavaScript dentro; no hay nada que instalar ni compilar.

- Tus datos de contacto y tus condiciones están en `portfolio/index.html`. Ahora dice que das presupuesto cerrado y que el dominio y el alojamiento quedan a nombre del cliente. Cámbialo si no vas a trabajar así.
- Las fotos de las webs que salen en la portada (`img/cap-*.webp`) son capturas. Si cambias el diseño de un ejemplo, hay que volver a hacerlas.
- Las fotos son de Wikimedia Commons y su licencia obliga a citar al autor. No quites los créditos del pie.
- Los formularios no envían nada: enseñan el mensaje que recibiría el negocio.

## 2. Llamar y pedir permiso

Antes de llamar, abre la web del negocio. Se revisaron el 16 de diciembre de 2026 y alguna puede estar arreglada.

> Hola, buenas. Soy Pablo Herrera, programador web, de Cáceres. Es una llamada comercial, treinta segundos.
> He visto que [la web no abre / en la ficha de Turismo no sale web]. Hago webs y tengo tres ejemplos para enseñar.
> ¿Os los mando por correo y los miráis cuando podáis?

- **Dicen que sí:** confirma el correo y apúntalo con la opción 3 del programa, con el nombre de quien te ha atendido.
- **Dicen que no:** «Sin problema, no os llamo más». Apúntalo con la opción 6.
- **No lo cogen:** prueba otro día y a otra hora. A los restaurantes, mejor fuera de las horas de comida.

### Cómo leer `contactos.csv`

Se abre con Numbers o Excel. El separador es el punto y coma.

| Columna | Qué significa |
|---|---|
| `n` | Número del negocio. Es el que pide el programa |
| `prioridad` | **A** (60): casi siempre la web no funciona y se explica en una frase. **B** (78): no tienen web, o es antigua. **C** (40): apartamentos sueltos y casos menos claros |
| `motivo` | Qué le pasa: no tiene web, caída, antigua, con aviso de seguridad... |
| `web_actual` | La web que tenían puesta, si había |
| `ficha` | Su página en Turismo de Extremadura, donde están los datos |
| `fuente` | De dónde sale. 134 son de Turismo de Extremadura y 44 de OpenStreetMap |
| `permiso` | Vacía, o `si` cuando te autorizan. **Sin `si` no se envía** |
| `notas` | Lo que quieras. La opción 3 apunta aquí la fecha y quién dio permiso |
| `mensaje` | El archivo de `mensajes/` que le toca |

Los de OpenStreetMap son menos seguros: confirma que el negocio sigue abierto. Hay 6 sin teléfono.

### Cómo son los mensajes

Cada archivo de `mensajes/` lleva el asunto en la primera línea y debajo el texto. Cuenta qué le pasa a ese negocio, quién eres, qué le harías y enseña los tres ejemplos. Se edita con cualquier editor. Solo hay que respetar dos cosas:

- La primera línea empieza por `Asunto:`.
- `{{WEB}}` se deja como está. El programa lo cambia por la dirección de tu portfolio.

No quites el último párrafo, el que dice que es un mensaje comercial y cómo darse de baja: es obligatorio.

Algunos mensajes hablan de la época del año. Revísalos si los envías más tarde: 034, 051, 057, 100, 104 y 134.

### Añadir un negocio

1. Crea un archivo en `mensajes/`, por ejemplo `179-nombre.txt`, copiando otro parecido.
2. Añade una fila en `contactos.csv` con un `n` nuevo, el correo y el nombre de ese archivo en `mensaje`.

## 3. Enviar desde el Mac

### La primera vez

1. Copia la carpeta `captacion-web` al Mac.
2. En tu cuenta de Google activa la verificación en dos pasos y crea una [contraseña de aplicación](https://myaccount.google.com/apppasswords). La normal no sirve.
3. Haz doble clic en `Enviar correos.command`. Si falta Python, te ofrece instalarlo.
4. Escribe tu Gmail y la dirección del portfolio cuando te los pida.
5. Usa la opción 4 para mandarte una prueba. Mírala en el móvil y pulsa los enlaces.

El programa se ha probado en Linux con un servidor de correo falso, no en un Mac ni con Gmail de verdad. No te saltes la prueba.

### El menú

| Opción | Qué hace |
|---|---|
| 1 | Lista de negocios y en qué estado está cada uno |
| 2 | Lee un mensaje antes de enviarlo |
| 3 | Apunta que te han dado permiso |
| 4 | Te manda a ti el mensaje que elijas |
| 5 | Comprueba que tus tres webs abren, enseña a quién va a escribir y envía solo si tecleas `enviar` |
| 6 | Apunta una baja. No se le vuelve a escribir |
| 7 | Cambia tu correo o la dirección del portfolio |

No repite a nadie, aunque lo abras varias veces. Espera entre 60 y 150 segundos entre correos y para en 20 al día. Las dos cosas se cambian en `config.ini` (`pausa_min`, `pausa_max`, `max_al_dia`).

Cierra `contactos.csv` en Numbers o Excel antes de usar la opción 3, o se pisarán los cambios.

### Si algo falla

| Qué pasa | Qué hacer |
|---|---|
| El Mac no deja abrir el `.command` | Clic derecho → Abrir. Si sigue igual, Ajustes del Sistema → Privacidad y seguridad → Abrir igualmente |
| Dice que no tienes permiso para ejecutarlo | En Terminal escribe `chmod +x `, arrastra el archivo y pulsa Intro |
| «Google no acepta la contraseña» | Crea otra contraseña de aplicación y pégala |
| «FALLA» junto a una de tus webs | No está publicada o la dirección está mal. Corrígela con la opción 7 |
| Python no encuentra los certificados | Ejecuta `Install Certificates.command`, en Aplicaciones → Python |
| Un envío sale como `dudoso` en `enviados.csv` | Se cortó a medias. Mira en Enviados de Gmail. Si no salió, borra esa línea y se volverá a intentar |
| Un envío sale como `rechazado` | El servidor no acepta esa dirección. Pide otra por teléfono |

La contraseña no se guarda en ningún archivo: si quieres, va al Llavero del Mac. Para borrarla de ahí: `security delete-generic-password -s captacion-web`.

## Por qué hay que pedir permiso

Esto es un resumen de lo que dicen las normas, no el consejo de un abogado.

- **Correo:** la [LSSI](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758), art. 21, prohíbe enviar publicidad por correo si no la han pedido o autorizado antes, y no hace excepción con las empresas. Que el correo sea público no cuenta como permiso. Las multas llegan a 30.000 €, y de 30.001 a 150.000 € si el envío es masivo (arts. 38 y 39).
- **WhatsApp y SMS:** es la misma norma, así que no sirven para saltarse el permiso.
- **Teléfono:** la [Circular 1/2023 de la AEPD](https://www.boe.es/buscar/doc.php?id=BOE-A-2023-15071) admite, en principio, llamar a empresas y autónomos a su contacto profesional. Tienes que decir quién eres y que es una llamada comercial, y dejar que se nieguen.
- **Prefijo 400:** el que se exige desde octubre de 2026 es para [servicios básicos y empresas grandes](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-26698). Puedes llamar desde tu móvil.
- **Bajas:** si alguien la pide, usa la opción 6 y borra su fila y su mensaje. `bajas.txt` conserva solo el correo, para no volver a escribirle.
