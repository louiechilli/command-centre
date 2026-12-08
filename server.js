import 'dotenv/config';
import express from 'express';
import {timingSafeEqual,randomUUID} from 'node:crypto';
import fs from 'node:fs';
const app=express();app.use((_,res,next)=>{res.set('Permissions-Policy','autoplay=*');next()});app.use(express.json({limit:'32kb'}));
const file=process.env.STATE_FILE||'./data/state.json';fs.mkdirSync(new URL('.', 'file://'+(file.startsWith('/')?file:process.cwd()+'/'+file)).pathname,{recursive:true});
let state={sales:[],alerts:[]};if(fs.existsSync(file))state=JSON.parse(fs.readFileSync(file,'utf8'));
const clients=new Set();const snapshot=()=>state;function send(event,data){for(const c of clients)c.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)}
function save(next){fs.writeFileSync(file+'.tmp',JSON.stringify(next));fs.renameSync(file+'.tmp',file);state=next;}
app.get('/api/config',(_,res)=>res.json({embed:process.env.BBC_EMBED_URL||''}));
app.get('/api/events',(req,res)=>{res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});res.flushHeaders();res.write(`event: snapshot\ndata: ${JSON.stringify(snapshot())}\n\n`);clients.add(res);const t=setInterval(()=>res.write(': heartbeat\n\n'),15000);req.on('close',()=>{clearInterval(t);clients.delete(res)});});
app.post('/api/webhook',(req,res)=>{const secret=process.env.WEBHOOK_SECRET;if(!secret||secret==='replace-with-a-long-random-secret')return res.sendStatus(503);const a=Buffer.from(req.get('x-webhook-secret')||''),b=Buffer.from(secret);if(a.length!==b.length||!timingSafeEqual(a,b))return res.sendStatus(401);
const {type='alert',title,message='',source='Webhook',severity='info',amount,id}=req.body||{};if(typeof source!=='string'||(id!==undefined&&(typeof id!=='string'||!id||id.length>200)))return res.sendStatus(400);const key=id||randomUUID();if([...state.sales,...state.alerts].some(x=>x.id===key))return res.json({duplicate:true,id:key});const base={id:key,source:source.slice(0,80),time:new Date().toISOString()};let item,next;
if(type==='sale'){if(typeof amount!=='number'||!Number.isSafeInteger(Math.round(amount*100))||amount<=0||Math.abs(amount*100-Math.round(amount*100))>0.00001)return res.status(400).json({error:'amount must be positive GBP with up to two decimal places'});item={...base,pence:Math.round(amount*100)};next={...state,sales:[...state.sales,item]};}else{if(typeof title!=='string'||!title.trim()||typeof message!=='string'||!['info','success','warning','critical'].includes(severity))return res.sendStatus(400);item={...base,title:title.slice(0,200),message:message.slice(0,1000),severity};next={...state,alerts:[item,...state.alerts].slice(0,200)};}
try{save(next)}catch(e){return res.status(500).json({error:'Unable to persist event'})}send(type==='sale'?'sale':'alert',item);res.status(202).json(item);});
app.use('/sounds',express.static('dist/sounds',{maxAge:0,setHeaders(res){res.set('Cache-Control','no-cache')}}));app.use(express.static('dist'));app.listen(process.env.PORT||8080,'0.0.0.0');
