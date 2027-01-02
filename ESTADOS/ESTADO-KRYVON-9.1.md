<!-- Agregar a la sección 9 de ESTADO-KRYVON.md (reemplaza la nota 9.0 anterior) -->
### Etapa 9.0: base y seguridad
- **Fecha:** 2 de enero de 2027
- **Archivos modificados:** versionMeta.ts, install.service.ts, launch.service.ts, msAuth.service.ts, core/gameLog.ts (nuevo), SkinFace.tsx, electron.vite.config.ts, tests (playManager, gameLog, log4shell), README.md
- **Cambios:** mitigación Log4Shell, CSP en la build, skins http→https, natives `${arch}`, test sin archivos externos
- **Comandos:** npm run typecheck, npm test, electron-vite build
- **Pruebas (Linux):** typecheck correcto, 84/84 tests, build correcta; la app abre en Electron y el CSP bloquea scripts inline
- **Sin probar:** Windows, Minecraft real, skin de una cuenta real
- **Problemas conocidos:** dependencias vulnerables (9.1); grises antiguos en la interfaz (9.3)
- **Plan vigente:** 9.0 base, 9.1 dependencias, 9.2 Microsoft, 9.3 diseño, 9.4 1.8.8, 9.5 Account, 9.6 rendimiento, 9.7 en juego, 9.8 Friends, 9.9 cierre (reemplaza el orden de la sección 7)
- **Siguiente paso:** registro en Azure y aprobación de Mojang (usuario); etapa 9.1

### Etapa 9.1: dependencias
- **Fecha:** 2 de enero de 2027
- **Cambios:** Electron 45.8.2, Vite 7, electron-vite 6, electron-builder 26, React Router 7; extract-zip reemplazado por core/unzip.ts; build-installer.cjs adaptado al NSIS nuevo; Node 22.12+
- **Pruebas (Linux):** typecheck correcto, 85/85 tests, la app abre en Electron 45, instalador generado
- **Sin probar:** Windows, Minecraft real, ejecución del instalador
- **Problemas conocidos:** 8 avisos de npm audit en herramientas de empaquetado (7 moderados, 1 alto); 0 en producción
- **Siguiente paso:** aprobación de Mojang (usuario); etapa 9.2
