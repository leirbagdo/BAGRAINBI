const {handler,body,sb,bearer,fail}=require('../../lib/cloud');
const {refreshCookie,setRefresh,clearRefresh,originGuard,tokenPattern}=require('../../lib/session');
module.exports=handler(['POST'],async(req,res)=>{
 originGuard(req);const action=req.query.action,p=body(req),callback='https://bagrainbi.vercel.app/auth/callback';
 function response(v,remember){if(!v?.access_token)return {access_token:null,expires_at:null,confirmationRequired:true};setRefresh(req,res,v.refresh_token,remember);return {access_token:v.access_token,expires_at:v.expires_at||null,confirmationRequired:false};}
 async function renew(cookie){try{return await sb('/auth/v1/token?grant_type=refresh_token',{method:'POST',data:{refresh_token:cookie.token}});}catch(e){if(e.status===401)clearRefresh(req,res);throw e;}}
 if(action==='reset'){const token=bearer(req);if(typeof p.password!=='string'||p.password.length<8||p.password.length>128)throw fail(400,'Senha de 8 a 128 caracteres.');await sb('/auth/v1/user',{token});await sb('/auth/v1/user',{token,method:'PUT',data:{password:p.password}});clearRefresh(req,res);try{await sb('/auth/v1/logout',{token,method:'POST',data:{}});}catch{}return {ok:true};}
 if(action==='logout'){const cookie=refreshCookie(req);let token;try{token=bearer(req);}catch{}try{if(token){try{await sb('/auth/v1/logout',{token,method:'POST',data:{}});}catch(e){if(e.status!==401)throw e;token=null;}}if(!token&&cookie){const v=await renew(cookie);setRefresh(req,res,v.refresh_token,cookie.remember);await sb('/auth/v1/logout',{token:v.access_token,method:'POST',data:{}});}}catch(e){if(e.status!==401)throw e;}clearRefresh(req,res);return {ok:true};}
 if(action==='refresh'){const cookie=refreshCookie(req)||(typeof p.refresh_token==='string'&&tokenPattern.test(p.refresh_token)?{token:p.refresh_token,remember:false}:null);if(!cookie)throw fail(401,'Entre na sua conta.');return response(await renew(cookie),cookie.remember);}
 if(!['login','signup','recover'].includes(action))throw fail(404,'Rota inexistente.');
 if(typeof p.email!=='string'||p.email.length>254||!p.email.includes('@'))throw fail(400,'E-mail inválido.');
 if(action==='recover'){await sb('/auth/v1/recover?redirect_to='+encodeURIComponent(callback),{method:'POST',data:{email:p.email}});return {ok:true};}
 if(typeof p.password!=='string'||p.password.length<8||p.password.length>128)throw fail(400,'Senha de 8 a 128 caracteres.');
 return response(await sb(action==='login'?'/auth/v1/token?grant_type=password':'/auth/v1/signup?redirect_to='+encodeURIComponent(callback),{method:'POST',data:{email:p.email,password:p.password}}),p.remember===true);
});