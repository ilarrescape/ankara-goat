# ANKARAGOAT

## Evolución de la plataforma multijuego y sistema integral de competiciones

### Especificaciones funcionales, reglamento competitivo, arquitectura técnica y pruebas de aceptación

---

# 1. Objetivo general

Voy a proporcionarte dos archivos ZIP independientes:

- **Archivo ZIP 1 — AnkaraGOAT:** contiene el código fuente completo de AnkaraGOAT en su estado actual.
    
- **Archivo ZIP 2 — IronArena:** contiene el código fuente independiente del videojuego arcade multijugador IronArena, denominado también Octágono de Hierro.
    
El objetivo es analizar, modificar, ampliar e integrar ambos proyectos para convertir AnkaraGOAT en una plataforma multijuego de competiciones online que permita organizar torneos tanto de conocimientos futbolísticos como de cualquier temática personalizada, además de competiciones puramente arcade.

AnkaraGOAT deberá conservar su identidad original, sus funcionalidades existentes, sus federaciones, sus rankings, sus formatos competitivos, sus usuarios y sus mecanismos de organización de torneos.

Al mismo tiempo, deberá eliminar las barreras de entrada para aquellas personas que simplemente quieran organizar una competición o participar en ella sin registrarse.

La plataforma deberá poder ser utilizada por:

- Jugadores habituales.
    
- Comunidades futbolísticas.
    
- Federaciones.
    
- Profesores y estudiantes.
    
- Instituciones educativas.
    
- Empresas.
    
- Grupos de amigos.
    
- Organizadores de eventos.
    
- Comunidades online.
    
- Creadores de contenido.
    

La implementación deberá ser funcional, escalable, modular, segura, económicamente eficiente, atractiva visualmente y compatible con computadoras, tablets y dispositivos móviles.

No quiero una demostración superficial, un prototipo aislado ni una reconstrucción completa del sistema.

**Quiero una evolución real de AnkaraGOAT mediante la integración de IronArena y la ampliación de las funcionalidades existentes.**

---

# 2. Análisis previo de los archivos y del código fuente

Antes de realizar cualquier modificación:

1. Descomprimir ambos archivos ZIP en directorios independientes.

2. Analizar integralmente la arquitectura actual de AnkaraGOAT.
    
3. Analizar integralmente el código independiente de IronArena.
    
4. Identificar las tecnologías, dependencias y versiones utilizadas.
    
5. Revisar los modelos de datos.
    
6. Revisar las rutas, controladores y servicios.
    
7. Revisar los eventos de Socket.IO y sus mecanismos de sincronización.
    
8. Analizar los sistemas de autenticación y autorización.
    
9. Analizar el funcionamiento actual de las federaciones.
    
10. Identificar todos los formatos competitivos existentes.
    
11. Revisar los generadores de calendarios, grupos y cuadros eliminatorios.
    
12. Analizar los sistemas de partidas, preguntas, usuarios, estadísticas y rankings.
    
13. Revisar el motor físico, los controles y las mecánicas de IronArena.
    
14. Identificar componentes reutilizables.
    
15. Detectar incompatibilidades, duplicaciones y posibles problemas de rendimiento.
    
16. Identificar qué funcionalidades necesitan refactorización y cuáles pueden mantenerse intactas.
    

AnkaraGOAT será el proyecto principal sobre el cual se realizará la integración.

IronArena deberá incorporarse como un nuevo motor de juego dentro de AnkaraGOAT y no como una aplicación aislada que obligue al usuario a utilizar otro sistema de autenticación o de salas.

## 2.1. Conservación del sistema existente

No reconstruir desde cero funcionalidades que ya funcionan correctamente.

Mantener la compatibilidad con:

- Usuarios existentes.
    
- Perfiles.
    
- Estadísticas.
    
- Federaciones.
    
- Rankings.
    
- ELO.
    
- Trofeos.
    
- Bancos de preguntas.
    
- Bancos de conocimientos.
    
- Competiciones existentes.
    
- Formatos competitivos.
    
- Recursos multimedia.
    
- Configuraciones existentes.
    

Utilizar preferentemente el stack tecnológico actual de AnkaraGOAT.

Evitar introducir nuevas dependencias, servicios externos o infraestructura adicional cuando las funcionalidades puedan implementarse correctamente utilizando los componentes existentes. Solamente hacerlo si es estrictamente necesario.

## 2.2. Jerarquía de requisitos

En caso de contradicción entre comportamientos del código existente y las nuevas especificaciones:

- Las reglas funcionales expresamente definidas en este documento tienen prioridad.
    
- Las funcionalidades existentes que no hayan sido modificadas expresamente deberán conservarse.
    
- Los formatos competitivos originales deberán mantenerse.
    
- No eliminar funcionalidades por conveniencia técnica.
    
- Las decisiones estrictamente técnicas podrán resolverse mediante criterios de seguridad, rendimiento, mantenibilidad y compatibilidad.
    

Documentar cualquier incompatibilidad relevante y la solución adoptada.

---

# 3. Nueva arquitectura conceptual de AnkaraGOAT

AnkaraGOAT deberá organizarse alrededor de seis dimensiones independientes y relacionadas.

## 3.1. Identidad del participante

- Usuario registrado.
    
- Usuario invitado.
    

## 3.2. Contexto competitivo

- Federativo.
    
- Regular no federativo.
    
- Anónimo.
    

## 3.3. Motor de juego

- Cancha Tablero.
    
- IronArena.
    

## 3.4. Tipo de conocimiento

- Futbolístico.
    
- Personalizado.
    
- Sin trivia, exclusivamente cuando el motor de juego lo permita.
    

## 3.5. Formato competitivo

Utilizar exclusivamente los formatos preestablecidos en la versión original de AnkaraGOAT y sus configuraciones compatibles.

No inventar nuevos formatos competitivos ni modificar arbitrariamente los existentes.

## 3.6. Condición competitiva

- Rankeado.
- No rankeado.
    

La condición rankeada deberá determinarse desde el servidor según las reglas de elegibilidad y no mediante una decisión arbitraria del organizador.

## 3.7. Desacoplamiento

Estas dimensiones deberán mantenerse desacopladas dentro de la arquitectura, aunque estarán sujetas a reglas de compatibilidad.

Por ejemplo:

- Un torneo educativo de programación podrá utilizar IronArena.
    
- Un torneo federativo futbolístico podrá utilizar Cancha Tablero.
    
- Un torneo anónimo podrá utilizar preguntas personalizadas.
    
- Un torneo oficial de IronArena podrá desarrollarse sin trivia y otorgar ELO si cumple las condiciones correspondientes.
    

No crear sistemas completamente independientes de torneos para cada videojuego.

Deberá existir un núcleo competitivo común encargado de:

- Participantes.
    
- Inscripciones.
    
- Calendarios.
    
- Convocatorias.
    
- Grupos.
    
- Clasificaciones.
    
- Eliminatorias.
    
- Puntuaciones.
    
- Desempates.
    
- Resultados.
    
- Permisos.
    
- Estadísticas.
    
- Auditorías.
    

Cada videojuego deberá implementar exclusivamente sus propias mecánicas y comunicar los resultados al núcleo competitivo mediante un contrato común.

---

# 4. Sistema de usuarios registrados e invitados

## 4.1. Usuarios registrados

Los usuarios registrados deberán conservar todas las funcionalidades actuales:

- Perfil personal.
    
- Escudo o avatar.
    
- Historial de partidas.
    
- Estadísticas.
    
- Rankings.
    
- ELO.
    
- Participación en federaciones.
    
- Creación de competiciones.
    
- Trofeos.
    
- Logros.
    
- Participación en torneos federativos y no federativos.
    

## 4.2. Usuarios invitados

Implementar un sistema que permita utilizar AnkaraGOAT sin necesidad de registrarse.

Un usuario invitado podrá:

- Crear un torneo.
    
- Administrar sus propios torneos.
    
- Incorporarse a un torneo mediante un enlace, código o código QR.
    
- Elegir un nombre visible.
    
- Seleccionar un avatar o escudo temporal.
    
- Participar en partidas.
    
- Consultar clasificaciones.
    
- Acceder a resultados.
    
- Consultar sus estadísticas dentro de la competición.
    
- Obtener trofeos y reconocimientos asociados al torneo.
    
- Exportar o compartir sus resultados cuando corresponda.
    

Los invitados no tendrán ELO ni ranking global.

Sí deberán disponer de estadísticas temporales asociadas a su identidad dentro de la competición.

## 4.3. Identidad temporal

Cada invitado deberá disponer de una identidad interna única.

No utilizar exclusivamente el nombre visible como identificador.

Implementar sesiones temporales seguras que permitan:

- Reconexión.
    
- Recuperación de identidad.
    
- Recuperación de estadísticas.
    
- Prevención de participantes duplicados.
    
- Prevención de suplantaciones.
    
- Continuidad de la participación después de cerrar accidentalmente el navegador.
    

Utilizar cookies seguras o mecanismos equivalentes para facilitar la recuperación automática de la sesión.

## 4.4. Recuperación administrativa

El organizador anónimo deberá recibir:

- Un código público de incorporación.
    
- Un enlace público de invitación.
    
- Un código QR.
    
- Una clave administrativa privada o enlace privado de recuperación.
    

El código público nunca deberá otorgar permisos administrativos.

La clave administrativa deberá generarse mediante mecanismos criptográficamente seguros.

Nunca exponer públicamente los tokens administrativos.

La recuperación deberá permitir administrar el torneo desde otro navegador o dispositivo sin necesidad de crear una cuenta.

## 4.5. Conversión de invitado a usuario registrado

Permitir que un invitado cree posteriormente una cuenta y vincule su identidad temporal.

Deberá poder conservar:

- Historial disponible.
- Resultados.
- Estadísticas.
- Trofeos.
- Reconocimientos.
    

No otorgar ELO retroactivamente por partidas disputadas como invitado.

La vinculación deberá realizarse antes de que expiren los datos y mediante una comprobación segura de la titularidad de la identidad temporal.

Evitar que un usuario pueda apropiarse de los resultados de otro invitado.

---

# 5. Tipos de torneos

Mantener y ampliar el sistema competitivo mediante tres categorías principales.

## 5.1. Torneos federativos

Son aquellos organizados dentro de una federación de AnkaraGOAT.

Mantener:

- Presidentes y administradores.
    
- Secretarios y demás roles existentes.
    
- Miembros federados.
    
- Permisos y jerarquías.
    
- Competiciones internas.
    
- Competiciones interfederativas.
    
- Bancos de conocimientos federativos.
    
- Bancos de preguntas federativos.
    
- Rankings y estadísticas federativas.
    
- Reglamentos existentes.
    
- Formatos competitivos existentes.
    
- Trofeos y reconocimientos federativos.
    

La incorporación de IronArena no deberá eliminar ni degradar ninguna funcionalidad federativa.

Los torneos federativos deberán poder utilizar los motores de juego compatibles.

Respetar las restricciones de pertenencia, participación y autorización de las federaciones.

## 5.2. Torneos regulares no federativos

Son competiciones organizadas por usuarios registrados que no dependen necesariamente de una federación.

El organizador podrá seleccionar:

- Nombre.
    
- Descripción.
    
- Identidad visual.
    
- Motor de juego.
    
- Tipo de conocimiento.
    
- Formato competitivo preestablecido.
    
- Cantidad de participantes compatible con el formato.
    
- Configuración de las partidas.
    
- Banco de preguntas.
    
- Banco de conocimientos.
    
- Condiciones de clasificación admitidas por el formato.
    
- Fecha de inicio, cuando corresponda.
    
- Visibilidad pública o privada.
    
- Admisión de participantes invitados.
    
- Nivel de automatización.
    
- Trofeo personalizado.
    

## 5.3. Torneos anónimos

Cualquier visitante deberá poder crear un torneo sin registrarse.

Flujo esperado:

1. Ingresar a AnkaraGOAT.
    
2. Seleccionar «Crear torneo rápido».
    
3. Introducir un nombre.
    
4. Elegir un videojuego.
    
5. Seleccionar la temática o modalidad sin trivia.
    
6. Seleccionar un formato competitivo existente.
    
7. Configurar las opciones necesarias.
    
8. Agregar o importar preguntas, cuando corresponda.
    
9. Generar la sala.
    
10. Obtener el enlace, código y código QR.
    
11. Compartir la invitación.
    
12. Iniciar la competición.
    

Los torneos anónimos no otorgarán ELO ni puntos para rankings globales, incluso cuando participen usuarios registrados.

El objetivo es que cualquier persona pueda organizar una competición sin instalar aplicaciones, crear cuentas ni completar formularios innecesarios.

---

# 6. Sistema de conocimientos y temáticas

AnkaraGOAT dejará de estar limitado exclusivamente al conocimiento futbolístico.

## 6.1. Conocimiento futbolístico

Utilizar:

- Banco oficial de AnkaraGOAT.
    
- Bancos futbolísticos autorizados.
    
- Bancos federativos compatibles con el contexto competitivo.
    

Conservar las categorías, dificultades y mecanismos de selección existentes cuando sean compatibles con el nuevo reglamento.

Una competición futbolística no será automáticamente elegible para ELO.

