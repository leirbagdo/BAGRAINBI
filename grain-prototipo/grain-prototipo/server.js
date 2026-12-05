'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const root = path.join(__dirname, 'public');
const defaults = { name:'fragmentos.', username:'fragmentos', bio:'colecionando pequenos instantes.\nentre imagens, ruídos e memórias.', background:'#eae8df', foreground:'#292c26', accent:'#59664c', columns:3, font:'editorial', spotify:'' };
const seed = [ ['01','Luz de passagem','architecture'], ['02','O silêncio do mar','sea'], ['03','Fim de tarde','sunset'], ['04','Distância','moon'], ['05','O que permanece','forest'], ['06','Lugar nenhum','window'] ].map(([id,caption,file])=>({id,caption,src:`/assets/${file}.jpg`,demo:true}));
function createServer(dataDir = process.env.GRAIN_DATA_DIR || path.join(__dirname,'data')) {
  fs.mkdirSync(dataDir,{recursive:true});
  const stateFile=path.join(dataDir,'state.json');
  function save(s){const tmp=stateFile+'.tmp';fs.writeFileSync(tmp,JSON.stringify(s,null,2),{mode:0o600});fs.renameSync(tmp,stateFile);}
  if(!fs.existsSync(stateFile))save({profile:{...defaults},posts:seed});
  const state=()=>JSON.parse(fs.readFileSync(stateFile,'utf8'));
  const fail=(status,message)=>Object.assign(new Error(message),{status});
  function spotify(value){if(value==='')return ''; if(typeof value!=='string')throw fail(400,'Link inválido.');let u;try{u=new URL(value.trim());}catch{throw fail(400,'Cole um link completo do Spotify.');} const m=u.pathname.match(/^\/(?:intl-[a-zA-Z-]+\/)?(track|album|playlist)\/([A-Za-z0-9]{22})\/?$/);if(u.origin!=='https://open.spotify.com'||u.username||u.password||!m)throw fail(400,'Use um link de música, álbum ou playlist de open.spotify.com.');return `https://open.spotify.com/${m[1]}/${m[2]}`;}
  function profile(p){if(!p||typeof p!=='object'||Array.isArray(p))throw fail(400,'Perfil inválido.');const out={};for(const [key,max] of Object.entries({name:40,username:24,bio:180})){if(typeof p[key]!=='string'||p[key].length>max)throw fail(400,`Campo ${key} inválido.`);out[key]=p[key].trim();}if(!out.name||!/^[-a-zA-Z0-9_.]{2,24}$/.test(out.username))throw fail(400,'Nome e usuário válidos são obrigatórios.');for(const key of ['background','foreground','accent']){if(typeof p[key]!=='string'||!/^#[0-9a-f]{6}$/i.test(p[key]))throw fail(400,'Cor inválida.');out[key]=p[key];}if(![2,3,4].includes(p.columns)||!['editorial','modern','mono'].includes(p.font))throw fail(400,'Aparência inválida.');return {...out,columns:p.columns,font:p.font,spotify:spotify(p.spotify)};}
  async function body(req){if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw fail(415,'Envie JSON.');let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>3_000_000)throw fail(413,'Arquivo muito grande.');chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw fail(400,'JSON inválido.');}}
  function photo(src){if(typeof src!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(src))throw fail(400,'Envie uma imagem JPEG válida.');const b=Buffer.from(src.split(',')[1],'base64');if(b.length>2_000_000||b.length<4||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)throw fail(400,'JPEG inválido ou maior que 2 MB.');return src;}
  return http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://open.spotify.com; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    const json=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
    try{
      if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host||''))throw fail(403,'Servidor de demonstração local.');
      const url=new URL(req.url,'http://localhost');const p=url.pathname;
      if(!['GET','HEAD'].includes(req.method)&&req.headers.origin&&req.headers.origin!==`http://${req.headers.host}`)throw fail(403,'Origem não permitida.');
      if(p==='/api/state'&&req.method==='GET')return json(200,state());
      if(p==='/api/profile'&&req.method==='PUT'){const v=profile(await body(req));const s=state();s.profile=v;save(s);return json(200,v);}
      if(p==='/api/posts'&&req.method==='POST'){const v=await body(req);if(!v||typeof v.caption!=='string'||v.caption.length>240)throw fail(400,'Legenda inválida.');const src=photo(v.src);const s=state();if(s.posts.length>=24)throw fail(409,'Limite de 24 imagens nesta demonstração.');const post={id:randomUUID(),caption:v.caption.trim(),src,demo:false};s.posts.unshift(post);save(s);return json(201,post);}
      if(/^\/api\/posts\/[a-zA-Z0-9-]+$/.test(p)&&req.method==='DELETE'){const id=p.split('/').pop();const s=state();const n=s.posts.length;s.posts=s.posts.filter(x=>x.id!==id);if(s.posts.length===n)throw fail(404,'Foto não encontrada.');save(s);return json(200,{ok:true});}
      if(p.startsWith('/api/'))throw fail(404,'Rota não encontrada.');
      if(req.method!=='GET'&&req.method!=='HEAD')throw fail(405,'Método não permitido.');
      const rel=p==='/'?'index.html':p.slice(1);if(!/^(index\.html|style\.css|app\.js|assets\/[a-z0-9-]+\.jpg)$/.test(rel))throw fail(404,'Página não encontrada.');const f=path.join(root,rel);if(!fs.existsSync(f))throw fail(404,'Arquivo não encontrado.');const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg'}[path.extname(f)];res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-cache'});if(req.method==='HEAD')return res.end();fs.createReadStream(f).pipe(res);
    }catch(e){if(!e.status)console.error(e);if(!res.headersSent&&!res.destroyed)json(e.status||500,{error:e.status?e.message:'Erro interno.'});}
  });
}
if(require.main===module){const port=Number(process.env.PORT||3000);createServer().listen(port,'127.0.0.1',()=>console.log(`GRAIN disponível em http://localhost:${port}`));}
module.exports={createServer,defaults};
