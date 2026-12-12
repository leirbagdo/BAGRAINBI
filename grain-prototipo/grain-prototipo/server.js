'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {defaults}=require('./lib/defaults');
const routes=[
 [/^\/api\/profiles\/([-a-z0-9_.]+)$/,require('./api/profiles/[username]'),'username'], [/^\/api\/search\/users$/,require('./api/search/users')], [/^\/api\/access$/,require('./api/access')], [/^\/api\/profile\/([a-z]+)$/,require('./api/profile/[field]'),'field'],
 [/^\/api\/health$/,require('./api/health')], [/^\/api\/state$/,require('./api/state')], [/^\/api\/profile$/,require('./api/profile')], [/^\/api\/auth\/([a-z]+)$/,require('./api/auth/[action]'),'action'], [/^\/api\/posts$/,require('./api/posts/index')], [/^\/api\/posts\/reorder$/,require('./api/posts/reorder')], [/^\/api\/posts\/([a-zA-Z0-9-]+)$/,require('./api/posts/[id]'),'id']
];
const security=JSON.parse(fs.readFileSync(path.join(__dirname,'vercel.json'),'utf8')).headers[0].headers;
function createServer(){return http.createServer(async(req,res)=>{
 const headers=req.url?.split('?')[0]==='/player.html'?JSON.parse(fs.readFileSync(path.join(__dirname,'vercel.json'),'utf8')).headers[1].headers:security;for(const {key,value} of headers)res.setHeader(key,value);
 res.status=n=>{res.statusCode=n;return res;};res.json=v=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(v));return res;};
 try{
  if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host||''))return res.status(403).json({error:'Acesso local apenas.'});
  const p=new URL(req.url,'http://localhost').pathname;
  if(p.startsWith('/api/')){const route=routes.find(([re])=>re.test(p));if(!route)return res.status(404).json({error:'Rota inexistente.'});const [re,handler,param]=route;req.query={...Object.fromEntries(new URL(req.url,'http://localhost').searchParams),...(param?{[param]:p.match(re)[1]}:{})};
   if(!['GET','HEAD'].includes(req.method)){let size=0,parts=[];for await(const b of req){size+=b.length;if(size>3000000)return res.status(413).json({error:'Requisição grande demais.'});parts.push(b);}req.body=Buffer.concat(parts).toString('utf8');}
   return await handler(req,res);
  }
  if(!['GET','HEAD'].includes(req.method))return res.status(405).json({error:'Método não permitido.'});
  const rel=p==='/'||p==='/auth/callback'||p==='/auth/callback/'||p==='/buscar'||p==='/estudio'||p==='/feed'||/^\/portfolio\/[a-z-]+$/.test(p)||/^\/u\/[-a-z0-9_.]+$/.test(p)?'index.html':p.slice(1);
  if(!/^(index\.html|style\.css|app\.js|player\.(html|css|js)|assets\/[a-z0-9-]+\.jpg)$/.test(rel))return res.status(404).json({error:'Página não encontrada.'});
  const f=path.join(__dirname,'public',rel);if(!fs.existsSync(f))return res.status(404).json({error:'Arquivo inexistente.'});
  res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg'}[path.extname(f)]);
  if(req.method==='HEAD')return res.end();fs.createReadStream(f).pipe(res);
 }catch{if(!res.headersSent)res.status(500).json({error:'Erro interno.'});else res.end();}
});}
if(require.main===module)createServer().listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('BAGRAINBI: http://localhost:'+(process.env.PORT||3000)));
module.exports={createServer,defaults};
