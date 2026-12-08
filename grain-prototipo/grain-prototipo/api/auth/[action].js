const {handler,body,sb,bearer,fail}=require('../../lib/cloud');
module.exports=handler(['POST'],async req=>{
 const action=req.query.action,p=body(req);
 const callback='https://bagrainbi.vercel.app/auth/callback';
 if(action==='reset'){const token=bearer(req);if(typeof p.password!=='string'||p.password.length<8||p.password.length>128)throw fail(400,'Senha de 8 a 128 caracteres.');await sb('/auth/v1/user',{token});await sb('/auth/v1/user',{token,method:'PUT',data:{password:p.password}});await sb('/auth/v1/logout',{token,method:'POST',data:{}});return {ok:true};}
 if(action==='logout'){await sb('/auth/v1/logout',{token:bearer(req),method:'POST',data:{}});return {ok:true};}
 if(action==='refresh'){if(typeof p.refresh_token!=='string'||p.refresh_token.length>2048)throw fail(400,'Sessão inválida.');return sb('/auth/v1/token?grant_type=refresh_token',{method:'POST',data:{refresh_token:p.refresh_token}});}
 if(!['login','signup','recover'].includes(action))throw fail(404,'Rota inexistente.');
 if(typeof p.email!=='string'||p.email.length>254||!p.email.includes('@'))throw fail(400,'E-mail inválido.');
 if(action==='recover'){await sb('/auth/v1/recover?redirect_to='+encodeURIComponent(callback),{method:'POST',data:{email:p.email}});return {ok:true};}
 if(typeof p.password!=='string'||p.password.length<8||p.password.length>128)throw fail(400,'Senha de 8 a 128 caracteres.');
 const username=typeof p.username==='string'?p.username.trim().toLowerCase():'';if(action==='signup'&&!/^[-a-z0-9_.]{2,24}$/.test(username))throw fail(400,'Escolha um nome de usuário de 2 a 24 caracteres.');
 const v=await sb(action==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup?redirect_to='+encodeURIComponent(callback),{method:'POST',data:{email:p.email,password:p.password,...(action==='signup'?{data:{grain_username:username}}:{})}});
 return {access_token:v?.access_token||null,refresh_token:v?.refresh_token||null,expires_at:v?.expires_at||null,confirmationRequired:!v?.access_token};
});