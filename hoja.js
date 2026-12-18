'use strict';
/* Dibuja el currículum en hojas A4 de 794 x 1123 px y reparte el contenido en páginas.
   La vista previa y el PDF salen de aquí, por eso son iguales. */

const LETRAS = {
  original: { nombre: 'Clara', familias: ['CVHumana', 'CVTitulo'] },
  clasica: { nombre: 'Clásica', familias: ['CVClasica'] },
  redonda: { nombre: 'Redonda', familias: ['CVRedonda'] },
};
const TAMANOS = { s: 0.92, m: 1, l: 1.1 };
const PIE = 1123 - 34; // hasta dónde puede llegar el texto en una hoja

function limpio(s) {
  return String(s ?? '').normalize('NFC').replace(/\s/g, ' ').replace(SIN_DIBUJO, '');
}

function crea(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto != null) e.textContent = texto;
  return e;
}

function icono(nombre) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  const p = document.createElementNS(svg.namespaceURI, 'path');
  p.setAttribute('d', (ICONOS[nombre] || ICONOS.estrella)
    .map(([op, ...n]) => ({ m: 'M', l: 'L', c: 'C', h: 'Z' })[op] + n.join(' ')).join(''));
  svg.append(p);
  return svg;
}

// ---------- color ----------

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luz = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const colores = (hex) => ({
  fuerte: hex,
  encima: luz(hex) > 0.36 ? '#14181d' : '#ffffff',
  suave: `rgb(${rgb(hex).map((v) => Math.round(255 - (255 - v) * 0.2)).join(', ')})`,
});

// ---------- foto ----------

const cargarImagen = (src) => new Promise((bien, mal) => {
  const i = new Image();
  i.onload = () => bien(i);
  i.onerror = () => mal(new Error('No se puede leer esa imagen.'));
  i.src = src;
});

const proporcion = (foto) => (foto.forma === 'redonda' ? 1 : 206 / 275);

/** Trozo de la foto que se ve: x e y van de 0 a 1, y z es cuánto se acerca. */
function encuadre(foto, ancho, alto) {
  const p = proporcion(foto);
  const w = Math.min(ancho, alto * p) / foto.z;
  const h = w / p;
  return { w, h, x: (ancho - w) * foto.x, y: (alto - h) * foto.y };
}

let recorteHecho = { clave: '', src: '' };
async function recortar(foto) {
  if (!foto) return '';
  const clave = [foto.src.length, foto.src.slice(-80), foto.x, foto.y, foto.z, foto.forma].join();
  if (recorteHecho.clave === clave) return recorteHecho.src;
  const img = await cargarImagen(foto.src);
  const e = encuadre(foto, img.naturalWidth, img.naturalHeight);
  const c = document.createElement('canvas');
  c.width = Math.round(Math.min(618, e.w));
  c.height = Math.round(c.width / proporcion(foto));
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(img, e.x, e.y, e.w, e.h, 0, 0, c.width, c.height);
  recorteHecho = { clave, src: c.toDataURL('image/jpeg', 0.92) };
  return recorteHecho.src;
}

// ---------- contenido ----------

const renglones = (t) => String(t ?? '').split('\n').map((s, i) => [limpio(s).trim(), i]).filter(([s]) => s);

/** Trozos de una sección. `pegado` indica que no puede quedarse solo al final de una hoja. */
function trozos(sec) {
  const lista = [];
  const pon = (e, ir, pegado) => {
    e.classList.add('b');
    e.dataset.ir = ir;
    lista.push({ e, pegado });
    return e;
  };
  const punto = (linea, ir) => {
    const texto = linea.replace(/^(?:[•·*–-]\s*)+/, ''); // por si se pega una lista con sus propios puntos
    const e = crea('div', 'punto');
    e.append(crea('span', 'bola', '•'), crea('span', 'tx', texto));
    pon(e, ir);
  };
  const titulo = limpio(sec.titulo).trim();
  if (titulo) pon(crea('div', 'titulo', titulo), `${sec.id}/titulo`, true);
  const cabecera = lista.length;

  if (sec.tipo === 'texto') {
    for (const [s, i] of renglones(sec.texto)) pon(crea('p', 'parrafo', s), `${sec.id}/texto/${i}`);
  } else if (sec.tipo === 'lista') {
    for (const [s, i] of renglones(sec.texto)) punto(s, `${sec.id}/texto/${i}`);
  } else if (sec.tipo === 'datos') {
    for (const d of sec.items) {
      const s = limpio(d.texto).trim();
      if (!s) continue;
      const e = crea('div', 'dato');
      const i = crea('span', 'ico');
      i.dataset.icono = d.icono;
      i.append(icono(d.icono));
      e.append(i, crea('span', 'tx', s));
      pon(e, `${sec.id}/${d.id}.texto`);
    }
  } else {
    for (const f of sec.items) {
      const [tit, sub, fec] = [f.titulo, f.lugar, f.fechas].map((s) => limpio(s).trim());
      const puntos = renglones(f.texto);
      if (tit || sub || fec) {
        const e = crea('div', 'ficha');
        const p = crea('div', 'fila');
        if (tit) p.append(crea('span', 'fuerte', tit));
        if (fec) p.append(crea('span', 'fecha', fec));
        if (p.childNodes.length) e.append(p);
        if (sub) e.append(crea('div', 'lugar', sub));
        pon(e, `${sec.id}/${f.id}.titulo`, puntos.length > 0);
      }
      for (const [s, i] of puntos) punto(s, `${sec.id}/${f.id}.texto/${i}`);
    }
  }
  if (lista.length === cabecera) return []; // una sección vacía no sale
  lista[0].e.classList.add('abre-seccion'); // separa también las secciones sin título
  lista[lista.length - 1].pegado = false;
  return lista;
}

