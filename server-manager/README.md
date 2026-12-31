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

## Discord — Kryvon Bot
La sección de Discord del panel se conecta al backend de Kryvon Bot alojado en Wispbyte. El backend debe tener actualizado `src/server.js` con las rutas de estado, canales y tickets.

Variables de entorno que deben estar configuradas en Wispbyte:
- `FRONTEND_ORIGIN=https://panel.kryvonclient.xyz`
- `BOT_PREFIX=kc`
- `OAUTH_CALLBACK_URL=https://kryvon.wispbyte.app/auth/discord/callback`

Conservá los secretos existentes en Wispbyte. Nunca pegues el token del bot, el secreto OAuth ni el secreto de sesión en el navegador, el HTML o el agente local. La URL de callback debe coincidir exactamente con la registrada en Discord Developer Portal.

La sesión del panel solo autoriza al usuario cuyo ID coincide con `OWNER_DISCORD_ID`. La integración permite consultar el estado, enviar mensajes a canales permitidos, leer tickets, responderlos y cerrarlos.
