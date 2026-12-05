import { DEFAULT_INVOICE_ISSUER } from './invoiceIssuer';
export interface CompanyFiscalProfile {
 legalName:string; tradeName:string; licenseNumber:string; address:string; country:string;
 email:string; vatStatus:'pending'|'unregistered'|'registered'; vatTrn:string; vatEffectiveDate:string;
 corporateTaxStatus:'unregistered'|'pending'|'registered'; corporateTaxTrn:string;
 financialYearEnd:string; accountingCurrency:'AED'; updatedAt?:string;
}
export const DEFAULT_FISCAL_PROFILE:CompanyFiscalProfile={legalName:DEFAULT_INVOICE_ISSUER.name,tradeName:DEFAULT_INVOICE_ISSUER.brand,licenseNumber:'58295',address:DEFAULT_INVOICE_ISSUER.address,country:'AE',email:DEFAULT_INVOICE_ISSUER.email,vatStatus:'pending',vatTrn:'',vatEffectiveDate:'',corporateTaxStatus:'unregistered',corporateTaxTrn:'',financialYearEnd:'',accountingCurrency:'AED'};
export function validateFiscalProfile(value:unknown):CompanyFiscalProfile {
 if(!value||typeof value!=='object')throw new Error('Datos fiscales no válidos.');
 const v=value as Record<string,unknown>, result={...DEFAULT_FISCAL_PROFILE};
 for(const key of Object.keys(DEFAULT_FISCAL_PROFILE) as (keyof CompanyFiscalProfile)[]){
  if(typeof v[key]!=='string'||String(v[key]).length>1000)throw new Error('Revisa los campos fiscales.');
  (result as any)[key]=String(v[key]).trim();
 }
 if(!result.legalName||!result.address||!result.licenseNumber)throw new Error('Completa razón social, licencia y domicilio.');
 if(result.country!=='AE'||result.accountingCurrency!=='AED')throw new Error('La entidad fiscal debe estar configurada en Emiratos y AED.');
 if(!['pending','unregistered','registered'].includes(result.vatStatus)||!['pending','unregistered','registered'].includes(result.corporateTaxStatus))throw new Error('Estado de registro no válido.');
 for(const trn of [result.vatTrn,result.corporateTaxTrn])if(trn&&!/^\d{15}$/.test(trn))throw new Error('Los números de registro fiscal deben tener 15 dígitos.');
 if(result.vatStatus==='registered'&&(!result.vatTrn||!result.vatEffectiveDate))throw new Error('Indica el TRN de VAT y su fecha efectiva.');
 if(result.corporateTaxStatus==='registered'&&!result.corporateTaxTrn)throw new Error('Indica el número de registro de Corporate Tax.');
 if(result.vatEffectiveDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(result.vatEffectiveDate)||!Number.isFinite(Date.parse(result.vatEffectiveDate))||new Date(result.vatEffectiveDate).toISOString().slice(0,10)!==result.vatEffectiveDate))throw new Error('Fecha efectiva no válida.');
 if(result.financialYearEnd&&(!/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(result.financialYearEnd)||new Date('2000-'+result.financialYearEnd).toISOString().slice(5,10)!==result.financialYearEnd))throw new Error('El cierre debe indicarse como MM-DD.');
 if(result.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email))throw new Error('Email no válido.');
 return result;
}
