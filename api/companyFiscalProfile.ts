import type {Express,RequestHandler} from 'express';
import type {SupabaseClient} from '@supabase/supabase-js';
import {DEFAULT_FISCAL_PROFILE,validateFiscalProfile} from '../src/utils/companyFiscalProfile';
export function registerCompanyFiscalProfile(app:Express,db:SupabaseClient,admin:RequestHandler){
 app.get('/api/finance/fiscal-profile',admin,async(_req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  const {data,error}=await db.from('company_fiscal_profile').select('profile,updated_at').eq('id','althera').maybeSingle();
  if(error)return void res.status(503).json({error:'Los ajustes fiscales aún no están disponibles. Aplica la migración de base de datos.'});
  res.json({profile:data?{...data.profile,updatedAt:data.updated_at}:DEFAULT_FISCAL_PROFILE,saved:!!data});
 });
 app.get('/api/finance/fiscal-profile/history',admin,async(_req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  const {data,error}=await db.from('company_fiscal_profile_history').select('id,profile,recorded_at').order('id',{ascending:false}).limit(30);
  if(error)return void res.status(503).json({error:'No se pudo cargar el historial fiscal.'});
  res.json({history:data});
 });
 app.put('/api/finance/fiscal-profile',admin,async(req,res)=>{
  let profile;try{profile=validateFiscalProfile(req.body.profile);}catch(error){return void res.status(400).json({error:(error as Error).message});}
  const {data,error}=await db.rpc('save_company_fiscal_profile',{new_profile:profile,expected_updated_at:req.body.expectedUpdatedAt||null});
  if(error)return void res.status(error.message.includes('conflict')?409:503).json({error:error.message.includes('conflict')?'Otro administrador ha cambiado estos datos. Recarga antes de guardar.':'No se han podido guardar los datos fiscales.'});
  res.json({profile:{...profile,updatedAt:data},saved:true});
 });
}