## 6.2. Conocimiento personalizado

Permitir competiciones sobre cualquier temática.

Por ejemplo:

- Programación.
    
- Historia.
    
- Matemáticas.
    
- Geografía.
    
- Informática.
    
- Cine.
    
- Música.
    
- Cultura general.
    
- Ciencias.
    
- Capacitación empresarial.
    
- Contenidos educativos específicos.
    

Estas competiciones utilizarán preguntas proporcionadas o seleccionadas por el organizador.

Los torneos personalizados no otorgarán ELO global, independientemente de que sus participantes estén registrados.

## 6.3. Modalidad sin trivia

IronArena deberá admitir competiciones puramente arcade.

En esta modalidad:

- No se utilizarán preguntas.
    
- Todos los jugadores comenzarán con arcos idénticos.
    
- No existirán estadísticas de conocimientos.
    
- Se ocultarán las columnas y configuraciones relacionadas con trivia.
    
- Los criterios de desempate omitirán las respuestas correctas.
    

IronArena sin trivia podrá otorgar ELO cuando utilice una configuración oficial homologada y cumpla todas las condiciones de elegibilidad.

No implementar Cancha Tablero sin trivia como una nueva modalidad salvo que ya exista y sea compatible con su funcionamiento original.

---

# 7. Banco de preguntas y banco de conocimientos

Diferenciar expresamente ambos conceptos.

## 7.1. Banco de preguntas

Contiene las preguntas utilizadas por los motores de juego.

El organizador podrá:

- Crear preguntas manualmente.
    
- Editar preguntas.
    
- Eliminar preguntas.
    
- Duplicar preguntas.
    
- Activar o desactivar preguntas.
    
- Crear categorías.
    
- Definir dificultades.
    
- Agregar imágenes.
    
- Agregar recursos multimedia compatibles.
    
- Configurar el tiempo de respuesta individual.
    
- Importar preguntas mediante CSV, Excel o JSON.
    
- Descargar plantillas de importación.
    
- Exportar bancos de preguntas.
    
- Consultar cantidades disponibles.
    
- Previsualizar preguntas.
    
- Consultar errores de validación.
    

Cada pregunta deberá disponer, como mínimo, de:

- Identificador interno.
    
- Enunciado.
    
- Opciones de respuesta.
    
- Respuesta correcta.
    
- Categoría.
    
- Dificultad.
    
- Tiempo máximo de respuesta.
    
- Recurso multimedia opcional.
    
- Estado de activación.
    

Los metadatos podrán recibir valores predeterminados cuando el organizador no los especifique, pero deberán quedar definidos antes de utilizar la pregunta en una competición.

## 7.2. Formato de importación JSON

Implementar y documentar un formato oficial de importación.

Ejemplo:

```
{
  "titulo": "Programación orientada a objetos",
  "descripcion": "Banco de preguntas de ejemplo",
  "preguntas": [
    {
      "enunciado": "¿Qué es el encapsulamiento?",
      "opciones": [
        "Ocultar detalles internos de un objeto",
        "Duplicar clases",
        "Eliminar atributos",
        "Compilar código"
      ],
      "respuesta_correcta": 0,
      "categoria": "POO",
      "dificultad": "media",
      "tiempo_segundos": 15
    }
  ]
}
```

El índice de la respuesta correcta comenzará en cero en este formato de intercambio.

Adaptar el formato a los modelos internos existentes sin romper la compatibilidad con los importadores actuales.

Proporcionar plantillas descargables y documentación que permita generar bancos utilizando herramientas externas de inteligencia artificial.

## 7.3. Banco de conocimientos

El banco de conocimientos será un conjunto de materiales que los participantes podrán utilizar para prepararse.

Podrá contener:

- Enlaces de documentación.
    
- Apuntes.
    
- Textos.
    
- Documentos PDF.
    
- Videos.
    
- Recursos educativos.
    
- Material complementario.
    

No confundir el banco de conocimientos con el banco de preguntas.

El material de estudio deberá estar disponible antes y después de las partidas, pero no deberá presentarse como ayuda durante una pregunta activa.

## 7.4. Validaciones

Detectar:

- Preguntas duplicadas.
    
- Opciones duplicadas.
    
- Preguntas sin respuesta correcta.
    
- Respuestas correctas inexistentes.
    
- Campos obligatorios incompletos.
    
- Categorías inválidas.
    
- Dificultades inválidas.
    
- Tiempos de respuesta inválidos.
    
- Recursos multimedia inválidos.
    
- Archivos de importación incorrectos.
    
- Bancos insuficientes.
    
- Distribuciones de preguntas que impidan garantizar equivalencia.
    

Mostrar errores comprensibles y permitir corregirlos.

## 7.5. Banco insuficiente

Si el banco de preguntas no permite cumplir las reglas de equivalencia y distribución, impedir iniciar el torneo.

No reducir automáticamente la cantidad de preguntas.

No modificar automáticamente la dificultad.

No sustituir categorías.

No permitir preguntas coincidentes entre participantes de una misma partida para compensar un banco insuficiente.

Informar al organizador:

- Cantidad de preguntas disponibles.
    
- Cantidad necesaria.
    
- Categorías insuficientes.
    
- Dificultades insuficientes.
    
- Tiempos de respuesta incompatibles.
    
- Configuraciones que impiden iniciar.
    

## 7.6. Equivalencia competitiva

Los participantes deberán recibir preguntas diferentes, pero equivalentes en:

- Categoría.
    
- Dificultad.
    
- Tiempo máximo de respuesta.
    
- Cantidad total de preguntas.
    

Cada posición dentro de una secuencia de trivia deberá respetar la misma combinación de categoría, dificultad y tiempo para todos los jugadores.

Ejemplo:

- Pregunta 1: Historia, fácil, 10 segundos.
    
- Pregunta 2: Jugadores, media, 15 segundos.
    
- Pregunta 3: Clubes, media, 15 segundos.
    
- Pregunta 4: Selecciones, difícil, 20 segundos.
    
- Pregunta 5: Competiciones, difícil, 20 segundos.
    

Cada participante recibirá preguntas distintas que respeten esa estructura.

La selección deberá realizarse desde el servidor.

La equivalencia se determinará mediante los metadatos del banco, sin asumir que ello garantiza una dificultad real idéntica.

## 7.7. Reutilización de preguntas

- No repetir una misma pregunta dentro de una partida, entre participantes ni dentro de la secuencia individual de un participante.
    
- Priorizar preguntas que el jugador todavía no haya respondido.
    
- Permitir reutilización entre jornadas cuando sea necesario.
    
- Cuando se agoten las preguntas nuevas compatibles, priorizar aquellas que el jugador haya respondido hace más tiempo.
    
- No alterar los criterios de equivalencia para evitar repeticiones.
    
- Distribuir las preguntas procurando que ningún jugador reciba sistemáticamente preguntas que ya conoce mientras otros reciben preguntas nuevas.
    

El banco mínimo deberá permitir generar correctamente una partida completa.

No será obligatorio disponer de preguntas completamente nuevas para todas las jornadas.

## 7.8. Integridad del banco

Una vez iniciado el torneo, conservar una versión inmutable del banco utilizado.

El organizador no podrá modificar preguntas activas para beneficiar o perjudicar participantes.

Las respuestas correctas no deberán enviarse al cliente antes de que termine el período de respuesta correspondiente.

Los bancos privados no deberán incorporarse automáticamente al banco oficial.

## 7.9. Preguntas incorrectas detectadas durante una competición

Implementar un mecanismo de reporte e impugnación.

Si una pregunta incorrecta afecta significativamente el resultado:

- Registrar la incidencia.
    
- Identificar la pregunta.
    
- Identificar los partidos afectados.
    
- Registrar la justificación.
    
- Permitir, mediante una acción autorizada y auditada, anular y repetir la partida.
    

No modificar silenciosamente los resultados.

En IronArena no recalcular simplemente los goles o las posiciones, porque el tamaño del arco pudo haber influido sobre todo el desarrollo de la partida.

Si se autoriza una corrección del banco para una repetición, crear una versión excepcional auditada. No sobrescribir la versión histórica original.

En competiciones rankeadas, exigir permisos y controles adicionales.

No duplicar estadísticas, ELO, resultados ni premios al repetir una partida.

---

# 8. Sistema de ELO y rankings

## 8.1. ELO independiente por videojuego

Cada usuario registrado deberá disponer de un ELO independiente para cada videojuego:

- ELO de Cancha Tablero.
    
- ELO de IronArena.
    

No crear inicialmente un ELO diferente para cada modalidad interna de IronArena.

El ELO de IronArena representará el rendimiento competitivo general del jugador, incluyendo las modalidades oficiales con trivia y sin trivia.

Conservar intacto el ELO existente de Cancha Tablero.

No reiniciar rankings durante la migración.

## 8.2. Elegibilidad

Una partida podrá modificar el ELO únicamente cuando cumpla todas las condiciones correspondientes.

|Tipo de competición|Clasificación interna|ELO global|
|---|---|---|
|Federativa futbolística elegible|Sí|Según reglamento y configuración oficial|
|Regular futbolística oficial|Sí|Sí, si cumple las condiciones|
|Regular personalizada|Sí|No|
|Federativa personalizada|Sí|No|
|Anónima futbolística|Sí|No|
|Anónima personalizada|Sí|No|
|Partida con invitados|Sí|No|
|IronArena oficial con trivia futbolística|Sí|Sí|
|IronArena oficial sin trivia|Sí|Sí|
|IronArena con configuración no homologada|Sí|No|
|Partido definitivo de desempate|Sí|No|
|Victoria automática sin disputar el partido|Sí|No|

En las partidas de desempate, la clasificación interna se refiere exclusivamente a la resolución de las posiciones en disputa, sin modificar los puntos de la fase regular.

## 8.3. Configuraciones oficiales homologadas

Las configuraciones oficiales deberán ser preestablecidas y administradas exclusivamente por AnkaraGOAT.

Podrán contemplar:

- Motor de juego.
    
- Modalidad.
    
- Cantidad de jugadores.
    
- Tamaño inicial de arcos.
    
- Tamaño máximo de arcos.
    
- Penalización por respuesta incorrecta.
    
- Cantidad de preguntas.
    
- Categorías y dificultades autorizadas.
    
- Tiempos de respuesta.
    
- Límite de goles.
    
- Duración.
    
- Power-ups.
    
- Otras condiciones competitivas.
    

Los organizadores podrán seleccionar configuraciones oficiales, pero no modificar sus parámetros competitivos manteniendo la condición rankeada.

Si modifican un parámetro competitivo homologado, la competición pasará automáticamente a ser no rankeada.

Los cambios puramente visuales no deberán afectar la elegibilidad cuando no otorguen ventajas competitivas.

## 8.4. Cálculo del ELO

Conservar el algoritmo actual de Cancha Tablero.

Para IronArena:

- Implementar comparaciones por pares.
    
- Considerar victoria frente a quienes finalicen en posiciones inferiores.
    
- Considerar derrota frente a quienes finalicen en posiciones superiores.
    
- Considerar empate frente a quienes compartan posición.
    
- Normalizar las variaciones según la cantidad de adversarios.
    
- Calcular todas las variaciones utilizando los valores anteriores al partido.
    
- Actualizar los valores de forma consistente y transaccional.
    

Utilizar los parámetros existentes cuando sean compatibles.

Como referencia inicial, si no existen parámetros reutilizables:

- ELO inicial: 1.000.
    
- Factor K: 32.
    
- Victoria: 1.
    
- Empate: 0,5.
    
- Derrota: 0.
    

Documentar el algoritmo y sus parámetros.

## 8.5. Prevención de manipulación

Detectar patrones sospechosos, incluyendo:

- Enfrentamientos excesivamente repetitivos.
    
- Abandonos sistemáticos.
    
- Derrotas deliberadas.
    
- Creación automatizada de cuentas.
    
- Resultados anómalos.
    
- Partidas artificialmente breves.
    
- Manipulación mediante configuraciones.
    
- Duplicación de resultados.
    

No sancionar automáticamente a usuarios únicamente por jugar frecuentemente entre ellos.

Registrar incidencias y aplicar mecanismos proporcionados de revisión.

En partidas realmente disputadas que terminen por abandono, utilizar el resultado competitivo validado y las reglas oficiales de elegibilidad. No otorgar ELO por victorias automáticas ante jugadores que nunca se presentaron.

Los partidos definitivos de desempate no modificarán el ELO.

## 8.6. Rankings federativos

Conservar los mecanismos de rankings federativos existentes.

No confundir:

- Puntos obtenidos dentro de una competición.
    
- ELO del videojuego.
    
- Puntos de rankings federativos.
    
- Estadísticas personales.
    
- Trofeos.
    

Cada sistema deberá mantener sus propias reglas.

---

# 9. Selección de videojuegos

AnkaraGOAT ofrecerá inicialmente dos videojuegos.

## 9.1. Cancha Tablero

Conservar el videojuego actual.

Mantener:

- Mecánicas de tablero.
    
- Dados.
    
- Casilleros.
    
- Preguntas.
    
- Eventos especiales.
    
- Ruletas.
    
- Sistema de turnos.
    
- Animaciones.
    
