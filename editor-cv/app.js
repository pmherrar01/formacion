'use strict';
/* Pantalla de edición: campos, guardado en el navegador, deshacer y foto. */

const $ = (s) => document.querySelector(s);
const editor = $('#editor');
const medidor = $('#medidor');
const papel = $('#papel');
const nuevoId = () => Math.random().toString(36).slice(2, 9);

const COLORES = {
  '#446696': 'Azul', '#2d6e73': 'Turquesa', '#4c7151': 'Verde', '#8a3b4a': 'Granate',
  '#68528c': 'Violeta', '#46505c': 'Gris', '#e3b7bd': 'Rosa claro',
};
const ICONOS_DATO = {
  telefono: 'Teléfono', correo: 'Correo', lugar: 'Dirección', enlace: 'LinkedIn u otra red', web: 'Página web',
  fecha: 'Fecha de nacimiento', coche: 'Carnet o vehículo', persona: 'Datos personales', titulo: 'Estudios', estrella: 'Otra cosa',
};
// Qué se puede añadir. `clase` cambia los nombres de los campos.
const TIPOS = [
  { nombre: 'Experiencia', titulo: 'Experiencia laboral', tipo: 'fichas', clase: 'trabajo', lado: 'der' },
  { nombre: 'Estudios', titulo: 'Datos académicos', tipo: 'fichas', clase: 'estudio', lado: 'der' },
  { nombre: 'Cursos', titulo: 'Cursos y certificados', tipo: 'fichas', clase: 'estudio', lado: 'der' },
  { nombre: 'Sobre mí', titulo: 'Sobre mí', tipo: 'texto', lado: 'der' },
  { nombre: 'Idiomas', titulo: 'Idiomas', tipo: 'lista', lado: 'izq' },
  { nombre: 'Habilidades', titulo: 'Habilidades', tipo: 'lista', lado: 'izq' },
  { nombre: 'Datos de contacto', titulo: 'Contacto', tipo: 'datos', lado: 'izq' },
  { nombre: 'Otra lista', titulo: '', tipo: 'lista', lado: 'izq' },
  { nombre: 'Otro texto', titulo: '', tipo: 'texto', lado: 'der' },
];
const PALABRAS = {
  trabajo: { uno: 'trabajo', titulo: 'Puesto', lugar: 'Empresa y ciudad', fechas: 'Fechas', texto: 'Qué hacías', ej: '03/2026 - Actualidad' },
  estudio: { uno: 'estudio', titulo: 'Título o curso', lugar: 'Centro y ciudad', fechas: 'Fechas', texto: 'Detalles (si quieres)', ej: '09/2024 - 06/2026' },
};

const SIN_TITULO = { datos: 'Datos de contacto', lista: 'Lista sin título', texto: 'Texto sin título', fichas: 'Sección sin título' };

// ---------- datos ----------

const itemVacio = (tipo) => (tipo === 'datos'
  ? { id: nuevoId(), icono: 'telefono', texto: '' }
  : { id: nuevoId(), titulo: '', lugar: '', fechas: '', texto: '' });

function seccionVacia({ titulo, tipo, clase, lado }) {
  const s = { id: nuevoId(), lado, tipo, titulo };
  if (clase) s.clase = clase;
  if (tipo === 'datos' || tipo === 'fichas') s.items = [itemVacio(tipo)]; else s.texto = '';
  return s;
}

function plantilla() {
  const s = [6, 4, 5, 3, 1, 0].map((i) => seccionVacia(TIPOS[i]));
  s[0].items = ['telefono', 'correo', 'lugar'].map((icono) => ({ ...itemVacio('datos'), icono }));
  return revisar({ secciones: s });
}

