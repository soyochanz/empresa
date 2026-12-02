import type {Invoice} from '../types';
import {currencyCode} from './currency';
// Only document fields are editable here. Association, totals and receipts are immutable.
export function updateInvoiceDetails(invoice:Invoice,draft:Invoice):Invoice{
 if(!draft.clientName.trim())throw Error('Introduce el nombre fiscal.');
 return {...invoice,clientName:draft.clientName.trim(),clientEmail:draft.clientEmail.trim(),clientTaxId:draft.clientTaxId?.trim(),clientAddress:draft.clientAddress?.trim(),currency:currencyCode(draft.currency),language:draft.language==='en'?'en':'es',notes:draft.notes};
}
