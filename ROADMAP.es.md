# Roadmap

[English](ROADMAP.md) · **Español** · [Descripción del producto](README.es.md)

## Dirección y estado

Evolucionar Table Viewer hacia una **suite ofimática local, orientada a archivos e integrada en VS Code**: Tables, Sheets, Documents y Slides. Reutilizar editores, pestañas, explorador y comandos de VS Code, sin construir otro escritorio dentro de una webview.

Esta es la dirección de implementación acordada, no una lista de funciones disponibles ni un compromiso de fechas. P01 [#5](https://github.com/lnavarrocarter/vscode-table-viewer/issues/5) es el primer paso: límites de módulos y contratos de editores validados, sin migrar formatos de archivos. El [issue de seguimiento #4](https://github.com/lnavarrocarter/vscode-table-viewer/issues/4) es la fuente de estado actual; el [plan de implementación](docs/OFFICE_SUITE_PLAN.es.md) define arquitectura, dependencias y condiciones de publicación.

## Disponible hoy

- **Tables:** consulta de CSV/TSV/XLSX/XLS/ODS y DBF de solo lectura; edición de celdas existentes donde se admite.
- **Sheets experimental:** copias de trabajo `.sheet.json` separadas con Univer OSS local, fórmulas, formato, gráficos y resúmenes dinámicos básicos.
- **MCP opcional:** lectura y análisis autorizados explícitamente, y ediciones confirmadas de documentos nativos.

Siguen vigentes las restricciones actuales: el visor clásico reconstruye los libros como una hoja de valores de texto; Spreadsheet exporta solo valores calculados; los snapshots nativos son experimentales y dependen de la versión del motor. Consulta los [formatos compatibles y sus limitaciones](README.es.md#formatos-compatibles).

## Secuencia planificada

| Fase | Resultado y condición de cierre | Tareas |
| --- | --- | --- |
| 0. Plataforma compartida | Contratos de módulos, persistencia versionada, ciclo de vida coherente, políticas de fidelidad, comandos compartidos y controles de calidad reutilizables; conservar los flujos existentes | P01 [#5](https://github.com/lnavarrocarter/vscode-table-viewer/issues/5), P02 [#6](https://github.com/lnavarrocarter/vscode-table-viewer/issues/6), P03 [#7](https://github.com/lnavarrocarter/vscode-table-viewer/issues/7), P04 [#8](https://github.com/lnavarrocarter/vscode-table-viewer/issues/8), P05 [#9](https://github.com/lnavarrocarter/vscode-table-viewer/issues/9), P06 [#10](https://github.com/lnavarrocarter/vscode-table-viewer/issues/10) |
| 1. Consolidar Tables y Sheets | Edición, guardado y recuperación fiables, compatibilidad documentada y verificación en navegador, host y extensión empaquetada | P07 [#11](https://github.com/lnavarrocarter/vscode-table-viewer/issues/11) |
| 2. Documents | Seleccionar motor de texto estructurado y estrategia de recursos; entregar documentos nativos enriquecidos con tablas e imágenes | P08 [#12](https://github.com/lnavarrocarter/vscode-table-viewer/issues/12), P09 [#13](https://github.com/lnavarrocarter/vscode-table-viewer/issues/13) |
| 3. Slides | Validar modelo de escena e interacción de presentación; entregar un editor nativo de presentaciones acotado | P10 [#14](https://github.com/lnavarrocarter/vscode-table-viewer/issues/14), P11 [#15](https://github.com/lnavarrocarter/vscode-table-viewer/issues/15) |
| 4. Interoperabilidad verificada | Publicar resultados con aplicaciones externas, evidencias de actualización/recuperación y condiciones de publicación antes de ampliar las promesas de compatibilidad | P12 [#16](https://github.com/lnavarrocarter/vscode-table-viewer/issues/16) |

Los fixtures de interoperabilidad comienzan durante la plataforma y crecen con cada módulo; la fase 4 es el control final de la suite, no una razón para posponer las pruebas.

## Límites del producto

- Empezar con una extensión modular; conservar identificadores de comandos, asociaciones de editores e identidad publicada.
- Cada editor tiene su modelo y motor. Compartir servicios de documentos, no un modelo universal de ofimática.
- Guardar nativamente, importar y exportar son operaciones distintas. Informar pérdidas y proteger originales.
- La edición debe funcionar sin conexión y sin IA. MCP sigue siendo opcional y no amplía permisos automáticamente.
- Empezar con VS Code de escritorio y conservar el comportamiento actual con URI remotas. VS Code en navegador necesita una evaluación independiente.
- Quedan fuera la fidelidad total con Office, macros, colaboración en tiempo real, servicios cloud y animaciones avanzadas. Cualquier soporte limitado DOCX/PPTX requiere alcance y evidencias explícitos.

## Distribución independiente

La [publicación en Open VSX #3](https://github.com/lnavarrocarter/vscode-table-viewer/issues/3) sigue como tarea independiente, no como dependencia de la arquitectura. Publicar en otro registro no demuestra compatibilidad como extensión web.

## Mantenimiento del Roadmap

Cerrar tareas de implementación solo con las evidencias de aceptación aplicables. Actualizar ambos idiomas del Roadmap, el plan y la documentación del producto cuando cambien alcance o compatibilidad. Este plan no justifica quitar etiquetas experimentales ni anunciar módulos futuros como disponibles.
