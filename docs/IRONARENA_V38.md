# IronArena V38 — sincronización visual persistente

Base: `ankara-goat(20261207-162405).zip` (V37). Parche de frontend; no cambia el contrato de Socket.IO (protocolo 4), la física competitiva del servidor, ni la persistencia, ni Redis/MySQL.

## Diagnóstico y cambios

La V37 reconstruía una escena predictiva a partir del último snapshot y las entradas locales pendientes. El rival avanzaba por extrapolación solamente seis ticks; luego se detenía. La presentación aplicaba un filtro sobre esas posiciones discontinuas y desactivaba el filtro cerca de la pelota. El resultado podía ser una ficha remota irregular incluso con 60 FPS. La primera variante V38 que solo combinaba la interpolación con esa escena se descartó: en la comparación empeoraba algunas correcciones cercanas a los contactos.

La versión entregada conserva una única escena de presentación durante la partida. Los rivales siguen una línea temporal de snapshots reales, con un reloj monotónico y un búfer adaptativo de 4 a 12 ticks (aprox. 67–200 ms). Entre muestras consecutivas se interpola linealmente; si faltan muestras se utilizan tangentes Hermite monótonas acotadas a los extremos, sin inventar sobrepasos. No se extrapolan indefinidamente las fichas remotas. La escena mantiene posiciones entre paquetes y limita su desplazamiento a la velocidad física. La ficha propia utiliza las entradas numeradas/confirmadas de V35, sin esperar el búfer remoto. El solver continuo compartido resuelve la pelota contra el desplazamiento de las fichas visibles; una colisión local puede producir un rebote especulativo inmediato. La pelota converge a la trayectoria recibida del servidor, con una breve protección de 120 ms tras un contacto local para no arrastrarla de vuelta a través de la ficha. Los goles, vidas, ruleta, saques y resultados siguen viniendo del servidor. Los efectos confirmados se reproducen cuando avanza la línea temporal de presentación. Los saques no reinician innecesariamente las posiciones visibles de las fichas. Si la pestaña se oculta, se reinicia la presentación al regresar, en vez de reproducir una cola vieja.

El cliente ya no ejecuta el replay especulativo V36 ni el suavizador V37 en cada cuadro. Se retiró el suavizador remoto anterior. Se conservan las funciones de predicción anteriores exportadas por `scene-prediction.js` para las pruebas de regresión existentes, aunque no están en la ruta activa de renderizado. No se agregan mensajes de red ni dependencias. Se actualizaron las versiones de recursos y enlaces para evitar mezclar clientes viejos con nuevos.

## Diagnóstico en pantalla

RTT: ida y vuelta de un mensaje. Entrada: confirmación de la última entrada aplicada. FPS: frecuencia de renderizado. Jitter: promedio exponencial de la diferencia absoluta entre el intervalo de llegada de estados y el intervalo esperado a partir de los ticks físicos. Hz: muestras físicas aceptadas por segundo (ventana de hasta 3 s); objetivo nominal 60 Hz en 30 paquetes/s. El título emergente indica búfer, paquetes/s, antigüedad, entradas pendientes, huecos de muestras y agotamientos del búfer. Los huecos de ticks indican muestras no recibidas/aceptadas; no miden pérdida de paquetes IP o TCP. El RTT no disminuye debido al búfer.

## Verificación

`npm test`: 169/169 en la base; 175/175 después del parche (se reemplazaron 3 pruebas del suavizador anterior por 9 de la escena persistente y el reloj). Se preservan las pruebas del solver y reglas del servidor. Se verificaron 18.000 muestras visuales en 4 simulaciones de 30 segundos: tres con dos clientes y una con cuatro. RTT asimétricos de 20 a 400 ms, variación de llegada de hasta 25 ms y omisión artificial de actualizaciones en los escenarios de alta latencia. La distancia entre centros de ficha viva y pelota no fue inferior a 29,9 unidades en las muestras evaluadas (radio combinado 30; tolerancia numérica 0,1). Los tests limitan a 11,02 unidades el desplazamiento de la ficha remota entre muestras consecutivas de 1/60 s dentro del mismo saque. La prueba de contacto local verifica que la pelota cambia de dirección sin recibir otro snapshot y que el marcador no cambia especulativamente.

Comparación adicional V37 original contra V38, mismo motor, entradas y calendario artificial de red; 30 s por par, se omiten los primeros dos segundos y los cambios de saque para la métrica. Variación acumulada vectorial de velocidad entre muestras consecutivas (unidades por cuadro), y mayor desplazamiento remoto observado dentro de los tramos evaluados, redondeados:

| RTT | V37 variación | V38 variación | V37 salto máx. | V38 salto máx. |
|---:|---:|---:|---:|---:|
| 20 | 554 | 199 | 38 | 11 |
| 80 | 3138 | 245 | 77 | 11 |
| 160 | 7090 | 3247 | 88 | 11 |
| 329 | 9336 | 3440 | 72 | 11 |
| 250 | 7647 | 3106 | 99 | 11 |
| 400 | 7017 | 3033 | 81 | 11 |

Estos resultados no son medidas de latencia real, ni demuestran ausencia universal de errores. La reproducción con jitter puede entregar muestras fuera de orden artificialmente y no equivale al comportamiento de TCP. Se verificó en Chromium con los archivos HTML/CSS/JS reales inyectados y estados del motor por un transporte simulado: 177 cuadros en una ventana de 3 s, 60 FPS, 59 Hz, sin errores JavaScript, movimiento propio y remoto, sin iframe. La navegación HTTP real fue bloqueada por el administrador del entorno (ERR_BLOCKED_BY_ADMINISTRATOR); no se probó una partida real en Railway. No se midió audio real, pantalla completa física ni carga de producción en esta revisión.

## Límites y decisión de diseño

La escena de presentación es especulativa: con RTT alto un rebote visual local puede no coincidir con el resultado posterior del servidor. Los efectos confirmados siguen la línea temporal y por tanto pueden llegar después de un rebote especulativo. El rival y la trayectoria de referencia de la pelota llevan el retraso de red más el búfer de presentación. En caso de faltantes largos la interpolación se detiene y recupera cuando hay muestras; no se garantiza fluidez sin actualizaciones. Cerca de contactos simultáneos irresolubles se rechaza un paso visual, igual que en el solver del servidor. En saques se evita atravesar una pelota estacionaria, lo que puede impedir que la ficha alcance instantáneamente su objetivo. No se garantiza una partida sin lag con 329 ms de RTT; acercar el servidor a los jugadores sigue siendo importante.

## Instalación

Descomprimir el parche en la raíz de la versión actual, reemplazar los archivos, `npm test`, subir a GitHub y desplegar en Railway. Recargar todos los clientes con Ctrl+F5. No hay nuevas migraciones ni dependencias, ni variables de entorno. Comparar en dos dispositivos: RTT, Entrada, FPS, jitter, Hz y (pasando el mouse) búfer/huecos. Si los estados caen muy por debajo de 60 Hz y el jitter/huecos aumentan, investigar transporte/servidor antes de seguir cambiando el renderizado.
