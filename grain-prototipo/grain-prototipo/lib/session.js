'use strict';
const {fail}=require('./cloud');
const NAME='grain_refresh',tokenPattern=/^[A-Za-z0-9._-]{1,2048}$/;
function refreshCookie(req){const a=String(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(NAME+'='));if(a.length!==1)return null;const m=/^grain_refresh=([ps])\.([A-Za-z0-9._-]{1,2048})$/.exec(a[0]);return m?{remember:m[1]==='p',token:m[2]}:null;}
function secure(req){return !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(String(req.headers.host||''))||req.headers['x-forwarded-proto']==='https';}
function setRefresh(req,res,token,remember){if(!tokenPattern.test(token||''))throw fail(502,'Resposta de autenticação incompleta.');res.setHeader('Set-Cookie',NAME+'='+(remember?'p.':'s.')+token+'; Path=/api/auth; HttpOnly; SameSite=Strict'+(secure(req)?'; Secure':'')+(remember?'; Max-Age=2592000':''));}
function clearRefresh(req,res){res.setHeader('Set-Cookie',NAME+'=; Path=/api/auth; HttpOnly; SameSite=Strict'+(secure(req)?'; Secure':'')+'; Max-Age=0');}
function originGuard(req){const origin=req.headers.origin;if(req.headers['sec-fetch-site']==='cross-site')throw fail(403,'Origem inválida.');if(origin){let u;try{u=new URL(origin);}catch{throw fail(403,'Origem inválida.');}if(u.host!==String(req.headers.host||'')||u.protocol!==(secure(req)?'https:':'http:'))throw fail(403,'Origem inválida.');}}
module.exports={refreshCookie,setRefresh,clearRefresh,originGuard,tokenPattern};
