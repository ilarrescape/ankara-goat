# Informe técnico — avance parcial, no apto para producción competitiva

## Resumen
Se preservó el proyecto AnkaraGOAT original y se incorporaron los recursos completos del prototipo IronArena V31 como práctica local explícitamente identificada. Se creó una instancia de simulación física sin DOM para Node.js, a partir de la geometría, colisiones, escombros, rebotes y estrellas originales. No se ha conectado el motor a Socket.IO, la autenticación ni los torneos. La práctica local no utiliza este motor y no otorga resultados oficiales. No se afirma haber completado la especificación de 32 secciones.

## Inventario
AnkaraGOAT: Node >=20, Express 5, Sequelize 6, MySQL, Socket.IO 4, Redis, Umzug y almacenamiento S3 compatible. `src/models/index.js` contiene modelos y asociaciones; rutas en `src/routes`, sockets en `src/sockets/gameSocket.js`, servicios en `src/services`. Las migraciones históricas permanecen intactas. IronArena: HTML/CSS/JS Canvas, audio y textura local, controles táctiles/teclado/mouse, bots y lógica ejecutada originalmente en el navegador. El código original contiene un arco de hasta 250 unidades, mientras la especificación establece 210; el nuevo motor aplica 210 por defecto y se corrigió el límite en la práctica local. 

Formatos de `tournamentRules.js`: copa 4/8/16/32/64; liga 1v1 4–30; liga compartida 4–8 (3–10 fechas); liguilla y eliminación 4 y pares 6–32, con variantes de grupo y clasificación preestablecidas. No se alteraron las funciones originales de calendario. El adaptador aislado usa partidas compartidas en grupos pequeños y parejas en grupos grandes; para una liga compartida de más de cuatro se interpreta cada fecha configurada como una vuelta round-robin completa, decisión provisional que requiere confirmación antes de integración. Una liga de cuatro en formato liga 1v1 pasa a 3 fechas compartidas por defecto en el adaptador, sin modificar Cancha Tablero. No se admiten ligas autónomas de 2/3 si el formato original no lo admite. El reglamento de grupos y jornadas debe validarse en el flujo real antes de habilitarlo.

## Archivos
- Modificado `public/index.html`: acceso claramente etiquetado como práctica local.
- Nuevo `public/ironarena/`: copia de recursos y código V31; navegación, aviso no rankeado, botón de pantalla completa y arcos iguales al saltar trivia. El prototipo aún tiene preguntas de ejemplo, temporizador local y bots.
- Nuevo `src/engines/ironArenaEngine.js`: instancia independiente con paso fijo de 60 Hz; entradas por identidad, secuencia y rango; geometría y física derivadas del prototipo; modalidades supervivencia, tiempo y muerte súbita; goles reales separados de vidas; desconexiones acumuladas por pasos; instantáneas y eventos. API interna: `createArena({participants,mode,durationSeconds,lives,powerUps,goalConfig,trivia})`, `step`, `input`, `setConnected`, `abandon`, `choosePowerUp`, `snapshot`, `drainEvents`. El tiempo de ruleta se limita provisionalmente a 8 segundos con selección automática propia; no hay validación de reloj real ni transporte todavía. Los resultados de la trivia deben proceder de un servicio servidor validado, no del cliente. El motor requiere revisión de casos límite y pruebas largas; no habilitarlo para ELO.
- Nuevo `src/services/ironArenaRules.js`: puntos en medias unidades, posiciones compartidas, clasificación temporal/supervivencia, incomparecencias, orden de desempate, sorteo criptográfico, delta ELO por pares sin persistir y adaptador de formatos. La persistencia idempotente del sorteo no está implementada.
- Nuevo `src/services/arenaQuestionAllocation.js`: asignación de preguntas distintas por metadatos, comprobación de insuficiencia, preferencia por historial y proyección pública sin respuesta correcta. Requiere banco validado y normalizado; no incluye importador, almacenamiento de versiones ni ruta HTTP.
- Nuevas pruebas `tests/ironArenaRules.test.js`, `tests/ironArenaEngine.test.js`.
- Documentación y especificación original en `docs/`.

## Estado de requisitos
| Área | Estado |
|---|---|
| Conservación de archivos y formatos originales | Código original preservado; regresión integral pendiente |
| Física IronArena | Port parcial sin DOM, pruebas aisladas |
| Puntuación y clasificación IronArena | Funciones aisladas, no persistidas |
| Preguntas equivalentes | Algoritmo aislado, sin integración con bancos ni trivia |
| ELO | Cálculo aislado; no ranking, homologación ni escritura de ELO |
| Invitados, recuperación, conversión | Pendiente |
| Torneos anónimos, QR, lobby, asistentes, automatización | Pendiente |
| Cancha Tablero personalizado y bancos propios | Pendiente |
| Red autoritativa, Redis, recuperación, seguridad y auditoría | Pendiente |
| Series, resolución de fases, desempates persistentes, premios | Pendiente |
| Migraciones y expiración | Pendiente, no se realizaron cambios de esquema |
| Multidispositivo | Botón nativo en práctica, modo inmersivo alternativo y pruebas pendientes |
| Despliegue | No verificado; no se recomienda reemplazar producción |

## Pruebas
Ejecutado con Node 22: `node --test tests/ironArenaRules.test.js tests/ironArenaEngine.test.js tests/tournamentService.test.js`: 28 aprobadas, 0 fallos (19 nuevas + 9 originales). `node --check` de tres módulos nuevos y ambos scripts de la práctica. Salida en `PRUEBAS-PARCIALES.txt`. No se ejecutó el servidor con MySQL/Redis ni el resto de la batería (no hay dependencias instaladas ni servicios configurados); no hay pruebas de navegador, carga, latencia, recuperación real o seguridad integral. Los resultados no acreditan los criterios de aceptación completos.

## Instalación local
Con Node >=20 y una base MySQL de pruebas, ejecutar `npm ci`, copiar `.env.example` a `.env` y completar sus variables (JWT_SECRET y conexión a MySQL, Redis opcional según configuración existente), `npm run migrate`, `npm start`. Consultar README original. La práctica local se puede abrir en `/ironarena/`. Las pruebas aisladas indicadas arriba no necesitan base ni dependencias externas. No se agregaron dependencias ni variables de entorno; no se incluyen `.env` original ni `.git` ni `node_modules`. Se conservaron recursos y archivos de uploads aportados. Usar una copia de la base para pruebas y no desplegar como versión final. No se ejecutaron migraciones.
