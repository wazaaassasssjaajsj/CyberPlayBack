# Kryvon Server Manager

Panel privado para administrar tu propio servidor Minecraft Java con Paper 1.20.1 desde Windows 10/11. No es un servicio de hosting ni está publicado en Internet.

## Requisitos

- Windows 10/11.
- Node.js 20 o superior.
- Java disponible desde el comando `java`.
- Paper 1.20.1 y su archivo JAR dentro de una carpeta del servidor.
- `tar.exe` de Windows para crear y restaurar backups ZIP (incluido normalmente en Windows 10/11).

## Instalación

1. Descargá y extraé el ZIP de la rama `feature/kryvon-server-manager`.
2. Entrá en `server-manager`. Deben estar `agent.js`, `package.json`, `INICIAR-KRYVON.bat` y `public/index.html`.
3. Ejecutá `INICIAR-KRYVON.bat`.
4. Indicá la ruta absoluta de la carpeta Paper y el nombre exacto del JAR.
5. El BAT genera un token de sesión. Copialo en el campo de acceso seguro del panel.
6. Mantené abierta la ventana de la consola mientras uses el agente.

No se necesitan dependencias npm externas.

## Funciones incluidas

- Estado del proceso Paper: iniciar, detener y consola.
- Métricas generales del equipo: CPU, RAM y espacio del volumen donde está el servidor.
- Explorador de archivos de primer nivel, lectura y edición de archivos de texto/configuración permitidos.
- Inventario de plugins instalados.
- Creación de backups ZIP y restauración con servidor detenido. Antes de restaurar se crea otra copia de seguridad.
- Consulta de las últimas versiones públicas del repositorio GitHub.

## Seguridad y límites

- El agente escucha exclusivamente en `127.0.0.1:47821`.
- No compartas el token de sesión.
- No cambies el host a `0.0.0.0` ni abras/reenvíes el puerto 47821.
- El explorador restringe rutas a la carpeta del servidor y solo permite editar extensiones de texto/configuración.
- Los plugins son código ejecutable. Instalá únicamente plugins de fuentes confiables y revisá sus permisos/reputación.
- Los backups pueden ocupar mucho espacio; guardá copias adicionales en otro disco si los datos son importantes.
- Restaurar un backup modifica archivos del servidor. Detené Paper antes de restaurar y verificá que elegiste la copia correcta.
- Esta versión no incluye autenticación remota, HTTPS, protección CSRF, multiusuario ni túnel de acceso remoto.

## Dominio

El DNS de `mc.kryvonclient.xyz` solo puede configurarse cuando se decida de forma segura cómo se conectarán los jugadores al servidor. Publicar una dirección IP doméstica puede revelar la ubicación aproximada de la conexión. No publiques la IP de tu casa ni configures acceso remoto al panel desde DNS sin un túnel autenticado y revisión de seguridad.

El panel privado y la dirección de Minecraft son servicios distintos. Nunca apuntes el panel administrativo directamente al puerto del servidor ni publiques el puerto 47821.

## Próximas mejoras

- Instalación de plugins con selección explícita de archivos locales y validación.
- Descarga de backups y política de retención.
- Actualizaciones controladas y autenticadas.
- Acceso remoto seguro mediante túnel y autenticación fuerte.
