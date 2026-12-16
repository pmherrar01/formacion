#!/usr/bin/env python3
"""Envía a cada negocio su mensaje. Solo a los que tengan "si" en la columna permiso.

Uso normal: doble clic en "Enviar correos.command" y seguir el menú.
"""
import configparser
import csv
import datetime as dt
import getpass
import os
import platform
import random
import smtplib
import ssl
import subprocess
import sys
import time
import urllib.request
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CONTACTOS = AQUI / "contactos.csv"
MENSAJES = AQUI / "mensajes"
ENVIADOS = AQUI / "enviados.csv"
BAJAS = AQUI / "bajas.txt"
CONFIG = AQUI / "config.ini"
LLAVERO = "captacion-web"
DEMOS = ("/casa-rural/", "/restaurante/", "/rutas/")
recordada = {}  # contraseña ya escrita en esta sesión


# ---------- datos ----------

def leer_config():
    c = configparser.ConfigParser(interpolation=None)
    c["envio"] = {"nombre": "Pablo Manuel Herrera", "correo": "", "web": "", "max_al_dia": "20",
                  "pausa_min": "60", "pausa_max": "150", "servidor": "smtp.gmail.com", "puerto": "465"}
    c.read(CONFIG, encoding="utf-8")
    return c


def guardar_config(c):
    with open(CONFIG, "w", encoding="utf-8") as f:
        c.write(f)


def leer_contactos():
    texto = CONTACTOS.read_text(encoding="utf-8-sig")
    cabecera = texto.splitlines()[0]
    sep = max(";,\t", key=cabecera.count)  # Numbers y Excel a veces cambian el separador
    filas = list(csv.DictReader(texto.splitlines(keepends=True), delimiter=sep))
    faltan = {"n", "negocio", "correo", "permiso", "mensaje"} - set(filas[0])
    if faltan:
        sys.exit(f"A contactos.csv le faltan columnas: {', '.join(sorted(faltan))}")
    return filas, sep


def guardar_contactos(filas, sep):
    tmp = CONTACTOS.with_suffix(".tmp")
    with open(tmp, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(filas[0]), delimiter=sep)
        w.writeheader()
        w.writerows(filas)
    os.replace(tmp, CONTACTOS)


def correo_de(fila):
    return fila["correo"].strip().lower()


def tiene_permiso(fila):
    return fila["permiso"].strip().lower() in ("si", "sí", "s", "x")


def leer_bajas():
    if not BAJAS.exists():
        return set()
    return {l.strip().lower() for l in BAJAS.read_text(encoding="utf-8").splitlines() if l.strip()}


def leer_enviados():
    """Correos a los que ya se ha escrito. Los dudosos también cuentan, para no repetir."""
    if not ENVIADOS.exists():
        return {}
    with open(ENVIADOS, encoding="utf-8", newline="") as f:
        return {r["correo"]: r for r in csv.DictReader(f, delimiter=";")}


def apuntar_envio(fila, estado, detalle=""):
    nuevo = not ENVIADOS.exists()
    with open(ENVIADOS, "a", encoding="utf-8", newline="") as f:
        w = csv.writer(f, delimiter=";")
        if nuevo:
            w.writerow(["fecha", "n", "negocio", "correo", "estado", "detalle"])
        w.writerow([dt.datetime.now().isoformat(timespec="seconds"), fila["n"], fila["negocio"],
                    correo_de(fila), estado, " ".join(str(detalle).split())[:200]])


def mensaje_de(fila, web):
    texto = (MENSAJES / fila["mensaje"].strip()).read_text(encoding="utf-8")
    primera, _, cuerpo = texto.partition("\n")
    if not primera.startswith("Asunto:"):
        raise ValueError(f'{fila["mensaje"]} tiene que empezar por "Asunto:"')
    return primera[7:].strip(), cuerpo.strip().replace("{{WEB}}", web.rstrip("/")) + "\n"


def montar(fila, cfg, para=None, prueba=False):
    asunto, cuerpo = mensaje_de(fila, cfg["web"])
    m = EmailMessage()
    m["Subject"] = ("[PRUEBA] " if prueba else "") + asunto
    m["From"] = formataddr((cfg["nombre"], cfg["correo"]))
    m["To"] = para or correo_de(fila)
    m["Date"] = formatdate(localtime=True)
    m["Message-ID"] = make_msgid(domain=cfg["correo"].split("@")[-1])
    m["List-Unsubscribe"] = f'<mailto:{cfg["correo"]}?subject=baja>'
    m.set_content(cuerpo)
    return m


# ---------- conexión ----------