- Sonidos.
    
- Estadísticas.
    
- Recursos gráficos.
    
- Configuraciones existentes.
    
- Modalidades competitivas compatibles.
    

Adaptar el motor para utilizar bancos de preguntas personalizados sin depender exclusivamente del conocimiento futbolístico.

No introducir las reglas físicas ni el sistema de puntuación específico de IronArena dentro de Cancha Tablero.

## 9.2. IronArena — Octágono de Hierro

Integrar el videojuego independiente proporcionado en el segundo archivo ZIP.

IronArena es un videojuego arcade competitivo multijugador que combina elementos de Pong, tejo, air hockey, trivia y supervivencia.

Deberá permitir partidas de entre dos y cuatro participantes simultáneos.

Mantener:

- Estética futurista.
    
- Estética metálica.
    
- Iluminación.
    
- Arena.
    
- Fichas.
    
- Arcos.
    
- Controles.
    
- Cámaras.
    
- Sonidos.
    
- Música.
    
- Efectos visuales.
    
- Física de la pelota.
    
- Escombros.
    
- Rebotes.
    
- Power-ups.
    
- Mecánicas originales.
    

No sustituir las mecánicas existentes por una versión simplificada.

La modificación gráfica principal expresamente solicitada será incorporar, en la parte superior de cada ficha, el escudo que el jugador haya seleccionado o subido a su perfil.

Para invitados, utilizar un escudo temporal seleccionado por el participante o asignado automáticamente.

Realizar únicamente las adaptaciones visuales adicionales necesarias para la integración, sincronización y compatibilidad multidispositivo.

---

# 10. Integración técnica de IronArena

Ambos videojuegos deberán compartir:

- Sistema de usuarios.
    
- Identidades de invitados.
    
- Autenticación.
    
- Autorización.
    
- Salas.
    
- Lobby.
    
- Invitaciones.
    
- Motor de torneos.
    
- Bancos de preguntas.
    
- Bancos de conocimientos.
    
- Administración.
    
- Infraestructura multijugador.
    
- Historial.
    
- Estadísticas.
    
- Resultados.
    
- Rankings correspondientes.
    

Cada videojuego deberá disponer de un motor independiente.

## 10.1. Contrato común entre motores

Implementar una interfaz común que permita comunicar:

- Creación de partida.
    
- Identificador de partida.
    
- Participantes asignados.
    
- Configuración.
    
- Estado de preparación.
    
- Inicio.
    
- Progreso.
    
- Estado actual.
    
- Finalización.
    
- Posiciones finales.
    
- Posiciones compartidas.
    
- Estadísticas.
    
- Desconexiones.
    
- Reconexiones.
    
- Incomparecencias.
    
- Abandonos.
    
- Incidencias.
    
- Resultados validados.
    

El motor competitivo no deberá depender de detalles internos específicos de la física de IronArena ni de las mecánicas del tablero.

## 10.2. Responsabilidad del núcleo competitivo

El núcleo competitivo será responsable de:

- Determinar enfrentamientos.
    
- Aplicar formatos existentes.
    
- Convocar jugadores.
    
- Validar participantes.
    
- Gestionar calendarios.
    
- Recibir resultados.
    
- Calcular puntuaciones.
    
- Resolver clasificaciones.
    
- Ejecutar desempates.
    
- Gestionar fases.
    
- Otorgar premios.
    
- Actualizar rankings.
    

Esta arquitectura deberá permitir incorporar futuros videojuegos sin reconstruir el sistema competitivo.

---

# 11. Mecánicas de IronArena

## 11.1. Escenario

Conservar el escenario octogonal futurista del proyecto proporcionado.

Cada participante dispondrá de:

- Ficha controlable.
    
- Escudo.
    
- Sector defensivo.
    
- Arco propio.
    
- Color identificativo.
    
- Contador de goles recibidos.
    
- Indicador de estado.
    
- Indicador de conexión.
    

Distribuir automáticamente las posiciones según la cantidad de participantes.

Conservar la geometría original del escenario.

Si la distribución de tres jugadores presenta diferencias geométricas inevitables, compensarlas mediante una asignación equilibrada y rotación de posiciones entre jornadas.

No deformar arbitrariamente el escenario.

## 11.2. Movimiento y controles

Mantener compatibilidad con:

- Teclado.
    
- Mouse.
    
- Pantallas táctiles.
    
- Controles adicionales existentes en el prototipo.
    

Conservar las configuraciones de cámara y sus transiciones.

Los controles móviles deberán permitir jugar competitivamente sin depender de un teclado físico.

## 11.3. Objetivo

Defender el arco propio y provocar goles en los arcos de los contrincantes.

La clasificación dependerá de la modalidad seleccionada:

- Supervivencia por goles recibidos.
    
- Partida por tiempo.
    
- Muerte súbita como mecanismo de desempate.
    

## 11.4. Power-ups

Conservar las estrellas y mecánicas especiales existentes.

Los power-ups que modifican vidas solamente estarán disponibles en la modalidad de supervivencia.

Desactivarlos en:

- Partidas por tiempo.
    
- Muerte súbita.
    
- Partidos definitivos de desempate.
    

No eliminar del código las mecánicas originales por el hecho de que determinadas modalidades no las utilicen.

## 11.5. Matriz de compatibilidad

|Mecánica|Supervivencia|Por tiempo|Muerte súbita|
|---|---|---|---|
|Trivia previa|Opcional|Opcional|No|
|Power-ups de vidas|Sí, según configuración|No|No|
|Escombros|Sí|Sí|Sí|
|Rebotes y aceleración|Sí|Sí|Sí|
|Eliminación por goles|Sí|No|Sí|
|Arcos modificados por trivia|Opcional|Opcional|No|
|Límite de tiempo competitivo|No|Sí|No|
|Arcos iguales al inicio|Sí|Sí|Sí|

En muerte súbita, todos los power-ups deberán estar desactivados.

---

# 12. Trivia previa a los partidos de IronArena

La trivia representará una ventaja competitiva basada en los conocimientos del jugador.

## 12.1. Funcionamiento

Antes de cada partido con trivia:

- Todos los participantes comenzarán con un arco de tamaño base.
    
- Recibirán preguntas diferentes pero equivalentes.
    
- Cada respuesta incorrecta aumentará exclusivamente el tamaño del arco del jugador que haya fallado.
    
- Las respuestas correctas mantendrán las dimensiones actuales del arco.
    
- Las preguntas no respondidas se considerarán incorrectas.
    
- Una respuesta incorrecta nunca modificará el arco de otro participante.
    
- El servidor validará las respuestas y calculará las dimensiones finales.
    

## 12.2. Fórmula

Tamaño final del arco:

`arcoFinal = min(arcoMaximo, arcoBase + errores × penalizacionPorError)`

Como referencia, utilizar los valores previamente establecidos para IronArena cuando sean compatibles con el prototipo:

- Arco base: 100 unidades del escenario.
    
- Penalización por error: 30 unidades.
    
- Arco máximo: 210 unidades.
    
- Cantidad predeterminada de preguntas: 5.
    

Las dimensiones deberán expresarse internamente en unidades del mundo físico del juego y no depender del tamaño de pantalla.

Validar estos valores contra la geometría real del motor.

## 12.3. Configuración

El organizador podrá configurar, dentro de los límites permitidos:

- Activación de la trivia.
    
- Cantidad de preguntas.
    
- Categorías.
    
- Dificultades.
    
- Tiempo de respuesta de las preguntas.
    
- Tamaño inicial del arco.
    
- Penalización por respuesta incorrecta.
    
- Tamaño máximo del arco.
    

Las configuraciones rankeadas deberán utilizar parámetros oficiales inmutables.

## 12.4. Temporizadores

Cada pregunta podrá tener un tiempo máximo de respuesta individual.

El tiempo total máximo de la trivia deberá calcularse automáticamente a partir de la suma de los tiempos individuales.

No permitir que un temporizador general incompatible interrumpa arbitrariamente preguntas activas.

Todos los participantes deberán disponer del mismo tiempo para cada posición equivalente de la secuencia.

Si todos responden antes de que expire el tiempo, el servidor podrá avanzar a la siguiente pregunta.

No permitir que un jugador avance unilateralmente y obtenga una ventaja de tiempo.

Aplicar también el tiempo individual configurable a las preguntas personalizadas de Cancha Tablero, respetando su sistema de turnos.

## 12.5. Estadísticas

Registrar:

- Preguntas asignadas.
    
- Preguntas correctas.
    
- Preguntas incorrectas.
    
- Preguntas no respondidas.
    
- Porcentaje de aciertos.
    
- Tiempo de respuesta.
    
- Categorías.
    
- Dificultades.
    
- Tamaño final del arco.
    

Diferenciar las preguntas no respondidas de las respuestas incorrectas explícitas, aunque ambas tengan la misma penalización competitiva.

## 12.6. Modalidad sin trivia

Si se desactiva la trivia:

- Omitir completamente esta fase.
    
- Utilizar arcos iguales.
    
- No exigir un banco de preguntas.
    
- No generar estadísticas ficticias de conocimientos.
    
- No aplicar penalizaciones por respuestas incorrectas.
    

---

# 13. Modalidades de partida de IronArena

## 13.1. Supervivencia por goles recibidos

Cada participante será eliminado cuando alcance la condición de eliminación determinada por la cantidad de vidas o goles recibidos, teniendo en cuenta los power-ups permitidos.

El organizador podrá seleccionar el límite correspondiente dentro de los valores compatibles.

Ejemplo de una partida de cuatro participantes con cinco vidas iniciales:

- El primer eliminado finalizará cuarto.
    
- El segundo eliminado finalizará tercero.
    
- El tercero finalizará segundo.
    
- El último participante activo será el ganador.
    

Cuando un jugador sea eliminado:

- Su ficha desaparecerá o quedará desactivada.
    
- Su arco se cerrará.
    
- Su sector se convertirá en una pared funcional.
    
- No podrá seguir interfiriendo.
    
- Podrá permanecer como espectador.
    
- Su posición definitiva quedará registrada.
    

Conservar los efectos de rebote y aceleración del prototipo cuando corresponda.

La partida finalizará cuando solamente quede un participante activo.

## 13.2. Abandono en supervivencia

Si un jugador abandona voluntariamente o supera el tiempo acumulado de desconexión permitido, será eliminado en ese momento.

**Conservará la posición efectiva correspondiente al momento de su abandono.**

La posición deberá determinarse según el orden real de eliminación y las posiciones que ya hayan sido resueltas.

Ejemplo:

Partida de cuatro participantes:

- D es eliminado deportivamente y termina cuarto.
    
- C abandona cuando quedan tres jugadores activos.
    
- C termina tercero.
    
- A y B continúan jugando.
    
- B es eliminado y termina segundo.
    
- A gana y termina primero.
    

Puntuación:

- A: 3 puntos.
    
- B: 2 puntos.
    
- C: 1 punto.
    
- D: 0 puntos.
    

C deberá recibir el punto correspondiente a su posición efectiva y, adicionalmente, se registrará un abandono.

No asignar automáticamente cero puntos a quien abandona en supervivencia si ya le corresponde otra posición según el orden efectivo de eliminación.

No confundir abandono con incomparecencia.

Si un jugador ya fue eliminado deportivamente y posteriormente cierra el navegador, no registrar un abandono adicional.

## 13.3. Partida por tiempo

El organizador determinará la duración de cada partido.

Durante una partida por tiempo:

- No existirán eliminaciones anticipadas por acumulación de goles.
    
- No aparecerán power-ups que modifiquen vidas.
    
- Se contabilizarán los goles recibidos.
    
- La partida continuará hasta que termine el tiempo establecido, salvo que deba resolverse antes por abandonos.
    

Al finalizar:

1. Detener la simulación.
    
2. Registrar las estadísticas.
    
3. Ordenar a quienes completaron la partida de menor a mayor cantidad de goles recibidos.
    
4. Si existe empate en goles recibidos, priorizar la mayor cantidad de respuestas correctas en la trivia previa.
    
5. Si persiste el empate, asignar posiciones compartidas y promediar los puntos correspondientes.
    

En partidas sin trivia, omitir el criterio de respuestas correctas.

## 13.4. Abandono en partidas por tiempo

Si un participante abandona:

- Quedará por debajo de todos los participantes que continúen y completen la partida.
    
- No conservará una posición provisional favorable.
    
- Se registrará el abandono.
    
- Se conservarán únicamente sus estadísticas reales hasta el momento de abandonar.
    
- No se inventarán goles ni respuestas.
    

Ejemplo:

A ocupa provisionalmente el primer puesto, pero abandona una partida de cuatro jugadores.

Si B, C y D continúan hasta finalizar:

- B, C y D ocuparán las tres primeras posiciones según su rendimiento.
    
- A terminará cuarto.
    

Si existen varios abandonos, ordenarlos por el momento del abandono: quien permanezca más tiempo ocupará una mejor posición entre los abandonos.

Los jugadores que nunca se presentaron quedarán por debajo de quienes efectivamente participaron y abandonaron.

La regla de orden cronológico para múltiples abandonos es un criterio complementario para evitar posiciones indeterminadas.

## 13.5. Configuración de modalidad

