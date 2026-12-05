# Verificación posterior de Stripe — 2026-12-03

## Suscripciones
17 suscripciones vigentes en Emiratos: 13 con renovación y 4 con cancelación programada. Las 17 de origen canceladas; permanece la suscripción SEPA en España. Comparación con snapshot previo: importes, divisa, cantidades, estado, siguiente fecha y cancelación coinciden. El trial histórico ya finalizado de una suscripción gratuita no se replica como trial vigente; descuento del 100% conservado.

## Correcciones publicadas
Commit 4e5618a. Historial de facturas vinculado al predecesor únicamente con cuentas, cliente y referencias recíprocas verificadas. Se conserva número de pagos e importe histórico para planes limitados. Previsión conserva el instante UTC de renovación y respeta cancelación en ese mismo instante.

## Evidencia en producción
CRM recargado tras publicación: diciembre cobrado 181,50 EUR; pendiente y previsto 1644,50 EUR; total 1826,00 EUR. Eliminadas previsiones indebidas de 275 y 9,90 EUR para planes con cancelación programada. InstaRemoveAI: Premium 32 EUR y Pro 49,50 EUR previstos. Enlaces de nuevas suscripciones apuntan a Emiratos; factura histórica y SEPA a España. Vista Mes pasado conserva cobros y facturas históricas, incluida cuota de 275 EUR de noviembre. API health responde OK.

## Webhooks
Cuatro endpoints de Emiratos habilitados. Endpoint legado de GenerateYourCV en España deshabilitado tras verificar ausencia de suscripciones de ese producto y de checkouts abiertos del producto en origen. No se deshabilitaron los webhooks necesarios para historial y SEPA.

## Validación y límites
Suite de finanzas, TypeScript y build satisfactorios. Ningún cobro de prueba real provocado. La comprobación verifica configuración y estado actual, no anticipa la autorización bancaria del próximo cobro. Facturas históricas permanecen en cuenta origen y se consultan desde CRM.

## Recuperación
Revertir 4e5618a revierte solamente los cambios de cálculo e historial, sin mover ni recrear suscripciones. El endpoint legado puede habilitarse de nuevo si se restaura previamente un receptor compatible. No reactivar suscripciones de España mientras sus equivalentes estén vigentes en Emiratos.
