import crypto from 'node:crypto';
export const config={api:{bodyParser:false}};
export default async function handler(req,res){
 if(req.method!=='POST') return res.status(405).end();
 try{
  const chunks=[];for await(const c of req)chunks.push(c);const raw=Buffer.concat(chunks);
  const ts=req.headers['x-nxgate-timestamp']||'',sig=req.headers['x-nxgate-signature']||'',secret=process.env.NXGATE_WEBHOOK_SECRET;
  if(!secret||!/^\\d+$/.test(String(ts))||Math.abs(Date.now()/1000-Number(ts))>300)return res.status(401).end();
  const expected='sha256='+crypto.createHmac('sha256',secret).update(String(ts)+'.').update(raw).digest('hex');
  const a=Buffer.from(String(sig)),b=Buffer.from(expected);
  if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return res.status(401).end();
  const event=JSON.parse(raw.toString('utf8'));
  if(event.type==='QR_CODE_COPY_AND_PASTE_PAID'&&event.data?.tx_id){
   const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
   if(!url||!key)throw new Error('Supabase não configurado');
   const r=await fetch(`${url}/rest/v1/orders?tx_id=eq.${encodeURIComponent(String(event.data.tx_id))}&status=eq.pending`,{method:'PATCH',headers:{apikey:key,Authorization:`Bearer ${key}`,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({status:'paid',paid_at:new Date().toISOString()})});
   if(!r.ok)throw new Error('Falha ao atualizar pedido');
  }
  return res.status(200).end();
 }catch(e){console.error('NxGate webhook:',e);return res.status(500).end()}
}
