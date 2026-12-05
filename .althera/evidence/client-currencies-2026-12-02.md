# Divisas por cliente y edición individual de facturas

Cliente cli_altherasolutions / proyecto prj_altherasolutions.

Implementación local, sin publicación ni mutaciones de datos reales.
- EUR, USD, AED, GBP, MXN, CHF en preferencias de cliente y documentos.
- Agenda y servicios CRM transmiten moneda a Stripe; renovación conserva moneda original. Backend usa moneda de movimiento pendiente o preferencia del cliente cuando falta en petición.
- Metadata de movimientos conserva código, recibos manuales/facturas automáticas usan moneda de cobro.
- Cambio de cliente ya no reescribe facturas anteriores.
- Editor individual guarda exclusivamente datos fiscales, email, moneda, idioma y notas. No altera cliente asociado, importes ni cobros. Cambio de moneda documental conserva cantidades, advertido en UI.
- Resumen financiero convierte a EUR y permite elegir divisa de visualización. Cobros ofrece total convertido con originales por separado.
- Fuente orientativa diaria: https://www.exchangerate-api.com/docs/free ; caché servidor 1h, datos >3 días rechazados, sin datos privados transmitidos. No representa tipo histórico ni liquidación bancaria exacta.

Verificaciones: tsc, test-finance y build correctos. Test nuevo comprueba herencia AED para Stripe/manual, importe 120,50, conversión entre monedas, fallo sin cambio, bloqueo de factura/cobro con divisas diferentes, edición aislada del documento. Chrome local: formulario fiscal, AED, selector de idioma visibles; corregido espaciado. Intento de interacción automatizada con select bloqueado por localizador/accesibilidad del navegador; no se guardó fixture.

Pendiente: verificación end-to-end con Stripe sandbox, guardado real de factura en entorno de prueba y despliegue. No se cambian contratos/suscripciones ya activos ni precios. Advertencias build existentes: CSS impresión y bundles grandes. Exportaciones y analíticas heredadas con etiquetas EUR requieren revisión adicional antes de asegurar conversión universal de cada informe.

Rollback: revertir los cambios de este alcance, conservando cambios anteriores ajenos en webOffers y evidencias Stripe. Sin migración SQL ni cambios de datos que revertir.

## Revisión para publicación
- Usuario autoriza comprobar y publicar.
- Se corrigieron cierre mensual y exportación: conversiones explícitas a EUR, originales anotados, exportación bloqueada sin cambio.
- Editor recupera la factura más reciente antes de actualizar sus datos, conservando estado/importes actualizados.
- Fuente FX consultada: HTTP 200, base EUR, fecha 2026-12-02, seis monedas válidas.
- Suite financiera, TypeScript y build completados correctamente.
- Stripe MCP sigue UNAUTHORIZED tras reintento y confirmación del usuario; no se realizó cargo ni Checkout de prueba real. Verificaciones de divisa/request y herencia son locales.
- Publicación acotada al código de divisas y facturas; cambios de webOffers ajenos excluidos.

## Resultado del despliegue
- Publicado en main: `75f74a1a45ea8e936f7eb6971407bb2bddb9f213`.
- Render muestra Live para `dep-dc834oou01pc73b3m6d0`, servicio `srv-d96n7n37uimc73e08jag`.
- Verificación HTTP posterior: `/api/health` 200 JSON; `/api/finance/exchange-rates` sin sesión 401 JSON (protección administrativa activa).
- Permanece pendiente la prueba end-to-end en Stripe sandbox; no se efectuaron cobros reales.