La modalidad deberá seleccionarse antes de iniciar la competición.

No modificarla arbitrariamente durante una fase competitiva.

Las mismas condiciones deberán aplicarse a todos los partidos equivalentes de una fase.

---

# 14. Sistema de puntuación de IronArena

La puntuación dependerá de la cantidad de participantes originalmente convocados y de la posición final.

## 14.1. Partidas de cuatro participantes

|Posición|Puntos|
|---|---|
|Primero|3|
|Segundo|2|
|Tercero|1|
|Cuarto|0|

## 14.2. Partidas de tres participantes

|Posición|Puntos|
|---|---|
|Primero|2|
|Segundo|1|
|Tercero|0|

## 14.3. Partidas de dos participantes

|Posición|Puntos|
|---|---|
|Primero|1|
|Segundo|0|

Fórmula general:

`puntos = participantesOriginalmenteConvocados - posicionFinal`

La puntuación deberá calcularse exclusivamente desde el servidor.

## 14.4. Posiciones compartidas

Cuando dos o más jugadores empaten deportivamente, recibirán el promedio aritmético de los puntos correspondientes a las posiciones que comparten.

Ejemplos para cuatro participantes:

|Posiciones empatadas|Puntos para cada jugador|
|---|---|
|Primero y segundo|2,5|
|Segundo y tercero|1,5|
|Tercero y cuarto|0,5|
|Primero, segundo y tercero|2|
|Segundo, tercero y cuarto|1|
|Los cuatro participantes|1,5|

Ejemplo:

- A y B empatan en el primer puesto.
    
- C termina tercero.
    
- D termina cuarto.
    

Resultado:

- A: 2,5 puntos.
    
- B: 2,5 puntos.
    
- C: 1 punto.
    
- D: 0 puntos.
    

Los jugadores empatados compartirán la misma posición deportiva.

La siguiente posición deberá respetar los puestos ocupados por el empate: 1.º, 1.º, 3.º, 4.º.

Utilizar un mecanismo de almacenamiento exacto, como medias unidades enteras o un tipo decimal apropiado.

Evitar errores de precisión acumulados.

## 14.5. Incomparecencias

La ausencia de jugadores no modificará la escala original de puntuación del partido.

Ejemplo para cuatro jugadores convocados:

|Presentes|Ausentes|Puntuación de presentes sin empate|
|---|---|---|
|4|0|3, 2, 1, 0|
|3|1|3, 2, 1|
|2|2|3, 2|
|1|3|3|
|0|4|Ninguno|

Todos los ausentes recibirán cero puntos.

No promediar puntos entre jugadores ausentes.

El promedio de puntos se aplicará exclusivamente a empates deportivos.

Si solamente se presenta un jugador:

- Otorgarle la victoria administrativa.
    
- Asignarle la máxima puntuación correspondiente a la convocatoria original.
    
- No ejecutar una simulación física innecesaria.
    
- No inventar goles ni estadísticas de trivia.
    
- No otorgar ELO por esa victoria automática.
    

Si no se presenta ningún participante, todos recibirán cero puntos.

## 14.6. Equidad del calendario

Mantener condiciones equivalentes dentro de cada grupo o liga.

No introducir partidos de diferente tamaño que generen desigualdades competitivas no contempladas por el formato.

El tamaño original de los enfrentamientos estará determinado por el formato y la fase, no por la cantidad de jugadores que efectivamente se presenten.

---

# 15. Tabla de posiciones

Las competiciones de IronArena deberán disponer de tablas actualizadas automáticamente.

Mostrar, como mínimo:

- Posición.
    
- Participante.
    
- Escudo.
    
- Partidos programados.
    
- Partidos disputados.
    
- Primeros puestos.
    
- Segundos puestos.
    
- Terceros puestos, cuando corresponda.
    
- Cuartos puestos, cuando corresponda.
    
- Posiciones compartidas.
    
- Preguntas correctas.
    
- Preguntas incorrectas.
    
- Preguntas no respondidas.
    
- Porcentaje de aciertos.
    
- Goles recibidos.
    
- Incomparecencias.
    
- Abandonos.
    
- Puntos acumulados.
    
- Estado competitivo.
    

Diferenciar partidos disputados de victorias administrativas e incomparecencias.

No inventar estadísticas para partidos que no se hayan jugado.

Ocultar columnas que no sean relevantes para la modalidad seleccionada.

En partidas sin trivia, ocultar estadísticas de conocimientos.

Actualizar la clasificación en tiempo real o inmediatamente después de validar cada resultado.

Mantener las tablas y estadísticas originales de Cancha Tablero.

---

# 16. Criterios de desempate de la competición

Cuando dos o más participantes tengan la misma cantidad de puntos acumulados al finalizar una liga o fase de grupos de IronArena, aplicar estrictamente el siguiente orden:

1. Mayor cantidad de puntos.
    
2. Menor cantidad acumulada de incomparecencias y abandonos.
    
3. Mayor cantidad de respuestas correctas acumuladas, si existe trivia.
    
4. Menor cantidad de goles recibidos.
    
5. Partido definitivo de desempate o ruleta eliminatoria.
    

Una incomparecencia y un abandono tendrán exactamente el mismo peso dentro del segundo criterio.

Ejemplo:

- Dos incomparecencias y un abandono equivalen a tres incumplimientos competitivos.
    
- Tres abandonos equivalen también a tres incumplimientos competitivos.
    

Conservar por separado las estadísticas de cada tipo de incumplimiento.

No introducir criterios adicionales como ELO, tiempo de respuesta, fecha de registro o antigüedad sin autorización.

## 16.1. Posiciones relevantes

Organizar partidos definitivos de desempate cuando el empate afecte:

- Campeonato.
    
- Subcampeonato.
    
- Podio.
    
- Clasificación a una siguiente fase.
    
- Ascensos o descensos, si el formato existente los contempla.
    
- Trofeos o premios asociados a posiciones específicas.
    

Cuando las posiciones no tengan relevancia competitiva, permitir posiciones compartidas.

No organizar partidos innecesarios solamente para asignar un número de posición diferente.

## 16.2. Empate entre dos y cuatro participantes

Si persiste un empate absoluto en una posición relevante, organizar automáticamente un partido definitivo de muerte súbita.

Condiciones obligatorias:

- Entre dos y cuatro participantes.
    
- Una única vida por jugador.
    
- Eliminación al recibir un gol.
    
- Sin trivia.
    
- Sin power-ups.
    
- Arcos idénticos.
    
- Sin límite de tiempo competitivo.
    
- Eliminación progresiva.
    
- Último participante activo como ganador.
    

Ejemplo con cuatro jugadores:

- El primero que recibe un gol termina cuarto.
    
- El segundo termina tercero.
    
- El tercero termina segundo.
    
- El último jugador activo termina primero.
    

Las posiciones obtenidas deberán trasladarse a las posiciones reales que estaban en disputa dentro de la clasificación general.

## 16.3. Empate entre más de cuatro participantes

Si persiste un empate absoluto entre cinco o más jugadores por posiciones relevantes, utilizar una ruleta eliminatoria.

Funcionamiento:

1. Incorporar todos los participantes empatados.
    
2. Seleccionar aleatoriamente un participante.
    
3. Asignarle la peor posición disponible entre los empatados.
    
4. Retirarlo de la ruleta.
    
5. Repetir hasta que queden exactamente cuatro participantes.
    
6. Organizar una partida definitiva de muerte súbita entre los cuatro restantes.
    

Ejemplo:

Seis participantes empatados entre el segundo y séptimo puesto.

- Primer eliminado por ruleta: séptimo.
    
- Segundo eliminado por ruleta: sexto.
    
- Los cuatro restantes disputan una muerte súbita.
    
- La partida determina los puestos segundo, tercero, cuarto y quinto.
    

La ruleta deberá:

- Tener una animación visual atractiva.
    
- Ser visible para los participantes.
    
- Utilizar aleatoriedad generada desde el servidor.
    
- Registrar cada resultado.
    
- Registrar el orden de eliminación.
    
- Impedir manipulaciones.
    
- Impedir repetir el sorteo una vez validado.
    
- Permitir reproducir visualmente el resultado ya registrado sin generar otro sorteo.
    

La animación representará el resultado determinado por el servidor.

## 16.4. Integridad de los desempates

Los partidos definitivos:

- No modificarán los puntos acumulados.
    
- No modificarán retrospectivamente las estadísticas clasificatorias.
    
- No modificarán el ELO.
    
- Se registrarán como instancias independientes.
    
- Resolverán exclusivamente las posiciones en disputa.
    

Las convocatorias, reconexiones e incomparecencias de estos partidos seguirán las reglas generales.

Los incumplimientos producidos durante el desempate podrán registrarse en su historial independiente, pero no deberán recalcular los criterios de clasificación de la fase regular ya cerrada.

---

# 17. Formatos competitivos de IronArena

## 17.1. Conservación obligatoria de los formatos originales

Los formatos competitivos ya están preestablecidos en la primera versión de AnkaraGOAT.

Por lo tanto:

- Analizar los formatos existentes directamente en el código.
    
- Reutilizar sus estructuras.
    
- Reutilizar los generadores de calendarios.
    
- Reutilizar los mecanismos de distribución de grupos.
    
- Reutilizar los cuadros eliminatorios.
    
- Reutilizar las cantidades de participantes admitidas.
    
- Reutilizar las condiciones de clasificación.
    
- Conservar las modalidades federativas existentes.
    
- No inventar nuevos formatos.
    
- No generar grupos desiguales.
    
- No modificar formatos que funcionan correctamente.
    

La incorporación de IronArena deberá adaptar la ejecución de los partidos, no reemplazar el sistema de organización competitiva.

Los ejemplos incluidos en esta sección describen reglas de adaptación y no autorizan crear formatos inexistentes en AnkaraGOAT.

## 17.2. Ligas y grupos de hasta cuatro participantes

En formatos compatibles, las ligas y grupos de dos, tres o cuatro participantes podrán disputar partidas multijugador entre todos sus integrantes.

- Dos jugadores: enfrentamiento individual.
    
- Tres jugadores: partida de tres participantes.
    
- Cuatro jugadores: partida de cuatro participantes.
    

El organizador podrá seleccionar la cantidad de jornadas dentro de las configuraciones admitidas.

Todos los jugadores deberán tener la misma cantidad de partidos programados.

## 17.3. Ligas y grupos de más de cuatro participantes

Las ligas o grupos de cinco o más jugadores deberán adaptar sus enfrentamientos a partidas individuales de uno contra uno.

Reutilizar los calendarios originales y sus configuraciones compatibles:

- Una vuelta.
    
- Ida y vuelta.
    
- Jornadas.
    
- Descansos.
    
- Distribución equilibrada de enfrentamientos.
    

Nunca ejecutar una arena de IronArena con más de cuatro jugadores simultáneos.

## 17.4. Fase de grupos

Utilizar exclusivamente las configuraciones de grupos preestablecidas.

Los grupos deberán tener la misma cantidad de participantes al iniciar la competición.

No crear mecanismos de normalización de puntos para comparar grupos desiguales.

La distribución de participantes deberá realizarse aleatoriamente desde el servidor, respetando las restricciones originales del formato y conservando el resultado generado.

Ejemplos, únicamente cuando estén admitidos por los formatos originales:

- Cuatro grupos de cuatro jugadores.
    
- Dos grupos de ocho jugadores.
    

Los criterios de clasificación y cantidad de clasificados deberán respetar las modalidades existentes.

## 17.5. Inscripciones incompletas

Si no se alcanza la cantidad necesaria de participantes:

- Permitir esperar nuevos jugadores.
    
- Permitir seleccionar otro formato preestablecido compatible.
    
- Permitir modificar la cantidad de participantes antes de iniciar.
    
- Permitir reconfigurar las opciones admitidas.
    

No generar grupos desiguales.

No incorporar jugadores ficticios.

No inventar formatos para compensar cantidades irregulares.

Una vez iniciado el torneo, los grupos y calendarios permanecerán inmutables aunque existan abandonos o expulsiones.

## 17.6. Copas y eliminación directa

Las fases de eliminación directa de IronArena deberán disputarse mediante enfrentamientos individuales.

Conservar las estructuras de copas existentes:

- Dieciseisavos.
    
- Octavos.
    
- Cuartos.
    
- Semifinales.
    
- Final.
    
- Otras fases originales.
    

Mantener los mecanismos existentes de pases directos cuando formen parte de los formatos admitidos.

## 17.7. Series al mejor de tres o cinco

Permitir series exclusivamente para IronArena en fases eliminatorias compatibles.

El organizador podrá seleccionar:

- Partido único.
    
- Serie al mejor de tres.
    
- Serie al mejor de cinco.
    

Victorias necesarias:

- Partido único: una.
    
- Mejor de tres: dos.
    
- Mejor de cinco: tres.
    

Finalizar la serie inmediatamente cuando un participante alcance las victorias necesarias.

No disputar partidos adicionales innecesarios.

Si un partido de la serie termina empatado, resolverlo mediante muerte súbita a un gol, sin trivia ni power-ups.

La muerte súbita resolverá el ganador del partido sin constituir un partido adicional para el conteo de victorias.

