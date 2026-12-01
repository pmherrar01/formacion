#!/bin/bash

echo "========================================="
echo "Levantando el entorno local de DJALEXITO"
echo "========================================="

# Nos aseguramos de estar en la carpeta correcta
cd /Users/pablo/Desktop/proyectoAle

# 1. Comprobamos si MySQL está corriendo, si no lo arrancamos
if ! brew services info mysql | grep -q "started"; then
    echo "Iniciando MySQL..."
    brew services start mysql
fi

# 2. Matamos cualquier servidor PHP previo en el puerto 8000 por si acaso
lsof -ti:8000 | xargs kill -9 2>/dev/null

# 3. Levantamos el servidor PHP en segundo plano
echo "Iniciando servidor PHP en localhost:8000..."
php -S localhost:8000 -t html > /dev/null 2>&1 &

echo "Servidor PHP iniciado. Abriendo túnel de internet..."
echo "IMPORTANTE: Copia la URL que aparece abajo (acaba en pinggy.link o pinggy.net)"
echo "Para apagar el servidor y el túnel, pulsa Ctrl+C"
echo "========================================="

# 4. Levantamos el túnel en primer plano para que veas la URL pública
ssh -p 443 -R0:localhost:8000 -o StrictHostKeyChecking=no a.pinggy.io

# Al pulsar Ctrl+C y cerrar el túnel, matamos el servidor PHP que quedó en segundo plano
lsof -ti:8000 | xargs kill -9 2>/dev/null
echo "Servidor y túnel apagados."
