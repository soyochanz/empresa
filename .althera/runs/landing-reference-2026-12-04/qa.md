# QA · landing
2026-12-04. Implementación local, no publicada.

- TypeScript y build completo (incluye suite financiera) final satisfactorios. Log /tmp/althera-landing-build.log; advertencia de tamaño de bundle existente. git diff --check satisfactorio.
- Chrome: 1440x900,768x1024,390x844 sin overflow horizontal. Capturas /tmp/althera-landing-desktop.png, /tmp/althera-landing-tablet.png, /tmp/althera-landing-mobile.png.
- Nueve secciones principales presentes; todos los servicios y proyectos originales conservados. Enlaces de navegación a servicios y contacto, menú móvil abre/cierra, elección de SEO preselecciona valor1 del formulario. Cuatro campos requeridos invalidan formulario vacío. No se envió consulta para evitar crear registros. Backend intacto.
- Inglés muestra encabezado y secciones traducidas; retorno a español probado. Consola sin errores al consultar tras carga de inglés. Cero imágenes completas fallidas en inspección final.
- prefers-reduced-motion:reduce comprobado: animación del monograma none.
- Iteraciones: contraste de ecosistema corregido; Bites con fondo claro y sin filtro invertido; entradas Reveal más discretas y ejecutadas una sola vez para no hacer desaparecer contenido al navegar.
- Referencia comparada visualmente: grid con divisores, hero en dos columnas, partículas de marca y jerarquía sobria. Adaptación autorizada a branding y secciones; no certificada como identidad de píxeles. Responsive inferido desde vídeo desktop.
- Limitaciones: envío real de formulario no probado; no medición Lighthouse ni Safari físico. QA visual local completado.
- Rollback: tres archivos de landing descritos en design.md; conservar cambios de CRM anteriores.

## Revisión solicitada: diseño abierto y animaciones originales
Se restaura SearchStory desde HEAD, revelación con scroll y animaciones Reveal originales. Se eliminan los marcos longitudinales y bordes entre secciones y del mockup Bellablack; móvil de identidad recupera dimensiones anteriores y halo. Se agregan18 partículas CSS decorativas (9 en móvil), overlays de luz sin captura de eventos, y movimiento reducido sin animaciones.
Chrome: búsqueda a scroll1602 muestra texto completo y marca opacity0; a scroll2002.5 marca opacity0.85, comprobando progresión. Mockup sin borde (computed0px), inspección visual realizada. Móvil390x844 sin overflow horizontal; partículas animation none con reduced-motion. Consola sin errores. TypeScript, build y diff-check satisfactorios. Capturas /tmp/althera-search-restored.png y /tmp/althera-landing-open-mockup.png. Continúa local, no publicado.

## Logos, hero e idiomas — 4 diciembre 2026
- Sustituidos logos del ecosistema por archivos transparentes existentes; Kapsely usa recorte generado desde el icono aportado, conservando el original. Cambio Althera OS a Growth y retirada del badge del hero.
- Hero con profundidad de cursor y desplazamiento/rotación según scroll, condicionado por reduced motion en código.
- Verificado Chrome local: cambio ES→EN→ES, cierre con Escape, cuatro imágenes del ecosistema cargadas. Vista móvil 390×844 revisada visualmente; scrollWidth 384 frente a innerWidth 390, sin desbordamiento horizontal.
- Transformación observada al desplazar: translateY 140px y rotación -9 grados. No se ha comprobado Safari físico ni reduced-motion mediante emulación en esta revisión.
- TypeScript y npm run build correctos; aviso existente de tamaño de chunks. git diff --check correcto.
- Captura final: /tmp/althera-hero-final.png. Cambios locales, sin publicación. Rollback: revertir solo esta revisión en LandingScreen, LandingReference.css y LanguageSelector; los assets originales permanecen disponibles.

## Entrega autorizada — panel y landing
Usuario solicita push de todo lo realizado en panel y landing. Ejemplos de proyectos limitados a seis webs: La Encina, Bellablack, Bodega El Solar, Luez Beauty, Eloísa Neleb y Diábola. Productos conservados en franja de marcas; anchors Bites y Growth corregidos. Chrome local verifica seis headings y enlaces de franja válidos; captura /tmp/althera-web-examples-final.png. npm run lint y npm run build completados, incluyendo prebuild financiero; diff-check sin errores. Se incluyen también ajustes previos de carga/reintento y dimensiones del visor web; Safari físico no verificado. Sin cambios de cobros ni datos. Informes financieros y archivos temporales ajenos quedan fuera del commit. Rollback mediante revert del commit de entrega.