Si un jugador abandona durante un partido de la serie:

- Perderá ese partido.
    
- No perderá automáticamente toda la serie.
    
- Podrá presentarse al siguiente encuentro.
    
- Se registrará el abandono.
    

Si abandona explícitamente toda la competición, perderá la serie.

Si no se presenta a un partido posterior, aplicar las reglas de incomparecencia.

## 17.8. Formatos mixtos

Conservar los formatos originales que combinen grupos y eliminación directa.

El sistema deberá:

- Generar grupos.
    
- Ejecutar la fase correspondiente.
    
- Actualizar clasificaciones.
    
- Resolver desempates relevantes.
    
- Determinar clasificados.
    
- Generar el cuadro correspondiente.
    
- Trasladar automáticamente los participantes clasificados.
    

No realizar cambios estructurales innecesarios en los formatos originales.

---

# 18. Asistente de creación de torneos

Rediseñar el proceso mediante un asistente visual progresivo.

## 18.1. Modo rápido

Permitir crear un torneo en pocos pasos.

Solicitar únicamente:

- Nombre.
    
- Videojuego.
    
- Temática o modalidad sin trivia.
    
- Cantidad de participantes compatible con los formatos existentes.
    
- Formato preestablecido, seleccionado o sugerido.
    

Utilizar configuraciones predeterminadas válidas.

Si requiere preguntas personalizadas, permitir seleccionarlas o importarlas rápidamente.

No permitir publicar como preparado un torneo que carezca de los requisitos mínimos para iniciarse.

## 18.2. Modo avanzado

### Paso 1. Información general

- Nombre.
    
- Descripción.
    
- Identidad visual.
    
- Trofeo personalizado.
    
- Visibilidad.
    
- Cantidad de participantes.
    

### Paso 2. Videojuego

Mostrar dos tarjetas visualmente diferenciadas:

- Cancha Tablero: estrategia, trivia y azar.
    
- IronArena: reflejos, conocimientos y supervivencia.
    

### Paso 3. Tipo de conocimiento

- Futbolístico.
    
- Personalizado.
    
- Sin trivia, cuando corresponda.
    

### Paso 4. Formato competitivo

Mostrar exclusivamente los formatos preestablecidos compatibles con el videojuego y la cantidad de participantes.

### Paso 5. Configuración de partidas

Mostrar únicamente las opciones correspondientes al motor seleccionado.

Para IronArena:

- Supervivencia o tiempo.
    
- Duración, si corresponde.
    
- Límite de goles o vidas, si corresponde.
    
- Activación de trivia.
    
- Cantidad de preguntas.
    
- Categorías.
    
- Dificultades.
    
- Tamaño de arcos.
    
- Penalizaciones.
    
- Power-ups compatibles.
    
- Jornadas admitidas.
    
- Series eliminatorias compatibles.
    

### Paso 6. Bancos

Permitir:

- Seleccionar un banco existente.
    
- Crear preguntas.
    
- Importar preguntas.
    
- Agregar material de estudio.
    
- Validar suficiencia y equivalencia.
    

Omitir este paso en IronArena sin trivia.

### Paso 7. Automatización

Seleccionar:

- Manual.
    
- Semiautomática.
    
- Automática.
    

### Paso 8. Publicación

Presentar un resumen:

- Participantes.
    
- Videojuego.
    
- Formato.
    
- Cantidad estimada de partidos.
    
- Reglamento.
    
- Puntuación.
    
- Desempates.
    
- Configuración.
    
- Automatización.
    
- Elegibilidad para ELO.
    
- Visibilidad.
    

Generar la sala, enlace, código y código QR.

## 18.3. Configuración rápida de IronArena

Como referencia inicial, utilizar:

- Cuatro participantes.
    
- Formato de liga existente compatible.
    
- Tres jornadas, si el formato lo admite.
    
- Supervivencia.
    
- Cinco vidas.
    
- Cinco preguntas, si se activa trivia.
    
- Diez segundos predeterminados por pregunta.
    
- Arco base de 100 unidades.
    
- Penalización de 30 unidades.
    
- Arco máximo de 210 unidades.
    
- Convocatoria de 120 segundos.
    
- Tolerancia acumulada de desconexión de 60 segundos.
    
- Automatización completa.
    
- Visibilidad privada.
    
- No rankeado.
    

Estos valores serán configuraciones predeterminadas, no restricciones generales.

Adaptarlos a las configuraciones originales compatibles y a los límites físicos reales.

---

# 19. Panel de administración del torneo

El organizador deberá disponer de un panel centralizado.

Funciones:

- Consultar participantes conectados.
    
- Consultar participantes preparados.
    
- Consultar participantes pendientes.
    
- Copiar enlace de invitación.
    
- Descargar código QR.
    
- Administrar inscripciones.
    
- Aprobar participantes.
    
- Expulsar participantes según el reglamento.
    
- Consultar grupos.
    
- Consultar calendario.
    
- Convocar jornadas.
    
- Consultar partidos activos.
    
- Visualizar resultados.
    
- Consultar clasificaciones.
    
- Gestionar incidencias.
    
- Gestionar abandonos.
    
- Reprogramar partidos cuando el reglamento lo permita.
    
- Consultar estadísticas de conocimientos.
    
- Exportar resultados.
    
- Suspender o reanudar competiciones según permisos.
    
- Finalizar o cancelar competiciones cuando corresponda.
    

## 19.1. Automatización manual

El organizador decidirá cuándo convocar cada jornada y cuándo iniciar una nueva fase.

El sistema gestionará automáticamente:

- Convocatorias.
    
- Temporizadores.
    
- Incomparecencias.
    
- Inicio de partidas cuando corresponda.
    
- Resultados.
    
- Puntuaciones.
    
- Clasificaciones.
    
- Desempates.
    
- Validaciones.
    

Manual no significa que el organizador pueda inventar o alterar resultados.

## 19.2. Automatización semiautomática

El sistema ejecutará automáticamente las jornadas dentro de una misma fase.

Al finalizar esa fase:

- Resolverá los desempates.
    
- Determinará clasificados.
    
- Preparará la fase siguiente.
    
- Esperará autorización del organizador para continuar.
    

## 19.3. Automatización automática

Una vez iniciado el torneo, el sistema ejecutará automáticamente:

- Jornadas.
    
- Convocatorias.
    
- Partidos.
    
- Resultados.
    
- Clasificaciones.
    
- Desempates.
    
- Fases siguientes.
    
- Finalización.
    

No requerir que el organizador permanezca conectado.

## 19.4. Matriz de automatización

|Acción|Manual|Semiautomática|Automática|
|---|---|---|---|
|Generar calendario|Sistema|Sistema|Sistema|
|Convocar jornada|Organizador|Sistema|Sistema|
|Resolver ausencias|Sistema|Sistema|Sistema|
|Validar resultados|Sistema|Sistema|Sistema|
|Actualizar clasificación|Sistema|Sistema|Sistema|
|Siguiente jornada|Organizador|Sistema|Sistema|
|Siguiente fase|Organizador|Organizador|Sistema|
|Resolver desempates|Sistema|Sistema|Sistema|
|Finalización reglamentaria|Sistema|Sistema|Sistema|

Establecer como referencia una pausa de 30 segundos entre jornadas automáticas, antes de iniciar la siguiente convocatoria.

## 19.5. Convocatorias

Cada partido de IronArena tendrá un período de convocatoria de 120 segundos.

Los participantes deberán incorporarse y quedar preparados durante ese período.

Si todos están preparados antes de que termine, podrá iniciarse el encuentro.

Quienes no ingresen recibirán una incomparecencia.

En una liga o fase de grupos:

- La incomparecencia afectará al partido correspondiente.
    
- El jugador recibirá cero puntos.
    
- Podrá participar en jornadas posteriores.
    

En eliminación directa:

- Si solamente se presenta un jugador, ganará administrativamente.
    
- Si ambos están ausentes en un enfrentamiento de partido único, ambos quedarán eliminados.
    
- El participante de la siguiente fase que quede sin rival obtendrá un pase directo.
    
- En una serie, una ausencia individual contará como derrota del partido; si ninguno se presenta, ninguno obtendrá una victoria. Resolver el eventual agotamiento de partidos sin ganador mediante una instancia reglamentaria auditada, sin inventar victorias.
    

Mantener las reglas originales de convocatoria de Cancha Tablero y de los torneos federativos cuando tengan reglamentos específicos compatibles. No reemplazarlas indiscriminadamente por las reglas de IronArena.

## 19.6. Incomparecencia en la final

Si ninguno de los finalistas se presenta a la final definitiva:

- Finalizar el torneo sin campeón.
    
- Registrar las incomparecencias.
    
- No otorgar el trofeo de campeón.
    
- No seleccionar arbitrariamente un ganador.
    
- Mostrar claramente el estado final.
    

Si solamente se presenta un finalista, resolver la final mediante victoria administrativa.

Si todos los participantes abandonan una competición, finalizarla sin ganador o cancelarla según su estado, dejando constancia del motivo.

## 19.7. Feed público

Implementar un feed público donde se muestren torneos públicos que todavía admitan participantes.

Mostrar:

- Nombre.
    
- Videojuego.
    
- Temática.
    
- Formato.
    
- Participantes inscritos.
    
- Vacantes disponibles.
    
- Estado.
    
- Código.
    
- Enlace de acceso.
    

Los torneos privados no deberán aparecer.

Los torneos públicos completos dejarán de aparecer como disponibles.

Los torneos iniciados podrán mostrarse como competiciones en curso, cuando su visibilidad lo permita, pero no admitirán nuevos participantes.

No permitir incorporaciones ni reemplazos una vez iniciado el torneo.

## 19.8. Expulsiones

Antes del inicio:

- El organizador podrá administrar y expulsar participantes.
    

Durante torneos no rankeados:

- Permitir expulsiones con motivo obligatorio.
    
- Registrar la acción.
    
- Conservar los resultados anteriores.
    
- Resolver los enfrentamientos pendientes mediante incomparecencias.
    

Durante torneos rankeados:

- Restringir las expulsiones a causas reglamentarias verificables.
    
- Exigir permisos adicionales.
    
- Registrar la evidencia disponible.
    
- Evitar manipulaciones competitivas.
    

No modificar silenciosamente las clasificaciones.

## 19.9. Paralelismo

Permitir partidos simultáneos pertenecientes a una misma jornada.

Nunca permitir que un jugador tenga dos partidas activas simultáneamente.

Como regla general, no iniciar una jornada nueva hasta resolver todos los partidos de la jornada anterior, respetando las dependencias y comportamientos propios del formato original.

## 19.10. Auditoría

Registrar toda acción administrativa sensible:

- Usuario o identidad administrativa.
    
- Fecha y hora.
    
- Competición.
    
- Acción.
    
- Motivo.
    
- Estado anterior.
    
- Estado posterior.
    
- Resultados afectados.
    
- Autorizaciones correspondientes.
    

No permitir alteraciones silenciosas de resultados.

---

# 20. Lobby y acceso rápido

Crear una experiencia de incorporación extremadamente sencilla.

Los usuarios deberán poder ingresar mediante:

- Código corto.
    
- Enlace directo.
    
- Código QR.
    

Los invitados podrán introducir un nombre y seleccionar un escudo temporal.

Mostrar en tiempo real:

- Nombre del torneo.
    
- Videojuego.
    
- Temática.
    
- Formato.
    
- Participantes conectados.
    
- Participantes preparados.
    
- Cupos disponibles.
    
- Reglamento resumido.
    
- Próximo enfrentamiento.
    
- Estado de la competición.
    
- Tiempo restante de convocatoria.
    

Evitar navegaciones innecesarias.

No exigir:

- Registro obligatorio.
    
- Verificación de correo.
    
- Descarga de aplicaciones.
    
- Instalación de software.
    

Diferenciar visualmente a:

- Participantes.
    
- Organizadores.
    
- Jugadores eliminados.
    
- Espectadores.
    
- Jugadores desconectados.
    

Los espectadores no podrán controlar fichas, responder preguntas de otros jugadores ni interferir con partidas.

No enviar información privada o respuestas correctas a espectadores antes de que corresponda.

---

# 21. Pantalla completa y experiencia multidispositivo

Todos los escenarios de juego deberán disponer de un botón visible para activar o desactivar la pantalla completa.

Compatibilidad:

- Computadoras de escritorio.
    
- Notebooks.
    
- Tablets.
    
- Teléfonos Android.
    
- Dispositivos iOS, dentro de las posibilidades del navegador.
    

Utilizar Fullscreen API cuando esté disponible.

Cuando no exista compatibilidad nativa, implementar un modo inmersivo alternativo.

Contemplar:

- Cambios de orientación.
    
- Redimensionamiento.
    
- Diferentes resoluciones.
    
- Áreas seguras.
    
- Barras del navegador.
    
- Controles táctiles.
    
- Cambios de cámara.
    
- HUD adaptable.
    
- Entrada y salida de pantalla completa.
    
- Reanudación visual sin reiniciar la partida.
    

En dispositivos móviles, priorizar orientación horizontal para IronArena.

No forzar la rotación cuando el navegador o dispositivo no lo permita.

Las dimensiones de pantalla no deberán alterar:

- Física.
    
