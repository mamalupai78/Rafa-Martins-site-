import { randomUUID } from 'node:crypto';
const supabase = () => ({url:process.env.SUPABASE_URL, key:process.env.SUPABASE_SERVICE_ROLE_KEY});
async function db(path, options={}) {
  const {url,key}=supabase();
  if(!url||!key) throw new Error('Banco de dados não configurado. Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.');
  const r=await fetch(`${url}/rest/v1/${path}`,{...options,headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=representation',...(options.headers||{})}});
  const t=await r.text(); if(!r.ok) throw new Error(`Banco de dados: ${t}`); return t?JSON.parse(t):null;
}
export default async function handler(req,res){
 if(req.method!=='POST') return res.status(405).json({error:'Método não permitido'});
 try{
  const {plan,amount,name,email}=req.body||{};
  const allowed=[24.90,29.90,49.90,79.90];
  if(!allowed.includes(Number(amount))||typeof plan!=='string'||!name||!email) return res.status(400).json({error:'Dados do pedido inválidos.'});
  if(!process.env.NXGATE_API_KEY) return res.status(503).json({error:'Integração NxGate ainda não configurada no servidor.'});
  const orderId=randomUUID(), idem=randomUUID();
  const origin=(process.env.SITE_URL||`https://${req.headers.host}`).replace(/\/$/,'');
  const payload={api_key:process.env.NXGATE_API_KEY,valor:Number(amount),nome_pagador:String(name).slice(0,255),email_pagador:String(email).slice(0,255),descricao:`Rafa Marttinz - ${plan}`.slice(0,255),webhook:`${origin}/api/nxgate-webhook`,site_url:origin,magic_id:orderId};
  const response=await fetch('https://api.nxgate.com.br/v2/cobranca',{method:'POST',headers:{'Content-Type':'application/json','X-Idempotency-Key':idem},body:JSON.stringify(payload)});
  const charge=await response.json();
  if(!response.ok||charge.status!=='success'||!charge.paymentCode) return res.status(502).json({error:charge.error||charge.message||'A NxGate não conseguiu gerar o PIX.'});
  await db('orders',{method:'POST',body:JSON.stringify({id:orderId,tx_id:String(charge.idTransaction),plan,amount:Number(amount),buyer_name:String(name).slice(0,120),buyer_email:String(email).slice(0,180),status:'pending'})});
  return res.status(200).json({orderId,paymentCode:charge.paymentCode});
 }catch(e){console.error(e);return res.status(500).json({error:'Erro ao criar cobrança. Confira as configurações do servidor.'})}
}
