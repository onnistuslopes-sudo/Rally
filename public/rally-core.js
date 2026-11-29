/* RALLY game rules and deterministic-friendly physics. UMD: browser + Node. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.RallyCore=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const C={TABLE_X:2.7,TABLE_Z:4.6,TOP:1.39,BALL_R:.14,NET_TOP:1.83,GRAVITY:9.81,PLAYER_HIT_Z:3.95,BOT_HIT_Z:-3.95};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const rand=(a,b,rng)=>a+(b-a)*(rng||Math.random)();
const levels={easy:{reaction:.30,maxSpeed:2.6,reach:1.05,power:[.28,.52],error:.24,miss:.24},medium:{reaction:.18,maxSpeed:4.4,reach:.90,power:[.42,.72],error:.12,miss:.12},hard:{reaction:.08,maxSpeed:7,reach:.85,power:[.55,.88],error:.065,miss:.055}};
function predictShot(input={}){
 const power=clamp(Number(input.power)||0,0,1),err=clamp(Number(input.err)||0,0,1),aim=clamp(Number(input.aim)||0,-1.5,1.5),lift=clamp(Number(input.lift)||0,-1,1),side=input.side==='bot'?'bot':'player',rng=input.rng||Math.random;
 const dir=side==='player'?-1:1,hitZ=Number.isFinite(input.z)?input.z:(side==='player'?C.PLAYER_HIT_Z:C.BOT_HIT_Z),hitY=Math.max(C.TOP+C.BALL_R,Number.isFinite(input.y)?input.y:1.58),hitX=Number.isFinite(input.x)?input.x:0;
 const speed=4.8+power*8.4,depth=2.35+power*2.05+lift*.18,landingX=aim*2.95+rand(-err*1.55,err*1.55,rng),landingDepth=depth+rand(-err*1.55,err*1.55,rng);
 const distance=Math.max(1,Math.abs(dir*landingDepth-hitZ)),flight=distance/speed;
 // Solve only for the selected depth; do not force net clearance or legal bounds.
 const vy=(C.TOP+C.BALL_R-hitY+.5*C.GRAVITY*flight*flight)/flight + rand(-err*1.35,err*1.35,rng) + lift*.28;
 const vx=(landingX-hitX)/flight+rand(-err*1.8,err*1.8,rng);
 const vz=dir*speed;
 const netT=Math.abs(hitZ)/speed,netHeight=hitY+vy*netT-.5*C.GRAVITY*netT*netT;const root=Math.sqrt(Math.max(0,vy*vy+2*C.GRAVITY*(hitY-(C.TOP+C.BALL_R)))),actualFlight=(vy+root)/C.GRAVITY,actualLandingX=hitX+vx*actualFlight,actualLandingDepth=Math.abs(hitZ+vz*actualFlight);
 let outcome='in';if(Math.abs(actualLandingX)>C.TABLE_X)outcome='wide';else if(netHeight<C.NET_TOP+C.BALL_R)outcome='net';else if(actualLandingDepth>C.TABLE_Z)outcome='long';else if(actualLandingDepth<.15)outcome='short';
 return {power,err,aim,lift,speed,flight:actualFlight,landing:{x:actualLandingX,depth:actualLandingDepth},velocity:{x:vx,y:vy,z:vz},netHeight,outcome};
}
function computeShot(input={}){return predictShot(input)}
function createGame(options={}){
 const rng=options.rng||Math.random,level=levels[options.level] ? options.level:'medium';
 const state={scores:{player:0,bot:0},server:'player',pointsSinceServe:0,rally:0,level,phase:'ready',winner:null,ball:{x:0,y:2.7,z:2.0},velocity:{x:0,y:-2.5,z:-3.6},lastHitter:'player',expectedBounce:'player',serveReceiver:'bot',bounced:false,canHit:null,deadTime:0,toast:'',toastTime:0,playerX:0,botX:0,playerSwing:null,botSwingAt:0,botAim:0,lastShotPower:0,events:[],elapsed:0};
 const emit=(type,data={})=>state.events.push({type,...data});
 function serve(){const dir=state.server==='player'?-1:1;state.phase='playing';state.rally=0;state.ball={x:rand(-.12,.12,rng),y:2.65,z:state.server==='player'?2:-2};state.velocity={x:rand(-.12,.12,rng),y:-2.6,z:dir*3.55};state.lastHitter=state.server;state.expectedBounce=state.server;state.serveReceiver=state.server==='player'?'bot':'player';state.bounced=false;state.canHit=null;state.playerSwing=null;state.botSwingAt=state.server==='player'?state.elapsed+levels[state.level].reaction:0;state.toast='';emit('serve',{server:state.server})}
 function start(){if(state.phase==='ready'||state.phase==='over'){state.scores.player=0;state.scores.bot=0;state.server='player';state.pointsSinceServe=0;state.winner=null;state.phase='playing';serve()}}
 function reset(){state.scores.player=0;state.scores.bot=0;state.server='player';state.pointsSinceServe=0;state.winner=null;state.phase='ready';state.rally=0;state.events.length=0;state.toast='';state.deadTime=0}
 function award(offender,reason){if(state.phase!=='playing')return;const winner=offender==='player'?'bot':'player';state.scores[winner]++;state.pointsSinceServe++;state.toast=reason;state.toastTime=1.2;state.phase='dead';state.deadTime=1.15;state.canHit=null;if(reason==='NET!'){state.velocity.z*=-.12;state.velocity.x*=.3}emit('point',{winner,offender,reason,scores:{...state.scores}});if(Math.max(state.scores.player,state.scores.bot)>=11&&Math.abs(state.scores.player-state.scores.bot)>=2){state.phase='over';state.winner=winner;emit('match-over',{winner,scores:{...state.scores}});return}if(state.pointsSinceServe>=2||(state.scores.player>=10&&state.scores.bot>=10)){state.server=state.server==='player'?'bot':'player';state.pointsSinceServe=0}}
 function hit(side,swing={}){if(state.phase!=='playing'||state.canHit!==side)return false;const x=side==='player'?state.playerX:state.botX,dx=state.ball.x-x,dy=state.ball.y-1.58,age=Number.isFinite(swing.age)?swing.age:0;
  const timing=clamp((age-.12)/.35,0,1),offset=Math.sqrt((dx/.78)**2+(dy/.82)**2),err=clamp(timing*.58+Math.max(0,offset-.18)*.48,0,1);
  const raw=clamp(Number(swing.power)||0,0,1),power=side==='player'?.12+.88*raw:clamp(Number(swing.power)||.5,0,1),aim=side==='player'?clamp((Number(swing.direction)||0)*1.0+(dx/.78)*.20,-1.25,1.25):clamp(Number(swing.direction)||0,-1.2,1.2),lift=clamp(Number(swing.lift)||0,-1,1);
  const shot=computeShot({side,power,err,aim,lift,x:state.ball.x,y:state.ball.y,z:state.ball.z,rng});state.velocity={...shot.velocity};state.lastHitter=side;state.expectedBounce=side==='player'?'bot':'player';state.canHit=null;state.bounced=false;state.rally++;state.lastShotPower=power;state.playerSwing=null;state.botSwingAt=side==='player'?state.elapsed+levels[state.level].reaction:0;emit('hit',{side,power,err,shot});return true;
 }
 function setController(x){state.playerX=clamp(Number(x)||0,-1,1)*2.35}
 function swing(s){if(state.phase!=='playing')return;state.playerSwing={power:clamp(Number(s.power)||0,0,1),direction:clamp(Number(s.direction)||0,-1,1),lift:clamp(Number(s.lift)||0,-1,1),age:clamp(Number(s.age)||0,0,.55)};emit('phone-swing',{power:state.playerSwing.power})}
 function botThink(dt){if(state.lastHitter!=='player'||state.velocity.z>=0||state.phase!=='playing')return;const cfg=levels[state.level];const timeToPlane=Math.max(0,(state.ball.z+3.7)/Math.max(.1,Math.abs(state.velocity.z)));const target=clamp(state.ball.x+state.velocity.x*timeToPlane,-2.3,2.3);const delta=target-state.botX;state.botX+=clamp(delta,-cfg.maxSpeed*dt,cfg.maxSpeed*dt);if(state.canHit==='bot'&&state.ball.z<=-3.4&&state.ball.z>=-4.55&&state.elapsed>=state.botSwingAt){const stretch=Math.max(0,Math.abs(target-state.botX)-.35);state.botSwingAt=0;if(Math.abs(state.ball.x-state.botX)>cfg.reach||rng()<cfg.miss){award('bot','MISSED!');return}const p=rand(cfg.power[0],cfg.power[1],rng),aim=state.level==='hard'?clamp(-Math.sign(state.playerX||1)*rand(.25,.72,rng),-.9,.9):rand(-cfg.error,cfg.error,rng);hit('bot',{power:p,direction:aim,lift:rand(-.1,.2,rng),age:rand(0,.25,rng)+stretch*.12})}}
 function physicsStep(dt){if(state.phase==='dead'){state.deadTime-=dt;state.ball.x+=state.velocity.x*dt;state.ball.y+=state.velocity.y*dt;state.ball.z+=state.velocity.z*dt;state.velocity.y-=C.GRAVITY*dt;if(state.velocity.y<0&&state.ball.y<=C.TOP+C.BALL_R&&state.ball.y>C.TOP-.3&&Math.abs(state.ball.x)<=C.TABLE_X&&Math.abs(state.ball.z)<=C.TABLE_Z){state.ball.y=C.TOP+C.BALL_R;state.velocity.y=Math.abs(state.velocity.y)*.55;state.velocity.x*=.85;state.velocity.z*=.85}if(state.ball.y<C.BALL_R){state.ball.y=C.BALL_R;state.velocity.y=Math.abs(state.velocity.y)*.32;state.velocity.x*=.8;state.velocity.z*=.8}if(state.deadTime<=0&&state.phase==='dead')serve();return}
  if(state.phase!=='playing')return;state.elapsed+=dt;if(state.playerSwing)state.playerSwing.age+=dt;botThink(dt);
  const b=state.ball,v=state.velocity,old={...b};b.x+=v.x*dt;b.y+=v.y*dt;b.z+=v.z*dt;v.y-=C.GRAVITY*dt;
  // Net collision is checked by crossing the centre plane.
  if(old.z!==0&&old.z*b.z<=0&&b.y<C.NET_TOP+C.BALL_R){award(state.lastHitter,'NET!');return}
  // Table top crossing. Each side must receive one bounce before a return.
  if(old.y>C.TOP+C.BALL_R&&b.y<=C.TOP+C.BALL_R&&v.y<0&&Math.abs(b.z)<=C.TABLE_Z+.08){
   const half=b.z>0?'player':'bot';if(Math.abs(b.x)>C.TABLE_X){award(state.bounced?half:state.lastHitter,state.bounced?'OUT!':'OUT!');return}
   if(!state.bounced){if(half!==state.expectedBounce){award(state.lastHitter,'OUT!');return}state.bounced=true;b.y=C.TOP+C.BALL_R;v.y=Math.abs(v.y)*.78;v.x*=.985;state.canHit=half;emit('bounce',{side:half});if(state.lastHitter===state.server&&state.rally===0&&half===state.server){state.expectedBounce=state.serveReceiver;state.canHit=null;state.bounced=false;emit('serve-bounce',{side:half})}}
   else {award(half,'TWO BOUNCES!');return}
  }
  // Receiver strike window: only after the required bounce, and before leaving end line.
  if(state.canHit==='player'&&b.z>=3.4&&b.z<=4.55&&v.z>0){if(state.playerSwing&&state.playerSwing.age<=.55&&Math.abs(b.x-state.playerX)<=1.05){hit('player',state.playerSwing);return}}
  if(state.canHit==='bot'&&b.z<=-3.4&&b.z>=-4.55&&v.z<0){botThink(0);return}
  // The ball passed an end line. Before a legal bounce = hitter long; after = receiver miss.
  if(b.z>(state.bounced?4.55:C.TABLE_Z+.05)){award(state.bounced?'player':state.lastHitter,state.bounced?'MISSED!':'LONG!');return}
  if(b.z<-(state.bounced?4.55:C.TABLE_Z+.05)){award(state.bounced?'bot':state.lastHitter,state.bounced?'MISSED!':'LONG!');return}
  // Side exit: after bounce the receiver loses; before bounce hitter loses.
  if(Math.abs(b.x)>C.TABLE_X+.35){award(state.bounced?(state.canHit|| (state.lastHitter==='player'?'bot':'player')):state.lastHitter,state.bounced?'OUT!':'OUT!');return}
  if(b.y<-.4){award(state.bounced?(state.canHit|| (state.lastHitter==='player'?'bot':'player')):state.lastHitter,state.bounced?'MISSED!':'LONG!')}
 }
 function step(dt){let left=clamp(dt,0,.1);const h=.008;while(left>1e-8){const d=Math.min(h,left);physicsStep(d);left-=d}if(state.toastTime>0){state.toastTime-=dt;if(state.toastTime<=0&&state.phase!=='dead')state.toast=''}const events=state.events.splice(0);return events}
 function setLevel(v){if(levels[v])state.level=v}
 return {state,start,reset,serve,step,setController,swing,setLevel,award,hit,levels,constants:C};
}
return {createGame,computeShot,predictShot,clamp,levels,constants:C};
});