- Tamaño real de arcos.
    
- Velocidad de fichas.
    
- Velocidad de pelota.
    
- Límites de movimiento.
    
- Colisiones.
    
- Condiciones competitivas.
    

---

# 22. Arquitectura multijugador y sincronización

Implementar una arquitectura autoritativa desde el servidor.

## 22.1. Responsabilidades del servidor

El servidor deberá controlar y validar:

- Movimientos.
    
- Posiciones.
    
- Velocidades.
    
- Colisiones.
    
- Trayectoria de pelota.
    
- Goles.
    
- Tamaño de arcos.
    
- Vidas.
    
- Eliminaciones.
    
- Temporizadores.
    
- Power-ups.
    
- Estados.
    
- Desconexiones.
    
- Resultados.
    

El cliente enviará entradas y representará visualmente el estado del juego.

No confiar en resultados calculados exclusivamente por el cliente.

## 22.2. Sincronización

Implementar cuando resulte necesario:

- Interpolación.
    
- Predicción del movimiento local.
    
- Reconciliación.
    
- Compensación razonable de latencia.
    
- Control de frecuencia.
    
- Validación de entradas.
    
- Limitación de eventos redundantes.
    
- Identificación de mensajes obsoletos.
    
- Sincronización de relojes competitivos.
    

## 22.3. Configuración técnica de referencia

Evaluar inicialmente:

|Parámetro|Valor de referencia|
|---|---|
|Simulación física|60 Hz|
|Actualizaciones de estado|20 Hz|
|Envío de controles|Hasta 30 Hz|
|Renderizado|60 FPS o adaptable|
|Participantes por arena|Máximo 4|
|Simulaciones de salas vacías|0|
|Consultas SQL por movimiento|0|

Estos valores son referencias para pruebas, no requisitos absolutos.

Determinar los parámetros definitivos mediante mediciones reales de rendimiento y latencia.

## 22.4. RAM, Redis y MySQL

Utilizar:

**RAM del servidor:**

- Simulaciones físicas activas.
    
- Estado inmediato de jugadores.
    
- Pelota.
    
- Colisiones.
    
- Temporizadores de alta frecuencia.
    

**Redis, cuando corresponda:**

- Sesiones.
    
- Coordinación.
    
- Presencia.
    
- Distribución de salas.
    
- Recuperación de estados.
    
- Comunicación entre procesos.
    

**MySQL:**

- Usuarios.
    
- Federaciones.
    
- Torneos.
    
- Configuraciones.
    
- Resultados.
    
- Rankings.
    
- Historial.
    
- Estadísticas.
    
- Auditorías.
    

No escribir en MySQL por cada movimiento, fotograma o colisión.

No almacenar innecesariamente en Redis cada actualización física.

Evitar emitir eventos de Socket.IO por cada fotograma de renderizado.

## 22.5. Escalabilidad

Preparar la arquitectura para distribuir salas entre procesos o instancias cuando sea necesario.

Cada partida activa deberá tener una única autoridad de simulación.

Evitar que diferentes servidores ejecuten simultáneamente la misma partida.

Priorizar la estabilidad y la eficiencia económica de la infraestructura.

---

# 23. Desconexiones, reconexiones, incomparecencias y abandonos

Diferenciar:

- Desconexión temporal.
    
- Incomparecencia.
    
- Abandono de partida.
    
- Abandono definitivo del torneo.
    
- Expulsión.
    
- Fallo de infraestructura.
    

## 23.1. Desconexión temporal

Si un jugador pierde la conexión:

- Conservar su identidad.
    
- Mantener su ficha inmóvil.
    
- Mantener su arco abierto.
    
- Continuar la partida.
    
- Informar visualmente a los demás.
    
- Iniciar el cómputo de desconexión.
    
- Permitir reincorporación segura.
    

No activar un bot para sustituirlo.

No pausar automáticamente toda la partida por la desconexión individual.

## 23.2. Tolerancia acumulada

Cada jugador dispondrá de un máximo acumulado de 60 segundos de desconexión por partido.

Ejemplo:

- Primera desconexión: 20 segundos.
    
- Segunda desconexión: 25 segundos.
    
- Tercera desconexión: 15 segundos.
    

Total: 60 segundos.

Al alcanzar el límite, resolver el abandono.

No reiniciar el contador completamente después de cada reconexión.

## 23.3. Eliminación durante una desconexión

Si un participante alcanza la condición normal de eliminación durante el período de tolerancia:

- Registrar su eliminación deportiva.
    
- Conservar la posición obtenida.
    
- No registrar un abandono adicional únicamente por encontrarse desconectado.
    

## 23.4. Reconexión

Al reconectarse:

- Verificar identidad.
    
- Recuperar el estado autorizado.
    
- Restaurar el control.
    
- Sincronizar posiciones y temporizadores.
    
- Evitar fichas duplicadas.
    
- Conservar el tiempo acumulado de desconexión.
    

Si ya fue eliminado, permitirle regresar como espectador.

## 23.5. Abandono por desconexión

Cuando alcance los 60 segundos acumulados:

- Eliminarlo de la partida.
    
- Registrar un abandono.
    
- Aplicar las reglas de clasificación de la modalidad.
    

En supervivencia:

- Conservar la posición efectiva del momento de la eliminación por abandono.
    

En partidas por tiempo:

- Colocarlo por debajo de quienes completen la partida.
    

En series eliminatorias:

- Registrar derrota del partido correspondiente.
    

## 23.6. Abandono voluntario

Aplicar las mismas reglas competitivas de clasificación que correspondan al abandono por desconexión, sin esperar el período de tolerancia.

La salida de un jugador cuya posición ya quedó definitivamente resuelta no deberá considerarse abandono.

## 23.7. Desconexiones múltiples

Cada participante tendrá su propio contador.

No reiniciar los contadores de otros jugadores.

Si todos se desconectan:

- Mantener la posibilidad de reconexión durante sus respectivos períodos de tolerancia.
    
- Resolver los abandonos según el estado real de la partida.
    
- No inventar estadísticas.
    
- No declarar arbitrariamente un ganador cuando ningún jugador permanezca activo.
    

Cuando no exista un orden deportivo o cronológico distinguible entre abandonos simultáneos, registrar posiciones compartidas entre los afectados y evitar otorgar una victoria administrativa a un jugador igualmente ausente.

## 23.8. Desconexión durante la trivia

El temporizador continuará.

Las preguntas no respondidas serán incorrectas.

Aplicar la tolerancia acumulada de desconexión correspondiente al partido.

No permitir que una desconexión reinicie una pregunta ni revele su respuesta antes de tiempo.

## 23.9. Abandono definitivo de la competición

Si un jugador abandona todo el torneo:

- Conservar resultados anteriores.
    
- Conservar estadísticas anteriores.
    
- No modificar retrospectivamente partidos validados.
    
- Resolver encuentros pendientes mediante incomparecencias.
    
- Bloquear su participación en nuevos partidos del torneo.
    

No reemplazarlo por otro participante una vez iniciada la competición.

## 23.10. Desconexión del organizador

La competición no desaparecerá porque el creador cierre el navegador.

El comportamiento dependerá del modo de automatización:

- Manual: completar las instancias ya iniciadas y esperar nuevas acciones administrativas.
    
- Semiautomático: completar la fase activa.
    
- Automático: continuar normalmente.
    

## 23.11. Fallos del servidor

No confundir una caída del servidor con una desconexión individual.

Si falla la infraestructura:

1. Suspender la partida.
    
2. No penalizar participantes.
    
3. Intentar recuperar un estado consistente.
    
4. Si es recuperable, continuar.
    
5. Si es irrecuperable, invalidar el intento y repetir la partida.
    

Conservar:

- Participantes convocados.
    
- Configuración original.
    
- Versión del banco.
    
- Resultados de trivia ya validados y persistidos, cuando sea posible.
    

No duplicar puntuaciones, estadísticas, ELO ni premios.

No resolver arbitrariamente una partida utilizando un resultado parcial.

---

# 24. Estados de competiciones y partidas

Implementar máquinas de estados consistentes.

## 24.1. Estados de torneo

- Borrador.
    
- Inscripciones abiertas.
    
- Preparado.
    
- En curso.
    
- Suspendido.
    
- Pendiente de desempate.
    
- Finalizado.
    
- Finalizado sin campeón.
    
- Cancelado.
    
- Archivado.
    

## 24.2. Estados de partido

- Pendiente.
    
- Convocado.
    
- Esperando participantes.
    
- Trivia previa.
    
- Preparación.
    
- En juego.
    
- Pendiente de validación.
    
- Pendiente de desempate.
    
- Finalizado.
    
- Suspendido.
    
- Cancelado.
    
- Invalidado.
    
- Resuelto por incomparecencia.
    
- Resuelto por abandono.
    

Adaptar estas denominaciones al sistema existente cuando sea posible sin perder significado.

## 24.3. Transiciones

Validar todas las transiciones desde el servidor.

Impedir:

- Iniciar dos veces un torneo.
    
- Iniciar dos veces una partida.
    
- Validar dos veces un resultado.
    
- Otorgar puntos duplicados.
    
- Otorgar ELO duplicado.
    
- Ejecutar dos veces un desempate.
    
- Incorporar participantes después del inicio.
    
- Modificar reglas activas.
    
- Finalizar fases incompletas.
    
- Otorgar trofeos duplicados.
    

Implementar operaciones idempotentes.

---

# 25. Estadísticas, resultados y trofeos

## 25.1. Resultados de partida

Al finalizar una partida, presentar una pantalla atractiva.

Mostrar:

- Ganador, si existe.
    
- Posición de cada jugador.
    
- Posiciones compartidas.
    
- Puntos.
    
- Preguntas correctas.
    
- Goles recibidos.
    
- Tiempo de supervivencia.
    
- Duración.
    
- Tamaño del arco.
    
- Estado final.
    
- Abandonos.
    
- Incomparecencias.
    
- Variación de ELO, cuando corresponda.
    
- Estadísticas adicionales disponibles.
    

Diferenciar resultados deportivos de victorias administrativas.

No mostrar estadísticas inexistentes como si hubiesen sido obtenidas durante una partida real.

## 25.2. Resultados del torneo

Al finalizar:

- Presentar podio.
    
- Mostrar clasificación definitiva.
    
- Entregar trofeos correspondientes.
    
- Mostrar estadísticas individuales.
    
- Mostrar estadísticas generales.
    
- Permitir compartir resultados.
    
- Permitir exportar CSV o Excel.
    
- Generar enlace de consulta.
    
- Informar si terminó sin campeón.
    

## 25.3. Estadísticas de conocimientos

Para competiciones con trivia, mostrar al organizador:

- Porcentaje general de respuestas correctas.
    
- Preguntas con mayor cantidad de errores.
    
- Rendimiento por categoría.
    
- Rendimiento por dificultad.
    
- Rendimiento individual.
    
- Preguntas no respondidas.
    
- Evolución durante la competición.
    
- Comparación entre conocimientos y rendimiento en el videojuego.
    

Estas estadísticas deberán ser especialmente útiles para profesores e instituciones educativas.

## 25.4. Trofeos de invitados

Permitir que invitados:

- Visualicen sus trofeos.
    
- Compartan resultados.
    
- Descarguen reconocimientos.
    
- Vinculen los trofeos a una cuenta registrada antes de la expiración de los datos.
    

No otorgar rankings globales ni ELO por esa vinculación.

---

# 26. Persistencia y modelo de datos

Analizar el esquema existente antes de incorporar nuevas tablas.

Ampliar o refactorizar entidades necesarias para representar:

- Usuarios.
    
- Identidades temporales.
    
- Sesiones.
    
- Motores de juego.
    
- Configuraciones oficiales.
    
- ELO por videojuego.
    
- Torneos.
    
- Configuraciones.
    
- Participantes.
    
- Inscripciones.
    
- Bancos de preguntas.
    
- Bancos de conocimientos.
    
- Versiones de bancos.
    
- Preguntas.
    
- Respuestas.
    
- Grupos.
    
- Jornadas.
    
- Partidos.
    
- Series.
    
- Participantes de partidos.
    
- Resultados.
    
- Posiciones compartidas.
    
- Estadísticas.
    
- Clasificaciones.
    
- Desempates.
    
- Sorteos.
    
- Incomparecencias.
    
- Abandonos.
    
- Registros de auditoría.
    
- Trofeos.
    
- Incidencias.
    

No duplicar entidades existentes si pueden ampliarse correctamente.

## 26.1. Migraciones

Implementar migraciones compatibles con la base de datos actual.

No realizar migraciones destructivas.

No eliminar información existente.

Conservar claves, relaciones y datos necesarios.

Documentar procedimientos de migración y recuperación.

## 26.2. Consistencia

Utilizar transacciones cuando sea necesario garantizar:

- Resultados.
    
- Clasificaciones.
    
- Actualizaciones de ELO.
    
- Premios.
    
- Anulaciones.
    
- Repeticiones.
    
- Cambios de fase.
    

Crear índices apropiados.

Evitar consultas innecesarias.

## 26.3. Expiración de torneos anónimos

Aplicar las siguientes políticas:

