const {test}=require('node:test');
const assert=require('node:assert/strict');
function invoke(handler,method){const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.body=v;return this;}};handler({method},res);return res;}
test('health describes read-only demo',()=>{const r=invoke(require('../api/health'),'GET');assert.equal(r.code,200);assert.equal(r.body.persistence,false);});
test('state supplies six demo photos',()=>{const r=invoke(require('../api/state'),'GET');assert.equal(r.code,200);assert.equal(r.body.readOnly,true);assert.equal(r.body.posts.length,6);});
test('state rejects writes',()=>assert.equal(invoke(require('../api/state'),'POST').code,405));
test('mutation routes fail closed',()=>{for(const p of ['../api/profile','../api/posts/index','../api/posts/[id]'])assert.equal(invoke(require(p),'POST').code,503);});
