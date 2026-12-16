import { verify } from 'node:crypto'
import { contract,invoice,currency } from './deskDocuments'
const key=Buffer.from('MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEobmNuRNTpvrnNUmn+bzTLyugwsphNYXsoA0BlPKY+00t/k1bPGFLXNP+cRmJy+lEjYnX51RNJKygTBHk1Zz1oQ==','base64')
export function registerClientDesk(app:any,db:any,registry:any,read:any,write:any){
 const seen=new Map<string,number>()
 app.post('/api/client-desk',async(req:any,res:any)=>{
  res.set('Cache-Control','no-store')
  const deny=()=>res.sendStatus(403)
  try{
   const {message,signature}=req.body||{}
   if(typeof message!=='string'||typeof signature!=='string'||!verify('sha256',Buffer.from(message),{key,format:'der',type:'spki',dsaEncoding:'ieee-p1363'},Buffer.from(signature,'base64')))return deny()
   const {op,at,nonce,clientId,email,tax,id}=JSON.parse(message)
   const now=Date.now()
   for(const [k,v] of seen)if(v<now)seen.delete(k)
   if(!Number.isFinite(at)||Math.abs(now-at)>60000||!nonce||seen.has(nonce))return deny()
   seen.set(nonce,now+120000)
   const get=async(query:any)=>{const {data,error}=await query;if(error)throw error;return data}
   const people=()=>db.from('contacts')
   if(op==='search')return res.json({list:await get(people().select('id,name').eq('email',email).limit(10))})
   if(!clientId)return deny()
   const c=await get(people().select('id,name,hostingCredentials').eq('id',clientId).maybeSingle())
   if(!c)return res.sendStatus(404)
   const meta=(k:string)=>read(c.hostingCredentials,k)
   const fields=['fiscalName','taxId','fiscalAddress']
   if(op==='lookup')return res.json({name:c.name})
   if(op==='tax'){
    if(fields.some(k=>typeof tax?.[k]!=='string'||!tax[k].trim()||tax[k].length>250||/[\r\n]/.test(tax[k])))return deny()
    const raw=c.hostingCredentials
    const q=people().update({hostingCredentials:write(raw||'',Object.fromEntries(fields.map(k=>[k,encodeURIComponent(tax[k])])))}).eq('id',clientId)
    const saved=await get(q.select('id').single())
    return res.json({ok:!!saved})
   }
   const inv=()=>db.from('finance_invoices').select('*').eq('clientId',clientId).in('status',['paid','sent','overdue'])
   const docs=()=>db.from('contracts_althera').select('*').eq('selectedContactId',clientId)
   if(op==='invoice'||op==='contract'){
    const row=await get((op==='invoice'?inv():docs()).eq('id',id).single())
    return res.json({html:op==='invoice'?invoice(row):contract(row)})
   }
   const customer=meta('stripeCustomerId')
   const stripe=async()=> (await registry().billingAccount(customer)).client
   if(op==='portal'&&/^cus_[a-zA-Z0-9]+$/.test(customer)){
    const session=await (await stripe()).billingPortal.sessions.create({customer,return_url:'https://altherasolutions.com/business/71bb31ee95b4edf65615'})
    return res.json({url:session.url})
   }
   if(op!=='summary')return deny()
   const [bills,contracts]=await Promise.all([get(inv().order('date',{ascending:false})),get(docs())])
   res.json({tax:Object.fromEntries(fields.map(k=>[k,meta(k)])),portal:/^cus_[a-zA-Z0-9]+$/.test(customer),invoices:bills.map((r:any)=>({id:r.id,date:r.date,status:r.status,due:r.dueDate,total:r.total,currency:currency(r)})),contracts:contracts.map((r:any)=>({id:r.id,mode:r.selectedModality}))})
  }catch{return res.sendStatus(502)}
 })
}
