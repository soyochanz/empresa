import React from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import type {Invoice} from '../src/types'
import {buildInvoiceHtml} from '../src/utils/invoiceHtml'
const INVOICE_TAX_ID_TAG = /\s*\[CLIENT_TAX_ID:([^\]]*)\]/g;
const INVOICE_ADDRESS_TAG = /\s*\[CLIENT_ADDRESS:([^\]]*)\]/g;
const INVOICE_ISSUER_NAME_TAG = /\s*\[ISSUER_NAME:([^\]]*)\]/g;
const INVOICE_ISSUER_TAX_ID_TAG = /\s*\[ISSUER_TAX_ID:([^\]]*)\]/g;
const INVOICE_ISSUER_ADDRESS_TAG = /\s*\[ISSUER_ADDRESS:([^\]]*)\]/g;
const INVOICE_ISSUER_BRAND_TAG = /\s*\[ISSUER_BRAND:([^\]]*)\]/g;
const INVOICE_ISSUER_EMAIL_TAG = /\s*\[ISSUER_EMAIL:([^\]]*)\]/g;
const INVOICE_ALIAS_TAG = /\s*\[INVOICE_ALIAS:([^\]]*)\]/g;
const INVOICE_COLOR_TAG = /\s*\[INVOICE_COLOR:([^\]]*)\]/g;
const INVOICE_CURRENCY_TAG = /\s*\[INVOICE_CURRENCY:([^\]]*)\]/g;
const INVOICE_LANGUAGE_TAG = /\s*\[INVOICE_LANGUAGE:([^\]]*)\]/g;
const INVOICE_COMMERCIAL_ID_TAG = /\s*\[INVOICE_COMMERCIAL_ID:([^\]]*)\]/g;
const INVOICE_COMMERCIAL_EMAIL_TAG = /\s*\[INVOICE_COMMERCIAL_EMAIL:([^\]]*)\]/g;
const INVOICE_INITIAL_SALE_TAG = /\s*\[INVOICE_INITIAL_SALE:(true|false)\]/g;

const decodeInvoiceMetadataValue = (value?: string): string => {
 try {
  return value ? decodeURIComponent(value) : '';
 } catch {
  return value || '';
 }
};

