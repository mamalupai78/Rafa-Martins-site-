export default async function handler(req,res){
 if(req.method!=='GET') return res.status(405).json({error:'Método não permitido'});
 const {id}=req.query||{}; if(!id) return res.status(400).json({error:'ID ausente'});
 try{
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return res.status(503).json({error:'Banco de dados não configurado'});
  const r=await fetch(`${url}/rest/v1/orders?id=eq.${encodeURIComponent(id)}&select=status`,{headers:{apikey:key,Authorization:`Bearer ${key}`}});
  if(!r.ok) throw new Error('Falha ao consultar pedido');
  const rows=await r.json();if(!rows.length)return res.status(404).json({error:'Pedido não encontrado'});
  return res.status(200).json({status:rows[0].status});
 }catch(e){console.error(e);return res.status(500).json({error:'Falha ao consultar pagamento'})}
}
