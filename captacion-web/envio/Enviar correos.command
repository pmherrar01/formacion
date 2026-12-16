#!/bin/bash
# Doble clic en el Mac para abrir el menú de envío.
cd "$(dirname "$0")" || exit 1
PY="$(command -v python3)"
# El python3 de /usr/bin es solo un aviso hasta que se instalan las herramientas de Apple.
if [ "$PY" = "/usr/bin/python3" ] && ! xcode-select -p >/dev/null 2>&1; then PY=""; fi
if [ -z "$PY" ]; then
  echo "Falta Python. Se abre la instalación de Apple; cuando acabe, vuelve a hacer doble clic aquí."
  xcode-select --install
else
  "$PY" enviar.py
fi
echo
read -r -p "Pulsa Intro para cerrar."
