# Referencia y alcance

Cliente cli_altherasolutions; proyecto prj_altherasolutions. Autorización explícita del 4 diciembre 2026 para rediseñar la interfaz conservando funciones. Esta petición permite cambiar el diseño previamente bloqueado. Presupuesto externo incremental: 0; consumo del agente desconocido.

Referencia: https://cdn.dribbble.com/userupload/47507274/file/d6227e92a4e77b778fe3289e58ecf774.mp4
Vídeo descargado a /tmp/althera-crm-reference.mp4. Tres fotogramas extraídos con imageio-ffmpeg en un venv temporal, sin dependencias añadidas al proyecto. El tercer fotograma muestra el panel completo, los dos primeros detalles animados en perspectiva. Análisis visual observado: carcasa lavanda, lienzo blanco, dos filas horizontales de navegación, indicadores sin sombras fuertes, módulos en dos columnas, gráficas lavanda con extremos redondeados, trazos grises finos y verde para indicadores positivos.

Medidas estimadas sobre fotograma de 1280×960: panel x110/y128, ancho1060, alto751; cabecera≈55, navegación≈50; paneles de contenido de igual ancho; radios exteriores≈24. El vídeo no proporciona viewport CSS, DPR ni fuente. Se conserva Manrope local como aproximación por métricas. No se afirma identidad tipográfica ni fidelidad pixel-perfect. El contenido y acciones de Althera sustituyen los médicos e inventario de la referencia; no se copian sus cifras ni avatares.

## Inventario
- Logo Althera y logos de herramientas: originales existentes; conservados.
- Iconos de interfaz: biblioteca Lucide ya instalada; sin nuevas dependencias.
- Gráficas: Recharts existente, alimentado por el mismo cálculo anterior.
- Vídeo y fotogramas: referencia externa, no enviados al bundle ni a Git.

## Plan y propiedad
Un único agente, sin delegación. App.tsx: carcasa, navegación y tema; WorkspaceNavigation.tsx: acceso a las 14 pantallas existentes; Sidebar.tsx: estado accesible del menú móvil; DashboardScreen.tsx: clases de composición, paleta y textos; CrmScreen.tsx: clases visuales; workspaceReplica.css: estilos aislados. No cambios a rutas API, permisos, base de datos, cálculos financieros ni integraciones. Otros cambios previos del working tree excluidos.

Criterios: todas las rutas del menú anterior accesibles, formularios y pestañas conservados, sin overflow horizontal no intencional, diseño claro equivalente y modo oscuro legible; móvil y tablet son adaptaciones inferidas. Aceptación visual por comparación humana con la referencia; no se calcula una métrica pixelSimilarity entre contenido médico estático y datos CRM distintos, pues no representaría una réplica de contenido idéntico.
