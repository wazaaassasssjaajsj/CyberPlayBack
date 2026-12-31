# Kryvon Panel

Panel privado para administrar tu servidor Minecraft Java Paper 1.20.1 desde Windows 10/11.

## Requisitos
- Windows 10/11.
- Node.js 20 o superior.
- Java disponible desde el comando `java`.
- El archivo JAR de Paper dentro de la carpeta principal del servidor.

## Inicio sencillo
1. Ejecutá `INICIAR-KRYVON.bat`.
2. La primera vez se abrirá un selector de carpetas. Elegí la carpeta principal de tu servidor.
3. El asistente detectará los archivos `.jar`. Si encuentra varios, te permitirá elegir cuál es Paper.
4. La selección se guarda en `kryvon-config.json`. En los próximos inicios podés reutilizarla o seleccionar otra carpeta.
5. Pegá un token propio de al menos 32 caracteres cuando el BAT lo solicite.
6. El navegador abrirá `http://127.0.0.1:47821`. Pegá exactamente el mismo token en **Acceso seguro** y pulsá **Conectar**.
7. Dejá abierta la ventana del agente mientras uses el panel.

El token no se guarda en el archivo de configuración. Si cerrás el agente, al volver a iniciarlo tendrás que introducir el mismo token para volver a conectar el panel.

## Funciones actuales
- Estado de Paper, inicio, detención y consola.
- Métricas generales de CPU, RAM y almacenamiento.
- Explorador de archivos y edición limitada de archivos de texto/configuración.
- Inventario de plugins.
- Backups ZIP y restauración con Paper detenido.
- Consulta de releases públicos de GitHub.

## Seguridad
- El agente escucha exclusivamente en `127.0.0.1:47821`.
- No compartas el token.
- No abras ni reenvíes el puerto 47821 del router.
- No publiques tu IP doméstica.
- El acceso remoto requiere configurar un túnel autenticado y protección adicional; esta versión es local.

## Discord
La conexión de Discord todavía no está integrada en esta versión del agente. Se añadirá como conexión separada al backend de Kryvon Bot en Wispbyte, sin copiar el token del bot al agente local ni exponerlo en el navegador.
