# QA de reorganización visual

## Evidencia realizada
- TypeScript y build con suite financiera: ejecución final satisfactoria. git diff --check satisfactorio.
- Chrome local autenticado: 6 destinos principales y 8 secundarios abiertos mediante la navegación nueva; headings de pantalla correctos.
- Desplegable Más y cierre con Escape; menús Herramientas y navegación móvil conservan destinos originales.
- Finanzas: pestañas Bitácora, Cobros, Pagos, Previsión y Equipo seleccionables.
- Clientes: búsqueda, apertura de ficha y formulario Nuevo contacto abierto/cancelado sin guardar. Facturas, contratos y controles de cobro siguen en la ficha.
- Visual: escritorio, estado oscuro, captura a390×844, menú móvil abierto. Tablet 768×1024 verificada sin overflow. Escritorio final 1440×900; móvil390×844 sin overflow.
- Correcciones de iteración: filas grid que colapsaban contenido, altura CRM ajustada al nuevo shell, contraste de etiquetas en oscuro, z-index/overflow de menús, jerarquía de KPIs y banner comercial desplegable.

## Limitaciones
Servidor local sin clave Stripe. No se consideran los saldos locales como evidencia contable ni se validan cargos por esta preview. No se generaron cobros o registros para probar el diseño. Las integraciones backend no cambiaron. Errores HMR observados durante edición (import ChevronDown y cambio de dependencias de effect) corregidos; recarga limpia con sesión autenticada y consola sin errores.

No se certifica identidad píxel a píxel con el vídeo: es adaptación del panel médico a funciones Althera. Sin publicación en producción en este encargo.

## Rollback
Revertir únicamente los seis archivos de esta entrega; no revertir los cambios previos ajenos. Datos y suscripciones no necesitan rollback porque no se cambian. El nuevo tema guarda preferencia en althera_workspace_theme sin eliminar la preferencia antigua.

## Resultado
PASS del alcance visual y navegación comprobada. Integración de pagos reales excluida de la prueba local por falta de clave Stripe, sin modificaciones backend. Las 14 rutas del Sidebar original coinciden con las 14 rutas de la nueva navegación (comparación de IDs), además del recorrido manual.

Capturas fuera de Git por contener datos del CRM: /tmp/althera-crm-redesign-desktop.jpg, /tmp/althera-crm-redesign-mobile.jpg, /tmp/althera-crm-redesign-tablet.jpg. Build: /tmp/althera-replica-build-final.log. Advertencia de tamaño de bundle existente, no bloqueante.

## Corrección de scroll posterior a revisión del usuario
Se habilita overflow vertical del viewport animado, min-height:0 en su padre y se evita que las pantallas se contraigan. Tablero de clientes con altura mínima 360px y columnas limitadas a 520px, en lugar de listas útiles de 81px. Verificado en Chrome autenticado: resumen alcanza scrollTop443.5 (máximo calculado443); clientes desplaza171px; móvil390x844 desplaza600px sin overflow horizontal. TypeScript sin errores. Sin publicación ni modificaciones de datos. Rollback: revertir únicamente ajustes de scroll en App.tsx y workspaceReplica.css.