// ---------- hojas ----------

function nuevaHoja(cv, medidor, foto) {
  const h = crea('div', 'hoja');
  const c = colores(cv.estilo.color);
  h.style.setProperty('--fuerte', c.fuerte);
  h.style.setProperty('--encima', c.encima);
  h.style.setProperty('--suave', c.suave);
  h.dataset.letra = cv.estilo.letra;
  const primera = !medidor.childNodes.length;
  const fondo = crea('div', 'fondo');
  h.append(fondo);
  if (primera) {
    const banda = crea('div', 'banda');
    const n = crea('div', 'quien');
    n.append(crea('div', 'nombre', limpio(cv.nombre).trim()));
    if (limpio(cv.puesto).trim()) n.append(crea('div', 'puesto', limpio(cv.puesto).trim()));
    n.dataset.ir = 'nombre';
    banda.append(n);
    h.append(banda);
    if (foto) {
      const i = crea('img', 'foto');
      i.src = foto;
      i.alt = '';
      i.dataset.ir = 'foto';
      if (cv.foto.forma === 'redonda') i.classList.add('redonda');
      h.append(i);
      h.classList.add('con-foto');
    }
  }
  h.classList.add(primera ? 'primera' : 'sigue');
  h.append(crea('div', 'col izq'), crea('div', 'col der'));
  medidor.append(h);
  if (primera) {
    const n = h.querySelector('.nombre');
    for (let t = 37; t > 20 && (n.scrollWidth > n.clientWidth || n.offsetHeight > t * 1.5); t -= 1) n.style.fontSize = `${t - 1}px`;
  }
  return h;
}

const cabe = (hoja, e) => e.getBoundingClientRect().bottom - hoja.getBoundingClientRect().top <= PIE;

/** Parte un texto que no cabe. Deja en `e` lo que entra y devuelve otro trozo con el resto. */
function partir(hoja, e) {
  const t = e.querySelector('.tx') || e;
  if (t.children.length) return null;
  const palabras = t.textContent.split(' ');
  let a = 0;
  let b = palabras.length;
  while (a < b) {
    const m = Math.ceil((a + b) / 2);
    t.textContent = palabras.slice(0, m).join(' ');
    if (cabe(hoja, e)) a = m; else b = m - 1;
  }
  a = Math.max(a, 1);
  t.textContent = palabras.slice(0, a).join(' ');
  if (a >= palabras.length) return null;
  const resto = e.cloneNode(true);
  (resto.querySelector('.tx') || resto).textContent = palabras.slice(a).join(' ');
  return resto;
}

function repartir(cv, medidor, foto, escala) {
  medidor.replaceChildren();
  medidor.style.setProperty('--t', escala);
  nuevaHoja(cv, medidor, foto);
  const hoja = (n) => medidor.children[n] || nuevaHoja(cv, medidor, foto);
  for (const lado of ['izq', 'der']) {
    let n = 0;
    const todos = cv.secciones.filter((s) => s.lado === lado).flatMap(trozos);
    for (let i = 0; i < todos.length;) {
      let j = i;
      while (todos[j].pegado && j < todos.length - 1) j += 1;
      const grupo = todos.slice(i, j + 1).map((x) => x.e);
      const col = hoja(n).querySelector(`.${lado}`);
      const vacia = !col.childNodes.length;
      col.append(...grupo);
      if (!cabe(hoja(n), grupo[grupo.length - 1])) {
        if (!vacia) {
          grupo.forEach((e) => e.remove());
          n += 1;
          continue;
        }
        // ni en una hoja limpia: se pone lo que quepa y se parte lo demás
        const k = grupo.findIndex((e) => !cabe(hoja(n), e));
        const resto = partir(hoja(n), grupo[k]);
        grupo.slice(k + 1).forEach((e) => e.remove());
        const quedan = todos.slice(i + k + 1, j + 1);
        if (resto) quedan.unshift({ e: resto, pegado: false });
        todos.splice(i, j - i + 1, ...quedan);
        if (quedan.length) n += 1;
        continue;
      }
      i = j + 1;
    }
  }
  return medidor.childNodes.length;
}

/** Compone el currículum en `medidor` y dice cuántas hojas ocupa. */
async function componer(cv, medidor) {
  const letra = LETRAS[cv.estilo.letra];
  const [foto] = await Promise.all([
    recortar(cv.foto).catch(() => ''),
    ...letra.familias.flatMap((f) => [400, 700].map((p) => document.fonts.load(`${p} 16px ${f}`, 'aé'))),
  ]);
  const base = TAMANOS[cv.estilo.tamano];
  let hojas = repartir(cv, medidor, foto, base);
  if (hojas > 1 && cv.estilo.ajustar) {
    let chica = base * 0.8;
    if (repartir(cv, medidor, foto, chica) === 1) {
      let grande = base;
      for (let i = 0; i < 5; i += 1) {
        const m = (chica + grande) / 2;
        if (repartir(cv, medidor, foto, m) === 1) chica = m; else grande = m;
      }
      hojas = repartir(cv, medidor, foto, chica);
    } else {
      hojas = repartir(cv, medidor, foto, base);
    }
  }
  return hojas;
}
