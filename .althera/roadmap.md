# Comerciales y clientes derivados
Alcance autorizado: asignación de comercial a cliente y nuevos cobros; comisiones de pagos únicos/recurrentes; liquidación manual sencilla; derivados fuera de totales; reconciliación solicitada sin duplicar históricos.
Diseño: reutilizar superficies claras/glass, iconos Lucide, tipografía y botones del CRM; tarjetas de saldo por moneda y detalle por comercial. Responsive sin scroll horizontal.
Criterios: importes en céntimos, no mezclar divisas, no comisión sobre gastos ni plantillas duplicadas, liquidación parcial/idempotente sin transferir dinero, clientes derivados sin movimientos financieros generales.
Coste externo incremental permitido: 0 USD; consumo del modelo desconocido.
Rollback: revertir archivos de este encargo; conservar snapshot privado previo a cualquier reconciliación de datos.
Verificado: conciliación real con respaldo privado, invariancia de cobros, tests financieros, TypeScript, build y componentes en escritorio/móvil.
Pendiente: publicación de esta versión y comprobación autenticada posterior al despliegue. No se ejecutaron transferencias.
