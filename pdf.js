'use strict';
/* Pasa las hojas a PDF copiando la posición de cada renglón. El texto queda como texto:
   se puede seleccionar, buscar y leer desde los programas de selección de personal. */

const PT = 595.28 / 794;
const MARCA = ['EDITORCV{', '}FINEDITORCV'];
let librería;

function cargarLibreria() {
  librería ||= new Promise((bien, mal) => {
    const s = document.createElement('script');
    s.src = 'lib/jspdf.umd.min.js';
    s.onload = () => bien(window.jspdf.jsPDF);
    s.onerror = () => { librería = null; mal(new Error('No hay conexión para preparar el PDF. Prueba otra vez.')); };
    document.head.append(s);
  });
  return librería;
}

const ARCHIVOS = {
  CVHumana: { 400: 'opensans-400', 700: 'opensans-700' },
  CVTitulo: { 700: 'raleway-700' },
  CVClasica: { 400: 'lora-400', 700: 'lora-700' },
  CVRedonda: { 400: 'nunito-400', 700: 'nunito-700' },
};
const letrasLeidas = {};

async function ponerLetra(doc, familia, peso) {
  const n = ARCHIVOS[familia][peso];
  letrasLeidas[n] ||= fetch(`fuentes/${n}.ttf`).then(async (r) => {
    if (!r.ok) throw new Error('No se ha podido cargar la letra.');
    const b = new Uint8Array(await r.arrayBuffer());
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  }).catch((e) => { delete letrasLeidas[n]; throw e; });
  doc.addFileToVFS(`${n}.ttf`, await letrasLeidas[n]);
  doc.addFont(`${n}.ttf`, familia, peso === 700 ? 'bold' : 'normal');
}

const numeros = (color) => (color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

/** Separa un nodo de texto en los renglones que se ven en pantalla. */
function renglonesDe(nodo) {
  const r = document.createRange();
  const salida = [];
  let act = null;
  let i = 0;
  for (const letra of nodo.data) {
    r.setStart(nodo, i);
    i += letra.length;
    r.setEnd(nodo, i);
    const cajas = r.getClientRects();
    const q = cajas[cajas.length - 1];
    if (!q || !q.width) continue;
    if (!act || Math.abs(q.top - act.top) > 2) {
      act = { s: '', x: q.left, top: q.top, h: q.height, fin: q.right };
      salida.push(act);
    }
    act.s += letra;
    act.fin = q.right;
  }
  return salida.filter((l) => l.s.trim());
}

function enlaceDe(s) {
  if (/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(s)) return `mailto:${s}`;
  if (/^\+?[\d ().-]{9,20}$/.test(s) && s.replace(/\D/g, '').length >= 9) return `tel:${s.replace(/[^\d+]/g, '')}`;
  if (/^(https?:\/\/|www\.)\S+$/i.test(s)) return s.startsWith('http') ? s : `https://${s}`;
  return '';
}

async function hacerPDF(cv, medidor) {
  const [JsPDF] = await Promise.all([cargarLibreria(), componer(cv, medidor)]);
  const doc = new JsPDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true });
  for (const f of LETRAS[cv.estilo.letra].familias) {
    for (const p of Object.keys(ARCHIVOS[f])) await ponerLetra(doc, f, Number(p));
  }
  const nombre = limpio(cv.nombre).trim();
  doc.setProperties({ title: `Currículum de ${nombre}`, author: nombre, creator: 'Editor de currículum' });
  doc.setLanguage('es');
  const lienzo = document.createElement('canvas').getContext('2d');

  [...medidor.children].forEach((hoja, n) => {
    if (n) doc.addPage();
    const o = hoja.getBoundingClientRect();
    const X = (v) => (v - o.left) * PT;
    const Y = (v) => (v - o.top) * PT;

    for (const e of hoja.querySelectorAll('.fondo, .banda, .titulo, .ico, .foto')) {
      const c = e.getBoundingClientRect();
      const [x, y, w, h] = [X(c.left), Y(c.top), c.width * PT, c.height * PT];
      if (e.matches('.foto')) {
        if (e.matches('.redonda')) {
          doc.saveGraphicsState();
          doc.circle(x + w / 2, y + h / 2, w / 2, null);
          doc.clip();
          doc.discardPath();
          doc.addImage(e.src, 'JPEG', x, y, w, h);
          doc.restoreGraphicsState();
        } else {
          doc.addImage(e.src, 'JPEG', x, y, w, h);
        }
        continue;
      }
      const est = getComputedStyle(e);
      doc.setFillColor(...numeros(est.backgroundColor));
      if (!e.matches('.ico')) {
        doc.rect(x, y, w, h, 'F');
        continue;
      }
      doc.circle(x + w / 2, y + h / 2, w / 2, 'F');
      const d = e.firstChild.getBoundingClientRect();
      const k = (d.width * PT) / 24;
      doc.setFillColor(...numeros(getComputedStyle(e.firstChild).fill));
      doc.path((ICONOS[e.dataset.icono] || ICONOS.estrella).map(([op, ...p]) => ({
        op, c: p.map((v, i) => (i % 2 ? Y(d.top) : X(d.left)) + v * k),
      })));
      doc.fill();
    }

    const paseo = document.createTreeWalker(hoja, NodeFilter.SHOW_TEXT);
    for (let t = paseo.nextNode(); t; t = paseo.nextNode()) {
      const est = getComputedStyle(t.parentElement);
      const familia = est.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      const px = parseFloat(est.fontSize);
      const negrita = Number(est.fontWeight) >= 600;
      doc.setFont(familia, negrita ? 'bold' : 'normal');
      doc.setFontSize(px * PT);
      doc.setTextColor(...numeros(est.color));
      lienzo.font = `${negrita ? 700 : 400} ${px}px ${familia}`;
      const m = lienzo.measureText('Ág');
      const sube = m.fontBoundingBoxAscent / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
      const enlace = t.parentElement.closest('.dato') ? enlaceDe(t.data.trim()) : '';
      for (const l of renglonesDe(t)) {
        doc.text(l.s.trimEnd(), X(l.x), Y(l.top + l.h * sube));
        if (enlace) doc.link(X(l.x), Y(l.top), (l.fin - l.x) * PT, l.h * PT, { url: enlace });
      }
    }
  });

  // El propio PDF lleva dentro los datos, para poder abrirlo aquí otro día y seguir.
  const copia = JSON.parse(JSON.stringify(cv));
  if (copia.foto) Object.assign(copia.foto, { src: await recortar(cv.foto), x: 0.5, y: 0.5, z: 1 });
  const datos = (MARCA[0] + JSON.stringify(copia) + MARCA[1])
    .replace(/[\u0080-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  doc.internal.events.subscribe('postPutResources', () => {
    doc.internal.newObject();
    doc.internal.write(`<< /Length ${datos.length} >>`);
    doc.internal.write('stream');
    doc.internal.write(datos);
    doc.internal.write('endstream');
    doc.internal.write('endobj');
  });
  return doc.output('blob');
}

/** Recupera los datos de un PDF hecho con este editor. */
async function leerPDF(archivo) {
  const s = new TextDecoder('latin1').decode(await archivo.arrayBuffer());
  const a = s.indexOf(MARCA[0]);
  const b = s.indexOf(MARCA[1], a);
  if (a < 0 || b < 0) return null;
  try {
    return JSON.parse(s.slice(a + MARCA[0].length, b));
  } catch {
    return null;
  }
}
