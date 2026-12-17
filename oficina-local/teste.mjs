import assert from 'node:assert/strict';
import {executar} from './api.mjs';
const foto=new Blob(['teste'],{type:'image/png'}),env={MODO:'real',TRIPO:'fake',TENCENT:'fake'};
const ok=data=>[200,{code:0,data}],upload=ok({file_token:'file_1'}),saldo=[403,{code:2010}],aceite=[200,{id:'123'}];
async function sim(lista,job=null,e=env){
 const chamadas=[];
 const r=await executar(foto,job,e,async(url,op)=>{
 chamadas.push(url);
 const [status,j]=lista.shift();
 if(url.endsWith('/submit'))assert.equal(JSON.parse(op.body).result_format,'glb');
 return Response.json(j,{status})
 });
 assert.equal(lista.length,0);
 return r
}
assert.equal((await sim([upload,ok({task_id:'a'})])).p,'Tripo');
const t=await sim([upload,saldo,aceite]);assert.equal(t.p,'Tencent');
assert.equal((await sim([saldo,aceite])).p,'Tencent');
assert.equal((await sim([aceite],null,{...env,TRIPO:''})).p,'Tencent');
assert.match((await sim([saldo],null,{...env,TENCENT:''})).erro,/desativada/);
for(const status of [401,403,429,500])assert.ok((await sim([upload,[status,{code:123}]])).erro);
assert.ok((await sim([upload,ok({})])).erro);
assert.ok((await sim([saldo],{p:'Tripo',id:'x'})).erro);
assert.ok((await sim([saldo,[403,{error:{code:'denied'}}]])).erro);
assert.equal((await sim([[200,{status:'completed',data:[{type:'glb',url:'https://example.com/a'}]}]],t)).url,'https://example.com/a');
assert.ok((await sim([ok({status:'success',output:{model_url:'https://example.com/b'}})],{p:'Tripo',id:'x'})).url);
assert.equal((await sim([],null,{})).p,'demo');
let count=0;await assert.rejects(executar(foto,null,env,async()=>{count++;throw Error('timeout')}));assert.equal(count,1);
console.log('16 cenários OK')