|Estado|Política|
|---|---|
|Borrador sin actividad|Eliminar después de 48 horas|
|Inscripciones abiertas sin actividad|Expirar después de 7 días|
|Torneo en curso sin actividad|Suspender después de 24 horas|
|Torneo suspendido sin actividad|Cancelar después de 30 días|
|Torneo anónimo finalizado|Conservar durante 90 días|

La actividad deberá determinarse mediante eventos significativos validados desde el servidor, no simplemente por mantener abierta una pestaña.

Nunca eliminar una competición con partidas realmente activas por aplicar incorrectamente una política de inactividad.

## 26.4. Limpieza de recursos

Implementar tareas de limpieza de:

- Sesiones vencidas.
    
- Salas abandonadas.
    
- Estados físicos finalizados.
    
- Recursos temporales.
    
- Archivos multimedia huérfanos.
    
- Temporizadores.
    
- Registros técnicos expirados.
    
- Torneos anónimos vencidos.
    

Eliminar recursos asociados solamente cuando no estén referenciados por otras competiciones o usuarios.

## 26.5. Conservación adicional

Como políticas iniciales configurables:

- Salas casuales abandonadas: dos horas de inactividad.
    
- Registros técnicos: 30 días.
    
- Auditorías competitivas: 180 días.
    
- Bancos anónimos: conservar mientras sean necesarios para competiciones vigentes y durante el período de conservación correspondiente.
    

Los datos federativos y de usuarios registrados deberán conservarse conforme al funcionamiento y las políticas existentes.

---

# 27. Seguridad y prevención de trampas

Implementar mecanismos contra:

- Manipulación del tamaño del arco.
    
- Alteración de goles.
    
- Alteración de vidas.
    
- Modificación de temporizadores.
    
- Falsificación de movimientos.
    
- Velocidades inválidas.
    
- Teletransportaciones.
    
- Falsificación de respuestas.
    
- Suplantación de jugadores.
    
- Suplantación de organizadores.
    
- Manipulación de ruletas.
    
- Duplicación de resultados.
    
- Abuso de Socket.IO.
    
- Accesos administrativos no autorizados.
    
- Creación masiva automatizada de torneos.
    
- Inyección SQL.
    
- Inyección de código.
    
- Carga de archivos maliciosos.
    
- Modificación no autorizada de bancos.
    
- Manipulación de rankings.
    
- Reutilización indebida de tokens.
    
- Acceso no autorizado a material privado.
    

Validar todos los permisos desde el backend.

## 27.1. Límites operativos

Establecer límites configurables según:

- Tipo de cuenta.
    
- Cantidad de torneos activos.
    
- Participantes admitidos.
    
- Tamaño de bancos.
    
- Almacenamiento multimedia.
    
- Frecuencia de solicitudes.
    
- Cantidad de espectadores.
    
- Creación de salas.
    

Como referencias iniciales para evaluar:

|Recurso|Invitado|Registrado|
|---|---|---|
|Torneos activos|2|10|
|Participantes por torneo|Hasta 32|Hasta 128|
|Preguntas por banco|500|5.000|
|Multimedia|10 MB|100 MB|

Estos límites no deberán crear formatos competitivos inexistentes ni reducir arbitrariamente capacidades ya disponibles para usuarios o federaciones.

Determinar los valores definitivos según el código existente, la capacidad real de infraestructura y las necesidades de uso.

## 27.2. Protección de recursos

- Validar extensiones y contenido real de archivos.
    
- Limitar tamaños.
    
- Sanitizar nombres y textos.
    
- Validar esquemas JSON.
    
- Proteger las importaciones masivas.
    
- Evitar ejecución de código arbitrario.
    
- No exponer secretos.
    
- No incluir credenciales reales en archivos de ejemplo.
    
- Mantener respuestas correctas en el servidor hasta que corresponda revelarlas.
    

---

# 28. Diseño visual y experiencia de usuario

Mantener la identidad visual de AnkaraGOAT.

No transformar la plataforma en un gestor administrativo genérico.

El usuario deberá sentir que está ingresando a una plataforma de videojuegos competitivos.

Priorizar:

- Interfaces deportivas.
    
- Animaciones dinámicas.
    
- Tarjetas atractivas.
    
- Iconografía clara.
    
- Tablas visuales.
    
- Transiciones.
    
- Indicadores de progreso.
    
- Diseños responsivos.
    
- Retroalimentación inmediata.
    
- Tiempos de carga reducidos.
    
- Jerarquías visuales claras.
    
- Accesibilidad.
    
- Facilidad de incorporación.
    

## 28.1. Cancha Tablero

Conservar su estética, recursos y comportamiento visual actual.

## 28.2. IronArena

Conservar la estética:

- Futurista.
    
- Metálica.
    
- Arcade.
    
- Deportiva.
    
- Iluminación dinámica.
    

Mantener sus efectos originales y agregar los escudos sobre las fichas.

## 28.3. Torneos personalizados

Permitir identidades temáticas neutrales.

No exigir:

- Escudos futbolísticos reales.
    
- Nombres de clubes.
    
- Referencias futbolísticas.
    
- Temáticas deportivas.
    

Los organizadores deberán poder adaptar visualmente la competición a contextos educativos, empresariales o recreativos.

## 28.4. Simplicidad

Evitar que la incorporación de numerosas configuraciones vuelva innecesariamente compleja la experiencia.

Mostrar configuraciones avanzadas únicamente cuando el organizador las necesite.

Priorizar la facilidad para crear, compartir e ingresar a una competición.

---

# 29. Optimización de recursos y escalabilidad

AnkaraGOAT deberá poder crecer sin que los costos operativos aumenten innecesariamente.

Priorizar:

- Reutilización de conexiones.
    
- Carga diferida de recursos.
    
- Liberación de salas.
    
- Limpieza de simulaciones abandonadas.
    
- Separación de estados persistentes y transitorios.
    
- Uso eficiente de Redis.
    
- Consultas optimizadas a MySQL.
    
- Reducción del tráfico de Socket.IO.
    
- Compresión cuando resulte beneficiosa.
    
- Reutilización de recursos estáticos.
    
- Uso de la infraestructura multimedia existente.
    
- Caché.
    
- Eliminación de listeners duplicados.
    
- Control de intervalos.
    
- Prevención de fugas de memoria.
    

## 29.1. Carga independiente de videojuegos

No cargar los recursos de IronArena cuando un usuario solamente utilice Cancha Tablero.

No cargar recursos exclusivos de Cancha Tablero cuando no sean necesarios.

Compartir únicamente componentes comunes.

## 29.2. Simulaciones activas

No ejecutar simulaciones físicas de:

- Salas vacías.
    
- Partidas pendientes.
    
- Torneos que todavía no comenzaron.
    
- Partidas finalizadas.
    
- Partidas canceladas.
    

Liberar inmediatamente los recursos físicos que dejen de ser necesarios.

## 29.3. Infraestructura existente

Reutilizar los servicios actuales del proyecto cuando corresponda:

- Backend Node.js.
    
- Socket.IO.
    
- MySQL.
    
- Sequelize.
    
- Redis.
    
- Railway.
    
- Cloudflare R2.
    
- Servicios y configuraciones presentes en el código proporcionado.
    

No migrar arbitrariamente a una nueva infraestructura.

No introducir servicios pagos adicionales sin una justificación técnica clara.

## 29.4. Pruebas de carga

Medir:

- Consumo de CPU.
    
- Consumo de RAM.
    
- Tráfico de red.
    
- Latencia.
    
- Frecuencia efectiva de simulación.
    
- Cantidad de conexiones.
    
- Cantidad de arenas simultáneas.
    
- Consultas a bases de datos.
    
- Consumo de Redis.
    
- Tiempo de respuesta del servidor.
    
- Estabilidad de sesiones prolongadas.
    

Realizar pruebas progresivas cuando el entorno lo permita.

No afirmar que el sistema soporta una determinada cantidad de jugadores sin haberlo comprobado.

Documentar los resultados y las limitaciones del entorno utilizado.

---

# 30. Pruebas obligatorias y criterios de aceptación

Antes de considerar finalizada la implementación, comprobar los siguientes escenarios.

## 30.1. Usuarios e invitados

1. Creación de torneo sin registro.
    
2. Incorporación mediante código.
    
3. Incorporación mediante enlace.
    
4. Incorporación mediante código QR.
    
5. Incorporación de cuatro invitados.
    
6. Recuperación de identidad temporal.
    
7. Reconexión desde el mismo navegador.
    
8. Recuperación administrativa desde otro dispositivo.
    
9. Prevención de suplantaciones.
    
10. Conversión segura de invitado a registrado.
    
11. Conservación de historial y trofeos.
    
12. Ausencia de ELO retroactivo.
    

## 30.2. Bancos de preguntas

13. Creación manual de preguntas.
    
14. Importación CSV.
    
15. Importación Excel.
    
16. Importación JSON.
    
17. Validación de respuestas.
    
18. Detección de duplicados.
    
19. Validación de categorías.
    
20. Validación de dificultad.
    
21. Validación de tiempos.
    
22. Preguntas diferentes equivalentes.
    
23. Prevención de repeticiones dentro de una partida.
    
24. Reutilización entre jornadas.
    
25. Bloqueo por banco insuficiente.
    
26. Inmutabilidad durante el torneo.
    
27. Reporte de preguntas incorrectas.
    
28. Anulación y repetición auditada.
    

## 30.3. Motores de juego

29. Partido de Cancha Tablero futbolístico.
    
30. Partido de Cancha Tablero personalizado.
    
31. IronArena con dos participantes.
    
32. IronArena con tres participantes.
    
33. IronArena con cuatro participantes.
    
34. IronArena con trivia.
    
35. IronArena sin trivia.
    
36. Aumento individual del arco.
    
37. Validación del tamaño máximo.
    
38. Eliminación por goles.
    
39. Finalización por tiempo.
    
40. Funcionamiento de power-ups en supervivencia.
    
41. Ausencia de power-ups de vidas en partidas por tiempo.
    
42. Ausencia de power-ups en muerte súbita.
    
43. Visualización de escudos sobre fichas.
    
44. Conservación de efectos originales.
    
45. Funcionamiento de controles táctiles.
    

## 30.4. Puntuaciones

46. Puntuación de partidos de dos jugadores.
    
47. Puntuación de partidos de tres jugadores.
    
48. Puntuación de partidos de cuatro jugadores.
    
49. Empate entre primero y segundo.
    
50. Empate entre segundo y tercero.
    
51. Empate entre tres participantes.
    
52. Empate entre cuatro participantes.
    
53. Almacenamiento exacto de puntos decimales.
    
54. Incomparecencia de un jugador.
    
55. Incomparecencias múltiples.
    
56. Victoria administrativa de un único presente.
    
57. Incomparecencia de todos.
    
58. Conservación de la escala original de puntuación.
    

## 30.5. Abandonos y reconexiones

59. Desconexión con ficha inmóvil.
    
60. Reconexión antes del límite.
    
61. Tolerancia de 60 segundos acumulados.
    
62. Desconexiones múltiples.
    
63. Prevención del reinicio indebido del contador.
    
64. Eliminación deportiva durante desconexión.
    
65. Abandono en supervivencia antes de otras eliminaciones.
    
66. Abandono en supervivencia después de otras eliminaciones.
    
67. Conservación de la posición efectiva al abandonar.
    
68. Abandono de un líder provisional en partida por tiempo.
    
69. Ordenamiento de abandonos múltiples en partidas por tiempo.
    
70. Salida de un jugador ya eliminado sin penalización adicional.
    
71. Desconexión durante la trivia.
    
72. Abandono definitivo de una competición.
    

## 30.6. Formatos competitivos

73. Compatibilidad con todos los formatos originales.
    
74. Reutilización de generadores de calendario.
    
75. Reutilización de cuadros eliminatorios.
    
76. Liga de cuatro jugadores con partidas multijugador.
    
77. Liga de más de cuatro con enfrentamientos individuales.
    
78. Grupos originales compatibles.
    
79. Prevención de grupos desiguales.
    
80. Reconfiguración antes del inicio.
    
81. Clasificación a eliminación directa.
    
82. Series al mejor de tres.
    
83. Series al mejor de cinco.
    
84. Abandono de un partido dentro de una serie.
    
85. Prevención de participantes nuevos durante el torneo.
    
86. Conservación de calendarios tras abandonos.
    
87. Compatibilidad con federaciones existentes.
    

## 30.7. Desempates

88. Desempate por menor cantidad de incomparecencias y abandonos.
    
89. Igualdad de peso de ambos incumplimientos.
    
90. Desempate por respuestas correctas.
    
91. Desempate por goles recibidos.
    
92. Muerte súbita de dos jugadores.
    
93. Muerte súbita de tres jugadores.
    
94. Muerte súbita de cuatro jugadores.
    
95. Ruleta eliminatoria de cinco jugadores.
    
96. Ruleta eliminatoria de seis o más jugadores.
    
97. Detención de la ruleta cuando quedan cuatro.
    
98. Asignación correcta de las posiciones eliminadas.
    
99. Posiciones compartidas cuando no sean relevantes.
    
100. Ausencia de modificaciones de puntos en desempates.
    
101. Ausencia de modificaciones de estadísticas clasificatorias.
    
