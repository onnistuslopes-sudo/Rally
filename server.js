'use strict';
const express=require('express');
const http=require('http');
const {Server}=require('socket.io');
const crypto=require('crypto');
const os=require('os');
const path=require('path');
const app=express();
const server=http.createServer(app);
const io=new Server(server,{pingInterval:10000,pingTimeout:8000,maxHttpBufferSize:100000});
const PORT=Number(process.env.PORT)||3000;
const rooms=new Map();
app.disable('x-powered-by');
app.use((_req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');next()});
app.use(express.static(path.join(__dirname,'public'),{extensions:['html']}));
app.get('/health',(_req,res)=>res.json({ok:true,service:'RALLY'}));
app.get('/api/info',(_req,res)=>{let ip='127.0.0.1';for(const list of Object.values(os.networkInterfaces()))for(const item of list||[])if(item.family==='IPv4'&&!item.internal)ip=item.address;res.json({ip,port:PORT})});
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(){let c;do{c=Array.from(crypto.randomBytes(5),b=>alphabet[b%alphabet.length]).join('')}while(rooms.has(c));return c}
function closeRoom(code){const r=rooms.get(code);if(!r)return;if(r.phone)io.to(r.phone).emit('room-closed');rooms.delete(code);if(r.timer)clearTimeout(r.timer)}
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):null;
io.on('connection',socket=>{
 socket.data.lastPacket=0;
 socket.on('create-room',payload=>{
  const requested=payload&&typeof payload==='object'?String(payload.code||'').toUpperCase():'';
  const token=payload&&typeof payload.token==='string'?payload.token:'';
  let room=requested?rooms.get(requested):null;
  if(room&&token&&room.token===token){if(room.timer)clearTimeout(room.timer);room.timer=null;room.tv=socket.id;room.offline=false;socket.join(room.code);socket.data={room:room.code,role:'tv',lastPacket:0};socket.emit('room-created',{code:room.code,token:room.token,resumed:true});socket.emit('controller-status',{connected:!!room.phone});if(room.phone)io.to(room.phone).emit('tv-online');return}
  const code=makeCode(),newToken=crypto.randomBytes(24).toString('hex');room={code,token:newToken,tv:socket.id,phone:null,offline:false,timer:null};rooms.set(code,room);socket.join(code);socket.data={room:code,role:'tv',lastPacket:0};socket.emit('room-created',{code,token:newToken,resumed:false});
 });
 socket.on('join-room',raw=>{const code=String(raw||'').trim().toUpperCase(),room=rooms.get(code);if(!room)return socket.emit('join-error','Room not found. Check the code on the TV.');if(room.phone&&room.phone!==socket.id){io.to(room.phone).emit('replaced');const old=io.sockets.sockets.get(room.phone);if(old){old.leave(code);old.data.room=null;old.data.role=null}}room.phone=socket.id;socket.join(code);socket.data={room:code,role:'phone',lastPacket:0};socket.emit('joined-room',{code,tvOnline:!room.offline});if(room.tv)io.to(room.tv).emit('controller-status',{connected:true});});
 socket.on('controller',data=>{const room=rooms.get(socket.data.room);if(!room||socket.data.role!=='phone'||room.phone!==socket.id||!room.tv||room.offline)return;const now=Date.now();if(!data||typeof data!=='object')return;if(!data.swing&&now-socket.data.lastPacket<20)return;if(data.swing&&now-(socket.data.lastSwing||0)<100)return;socket.data.lastPacket=now;if(data.swing)socket.data.lastSwing=now;const x=number(data.x,-1,1);if(x===null)return;const packet={x};if(data.swing&&typeof data.swing==='object'){const power=number(data.swing.power,0,1),direction=number(data.swing.direction,-1,1),lift=number(data.swing.lift,-1,1),age=number(data.swing.age,0,.55);if(power!==null&&direction!==null&&lift!==null)packet.swing={power,direction,lift,age:age===null?0:age}}io.to(room.tv).emit('controller',packet)});
 socket.on('feedback',data=>{const room=rooms.get(socket.data.room);if(!room||socket.data.role!=='tv'||room.tv!==socket.id||!room.phone)return;const message=String(data&&data.message||'').slice(0,32);const power=number(data&&data.power,0,1);io.to(room.phone).emit('feedback',{message,power})});
 socket.on('disconnect',()=>{const room=rooms.get(socket.data.room);if(!room)return;if(socket.data.role==='tv'&&room.tv===socket.id){room.tv=null;room.offline=true;if(room.phone)io.to(room.phone).emit('tv-offline');room.timer=setTimeout(()=>closeRoom(room.code),45000)}else if(socket.data.role==='phone'&&room.phone===socket.id){room.phone=null;if(room.tv)io.to(room.tv).emit('controller-status',{connected:false})}});
});
server.listen(PORT,'0.0.0.0',()=>console.log(`RALLY server listening on 0.0.0.0:${PORT}`));