/** Deja unos datos leídos de fuera con la forma que espera el editor. */
function revisar(d) {
  const t = (v) => (typeof v === 'string' ? v : '');
  const n = (v, min, max, def) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
  const e = d.estilo || {};
  const f = d.foto;
  return {
    v: 1,
    nombre: t(d.nombre),
    puesto: t(d.puesto),
    foto: f && /^data:image\/(jpeg|png|webp);base64,/.test(f.src)
      ? { src: f.src, x: n(f.x, 0, 1, 0.5), y: n(f.y, 0, 1, 0.5), z: n(f.z, 1, 3, 1), forma: f.forma === 'redonda' ? 'redonda' : 'recta' }
      : null,
    estilo: {
      color: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color.toLowerCase() : '#446696',
      letra: Object.hasOwn(LETRAS, e.letra) ? e.letra : 'original',
      tamano: Object.hasOwn(TAMANOS, e.tamano) ? e.tamano : 'm',
      ajustar: e.ajustar !== false,
    },
    secciones: (Array.isArray(d.secciones) ? d.secciones : [])
      .filter((s) => s && ['texto', 'lista', 'datos', 'fichas'].includes(s.tipo))
      .map((s) => {
        const r = { id: nuevoId(), lado: s.lado === 'izq' ? 'izq' : 'der', tipo: s.tipo, titulo: t(s.titulo) };
        const items = Array.isArray(s.items) ? s.items.filter(Boolean) : [];
        if (s.tipo === 'datos') r.items = items.map((i) => ({ id: nuevoId(), icono: Object.hasOwn(ICONOS, i.icono) ? i.icono : 'estrella', texto: t(i.texto) }));
        else if (s.tipo === 'fichas') {
          r.clase = Object.hasOwn(PALABRAS, s.clase) ? s.clase : 'trabajo';
          r.items = items.map((i) => ({ id: nuevoId(), titulo: t(i.titulo), lugar: t(i.lugar), fechas: t(i.fechas), texto: t(i.texto) }));
        } else r.texto = t(s.texto);
        return r;
      }),
  };
}

function copiar({ foto, ...resto }) {
  return { ...JSON.parse(JSON.stringify(resto)), foto: foto && { ...foto } };
}

let cv;
let original = null; // función que vuelve a traer el currículum del enlace
let hueco = 'cv:nuevo'; // dónde se guarda en este navegador
const abiertas = new Set();

// ---------- enlace privado ----------

const deBase64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Saca la clave de un enlace o de un mensaje entero. Al pasar por un chat, al enlace se le pueden
    pegar signos o texto al final, o cambiarle los guiones: la clave son siempre 43 caracteres. */