def contrasena(correo, renovar=False):
    if os.environ.get("CAPTACION_CLAVE"):
        return os.environ["CAPTACION_CLAVE"]
    if correo in recordada and not renovar:
        return recordada[correo]
    mac = platform.system() == "Darwin"
    if mac and not renovar:
        r = subprocess.run(["security", "find-generic-password", "-a", correo, "-s", LLAVERO, "-w"],
                           capture_output=True, text=True)
        if r.returncode == 0:
            return r.stdout.strip()
    print("\nHace falta una contraseña de aplicación de Google, no la normal de tu cuenta.")
    print("Se crea en https://myaccount.google.com/apppasswords")
    clave = getpass.getpass("Pégala aquí (no se ve al escribir): ").replace(" ", "").strip()
    if mac and clave and preguntar("¿La guardo en el Llavero de este Mac? (s/n) ") == "s":
        # -w al final y sin valor: la pide por teclado, así no queda a la vista en la lista de procesos
        print("El Llavero te la va a pedir dos veces:")
        subprocess.run(["security", "add-generic-password", "-U", "-a", correo, "-s", LLAVERO, "-w"])
    recordada[correo] = clave
    return clave


def conectar(cfg, clave):
    servidor, puerto = cfg["servidor"], int(cfg["puerto"])
    if puerto == 465:
        s = smtplib.SMTP_SSL(servidor, puerto, timeout=30, context=ssl.create_default_context())
    else:
        s = smtplib.SMTP(servidor, puerto, timeout=30)
        s.ehlo()
        if s.has_extn("starttls"):
            s.starttls(context=ssl.create_default_context())
            s.ehlo()
        elif servidor not in ("localhost", "127.0.0.1"):
            raise RuntimeError("El servidor no admite conexión cifrada.")
    if s.has_extn("auth"):
        s.login(cfg["correo"], clave)
    return s


def webs_en_marcha(web):
    """Comprueba que las tres páginas de ejemplo abren antes de mandar el enlace a nadie."""
    if not web.startswith(("https://", "http://127.0.0.1", "http://localhost")):
        print("Falta la dirección de tu portfolio, o no empieza por https://")
        return False
    bien = True
    for ruta in DEMOS:
        url = web.rstrip("/") + ruta
        try:
            p = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(p, timeout=20) as r:
                ok = r.status == 200
        except Exception as e:
            ok = False
            print(f"   {e}")
        print(("  abre   " if ok else "  FALLA  ") + url)
        bien = bien and ok
    return bien


# ---------- menú ----------

def preguntar(t):
    return input(t).strip().lower()


def elegir(filas, t="Número del negocio: "):
    n = preguntar(t)
    for f in filas:
        if f["n"].strip() == n:
            return f
    print("No hay ningún negocio con ese número.")
    return None


def pendientes(filas):
    hechos, bajas, vistos, lista = leer_enviados(), leer_bajas(), set(), []
    for f in filas:
        c = correo_de(f)
        if tiene_permiso(f) and c not in hechos and c not in bajas and c not in vistos:
            vistos.add(c)
            lista.append(f)
    return lista


def enviados_hoy():
    hoy = dt.date.today().isoformat()
    return sum(r["fecha"].startswith(hoy) for r in leer_enviados().values())


def ajustes(c):
    e = c["envio"]
    for clave, texto in (("correo", "Tu correo de Gmail"), ("web", "Dirección del portfolio (https://....pages.dev)")):
        v = input(f"{texto} [{e[clave]}]: ").strip()
        if v:
            e[clave] = v
    guardar_config(c)


def ver_lista(filas):
    hechos, bajas = leer_enviados(), leer_bajas()
    for f in filas:
        c = correo_de(f)
        estado = ("baja" if c in bajas else hechos[c]["estado"] if c in hechos
                  else "con permiso" if tiene_permiso(f) else "")
        print(f'{f["n"]:>4} {f.get("prioridad", ""):1} {f["negocio"][:38]:38} {f.get("pueblo", "")[:22]:22} '
              f'{f.get("telefono", "")[:11]:11} {estado}')


def ver_mensaje(filas, cfg):
    f = elegir(filas)
    if f:
        asunto, cuerpo = mensaje_de(f, cfg["web"] or "{{WEB}}")
        print(f'\nPara: {correo_de(f)}\nAsunto: {asunto}\n\n{cuerpo}')
        print(f'Para cambiarlo, edita mensajes/{f["mensaje"]}')


def dar_permiso(filas, sep):
    f = elegir(filas)
    if not f:
        return
    print(f'{f["negocio"]} <{correo_de(f)}>')
    if preguntar("¿Te han dicho que sí les puedes escribir? (s/n) ") != "s":
        return
    como = input("¿Quién y cómo? (por ejemplo: Marta, por teléfono): ").strip()
    f["permiso"] = "si"
    nota = f"permiso {dt.date.today():%d/%m/%Y} {como}".strip()
    f["notas"] = " | ".join(x for x in (f.get("notas", "").strip(), nota) if x)
    guardar_contactos(filas, sep)
    print("Apuntado.")


