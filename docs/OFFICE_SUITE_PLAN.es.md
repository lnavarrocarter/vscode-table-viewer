# Plan de implementación de la suite ofimática

[English](OFFICE_SUITE_PLAN.md) · **Español** · [Roadmap](../ROADMAP.es.md) · [Issue de seguimiento #4](https://github.com/lnavarrocarter/vscode-table-viewer/issues/4)

Estado: dirección acordada; implementación seguida en los issues vinculados. Este documento registra la arquitectura prevista, no funciones ya entregadas. No se comprometen fechas ni nuevos motores.

## 1. Objetivo y punto de partida

Entregar una suite ofimática local, orientada a archivos y abierta en pestañas normales de VS Code, con Tables, Sheets, Documents y Slides. Conservar los flujos existentes de Tables/Sheets mientras se desacopla la infraestructura de forma incremental.

El punto de partida es la extensión TypeScript existente: `TableEditorProvider`, `SpreadsheetEditorProvider`, adaptadores PapaParse/SheetJS, webviews locales de Univer, utilidades de análisis y MCP opcional. Los `.sheet.json` actuales contienen snapshots directos de Univer. Las pruebas existentes de paquete, protocolo y Extension Host siguen como base de regresión; consulta la [guía de desarrollo](DEVELOPMENT.es.md).

P01 introduce contratos de plataforma, contenido/capacidades por módulo y validación de mensajes del host, descritos en [límites de módulos](DEVELOPMENT.es.md#límites-de-módulos-y-contratos-p01). Conserva deliberadamente snapshots, formatos e identificadores existentes; completar P01 no completa P02-P06.

El visor clásico no edita libros con fidelidad: al guardar reconstruye una hoja de valores de texto. El spreadsheet nativo importa algunas características y exporta solo valores calculados. Mantener estas limitaciones visibles durante la transición.

## 2. Decisiones de arquitectura

### Una extensión con límites de módulos explícitos

Empezar con un monolito modular. Conservar el identificador publicado, comandos, viewTypes de editores y asociaciones existentes. Renombrar o separar extensiones requiere otra decisión y un plan de migración.

```text
Registro de VS Code y adaptadores del host
  |
  +-- Plataforma
  |     ciclo de documentos / validación / migraciones
  |     protocolo tipado de webview / capacidades de formatos
  |     temas / portapapeles / acceso a recursos
  |     autorización / comandos / adaptador MCP opcional
  |
  +-- Tables       consulta ligera de datos tabulares
  +-- Sheets       libros tipados e integración con Univer
  +-- Documents    texto enriquecido; motor por seleccionar
  +-- Slides       diapositivas y objetos; motor por seleccionar
```

El contenido y los comandos de cada módulo no deben depender de las API de VS Code; los adaptadores del host gestionan archivos, diálogos e integración del editor. Conservar `workspace.fs` y acceso por URI para archivos remotos. Cada módulo aporta esquema, capacidades, adaptador de motor y operaciones. Los servicios compartidos no deben asumir que todo documento es un libro.

Inicializar solo el frontend del editor seleccionado. Sin backend, CDN, cuenta o IA obligatorios. VS Code en navegador es una iniciativa independiente porque el host y MCP actuales utilizan API de Node.

### Persistencia versionada, no un modelo universal

Contenedor propuesto; P02 define el contrato definitivo:

```json
{
  "schemaVersion": 1,
  "kind": "spreadsheet",
  "engine": "univer",
  "engineVersion": "<versión que escribió el contenido>",
  "content": {},
  "metadata": {}
}
```

`content` sigue dependiendo del motor y debe contener un documento válido para su tipo; el objeto vacío solo ilustra el contenedor. Migrar el esquema y actualizar el motor son operaciones distintas. Reconocer los snapshots `.sheet.json` existentes y migrarlos solo con consentimiento o a una copia separada. Abrir no debe reescribir. Las versiones futuras desconocidas deben fallar con un mensaje útil y sin modificar los bytes originales.

Documents y Slides tienen esquemas y adaptadores independientes. No inventar una representación intermedia universal de Office. Elegir sus nombres de archivo nativos en los ADR de cada motor, sin anunciar asociaciones todavía inexistentes.

P08 especifica identificadores de recursos, portabilidad de imágenes, límites de tamaño y validación de rutas. Elegir recursos embebidos, laterales o empaquetados según las necesidades de guardado, recuperación y exportación; no incorporar un ZIP por simetría. Las rutas no deben permitir acceder fuera de los recursos autorizados del documento.

### Una vía de cambios y un historial coherente

```text
Acción de interfaz o solicitud MCP autorizada
                   |
         comando de dominio validado
                   |
         revisión de versión y permisos
                   |
         operación e historial del módulo
                   |
         persistencia y sincronización del host
```

Interfaz y MCP invocan los mismos comandos semánticos. Autorización y confirmación siguen siendo obligatorias para agentes; reutilizar comandos internos no concede acceso. Los comandos devuelven errores estructurados y rechazan cambios obsoletos. Elegir y probar cómo interactúan los historiales del motor y VS Code, en lugar de mantener historiales divergentes.

P03 cubre cambios pendientes, guardar/guardar como, revertir, cerrar/reabrir, respaldos, escrituras interrumpidas, cambios externos y cierre de la webview. P05 lleva esta vía a las operaciones existentes de agentes sin guardarlas automáticamente.

### La compatibilidad es una capacidad, no una extensión de archivo

Cada adaptador declara lectura/escritura y conservación de tipos, fórmulas, estilos, hojas, gráficos, pivots, diseño y recursos según corresponda. Diferenciar:

- **Abrir:** consultar el original con sus límites de edición documentados.
- **Importar:** crear una copia nativa sin modificar el original.
- **Guardar:** persistir el modelo nativo con reglas de actualización definidas.
- **Exportar:** escribir una representación elegida explícitamente e informar pérdidas.

Las operaciones con pérdida requieren confirmación informada y una salida separada segura. No prometer edición fiel XLSX, DOCX o PPTX sin demostrar conservación. DBF sigue siendo de solo lectura. Agregar compatibilidad mediante tareas y fixtures explícitos.

## 3. Tareas y dependencias

Cada issue contiene criterios de aceptación ejecutables y exige evidencias de implementación, pruebas y documentación para cerrarse.

| Tarea | Entregable | Depende de |
| --- | --- | --- |
| P01 [#5](https://github.com/lnavarrocarter/vscode-table-viewer/issues/5) | Límites de módulos y contratos de editores tipados y validados en ejecución | Ninguna |
| P02 [#6](https://github.com/lnavarrocarter/vscode-table-viewer/issues/6) | Contenedor versionado, migración anterior y validación segura ante fallos | P01 |
| P03 [#7](https://github.com/lnavarrocarter/vscode-table-viewer/issues/7) | Historial, ciclo de vida, recuperación y conflictos coherentes | P01, P02 |
| P04 [#8](https://github.com/lnavarrocarter/vscode-table-viewer/issues/8) | Matriz de capacidades y protección ante operaciones con pérdida | P01 |
| P05 [#9](https://github.com/lnavarrocarter/vscode-table-viewer/issues/9) | Comandos validados compartidos por interfaz/MCP, sin ampliar permisos | P01, P02, P03 |
| P06 [#10](https://github.com/lnavarrocarter/vscode-table-viewer/issues/10) | Pruebas reutilizables, fixtures representativos y presupuestos de calidad medidos | P01 |
| P07 [#11](https://github.com/lnavarrocarter/vscode-table-viewer/issues/11) | Edición y experiencia consolidadas de Tables/Sheets | P03, P04, P05, P06 |
| P08 [#12](https://github.com/lnavarrocarter/vscode-table-viewer/issues/12) | Prototipo/ADR del motor Documents y estrategia portátil de recursos | P02, P04, P06, P07 |
| P09 [#13](https://github.com/lnavarrocarter/vscode-table-viewer/issues/13) | MVP nativo de Documents | P03, P05, P08 |
| P10 [#14](https://github.com/lnavarrocarter/vscode-table-viewer/issues/14) | Prototipo/ADR de Slides, modelo de escena y viabilidad de presentación | P08, P09 |
| P11 [#15](https://github.com/lnavarrocarter/vscode-table-viewer/issues/15) | MVP nativo de Slides | P03, P05, P10 |
| P12 [#16](https://github.com/lnavarrocarter/vscode-table-viewer/issues/16) | Evidencias de interoperabilidad externa y control de publicación de la suite | P04, P06, P07, P09, P11 |

Inicio recomendado: P01; después P02/P04/P06 en paralelo cuando no haya cambios en conflicto. P03 precede a la unificación de comandos. Completar P07 antes de ampliar a Documents. Los fixtures de P12 comienzan tras P04/P06 y crecen con cada editor; su cierre final espera todos los MVP. Las dependencias no tienen ciclos; no se presupone calendario ni capacidad del equipo.

## 4. Resultados y condiciones de cierre por fase

### Fase 0: plataforma compartida (P01-P06)

- Comandos, asociaciones y flujos existentes siguen disponibles.
- Los documentos anteriores se abren de forma segura; las migraciones son explícitas, probadas y recuperables.
- Deshacer/rehacer, guardar, revertir y cambios externos mantienen vista y modelo coherentes.
- Interfaz y agentes autorizados comparten validaciones y resultados semánticos.
- Las políticas de fidelidad publicadas coinciden con adaptadores y pruebas.
- Se distinguen pruebas unitarias/de protocolo, navegador, VS Code real y extensión empaquetada.

### Fase 1: consolidar Tables y Sheets (P07)

Mantener Tables para consulta rápida y Sheets para libros nativos tipados. Resolver cuellos de botella medidos con renderizado acotado o virtualizado cuando corresponda, no con una reescritura sin mediciones. Verificar regresiones en fórmulas, formato, portapapeles, gráficos, pivots, cruces y análisis financiero.

Cerrar con guardado/recuperación fiables, vistas actualizadas tras deshacer/revertir, límites de rendimiento documentados y comprobaciones de teclado, temas y accesibilidad. No ampliar implícitamente las garantías de exportación.

### Fase 2: Documents (P08-P09)

Evaluar al menos dos motores de texto estructurado en el mismo escenario de webview sin conexión. ProseMirror/Tiptap es candidato, no dependencia adoptada. Un ADR registra licencia, mantenimiento, accesibilidad, serialización, tamaño, alternativas descartadas, nombres nativos y alcance de intercambio elegido.

MVP: párrafos, títulos, listas, tablas, imágenes y estilos básicos; pestañas normales; ciclo de vida, recursos y comandos compartidos. Cualquier importación DOCX limitada necesita alcance y aviso de pérdidas. La equivalencia de paginación/diseño, control de cambios y colaboración quedan fuera del MVP.

### Fase 3: Slides (P10-P11)

Comparar un editor basado en biblioteca con un modelo de escena propio acotado antes de elegir. Probar renderizado y selección en una webview real, con alternativas de teclado, disposición de texto y restricciones del modo presentación.

MVP: crear, duplicar, eliminar y ordenar diapositivas; texto, imágenes y formas básicas posicionados; mover, redimensionar y ordenar capas; modo presentación; exportación acotada elegida en el ADR. Se excluyen intercambio fiel PPTX y animaciones avanzadas.

### Fase 4: interoperabilidad verificada (P12)

Para cada importación/exportación soportada, registrar aplicación/versión externa, fixture, operación, conservación semántica, diferencias visuales y características no soportadas o no verificadas. Usar Excel/LibreOffice/u otras aplicaciones disponibles sin afirmar comprobaciones que no se ejecutaron.

Ejercitar actualizaciones desde documentos nativos publicados anteriormente, fallos de migración y recuperación. Actualizar ambos idiomas y avisos de licencias. Quitar etiquetas experimentales solo con evidencias aplicables, no automáticamente por llegar a una fase.

## 5. Definición de terminado y control de riesgos

- Los issues vinculan su PR, pruebas de regresión enfocadas y evidencias manuales pertinentes.
- Pasan las comprobaciones aplicables existentes de compilación, protocolo, navegador, host real y paquete aislado; documentar controles manuales dependientes del entorno.
- Las pruebas repetibles de teclado, temas claro/oscuro/alto contraste, ancho reducido y lector de pantalla registran limitaciones reales.
- Guardar/reabrir conserva contenido y recursos soportados; los fallos muestran errores y dejan datos recuperables.
- Las promesas de rendimiento usan fixtures representativos y presupuestos medidos, definidos en P06 y no inventados aquí.
- Se validan importaciones, recursos y mensajes de webview. La selección de motores incluye revisión de licencias; sin conversión cloud silenciosa ni ampliación de permisos de agentes.
- Mantener alineados ambos idiomas del Roadmap y las guías; no anunciar formatos ni módulos sin implementar.

Los riesgos principales son snapshots acoplados al motor, historiales en competencia, pérdida de fidelidad, portabilidad de recursos, rendimiento de webviews y promesas de compatibilidad excesivas. P02/P03/P04/P06/P08 los abordan antes de ampliar funciones.

## 6. Fuera de alcance y mantenimiento

Sin servidor, cuenta, sincronización cloud o colaboración obligatorios; sin ejecución de macros, clon completo de Office, esquema universal ni migraciones automáticas al abrir. Separar extensiones, renombrar en Marketplace, soportar navegador e integrar productos comerciales requiere decisiones propias.

La [publicación en Open VSX #3](https://github.com/lnavarrocarter/vscode-table-viewer/issues/3) sigue independiente y no debe duplicarse ni interpretarse como evidencia de compatibilidad en navegador.

Usar [#4](https://github.com/lnavarrocarter/vscode-table-viewer/issues/4) para coordinar implementación, registrar decisiones de alcance en el issue/ADR pertinente y actualizar el plan cuando cambien dependencias o garantías. Fusionar documentación de planificación no completa tareas de implementación.
