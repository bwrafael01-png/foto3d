const tr='https://openapi.tripo3d.ai/v3/',tc='https://tokenhub-intl.tencentcloudmaas.com/v1/api/3d/';
const model='hy-3d-express';
export const valido=id=>typeof id==='string'&&/^[\w-]{1,128}$/.test(id);
const falha=erro=>({erro});
export async function executar(foto,job,env=process.env,http=fetch){
 const {TRIPO,TENCENT,MODO}=env;
 if(MODO!=='real'){
 if(job)return {estado:'Simulação concluída. Nenhum arquivo foi gerado.',fim:true};
 return {p:'demo',id:'demo',aviso:'SIMULAÇÃO · Tripo sem saldo. Tencent selecionada.'}
 }
 async function chamar(p,path,body){
 const a=p==='Tripo',key=a?TRIPO:TENCENT;
 if(!key)throw Error();
 const headers={Authorization:'Bearer '+key};
 if(body&&!(body instanceof FormData)){headers['Content-Type']='application/json';body=JSON.stringify(body)}
 const r=await http((a?tr:tc)+path,{method:body?'POST':'GET',body,headers,redirect:'error',signal:AbortSignal.timeout(60000)});
 const j=await r.json();
 if(!r.ok||a&&j.code!==0||j.error){
 const code=j.code??j.error?.code;
 const saldo=a&&r.status===403&&code===2010&&!j.data?.task_id&&!j.task_id;
 const motivo=saldo?'saldo insuficiente':r.status===401?'verifique a chave':r.status===429?'limite temporário, aguarde':'verifique permissões, cota e painel';
 return {saldo,erro:p+' · '+motivo+' (HTTP '+r.status+', código '+(String(code||'').match(/^[\w.-]{1,55}$/)?.[0]||'indisponível')+').'}
 }
 return {d:a?j.data:j}
 }
 if(job){
 const {p,id}=job;
 if(!valido(id)||!['Tripo','Tencent'].includes(p))return falha('Tarefa inválida.');
 const a=p==='Tripo',r=await (a?chamar(p,'tasks/'+id):chamar(p,'query',{model,id}));
 if(r.erro)return r;
 const s=r.d.status;
 if(['queued','running','in_progress'].includes(s))return {estado:s==='queued'?'Na fila':'Processando'};
 if(s!==(a?'success':'completed'))return falha(p+' · Tarefa falhou ou estado desconhecido. Consulte o painel.');
 const url=a?r.d.output?.model_url:r.d.data?.find(x=>x.type==='glb')?.url;
 if(!/^https:\/\//i.test(url))return falha('Sem link HTTPS de modelo. Verifique o painel.');
 return {estado:'Modelo pronto',url}
 }
 let aviso='Tripo desativado. ';
 if(TRIPO){
 const form=new FormData();form.append('file',foto,foto.type==='image/png'?'foto.png':'foto.jpg');
 let r=await chamar('Tripo','files',form);
 if(!r.erro){
 if(!r.d?.file_token)return falha('Tripo não confirmou o upload.');
 r=await chamar('Tripo','generation/image-to-model',{input:r.d.file_token,model:'v3.1-20260211',texture:false,pbr:false})
 }
 if(!r.saldo)return r.erro?r:valido(r.d?.task_id)?{p:'Tripo',id:r.d.task_id,aviso:'Tripo API.'}:falha('Tripo sem ID confirmado.');
 aviso='Saldo insuficiente na API Tripo. ';
 }
 if(!TENCENT)return falha(aviso+'Tencent desativada. Use a importação manual.');
 const r=await chamar('Tencent','submit',{model,result_format:'glb',image_base64:Buffer.from(await foto.arrayBuffer()).toString('base64')});
 return r.erro?falha(aviso+r.erro):valido(r.d?.id)?{p:'Tencent',id:r.d.id,aviso:aviso+'Usando Tencent HY 3D Express.'}:falha(aviso+'Tencent sem ID confirmado.')
}