def dar_baja(filas):
    f = elegir(filas)
    if f:
        with open(BAJAS, "a", encoding="utf-8") as b:
            b.write(correo_de(f) + "\n")
        print(f'{f["negocio"]} no recibirá nada más.')


def mandar_prueba(filas, cfg):
    f = elegir(filas, "¿Qué mensaje te mando a ti? Número: ")
    if not f:
        return
    with conectar(cfg, contrasena(cfg["correo"])) as s:
        s.send_message(montar(f, cfg, para=cfg["correo"], prueba=True))
    print(f'Enviado a {cfg["correo"]}. Míralo en el móvil y pulsa los enlaces.')


def enviar(filas, cfg):
    lista = pendientes(filas)
    hueco = int(cfg["max_al_dia"]) - enviados_hoy()
    if not lista:
        print("No hay nadie pendiente con permiso. Apúntalos con la opción 3.")
        return
    if hueco <= 0:
        print(f'Hoy ya has llegado al tope de {cfg["max_al_dia"]}. Sigue mañana.')
        return
    lista = lista[:hueco]
    print("\nCompruebo que tus webs de ejemplo abren:")
    if not webs_en_marcha(cfg["web"]):
        print("No envío nada hasta que las tres abran.")
        return
    listos = []
    for f in lista:
        try:
            listos.append((f, montar(f, cfg)))
        except Exception as e:
            print(f'  Me salto {f["negocio"]}: {e}')
    print(f"\nVoy a escribir a {len(listos)}:")
    for f, m in listos:
        print(f'  {f["negocio"][:36]:36} {m["To"]:40} {m["Subject"]}')
    if not listos or preguntar('\nEscribe "enviar" para mandarlos: ') != "enviar":
        print("No se ha enviado nada.")
        return
    clave = contrasena(cfg["correo"])
    s = None
    enviados = 0
    try:
        for i, (f, m) in enumerate(listos):
            if i:
                espera = random.uniform(float(cfg["pausa_min"]), float(cfg["pausa_max"]))
                print(f"  espero {espera:.0f} s")
                time.sleep(espera)
            try:
                if s:
                    s.noop()
            except (smtplib.SMTPException, OSError):
                s = None
            s = s or conectar(cfg, clave)
            try:
                s.send_message(m)
            except smtplib.SMTPRecipientsRefused as e:
                apuntar_envio(f, "rechazado", e)
                print(f'  {f["negocio"]}: el servidor rechaza la dirección.')
                continue
            except (smtplib.SMTPSenderRefused, smtplib.SMTPDataError) as e:
                print(f"\nEl servidor ha dicho que no: {e}\nParo aquí. Este no ha salido.")
                return
            except BaseException as e:
                apuntar_envio(f, "dudoso", repr(e))
                print(f'  {f["negocio"]}: se cortó a medias. Mira en Enviados si llegó a salir.')
                raise
            apuntar_envio(f, "enviado")
            enviados += 1
            print(f'  enviado: {f["negocio"]}')
    finally:
        if s:
            try:
                s.quit()
            except (smtplib.SMTPException, OSError):
                pass
        print(f"\nEnviados ahora: {enviados}. El registro está en enviados.csv")


def main():
    c = leer_config()
    cfg = c["envio"]
    if not cfg["correo"] or not cfg["web"]:
        print("Antes de empezar necesito dos datos.")
        ajustes(c)
    while True:
        filas, sep = leer_contactos()
        print(f"\n{len(filas)} negocios, {sum(map(tiene_permiso, filas))} con permiso, "
              f"{len(leer_enviados())} ya escritos, {len(pendientes(filas))} pendientes de enviar")
        print("1 Ver la lista\n2 Leer un mensaje\n3 Apuntar que me han dado permiso\n4 Mandarme una prueba a mí"
              "\n5 Enviar a los que tienen permiso\n6 Apuntar una baja\n7 Ajustes\n0 Salir")
        op = preguntar("> ")
        try:
            if op == "1":
                ver_lista(filas)
            elif op == "2":
                ver_mensaje(filas, cfg)
            elif op == "3":
                dar_permiso(filas, sep)
            elif op == "4":
                mandar_prueba(filas, cfg)
            elif op == "5":
                enviar(filas, cfg)
            elif op == "6":
                dar_baja(filas)
            elif op == "7":
                ajustes(c)
            elif op in ("0", "q"):
                return
        except smtplib.SMTPAuthenticationError:
            print("\nGoogle no acepta la contraseña. Tiene que ser una contraseña de aplicación.")
            contrasena(cfg["correo"], renovar=True)
        except ssl.SSLCertVerificationError:
            print('\nPython no encuentra los certificados. Si lo instalaste desde python.org, ejecuta '
                  '"Install Certificates.command" en la carpeta Aplicaciones/Python.')
        except (smtplib.SMTPException, OSError, RuntimeError, ValueError) as e:
            print(f"\nNo ha podido ser: {e}")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\nCerrado.")