102. Ausencia de modificaciones de ELO.
    

## 30.8. ELO y rankings

103. Conservación del ELO original.
    
104. ELO independiente para IronArena.
    
105. ELO en IronArena oficial con trivia.
    
106. ELO en IronArena oficial sin trivia.
    
107. Ausencia de ELO en torneos personalizados.
    
108. Ausencia de ELO en torneos anónimos.
    
109. Ausencia de ELO en partidas con invitados.
    
110. Pérdida de elegibilidad al modificar una configuración oficial.
    
111. Ausencia de ELO por victorias administrativas.
    
112. Cálculo multijugador por pares.
    
113. Prevención de actualizaciones duplicadas.
    

## 30.9. Administración

114. Automatización manual.
    
115. Automatización semiautomática.
    
116. Automatización automática.
    
117. Convocatoria de 120 segundos de IronArena.
    
118. Expulsiones auditadas.
    
119. Restricciones de expulsión en torneos rankeados.
    
120. Feed público.
    
121. Exclusión de torneos privados del feed.
    
122. Cierre de inscripciones al iniciar.
    
123. Incomparecencia de ambos jugadores en una eliminatoria.
    
124. Pase directo por ausencia de rival.
    
125. Finalización sin campeón.
    
126. Desconexión del organizador.
    
127. Exportación de resultados.
    

## 30.10. Infraestructura

128. Recuperación tras reiniciar el servidor.
    
129. Repetición de partidas irrecuperables.
    
130. Ausencia de penalizaciones por fallos del servidor.
    
131. Prevención de resultados duplicados.
    
132. Prevención de premios duplicados.
    
133. Liberación de simulaciones.
    
134. Liberación de salas.
    
135. Limpieza de intervalos y listeners.
    
136. Expiración de borradores.
    
137. Expiración de inscripciones inactivas.
    
138. Suspensión de torneos inactivos.
    
139. Cancelación de torneos suspendidos.
    
140. Conservación de torneos anónimos durante 90 días.
    
141. Migración compatible de datos.
    

## 30.11. Experiencia multidispositivo

142. Pantalla completa en computadoras.
    
143. Modo inmersivo alternativo.
    
144. Controles táctiles.
    
145. Cambios de orientación.
    
146. Redimensionamiento.
    
147. HUD adaptable.
    
148. Salida y entrada de pantalla completa sin reinicio.
    
149. Ausencia de ventajas por resolución de pantalla.
    

Incorporar pruebas automatizadas para las reglas de negocio, puntuaciones, clasificaciones, permisos, transiciones, generación de calendarios e idempotencia.

Cuando una prueba no pueda ejecutarse por limitaciones del entorno, indicarlo expresamente.

No declarar aprobadas pruebas que no se hayan realizado.

---

# 31. Orden de implementación

Organizar el desarrollo en fases.

## Fase 1. Análisis y arquitectura

- Descomprimir ambos proyectos.
    
- Inspeccionar sus estructuras.
    
- Identificar dependencias.
    
- Inventariar formatos originales.
    
- Inventariar funcionalidades existentes.
    
- Revisar bases de datos.
    
- Diseñar el contrato común.
    
- Definir migraciones.
    
- Identificar riesgos de integración.
    

## Fase 2. Invitados y torneos anónimos

- Identidades temporales.
    
- Sesiones.
    
- Recuperación.
    
- Administración.
    
- Invitaciones.
    
- Códigos QR.
    
- Reconexiones.
    
- Conversión de invitados.
    

## Fase 3. Conocimientos personalizados

- Bancos de preguntas.
    
- Bancos de conocimientos.
    
- Importaciones.
    
- Validaciones.
    
- Equivalencia.
    
- Versionado.
    
- Integración con Cancha Tablero.
    

## Fase 4. Integración de IronArena

- Motor de juego.
    
- Recursos gráficos.
    
- Escudos.
    
- Salas.
    
- Trivia.
    
- Física.
    
- Controles.
    
- Simulación multijugador.
    
- Sincronización.
    
- Resultados.
    
- Adaptación multidispositivo.
    

## Fase 5. Sistema competitivo

- Reutilización de formatos originales.
    
- Calendarios.
    
- Grupos.
    
- Eliminatorias.
    
- Series.
    
- Puntuaciones.
    
- Empates.
    
- Abandonos.
    
- Incomparecencias.
    
- Muerte súbita.
    
- Ruletas.
    
- Clasificaciones.
    

## Fase 6. ELO y rankings

- Conservación del sistema original.
    
- ELO independiente por videojuego.
    
- Configuraciones oficiales.
    
- Validación de elegibilidad.
    
- Prevención de manipulación.
    
- Auditoría.
    

## Fase 7. Interfaces y administración

- Inicio.
    
- Selección de videojuegos.
    
- Asistente de creación.
    
- Lobby.
    
- Panel administrativo.
    
- Automatización.
    
- Feed público.
    
- Resultados.
    
- Estadísticas.
    
- Pantalla completa.
    

## Fase 8. Persistencia y recuperación

- Migraciones.
    
- Consistencia.
    
- Estados.
    
- Idempotencia.
    
- Recuperación ante fallos.
    
- Expiraciones.
    
- Limpieza automática.
    

## Fase 9. Validación

- Pruebas unitarias.
    
- Pruebas de integración.
    
- Pruebas de reglas competitivas.
    
- Pruebas de seguridad.
    
- Pruebas de rendimiento.
    
- Pruebas multidispositivo.
    
- Corrección de errores.
    
- Verificación de regresiones.
    

Las fases podrán ajustarse técnicamente si existen dependencias que lo justifiquen, pero no deberán utilizarse para omitir funcionalidades.

---

# 32. Condiciones finales de implementación y entrega

No quiero que te limites a describir cómo implementar estas funcionalidades.

Quiero que realices las modificaciones necesarias sobre el código fuente proporcionado.

## 32.1. Obligaciones

- Escribir código funcional.
    
- Mantener una arquitectura modular.
    
- Reutilizar componentes existentes.
    
- Evitar soluciones improvisadas.
    
- No introducir datos simulados como sustituto de funcionalidades reales.
    
- No dejar botones sin funcionamiento.
    
- No dejar métodos incompletos.
    
- No romper funcionalidades existentes.
    
- No eliminar mecánicas del prototipo sin justificación técnica.
    
- No sustituir IronArena por una implementación visual simplificada.
    
- No reconstruir innecesariamente el sistema de torneos.
    
- No inventar formatos competitivos.
    
- No generar grupos desiguales.
    
- No reiniciar rankings.
    
- No eliminar información existente.
    
- Documentar configuraciones.
    
- Documentar cambios de arquitectura.
    
- Crear migraciones necesarias.
    
- Actualizar variables de entorno de ejemplo.
    
- Ejecutar pruebas disponibles.
    
- Informar las limitaciones reales.
    

## 32.2. Reglas no negociables

Deberán respetarse especialmente las siguientes decisiones:

1. Promediar puntos en empates deportivos.
    
2. Mantener la puntuación original ante incomparecencias.
    
3. Asignar cero puntos a todos los ausentes.
    
4. Mantener inmóvil la ficha de un jugador desconectado.
    
5. Aplicar 60 segundos acumulados de tolerancia por partido.
    
6. Conservar la posición efectiva del abandono en supervivencia.
    
7. Colocar al jugador que abandona una partida por tiempo detrás de quienes continúan jugando.
    
8. Dar el mismo peso a incomparecencias y abandonos en los desempates.
    
9. Priorizar el menor número de incumplimientos antes de las estadísticas de conocimientos y goles.
    
10. Resolver desempates mediante muerte súbita a un gol.
    
11. Aplicar eliminación progresiva en muerte súbita multijugador.
    
12. Desactivar trivia y power-ups en muerte súbita.
    
13. Utilizar ruleta eliminatoria cuando existan más de cuatro empatados.
    
14. Detener la ruleta cuando queden cuatro jugadores.
    
15. Permitir posiciones compartidas cuando no tengan relevancia competitiva.
    
16. Mantener ELO independiente por videojuego.
    
17. Permitir ELO en IronArena sin trivia con configuración oficial.
    
18. Administrar configuraciones oficiales exclusivamente desde AnkaraGOAT.
    
19. No modificar ELO en partidos definitivos de desempate.
    
20. No modificar estadísticas clasificatorias durante desempates definitivos.
    
21. Entregar preguntas diferentes pero equivalentes.
    
22. Exigir coincidencia de categoría, dificultad y tiempo.
    
23. Impedir iniciar si el banco es insuficiente.
    
24. Permitir reutilizar preguntas entre jornadas.
    
25. Permitir anular y repetir partidas mediante auditoría.
    
26. Conservar los formatos originales de AnkaraGOAT.
    
27. Prohibir grupos desiguales.
    
28. Permitir reconfigurar el formato antes de iniciar.
    
29. Prohibir incorporaciones después del inicio.
    
30. Permitir automatización manual, semiautomática y automática.
    
31. Considerar el abandono de un partido de una serie como derrota de ese partido, no necesariamente de toda la serie.
    
32. Finalizar sin campeón si ambos finalistas están ausentes.
    
33. Permitir recuperar torneos anónimos mediante clave o enlace privado.
    
34. Conservar resultados de torneos anónimos finalizados durante 90 días.
    
35. Aplicar las políticas de expiración acordadas.
    
36. Conservar historial y trofeos al convertir invitados en usuarios registrados.
    
37. Prohibir ELO retroactivo.
    
38. Permitir power-ups de vidas exclusivamente en supervivencia.
    
39. Permitir expulsiones con restricciones y auditoría.
    
40. Recuperar o repetir partidas tras fallos del servidor sin penalizar participantes.
    

Este resumen desglosa las decisiones compuestas en reglas individuales de implementación.

## 32.3. Resolución de cuestiones técnicas no especificadas

Cuando exista una decisión técnica que no esté definida expresamente:

- Analizar primero el código existente.
    
- Priorizar la reutilización.
    
- Priorizar seguridad.
    
- Priorizar coherencia competitiva.
    
- Priorizar rendimiento.
    
- Priorizar eficiencia económica.
    
- Priorizar mantenibilidad.
    
- Evitar cambios incompatibles.
    
- Documentar la decisión adoptada.
    

No reinterpretar decisiones de negocio ya establecidas.

No utilizar una ambigüedad técnica como justificación para omitir funcionalidades.

Si existe un conflicto funcional que no pueda resolverse sin alterar una regla aprobada, identificarlo expresamente en lugar de introducir silenciosamente otro reglamento.

## 32.4. Informe técnico final

Entregar un informe que incluya:

- Resumen ejecutivo.
    
- Análisis de ambos proyectos.
    
- Formatos competitivos originales identificados.
    
- Funcionalidades conservadas.
    
- Funcionalidades implementadas.
    
- Archivos modificados.
    
- Archivos nuevos.
    
- Archivos eliminados, si existieran, con justificación.
    
- Migraciones realizadas.
    
- Cambios de arquitectura.
    
- Modelos de datos.
    
- Contratos entre motores.
    
- Eventos multijugador.
    
- Cambios de configuración.
    
- Variables de entorno.
    
- Pruebas ejecutadas.
    
- Resultados de pruebas.
    
- Problemas detectados.
    
- Decisiones técnicas adoptadas.
    
- Limitaciones pendientes.
    
- Riesgos.
    
- Resultados de rendimiento.
    
- Consideraciones para el despliegue.
    
- Instrucciones de instalación y ejecución.
    

## 32.5. Entrega del proyecto

Entregar la versión integrada completa de AnkaraGOAT.

La entrega deberá incluir:

- Código fuente integrado.
    
- Recursos necesarios.
    
- Dependencias declaradas.
    
- Migraciones.
    
- Configuraciones de ejemplo.
    
- Pruebas automatizadas.
    
- Documentación.
    
- Informe técnico.
    
- Instrucciones de despliegue.
    

Cuando el entorno de trabajo lo permita, entregar también el proyecto completo comprimido en un archivo ZIP listo para descargar.

No entregar únicamente fragmentos de código ni instrucciones para que yo tenga que completar manualmente la integración.

## 32.6. Resultado esperado

El resultado final deberá ser una versión integrada de AnkaraGOAT capaz de funcionar como una plataforma:

- Multijuego.
    
- Multitemática.
    
- Competitiva.
    
- Federativa.
    
- Educativa.
    
- Recreativa.
    
- Escalable.
    
- Segura.
    
- Multidispositivo.
    
- Accesible sin registro obligatorio.
    
- Económicamente eficiente.
    
- Preparada para incorporar nuevos videojuegos.
    

AnkaraGOAT deberá conservar su identidad y sus funcionalidades originales, pero ampliar considerablemente sus posibilidades de utilización.

Una persona deberá poder ingresar a la plataforma, seleccionar un videojuego, organizar una competición, compartir un código y comenzar a jugar sin atravesar procesos innecesarios.

**AnkaraGOAT debe evolucionar, no reconstruirse desde cero.**

**IronArena debe integrarse como un motor de juego completo, no como una demostración independiente.**

**El núcleo competitivo debe ser reutilizable, extensible y respetar todos los formatos existentes y las reglas establecidas en este documento.**