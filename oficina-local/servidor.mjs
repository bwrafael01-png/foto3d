import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {executar} from './api.mjs';
const host='127.0.0.1:8765';
let ocupado=false;
createServer(async(req,res)=>{
 const responder=(erro,status=400)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(typeof erro==='string'?{erro}:erro))};
 if(req.headers.host!==host)return responder('Host inválido',403);
 if(req.method==='GET'&&['/','/index.html','/chibi.html','/api.html'].includes(req.url)){
 res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','X-Frame-Options':'DENY','Cache-Control':'no-store'});
 return res.end(readFileSync(new URL(req.url==='/chibi.html'?'./chibi.html':req.url==='/api.html'?'./api.html':'../index.html',import.meta.url),'utf8').replace('modo local',process.env.MODO==='real'?'API REAL · pode cobrar':'simulação 3D · Chibi opcional usa GPU real'))
 }
 if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['x-foto']!=='1'||!['/nova','/consulta'].includes(req.url))return responder('Rota indisponível',404);
 if(ocupado)return responder('Servidor ocupado. Aguarde.',409);
 ocupado=true;
 try{
 const nova=req.url==='/nova',partes=[];let n=0;
 for await(const b of req){n+=b.length;if(n>(nova?6000000:2048))return responder('Limite de 6 MB.');partes.push(b)}
 const buf=Buffer.concat(partes),type=req.headers['content-type'];
 if(nova&&!(type==='image/png'&&buf.readUInt32BE()===0x89504e47||type==='image/jpeg'&&buf.readUInt16BE()===0xffd8))return responder('Selecione PNG ou JPEG.');
 responder(await executar(nova?new Blob([buf],{type}):null,nova?null:JSON.parse(buf)),200)
 }catch{responder('Resposta não confirmada. Não houve reenvio automático. Consulte o painel.',502)}
 finally{ocupado=false}
}).listen(8765,'127.0.0.1',()=>console.log('http://'+host,process.env.MODO==='real'?'REAL · possível cobrança':'SIMULAÇÃO 3D'))
