# Cobros por plataforma y mes — 2026-12-01

Proyecto: prj_altherasolutions. Cliente: cli_altherasolutions.

- InstaRemoveAI y GenerateYourCV se muestran agrupados por paquete y divisa, sin filas de usuarios.
- Identificación GenerateYourCV verificada en código de checkout y guards del archivo fuente local: metadata app=generateyourcv.
- Selector Mes pasado y Elegir mes. El resumen prioriza lo cobrado en el período seleccionado.
- No se modifican pagos, suscripciones ni movimientos contables.

## Verificación
- TypeScript sin errores.
- Suite test:finance y build completados; advertencias previas de selector CSS de impresión y tamaño de bundles.
- Prueba nueva: sumas en céntimos, divisas separadas, descuentos a cero, pendientes, en proceso, excluidos, ausencia de identidades, cambio de año y agrupación CV.
- Chrome local con datos sintéticos: noviembre muestra 78,90 EUR = Premium 64 + lanzamiento 9,90 + CV Pro 5. No se muestran usuarios. Verificación visual en tema claro; corregido contraste con variables compartidas para ambos temas.

## Límites y rollback
- No publicado ni verificado con cobros reales de GenerateYourCV en producción en esta revisión.
- Los planes sin nombre reconocible quedan en Otros paquetes; no se deducen del importe.
- Rollback: revertir únicamente cambios de paymentSchedule, platformPackages, UpcomingPayments, upcomingPayments.css, server y prueba asociada.
