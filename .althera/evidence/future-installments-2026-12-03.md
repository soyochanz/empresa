# Edición de futuras cuotas — 2026-12-03

## Alcance
Editor compartido en Cobros, Pagos de empresa y perfil CRM. Stripe resuelve la cuenta propietaria por ID y cambia el precio de la suscripción existente, sin prorrateos, cambios de fecha ni pérdida de descuentos. Recurrencias manuales guardan precios efectivos por fecha en los metadatos existentes, sin migración de esquema. Los registros concretos ya emitidos conservan su importe.

## Seguridad y pruebas
Endpoints restringidos a administradores. Propiedad del cliente verificada; bloqueo de suscripciones canceladas, compuestas o con cambios programados; validación decimal y fechas; control optimista e idempotencia de Stripe. Pruebas con proveedores aislados: cambio sin prorrateo, descuento conservado, estados inválidos, revisiones antiguas, efectivo/transferencia/tarjeta, historial de importes y recibos anteriores. Suite de finanzas, TypeScript y compilación satisfactorios. No se ejecutaron cobros reales de prueba.

## Publicación
0cc2e64: resumen CRM desde planes Stripe actuales.
0c77be7: editor de cuotas futuras y previsiones manuales.
Render confirmó Live para 0c77be7 (dep-dc8kvrs0916s73aml0i0). Verificación de producción: editor manual abierto desde Cobros (150 EUR) y Pagos (27,65 EUR); editor Stripe abierto desde perfil CRM (150 EUR), con aviso de conservación del descuento. Resumen del perfil muestra cuota habitual 150 EUR y próximo pago 118,50 EUR. Consultas de inspección correctas, sin enviar cambios de prueba. Captura local: /tmp/althera-futuras-cuotas.jpg.

## Limitaciones
Planes Stripe compuestos o gestionados por schedules se editan directamente en Stripe. No se cambia divisa, frecuencia ni descuentos con este editor. Las cuotas manuales ya registradas o facturadas conservan sus importes; el editor afecta al calendario futuro no materializado.

## Recuperación
Revertir commits de interfaz/API no revierte precios ya autorizados en Stripe. Para revertir una tarifa usar el mismo editor con el importe anterior. Conservar las programaciones manuales para mantener el historial y corregir con una nueva fecha efectiva.