function claveDe(texto) {
  let t = texto;
  try { t = decodeURIComponent(texto); } catch { /* ya venía sin codificar */ }
  t = t.replace(/[\s\u00ad\u200b-\u200f\u2060\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-');
  return t.match(/[#?&]k=([\w-]{43})/)?.[1] || '';
}

async function traerOriginal(clave) {
  const r = await fetch('cv.enc', { cache: 'no-cache' });
  if (!r.ok) throw new Error('red');
  const b = new Uint8Array(await r.arrayBuffer());
  const k = await crypto.subtle.importKey('raw', deBase64(clave), 'AES-GCM', false, ['decrypt']);
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
  return revisar(JSON.parse(new TextDecoder().decode(claro)));
}

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const leerCV = (k) => { try { return revisar(JSON.parse(localStorage.getItem(k))); } catch { return null; } };

async function abrir() {
  const delEnlace = claveDe(location.hash);
  const claves = [...new Set([delEnlace, leer('cv:clave')].filter(Boolean))];
  let fallo = location.hash.length > 1 && !delEnlace ? 'Al enlace le falta un trozo.' : '';
  for (const clave of claves) {
    const k = `cv:${clave.slice(0, 8)}`;
    const guardado = leerCV(k);
    try {
      cv = guardado || await traerOriginal(clave);
    } catch (e) {
      console.error(e);
      fallo ||= e.message === 'red' || e instanceof TypeError
        ? 'No se ha podido cargar el currículum. Mira si tienes conexión y recarga la página.'
        : 'Alguna letra del enlace ha cambiado por el camino.';
      continue;
    }
    fallo = '';
    hueco = k;
    original = () => traerOriginal(clave);
    try { localStorage.setItem('cv:clave', clave); } catch { /* sin guardado se puede seguir */ }
    break;
  }
  cv ||= leerCV(hueco) || plantilla();
  return fallo;
}

// ---------- guardar y deshacer ----------

let espera = 0;
function guardarYa() {
  if (!espera) return;
  clearTimeout(espera);
  espera = 0;
  const e = $('#estado');
  try {
    localStorage.setItem(hueco, JSON.stringify(cv));
    e.textContent = 'Guardado';
    e.classList.remove('mal');
  } catch {
    e.textContent = 'Aquí no se puede guardar. Descarga el PDF antes de salir.';
    e.classList.add('mal');
  }
}

const pasado = [];
let seguido = { campo: '', hora: 0 };

/** Llamar antes de cambiar algo. Lo que se escribe seguido en un campo cuenta como un solo paso. */
function recordar(campo = '') {
  const ahora = Date.now();
  const junto = campo && campo === seguido.campo && ahora - seguido.hora < 1500;
  seguido = { campo, hora: ahora };
  if (junto) return;
  pasado.push(copiar(cv));
  if (pasado.length > 80) pasado.shift();
  $('#deshacer').disabled = false;
}

function cambiado() {
  clearTimeout(espera);
  espera = setTimeout(guardarYa, 350);
  pintar();
}

function deshacer() {
  if (!pasado.length) return;
  cv = pasado.pop();
  seguido = { campo: '', hora: 0 };
  $('#deshacer').disabled = !pasado.length;
  quitarAviso();
  dibujar();
  cambiado();
}

/** Cambio de estructura: se recuerda, se aplica y se vuelve a dibujar el editor. */
function cambiar(fn) {
  recordar();
  fn();
  dibujar();
  cambiado();
}

let relojAviso = 0;
function quitarAviso() {
  clearTimeout(relojAviso);
  $('#aviso').hidden = true;
}
function aviso(texto, boton, accion, segundos = 8) {
  quitarAviso();
  const a = $('#aviso');
  const b = a.querySelector('button');
  a.hidden = false;
  a.classList.toggle('solo', !boton);
  a.querySelector('span').textContent = texto;
  b.hidden = !boton;
  b.textContent = boton || '';
  b.onclick = () => { quitarAviso(); accion(); };
  relojAviso = setTimeout(quitarAviso, segundos * 1000);
}

// ---------- vista de la hoja ----------

let turno = Promise.resolve();
const enTurno = (fn) => {
  const p = turno.then(fn);
  turno = p.catch(() => {});
  return p;
};
let pendiente = false;
let habiaSimbolos = false;

function pintar() {
  if (pendiente) return;
  pendiente = true;
  enTurno(async () => {
    await new Promise((f) => setTimeout(f, 60));
    pendiente = false;
    const n = await componer(cv, medidor);
    papel.style.setProperty('--t', medidor.style.getPropertyValue('--t'));
    papel.replaceChildren(...[...medidor.children].map((h) => {
      const m = crea('div', 'marco');
      m.append(h.cloneNode(true));
      return m;
    }));
    escalar();
    $('#paginas').textContent = n === 1 ? 'Ocupa una página.' : `Ocupa ${n} páginas.`;
    const { foto, ...texto } = cv;
    const simbolos = JSON.stringify(texto).normalize('NFC').replace(/\s/g, ' ').search(SIN_DIBUJO) >= 0;
    if (simbolos && !habiaSimbolos) aviso('Los emojis y algunos símbolos no salen en el PDF.');
    habiaSimbolos = simbolos;
  }).catch((e) => { console.error(e); aviso('No se ha podido dibujar la hoja. Recarga la página.'); });
}

function escalar() {
  const ancho = Math.min(794, papel.clientWidth);
  if (!ancho) return;
  for (const m of papel.children) {
    m.style.width = `${ancho}px`;
    m.style.height = `${ancho * 1123 / 794}px`;
    m.firstChild.style.transform = `scale(${ancho / 794})`;
  }
}

function ver(vista) {
  document.body.dataset.vista = vista;
  for (const b of document.querySelectorAll('[data-ver]')) b.setAttribute('aria-pressed', b.dataset.ver === vista);
  if (vista === 'hoja') { escalar(); scrollTo(0, 0); }
}

/** Abre el campo que corresponde a lo que se ha tocado en la hoja. */
function irA(ir) {
  const [a, b, linea] = ir.split('/');
  const campo = b ? `${a}/${b}` : a;
  ver('editar');
  abiertas.add(b ? a : 'inicio');
  if (b?.includes('.')) abiertas.add(b.split('.')[0]);
  dibujar();
  const e = editor.querySelector(`[data-campo="${campo}"]`);
  if (!e) return;
  e.focus({ preventScroll: true });
  if (linea !== undefined && e.setSelectionRange) {
    const antes = e.value.split('\n').slice(0, Number(linea)).join('\n').length;
    const i = Number(linea) ? antes + 1 : 0;
    const f = e.value.indexOf('\n', i);
    e.setSelectionRange(f < 0 ? e.value.length : f, f < 0 ? e.value.length : f);
  }
  e.scrollIntoView({ block: 'center' });
}

/** En pantallas anchas, la hoja acompaña al campo que se está escribiendo. */
function acompanar(campo) {
  const e = papel.querySelector(`[data-ir="${campo}"],[data-ir^="${campo}/"]`);
  if (!e || papel.scrollHeight <= papel.clientHeight) return;
  const c = papel.getBoundingClientRect();
  const r = e.getBoundingClientRect();
  if (r.top < c.top || r.bottom > c.bottom) papel.scrollTop += r.top - c.top - c.height / 3;
}

// ---------- piezas del editor ----------

function h(etiqueta, props, ...hijos) {
  const e = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...hijos.flat().filter((x) => x != null && x !== false));
  return e;
}

const DIBUJOS = { sube: 'M5 14l7-7 7 7', baja: 'M5 10l7 7 7-7', quita: 'M6 6l12 12M18 6L6 18' };
function mini(dibujo, texto, foco, accion, apagado) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(s.namespaceURI, 'path');
  p.setAttribute('d', DIBUJOS[dibujo]);
  s.append(p);
  return h('button', { type: 'button', class: 'mini', 'aria-label': texto, title: texto, 'data-foco': foco, onclick: accion, disabled: !!apagado }, s);
}

const boton = (texto, clase, accion, extra) => h('button', { type: 'button', class: clase, onclick: accion, ...extra }, texto);

function ajustarAlto(t) {
  t.style.height = 'auto';
  t.style.height = `${t.scrollHeight + 2}px`;
}

function campo(obj, clave, ruta, etiqueta, { largo, pista, ej, alEscribir } = {}) {
  const e = h(largo ? 'textarea' : 'input', {
    type: largo ? null : 'text', rows: largo ? 2 : null, value: obj[clave], placeholder: ej, 'data-campo': ruta,
    autocomplete: 'off', spellcheck: 'true', lang: 'es',
    oninput: () => {
      recordar(ruta);
      obj[clave] = e.value;
      if (largo) ajustarAlto(e);
      alEscribir?.(e.value);
      cambiado();
    },
  });
  return h('label', null, h('span', null, etiqueta), pista && h('small', null, pista), e);
}

function mover(lista, i, paso) {
  const j = i + paso;
  [lista[i], lista[j]] = [lista[j], lista[i]];
}

/** Tarjeta que se abre y se cierra. El contenido solo se crea si está abierta. */
function carta(id, titulo, cuerpo, { clase = 'carta', botones = [] } = {}) {
  const abierta = abiertas.has(id);
  const t = h('span', { 'data-titulo': id }, titulo);
  return h('div', { class: clase, 'data-carta': id },
    h('div', { class: 'cab' },
      h('button', {
        type: 'button', class: 'abre', 'aria-expanded': String(abierta), 'data-foco': `${id}:abre`,
        onclick: () => { if (!abiertas.delete(id)) abiertas.add(id); dibujar(); },
      }, t), ...botones),
    abierta && h('div', { class: 'cuerpo' }, cuerpo()));
}

const retitular = (id, texto) => { editor.querySelector(`[data-titulo="${id}"]`).textContent = texto; };

function abrirYEnfocar(ids, foco) {
  ids.forEach((i) => abiertas.add(i));
  dibujar();
  const e = editor.querySelector(`[data-campo="${foco}"]`);
  e?.focus({ preventScroll: true });
  e?.closest('[data-carta]').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}

function tarjetaSeccion(sec, vecinas) {
  const i = vecinas.indexOf(sec);
  const nombre = () => sec.titulo.trim() || SIN_TITULO[sec.tipo];
  const intercambia = (otra) => cambiar(() => {
    const [a, b] = [cv.secciones.indexOf(sec), cv.secciones.indexOf(otra)];
    [cv.secciones[a], cv.secciones[b]] = [otra, sec];
  });
  return carta(sec.id, nombre(), () => [
    campo(sec, 'titulo', `${sec.id}/titulo`, 'Título de la sección', { alEscribir: () => retitular(sec.id, nombre()) }),
    ...contenido(sec),
    h('div', { class: 'acciones' },
      boton(sec.lado === 'izq' ? 'Pasar a la derecha' : 'Pasar a la izquierda', 'suave', () => cambiar(() => {
        sec.lado = sec.lado === 'izq' ? 'der' : 'izq';
      }), { 'data-foco': `${sec.id}:lado` }),
      boton('Borrar sección', 'borra', () => {
        const n = nombre();
        cambiar(() => cv.secciones.splice(cv.secciones.indexOf(sec), 1));
        aviso(`Has borrado «${n}».`, 'Deshacer', deshacer);
      })),
  ], {
    botones: [
      mini('sube', `Subir ${nombre()}`, `${sec.id}:sube`, () => intercambia(vecinas[i - 1]), i === 0),
      mini('baja', `Bajar ${nombre()}`, `${sec.id}:baja`, () => intercambia(vecinas[i + 1]), i === vecinas.length - 1),
    ],
  });
}

function contenido(sec) {
  if (sec.tipo === 'texto') return [campo(sec, 'texto', `${sec.id}/texto`, 'Texto', { largo: true })];
  if (sec.tipo === 'lista') return [campo(sec, 'texto', `${sec.id}/texto`, 'Puntos de la lista', { largo: true, pista: 'Cada línea es un punto. Pulsa Intro para añadir otro.' })];
  if (sec.tipo === 'datos') {
    return [
      ...sec.items.map((d, i) => h('div', { class: 'dato-edit' },
        h('select', {
          'aria-label': 'Tipo de dato', 'data-foco': `${d.id}:icono`,
          onchange: (e) => { recordar(); d.icono = e.target.value; cambiado(); },
        }, Object.entries(ICONOS_DATO).map(([v, n]) => h('option', { value: v, selected: v === d.icono }, n))),
        mini('sube', 'Subir este dato', `${d.id}:sube`, () => cambiar(() => mover(sec.items, i, -1)), i === 0),
        mini('baja', 'Bajar este dato', `${d.id}:baja`, () => cambiar(() => mover(sec.items, i, 1)), i === sec.items.length - 1),
        mini('quita', 'Borrar este dato', '', () => {
          cambiar(() => sec.items.splice(i, 1));
          aviso('Dato borrado.', 'Deshacer', deshacer);
        }),
        h('input', {
          type: 'text', value: d.texto, 'aria-label': 'Dato', 'data-campo': `${sec.id}/${d.id}.texto`, autocomplete: 'off',
          oninput: (e) => { recordar(d.id); d.texto = e.target.value; cambiado(); },
        }))),
      boton('Añadir dato', 'mas', () => {
        const d = { ...itemVacio('datos'), icono: 'estrella' };
        cambiar(() => sec.items.push(d));
        abrirYEnfocar([], `${sec.id}/${d.id}.texto`);
      }),
    ];
  }
  const p = PALABRAS[sec.clase];
  return [
    boton(`Añadir ${p.uno}`, 'mas', () => {
      const f = itemVacio('fichas');
      cambiar(() => sec.items.unshift(f)); // lo más reciente va arriba
      abrirYEnfocar([f.id], `${sec.id}/${f.id}.titulo`);
    }),
    h('div', null, sec.items.map((f, i) => {
      const nombre = () => f.titulo.trim() || `${p.uno[0].toUpperCase()}${p.uno.slice(1)} sin nombre`;
      const ruta = `${sec.id}/${f.id}`;
      return carta(f.id, nombre(), () => [
        campo(f, 'titulo', `${ruta}.titulo`, p.titulo, { alEscribir: () => retitular(f.id, nombre()) }),
        campo(f, 'lugar', `${ruta}.lugar`, p.lugar),
        campo(f, 'fechas', `${ruta}.fechas`, p.fechas, { ej: p.ej }),
        campo(f, 'texto', `${ruta}.texto`, p.texto, { largo: true, pista: 'Cada línea es un punto.' }),
        h('div', { class: 'acciones' }, boton(`Borrar ${p.uno}`, 'borra', () => {
          const n = nombre();
          cambiar(() => sec.items.splice(sec.items.indexOf(f), 1));
          aviso(`Has borrado «${n}».`, 'Deshacer', deshacer);
        })),
      ], {
        clase: 'sub',
        botones: [
          mini('sube', `Subir ${nombre()}`, `${f.id}:sube`, () => cambiar(() => mover(sec.items, i, -1)), i === 0),
          mini('baja', `Bajar ${nombre()}`, `${f.id}:baja`, () => cambiar(() => mover(sec.items, i, 1)), i === sec.items.length - 1),
        ],
      });
    })),
  ];
}

// ---------- foto ----------

function editorFoto() {
  const elegir = (texto) => boton(texto, 'suave', () => $('#elige-foto').click(), { 'data-campo': 'foto' });
  if (!cv.foto) return h('div', { class: 'campo' }, h('span', null, 'Foto'), h('div', { class: 'acciones' }, elegir('Poner una foto')));
  const { foto } = cv;
  const img = h('img', { src: foto.src, alt: '' });
  const caja = h('div', {
    class: `recorte ${foto.forma}`, tabindex: '0', role: 'img', 'data-foco': 'recorte',
    'aria-label': 'Encuadre de la foto. Se mueve arrastrando o con las flechas.',
  }, img);
  const ancho = 118;
  const colocar = () => {
    if (!img.naturalWidth) return;
    const e = encuadre(foto, img.naturalWidth, img.naturalHeight);
    const k = ancho / e.w;
    caja.style.height = `${e.h * k}px`;
    img.style.width = `${img.naturalWidth * k}px`;
    img.style.transform = `translate(${-e.x * k}px, ${-e.y * k}px)`;
  };
  const desplazar = (dx, dy) => {
    const e = encuadre(foto, img.naturalWidth, img.naturalHeight);
    const k = ancho / e.w;
    const pon = (eje, d, libre) => { if (libre > 0.5) foto[eje] = Math.min(1, Math.max(0, foto[eje] - d / k / libre)); };
    recordar('foto');
    pon('x', dx, img.naturalWidth - e.w);
    pon('y', dy, img.naturalHeight - e.h);
    colocar();
    cambiado();
  };
  img.addEventListener('load', colocar);
  let pos = null;
  caja.addEventListener('pointerdown', (e) => { pos = [e.clientX, e.clientY]; caja.setPointerCapture(e.pointerId); });
  caja.addEventListener('pointermove', (e) => {
    if (!pos) return;
    desplazar(e.clientX - pos[0], e.clientY - pos[1]);
    pos = [e.clientX, e.clientY];
  });
  for (const t of ['pointerup', 'pointercancel']) caja.addEventListener(t, () => { pos = null; });
  caja.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key];
    if (d) { e.preventDefault(); desplazar(...d); }
  });
  return h('div', { class: 'campo' }, h('span', null, 'Foto'),
    h('div', { class: 'foto-edit' }, caja, h('div', null,
      h('div', { class: 'acciones' }, elegir('Cambiar foto'), boton('Quitar', 'borra', () => {
        cambiar(() => { cv.foto = null; });
        aviso('Foto quitada.', 'Deshacer', deshacer);
      })),
      h('label', null, 'Acercar', h('input', {
        type: 'range', min: 1, max: 3, step: 0.02, value: foto.z,
        oninput: (e) => { recordar('foto'); foto.z = Number(e.target.value); colocar(); cambiado(); },
      })),
      h('small', null, 'Arrastra la foto para centrarla.'))),
    radios('forma', [['recta', 'Rectangular'], ['redonda', 'Redonda']], foto.forma, (v) => cambiar(() => { foto.forma = v; })));
}