const deserializeInvoice = (row: any): Invoice => {
 const rawNotes = String(row?.notes || '');
 const taxMatch = [...rawNotes.matchAll(INVOICE_TAX_ID_TAG)][0];
 const addressMatch = [...rawNotes.matchAll(INVOICE_ADDRESS_TAG)][0];
 const issuerNameMatch = [...rawNotes.matchAll(INVOICE_ISSUER_NAME_TAG)][0];
 const issuerTaxIdMatch = [...rawNotes.matchAll(INVOICE_ISSUER_TAX_ID_TAG)][0];
 const issuerAddressMatch = [...rawNotes.matchAll(INVOICE_ISSUER_ADDRESS_TAG)][0];
 const issuerBrandMatch = [...rawNotes.matchAll(INVOICE_ISSUER_BRAND_TAG)][0];
 const issuerEmailMatch = [...rawNotes.matchAll(INVOICE_ISSUER_EMAIL_TAG)][0];
 const aliasMatch = [...rawNotes.matchAll(INVOICE_ALIAS_TAG)][0];
 const colorMatch = [...rawNotes.matchAll(INVOICE_COLOR_TAG)][0];
 const currencyMatch = [...rawNotes.matchAll(INVOICE_CURRENCY_TAG)][0];
 const languageMatch = [...rawNotes.matchAll(INVOICE_LANGUAGE_TAG)][0];
 const commercialIdMatch = [...rawNotes.matchAll(INVOICE_COMMERCIAL_ID_TAG)][0];
 const commercialEmailMatch = [...rawNotes.matchAll(INVOICE_COMMERCIAL_EMAIL_TAG)][0];
 const initialSaleMatch = [...rawNotes.matchAll(INVOICE_INITIAL_SALE_TAG)][0];
 return {
  ...row,
  notes: rawNotes
   .replace(INVOICE_TAX_ID_TAG, '')
   .replace(INVOICE_ADDRESS_TAG, '')
   .replace(INVOICE_ISSUER_NAME_TAG, '')
   .replace(INVOICE_ISSUER_TAX_ID_TAG, '')
   .replace(INVOICE_ISSUER_ADDRESS_TAG, '')
   .replace(INVOICE_ISSUER_BRAND_TAG, '')
   .replace(INVOICE_ISSUER_EMAIL_TAG, '')
   .replace(INVOICE_ALIAS_TAG, '')
   .replace(INVOICE_COLOR_TAG, '')
   .replace(INVOICE_CURRENCY_TAG, '')
   .replace(INVOICE_LANGUAGE_TAG, '')
   .replace(INVOICE_COMMERCIAL_ID_TAG, '')
   .replace(INVOICE_COMMERCIAL_EMAIL_TAG, '')
   .replace(INVOICE_INITIAL_SALE_TAG, '')
   .trim() || undefined,
  clientTaxId: row?.clientTaxId || decodeInvoiceMetadataValue(taxMatch?.[1]),
  clientAddress: row?.clientAddress || decodeInvoiceMetadataValue(addressMatch?.[1]),
  issuerName: row?.issuerName || decodeInvoiceMetadataValue(issuerNameMatch?.[1]),
  issuerTaxId: row?.issuerTaxId || decodeInvoiceMetadataValue(issuerTaxIdMatch?.[1]),
  issuerAddress: row?.issuerAddress || decodeInvoiceMetadataValue(issuerAddressMatch?.[1]),
  issuerBrand: row?.issuerBrand || decodeInvoiceMetadataValue(issuerBrandMatch?.[1]),
  issuerEmail: row?.issuerEmail || decodeInvoiceMetadataValue(issuerEmailMatch?.[1]),
  alias: row?.alias || decodeInvoiceMetadataValue(aliasMatch?.[1]),
  color: row?.color || decodeInvoiceMetadataValue(colorMatch?.[1]),
  currency: (row?.currency || decodeInvoiceMetadataValue(currencyMatch?.[1]) || 'EUR') as Invoice['currency'],
  language: (row?.language || decodeInvoiceMetadataValue(languageMatch?.[1]) || 'es') as Invoice['language'],
  comercialId: row?.comercialId || decodeInvoiceMetadataValue(commercialIdMatch?.[1]) || undefined,
  comercialEmail: row?.comercialEmail || decodeInvoiceMetadataValue(commercialEmailMatch?.[1]) || undefined,
  isInitialSale: typeof row?.isInitialSale === 'boolean'
   ? row.isInitialSale
   : initialSaleMatch?.[1] === 'true' ? true : initialSaleMatch?.[1] === 'false' ? false : undefined
 };
};

