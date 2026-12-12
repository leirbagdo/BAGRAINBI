const {handler,sb,fail}=require('../lib/cloud');
module.exports=handler(['GET'],async req=>{
const configured=!!(process.env.SUPABASE_URL&&process.env.SUPABASE_PUBLISHABLE_KEY);
if(req.query?.deep!=='1')return {status:'ok',mode:'private-preview',configured};
if(!configured)throw fail(503,'Serviço de dados não configurado.');
try{await sb('/auth/v1/settings');return {status:'ok',mode:'private-preview',configured,authConnection:'ok'};}catch(e){console.warn('[health-auth]',JSON.stringify({status:e.status||500}));throw fail(503,'Serviço de autenticação indisponível.');}
});