async function ponerFoto(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const i = await cargarImagen(url);
    const k = Math.min(1, 1100 / Math.max(i.naturalWidth, i.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k);
    c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(i, 0, 0, c.width, c.height);
    const src = c.toDataURL('image/jpeg', 0.9);
    cambiar(() => { cv.foto = { src, x: 0.5, y: 0.3, z: 1, forma: cv.foto?.forma || 'recta' }; });
  } catch {
    aviso('No se puede abrir esa imagen. Prueba con una foto en JPG o PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ---------- aspecto ----------

function radios(nombre, opciones, actual, alElegir, vestir, extra) {
  return h('div', { class: 'opciones', role: 'radiogroup' }, opciones.map(([v, texto]) => {
    const s = h('span', null, texto);
    vestir?.(s, v);
    return h('label', null, h('input', {
      type: 'radio', name: nombre, value: v, checked: v === actual, 'aria-label': texto, 'data-foco': `${nombre}:${v}`, onchange: () => alElegir(v),
    }), s);
  }), extra || []);
}

function aspecto() {
  const e = cv.estilo;
  const pon = (k) => (v) => cambiar(() => { e[k] = v; });
  return [
    h('div', { class: 'campo' }, h('span', null, 'Color'),
      radios('color', Object.entries(COLORES), e.color, pon('color'), (s, v) => { s.className = 'color'; s.style.background = v; },
        h('label', { class: 'otro-color' }, h('input', {
          type: 'color', value: e.color, 'aria-label': 'Otro color',
          oninput: (ev) => { recordar('color'); e.color = ev.target.value; cambiado(); },
          onchange: () => dibujar(),
        }), 'Otro color'))),
    h('div', { class: 'campo' }, h('span', null, 'Letra'),
      radios('letra', Object.entries(LETRAS).map(([k, v]) => [k, v.nombre]), e.letra, pon('letra'), (s, v) => { s.style.fontFamily = LETRAS[v].familias[0]; })),
    h('div', { class: 'campo' }, h('span', null, 'Tamaño de la letra'),
      radios('tamano', [['s', 'Pequeña'], ['m', 'Normal'], ['l', 'Grande']], e.tamano, pon('tamano'))),
    h('label', { class: 'si-no' }, h('input', { type: 'checkbox', checked: e.ajustar, 'data-foco': 'ajustar', onchange: (ev) => pon('ajustar')(ev.target.checked) }),
      h('span', null, 'Intentar que quepa en una página. Si hace falta, la letra se hace algo más pequeña.')),
  ];
}

// ---------- si el enlace llega mal ----------

let problema = '';
function pedirEnlace() {
  const e = h('textarea', { rows: 3, 'data-campo': 'enlace', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
  const probar = () => {
    const clave = claveDe(e.value);
    if (!clave) { aviso('Ahí no está el enlace entero. Copia el mensaje completo y pégalo otra vez.'); return; }
    if (location.hash === `#k=${clave}`) location.reload(); else location.hash = `k=${clave}`; // al cambiar se recarga sola
  };
  return h('div', { class: 'carta problema', role: 'alert' },
    h('h2', null, 'No se ha abierto tu currículum'),
    h('p', null, problema),
    h('label', null, h('span', null, 'Pega aquí el enlace'),
      h('small', null, 'Copia el mensaje entero donde te lo mandaron y pégalo. No lo escribas a mano.'), e),
    h('div', { class: 'acciones' }, boton('Abrir mi currículum', 'pri', probar), boton('Abrir un PDF hecho aquí', 'suave', () => $('#elige-pdf').click())));
}

// ---------- dibujar el editor ----------

function dibujar() {
  const act = document.activeElement;
  const foco = editor.contains(act) && (act.dataset.foco || act.dataset.campo);
  const antes = foco ? act.getBoundingClientRect().top : 0;
  const alto = scrollY;
  const lado = (l) => cv.secciones.filter((s) => s.lado === l);
  const grupo = (l, texto) => {
    const ss = lado(l);
    return ss.length ? [h('h2', { class: 'grupo' }, texto), ...ss.map((s) => tarjetaSeccion(s, ss))] : [];
  };

  editor.replaceChildren(...[
    ...(problema ? [pedirEnlace()] : []),
    carta('inicio', 'Nombre y foto', () => [
      campo(cv, 'nombre', 'nombre', 'Nombre y apellidos'),
      campo(cv, 'puesto', 'puesto', 'Frase debajo del nombre', { pista: 'Si no la quieres, déjala vacía.', ej: 'Ventas y atención al cliente' }),
      editorFoto(),
    ]),
    ...grupo('izq', 'Columna izquierda'),
    ...grupo('der', 'Columna derecha'),
    h('div', { class: 'carta nueva', 'data-carta': 'nueva' },
      h('button', {
        type: 'button', class: 'abre-nueva', 'aria-expanded': String(abiertas.has('nueva')), 'data-foco': 'nueva:abre',
        onclick: () => { if (!abiertas.delete('nueva')) abiertas.add('nueva'); dibujar(); },
      }, '+ Añadir una sección'),
      abiertas.has('nueva') && h('div', { class: 'tipos' }, TIPOS.map((t) => boton(t.nombre, '', () => {
        const s = seccionVacia(t);
        abiertas.delete('nueva');
        cambiar(() => cv.secciones.push(s));
        const dentro = s.items ? `${s.items[0].id}.${s.tipo === 'datos' ? 'texto' : 'titulo'}` : 'texto';
        abrirYEnfocar([s.id, ...(s.items || []).map((i) => i.id)], `${s.id}/${t.titulo ? dentro : 'titulo'}`);
      })))),
    h('h2', { class: 'grupo' }, 'Diseño'),
    carta('aspecto', 'Color y letra', aspecto),
    h('div', { class: 'final' },
      h('p', null, 'Los cambios se guardan solos en este dispositivo. Para seguir en otro, o para tener una copia, descarga el PDF: luego puedes abrirlo aquí y continuar.'),
      boton('Abrir un PDF hecho aquí', '', () => $('#elige-pdf').click()),
      original && boton('Volver al currículum original', '', async () => {
        try {
          const o = await original();
          cambiar(() => { cv = o; });
          aviso('Has vuelto al original.', 'Deshacer', deshacer);
        } catch {
          aviso('No se ha podido cargar. Mira si tienes conexión.');
        }
      }),
      boton('Empezar de cero', '', () => {
        cambiar(() => { cv = plantilla(); });
        aviso('Currículum vacío.', 'Deshacer', deshacer);
      })),
  ]);

  editor.querySelectorAll('textarea').forEach(ajustarAlto);
  scrollTo(0, alto);
  if (!foco) return;
  let e = editor.querySelector(`[data-foco="${foco}"],[data-campo="${foco}"]`);
  if (e?.disabled) e = e.parentElement.querySelector('.mini:not(:disabled),.abre');
  if (!e) return;
  scrollBy(0, e.getBoundingClientRect().top - antes);
  e.focus({ preventScroll: true });
}

// ---------- descargar y abrir ----------

async function bajar() {
  const botones = document.querySelectorAll('[data-bajar]');
  botones.forEach((b) => { b.disabled = true; });
  try {
    const copia = copiar(cv);
    const blob = await enTurno(() => hacerPDF(copia, medidor));
    const archivo = `CV ${limpio(cv.nombre).replace(/[\\/:*?"<>|]/g, '').trim()}`.trim() + '.pdf';
    const a = h('a', { href: URL.createObjectURL(blob), download: archivo });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    const f = new File([blob], archivo, { type: 'application/pdf' });
    const comparte = navigator.canShare?.({ files: [f] });
    aviso(`PDF descargado: ${archivo}`, comparte && 'Compartir', () => navigator.share({ files: [f] }).catch(() => {}), 12);
  } catch (e) {
    console.error(e);
    aviso('No se ha podido hacer el PDF. Mira si tienes conexión y prueba otra vez.');
  } finally {
    botones.forEach((b) => { b.disabled = false; });
  }
}

async function abrirPDF(archivo) {
  const d = await leerPDF(archivo);
  if (!d) {
    aviso('Ese PDF no se puede abrir aquí. Solo sirven los que se descargan desde esta página.');
    return;
  }
  problema = '';
  cambiar(() => { cv = revisar(d); });
  aviso('Currículum abierto.', 'Deshacer', deshacer);
}

// ---------- arranque ----------

function alElegirArchivo(id, fn) {
  $(id).addEventListener('change', async (e) => {
    const [f] = e.target.files;
    if (f) await fn(f);
    e.target.value = '';
  });
}

(async () => {
  problema = await abrir();
  dibujar();
  pintar();

  alElegirArchivo('#elige-foto', ponerFoto);
  alElegirArchivo('#elige-pdf', abrirPDF);
  $('#deshacer').addEventListener('click', deshacer);
  document.querySelectorAll('[data-bajar]').forEach((b) => b.addEventListener('click', bajar));
  document.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => ver(b.dataset.ver)));
  papel.addEventListener('click', (e) => {
    const t = e.target.closest('[data-ir]');
    if (t) irA(t.dataset.ir);
  });
  editor.addEventListener('focusin', (e) => { if (e.target.dataset.campo) acompanar(e.target.dataset.campo); });
  addEventListener('resize', () => { escalar(); editor.querySelectorAll('textarea').forEach(ajustarAlto); });
  addEventListener('pagehide', guardarYa);
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardarYa(); });
  addEventListener('hashchange', () => { guardarYa(); location.reload(); });
  addEventListener('storage', (e) => { // el mismo currículum abierto en otra pestaña
    if (e.key !== hueco || !e.newValue) return;
    const d = leerCV(hueco);
    if (d) { cv = d; dibujar(); pintar(); }
  });
  (window.requestIdleCallback || setTimeout)(() => cargarLibreria().catch(() => {}));
})();