export const invoice=(r:any)=>buildInvoiceHtml(deserializeInvoice(r))
export const currency=(r:any)=>deserializeInvoice(r).currency
export function contract(row:any){
const {id:selectedContractIdInDb,clientName,clientDni,clientAddress,clientPhone,clientEmail,prestador1Name,prestador1Dni,prestador2Name,prestador2Dni,deliveryDays,courtCity,signingCity,signingDay,signingMonth,signingYear,priceSingle,seoMonthlyPrice,fin2Total,fin2Cuota,fin2Coste,fin3Total,fin3Cuota,fin3Coste,fin4Total,fin4Cuota,fin4Coste,selectedModality}=row
return '<!doctype html><meta charset=utf-8><style>body{font:15px/1.6 system-ui;margin:5% auto;max-width:760px;padding:16px}h3,h4{break-after:avoid}</style>'+renderToStaticMarkup(
    <div className="space-y-6 text-xs text-justify text-neutral-800 tracking-normal leading-relaxed">
    {selectedModality === 'rrss' ? (
     /* ==================== SOCIAL MEDIA / RRSS CONTRACT ==================== */
     <>
     {/* Contract Title */}
     <h3 className="text-center font-bold text-sm uppercase tracking-wide text-neutral-950 font-sans mb-1">
      CONTRATO DE PRESTACIÓN DE SERVICIOS DE GESTIÓN DE REDES SOCIALES Y POSICIONAMIENTO SEO
     </h3>
     <div className="text-center text-[10px] font-mono text-neutral-550 mb-4 uppercase tracking-wider">
      CÓDIGO DE REGISTRO: <span className="font-bold text-neutral-800 bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-200">{selectedContractIdInDb || 'CNT_432830'}</span>
     </div>

     <div className="border-t border-neutral-300 my-4"></div>

     {/* Reunidos Statement info */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      REUNIDOS
      </h4>
      <p className="mb-2">
      De una parte:<br />
      <strong>D. {prestador1Name}</strong>, con DNI nº <strong>{prestador1Dni}</strong>, y <strong>D. {prestador2Name}</strong>, con DNI nº <strong>{prestador2Dni}</strong>, actuando conjuntamente como prestadores de servicios, en adelante, <strong>“LOS PRESTADORES”</strong>.
      </p>
      <p className="mb-2">
      Y de otra parte:<br />
      <strong>{clientName || '_______________'}</strong>, con DNI nº <strong>{clientDni || '_______________'}</strong>, con domicilio en <strong>{clientAddress || '_______________'}</strong>, teléfono <strong>{clientPhone || '_______________'}</strong>, correo electrónico <strong>{clientEmail || '_______________'}</strong>, en adelante, <strong>“EL CLIENTE”</strong>.
      </p>
      <p className="mt-3">
      Ambas partes, reconociéndose capacidad legal suficiente para contratar,
      </p>
      <p className="font-sans font-bold text-neutral-950 mt-1">
      ACUERDAN suscribir el presente contrato de prestación de servicios conforme a las siguientes cláusulas:
      </p>
     </div>

     <div className="border-t border-neutral-200 my-4"></div>

     {/* Objeto */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      OBJETO DEL CONTRATO
      </h4>
      <p>
      LOS PRESTADORES se comprometen a prestar a EL CLIENTE un servicio profesional de gestión y mantenimiento de su presencia digital, incluyendo, entre otros, los siguientes servicios:
      </p>
      <ul className="list-disc pl-5 mt-2 space-y-1">
      <li>Gestión estratégica de la cuenta de Instagram.</li>
      <li>Planificación y creación de contenido.</li>
      <li>Diseño y publicación de contenido gráfico y audiovisual.</li>
      <li>Optimización del perfil profesional.</li>
      <li>Desarrollo de estrategia de crecimiento en redes sociales.</li>
      <li>Posicionamiento SEO y optimización de la presencia digital en buscadores.</li>
      <li>Seguimiento, análisis y optimización continua de la estrategia digital.</li>
      </ul>
      <p className="mt-2">
      Los servicios podrán adaptarse y evolucionar conforme a las necesidades del negocio y a la estrategia acordada entre ambas partes.
      </p>
     </div>

     {/* Precios */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      PRECIO Y FORMA DE PAGO
      </h4>
      <p>
      El precio del servicio contratado asciende a:
      </p>
      <p className="my-2 text-sm font-sans font-bold text-neutral-950">
      {priceSingle} € mensuales
      </p>
      <p>
      Dicho importe tendrá carácter de cuota mensual recurrente, devengándose mientras el presente contrato permanezca vigente.
      </p>
      <p className="mt-2">
      El primer pago deberá realizarse antes del inicio efectivo de los servicios.
      </p>
      <p className="mt-2">
      Las cuotas posteriores serán abonadas mensualmente mediante el medio de pago acordado entre ambas partes.
      </p>
     </div>

     {/* Duracion */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      DURACIÓN DEL CONTRATO
      </h4>
      <p>
      El presente contrato tendrá una duración indefinida, entrando en vigor desde la fecha de su firma.
      </p>
      <p className="mt-2">
      Permanecerá vigente mientras ninguna de las partes comunique por escrito su voluntad de resolverlo conforme a las condiciones establecidas en la cláusula séptima.
      </p>
     </div>

     {/* Inicio de los servicios */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      INICIO DE LOS SERVICIOS
      </h4>
      <p>
      LOS PRESTADORES iniciarán la prestación de los servicios una vez recibido el primer pago mensual.
      </p>
      <p className="mt-2">
      El abono de dicha cuota supone la aceptación íntegra de todas las condiciones recogidas en el presente contrato.
      </p>
     </div>

     {/* Impagos */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      IMPAGOS
      </h4>
      <p>
      En caso de producirse un retraso superior a 7 días hábiles respecto al vencimiento de cualquiera de las cuotas mensuales, LOS PRESTADORES podrán suspender temporalmente la prestación de los servicios hasta la completa regularización del pago.
      </p>
      <p className="mt-2">
      La suspensión del servicio no extinguirá las obligaciones económicas pendientes del CLIENTE.
      </p>
     </div>

     {/* Naturaleza */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      NATURALEZA DEL SERVICIO
      </h4>
      <p>
      EL CLIENTE reconoce que el presente contrato tiene por objeto una prestación continuada de servicios profesionales de marketing digital.
      </p>
      <p className="mt-2">
      LOS PRESTADORES se comprometen a ejecutar los trabajos con la máxima diligencia, profesionalidad y buena fe.
      </p>
      <p className="mt-2">
      No obstante, EL CLIENTE reconoce expresamente que factores ajenos al control de LOS PRESTADORES, tales como modificaciones de algoritmos, competencia, comportamiento del mercado, actividad del negocio o decisiones del propio CLIENTE, pueden influir en los resultados obtenidos.
      </p>
      <p className="mt-2">
      En consecuencia, LOS PRESTADORES no garantizan un número determinado de seguidores, clientes, ventas, posicionamiento o cualquier otro resultado específico, comprometiéndose exclusivamente a prestar el servicio conforme a criterios profesionales y buenas prácticas del sector.
      </p>
     </div>

     {/* Cancelación */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      CANCELACIÓN DEL SERVICIO
      </h4>
      <p>
      Cualquiera de las partes podrá resolver el presente contrato en cualquier momento mediante comunicación escrita con un preaviso mínimo de treinta (30) días naturales.
      </p>
      <p className="mt-2">
      Las cuotas correspondientes a servicios ya prestados o iniciados no serán objeto de devolución.
      </p>
     </div>

     {/* Obligaciones */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      OBLIGACIONES DEL CLIENTE
      </h4>
      <p>
      EL CLIENTE se compromete a facilitar toda la información, materiales, imágenes, logotipos, accesos y recursos necesarios para la correcta ejecución de los servicios contratados.
      </p>
      <p className="mt-2">
      Asimismo, se compromete a responder con la mayor diligencia posible a las solicitudes de aprobación de contenidos cuando éstas sean necesarias para la continuidad del servicio.
      </p>
     </div>

     {/* Confidencialidad */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      CONFIDENCIALIDAD
      </h4>
      <p>
      LOS PRESTADORES se comprometen a mantener absoluta confidencialidad respecto a toda la información comercial, económica, estratégica o empresarial a la que tengan acceso con motivo de la prestación del servicio.
      </p>
      <p className="mt-2">
      Dicha obligación permanecerá vigente incluso después de la finalización del presente contrato.
      </p>
     </div>

     {/* Propiedad contenido */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      PROPIEDAD DEL CONTENIDO
      </h4>
      <p>
      Todo el contenido creado específicamente para EL CLIENTE durante la vigencia del presente contrato será de su propiedad una vez satisfechas las cuotas correspondientes.
      </p>
      <p className="mt-2">
      LOS PRESTADORES conservarán únicamente el derecho de utilizar dicho trabajo como referencia profesional o parte de su portafolio, salvo oposición expresa del CLIENTE.
      </p>
     </div>

     {/* Actualización tarifas */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      ACTUALIZACIÓN DE TARIFAS
      </h4>
      <p>
      LOS PRESTADORES podrán revisar y actualizar el importe de la cuota mensual cuando concurran circunstancias que justifiquen una modificación del servicio contratado, incluyendo, entre otras, la ampliación de los servicios prestados, la incorporación de nuevas funcionalidades, el incremento de costes operativos o la actualización general de las tarifas comerciales de LOS PRESTADORES.
      </p>
      <p className="mt-2">
      Cualquier modificación será comunicada a EL CLIENTE por escrito con una antelación mínima de 30 días naturales a su entrada en vigor.
      </p>
      <p className="mt-2">
      En caso de no aceptar la nueva tarifa, EL CLIENTE podrá resolver el presente contrato antes de la fecha de aplicación de la actualización, sin penalización alguna, debiendo únicamente abonar las cantidades correspondientes a los servicios efectivamente prestados hasta la fecha de finalización.
      </p>
      <p className="mt-2">
      La continuidad en la utilización de los servicios una vez transcurrido el plazo de preaviso se entenderá como aceptación de las nuevas condiciones económicas.
      </p>
     </div>

     {/* Uso imagen */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      USO DE IMAGEN Y PORTAFOLIO
      </h4>
      <p>
      Salvo oposición expresa de EL CLIENTE manifestada por escrito, LOS PRESTADORES podrán mencionar el nombre comercial del negocio, así como utilizar imágenes, capturas, diseños, publicaciones, resultados obtenidos o cualquier otro material desarrollado durante la prestación del servicio como parte de su portafolio profesional, redes sociales, presentaciones comerciales o material promocional, sin revelar información confidencial.
      </p>
     </div>

     {/* Propiedad intelectual accesos */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      PROPIEDAD INTELECTUAL Y ACCESOS
      </h4>
      <p>
      Todo el contenido desarrollado durante la prestación del servicio será propiedad de EL CLIENTE una vez abonadas las cuotas correspondientes.
      </p>
      <p className="mt-2">
      Los perfiles de redes sociales, herramientas digitales, plataformas publicitarias, dominios, cuentas de Google y cualquier otro activo digital seguirán siendo titularidad de EL CLIENTE, quien facilitará los permisos necesarios para la correcta ejecución de los trabajos.
      </p>
      <p className="mt-2">
      Una vez finalizada la relación contractual, LOS PRESTADORES procederán a cesar su acceso a dichas cuentas y entregarán, en su caso, los materiales pendientes de entrega, sin perjuicio de las obligaciones económicas que permanezcan pendientes.
      </p>
     </div>

     {/* Resolución de conflictos */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      RESOLUCIÓN DE CONFLICTOS
      </h4>
      <p>
      Las partes se comprometen a intentar resolver amistosamente cualquier discrepancia derivada del presente contrato.
      </p>
      <p className="mt-2">
      En caso de no alcanzarse un acuerdo, ambas partes se someten expresamente a la jurisdicción de los Juzgados y Tribunales de <strong>{courtCity || 'Ibiza'}</strong>, renunciando a cualquier otro fuero que pudiera corresponderles.
      </p>
     </div>
     </>
    ) : (
     /* ==================== WEB DEVELOPMENT CONTRACT ==================== */
     <>
     {/* Contract Title */}
     <h3 className="text-center font-bold text-sm uppercase tracking-wide text-neutral-950 font-sans mb-2">
      CONTRATO DE PRESTACIÓN DE SERVICIOS DE DESARROLLO WEB
     </h3>
     <div className="text-center text-[10px] font-mono text-neutral-550 mb-6 uppercase tracking-wider">
      CÓDIGO DE REGISTRO: <span className="font-bold text-neutral-800 bg-neutral-100 px-1.5 py-0.5 rounded border border-neutral-200">{selectedContractIdInDb || ('AL-CNT-' + (clientName ? clientName.substring(0, 3).toUpperCase().replace(/\s/g, 'X') : 'PRE') + '-' + Date.now().toString().slice(-4))}</span>
     </div>

     {/* Reunidos Statement info */}
     <p>
      <strong className="font-sans font-semibold text-neutral-950">REUNIDOS</strong> De una parte: 
      <strong> {prestador1Name}</strong>, con DNI nº <strong>{prestador1Dni}</strong> y 
      <strong> {prestador2Name}</strong>, con DNI nº <strong>{prestador2Dni}</strong>, actuando conjuntamente como prestadores de servicios, en adelante, <strong className="font-sans">“LOS PRESTADORES”</strong>.
     </p>
     
     <p>
      Y de otra parte: 
      <strong> {clientName || '_______________'}</strong>, con DNI/CIF nº 
      <strong> {clientDni || '_______________'}</strong>, con domicilio en 
      <strong> {clientAddress || '_______________'}</strong>, Teléfono: 
      <strong> {clientPhone || '_______________'}</strong>, Correo electrónico: 
      <strong> {clientEmail || '_______________'}</strong>, en adelante, <strong className="font-sans">“EL CLIENTE”</strong>.
     </p>

     {/* Objeto */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      1. OBJETO DEL CONTRATO
      </h4>
      <p>
      LOS PRESTADORES se comprometen a desarrollar para EL CLIENTE una página web profesional que incluirá las siguientes características en su entrega final:
      </p>
      <ul className="list-disc pl-5 mt-2 space-y-1">
      <li>Diseño y desarrollo de interfaz web a medida.</li>
      <li>Adaptación inteligente a todo tipo de dispositivos móviles (Responsividad).</li>
      <li>Sistema de reservas / citas integrado y panel autogestionable.</li>
      <li>Configuración de SEO básico inicial para indexado rápido.</li>
      <li>1 mes de soporte de posicionamiento web gratuito.</li>
      </ul>
     </div>

     {/* Precios */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-2">
      2. PRECIO Y FORMAS DE PAGO
      </h4>
      <p>
      La modalidad de pago formalmente acordada por EL CLIENTE para el servicio de desarrollo web es la siguiente:
      </p>

      <div className="mt-3 border-l-2 border-[#D4AF37] pl-4 font-sans text-[11px]">
      <div className="flex items-center gap-2">
       <span className="w-2.5 h-2.5 rounded-full border border-black flex items-center justify-center font-bold text-[8px] bg-neutral-100">
       ✓
       </span>
       <span>
       {selectedModality === 'single' && (
        <><strong>PAGO ÚNICO:</strong> Importe total de <strong>{priceSingle} €</strong> en un único abono al formalizar la firma.</>
       )}
       {selectedModality === 'fin2' && (
        <><strong>FINANCIACIÓN A 2 MESES:</strong> Importe total financiado de <strong>{fin2Total} €</strong> devengados en 2 cuotas mensuales de <strong>{fin2Cuota} €</strong> (Coste de financiación acumulado: {fin2Coste} €).</>
       )}
       {selectedModality === 'fin3' && (
        <><strong>FINANCIACIÓN A 3 MESES:</strong> Importe total financiado de <strong>{fin3Total} €</strong> devengados en 3 cuotas mensuales de <strong>{fin3Cuota} €</strong> (Coste de financiación acumulado: {fin3Coste} €).</>
       )}
       {selectedModality === 'fin4' && (
        <><strong>FINANCIACIÓN A 4 MESES:</strong> Importe total financiado de <strong>{fin4Total} €</strong> devengados en 4 cuotas mensuales de <strong>{fin4Cuota} €</strong> (Coste de financiación acumulado: {fin4Coste} €).</>
       )}
       </span>
      </div>
      </div>
     </div>

     {/* Inicio de los trabajos */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-1">
      3. INICIO DE LOS TRABAJOS
      </h4>
      <p>
      Los trabajos técnicos requeridos no comenzarán formalmente hasta que EL CLIENTE haya abonado la primera cuota o el importe de pago único correspondiente a la modalidad de adquisición seleccionada en la cláusula segunda. El abono efectivo inicial ratifica la conformidad absoluta con los términos expuestos en este instrumento.
      </p>
     </div>

     {/* Clausulado extra */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-1">
      4. COMPROMISO DE PAGO Y DEUDA
      </h4>
      <p>
      EL CLIENTE reconoce de forma líquida, exigible e incondicional adeudar el total correspondiente de las cuotas indicadas. La cancelación unilateral de los trabajos iniciados por decisión ajena a LOS PRESTADORES no extingue ni aminora la obligación contractual de pago total pendiente correspondiente.
      </p>
     </div>

     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-1">
      5. IMPAGOS Y COBROS
      </h4>
      <p>
      En caso de incurrir en retraso superior a 7 días hábiles sobre los plazos pactados en cualquiera de las cuotas mensuales, LOS PRESTADORES quedan facultados de pleno derecho para suspender temporalmente el hosting, servicio técnico y trabajos concurrentes asociados hasta el abono completo del devengo.
      </p>
     </div>

     {/* Entrega */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-1">
      6. PLAZO DE ENTREGA
      </h4>
      <p>
      El plazo de entrega estimado del proyecto final será de <strong>{deliveryDays} días hábiles</strong>, computables a partir del día hábil posterior a la recepción de toda la información corporativa, accesos iniciales y materiales requeridos por parte de EL CLIENTE.
      </p>
     </div>

     {/* Servicios adicionales */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-1">
      7. SERVICIOS Y CUOTAS ADICIONALES
      </h4>
      <p>
      EL CLIENTE podrá encomendar el servicio adicional de posicionamiento SEO periódico por una cuota de <strong>{seoMonthlyPrice.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €/mes</strong>. Otros trabajos opcionales de soporte post-lanzamiento, tales como marketing en Facebook Ads, mantenimiento preventivo de código, agentes o integraciones de Inteligencia Artificial avanzadas y automatizaciones, dispondrán de una tarifa de abono mensual estándar de <strong>97 €/mes</strong>, salvo estipulaciones específicas suscritas por separado.
      </p>
     </div>

     {/* Tribunales */}
     <div>
      <h4 className="font-sans font-bold text-neutral-950 uppercase tracking-wide text-[11px] mb-1">
      8. RESOLUCIÓN DE CONFLICTOS
      </h4>
      <p>
      Para dirimir cualquier controversia o discrepancia derivada del cumplimiento, ejecución o interpretación de este documento, las partes contratantes se someten formalmente a la exclusiva jurisdicción de los Juzgados y Tribunales de la ciudad de <strong>{courtCity}</strong>, renunciando de común acuerdo a cualquier fuero local propio alternativo que pudiera corresponderles.
      </p>
     </div>
     </>
    )}

    {/* Firma date block */}
    <p className="pt-2 text-right">
     En <strong>{signingCity}</strong>, a <strong>{signingDay}</strong> de <strong>{signingMonth}</strong> de <strong>{signingYear}</strong>.
    </p>
</div>)
}
