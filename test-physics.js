'use strict';
const assert=require('node:assert/strict');
const Core=require('./public/rally-core.js');
const {predictShot,createGame,clamp}=Core;
function distribution(){
 console.log('SHOT OUTCOME DISTRIBUTION (1,500 samples per case)');
 const cases=[{name:'clean soft',power:.25,err:.03,aim:0,minIn:.95},{name:'clean medium',power:.55,err:.08,aim:0,minIn:.95},{name:'sloppy medium',power:.55,err:.95,aim:0,minIn:.10},{name:'maximum power',power:1,err:.22,aim:0,minIn:.48},{name:'wide left',power:.5,err:0,aim:-1.2,minIn:0},{name:'wide right',power:.5,err:0,aim:1.2,minIn:0}];
 let fails=0;
 for(const c of cases){const counts={in:0,net:0,long:0,wide:0,short:0};for(let i=0;i<1500;i++){const s=predictShot({...c,side:'player'});counts[s.outcome]++;}const rate=counts.in/1500;console.log(`${c.name.padEnd(16)} in ${(rate*100).toFixed(1)}% | net ${(counts.net/15).toFixed(1)}% | long ${(counts.long/15).toFixed(1)}% | wide ${(counts.wide/15).toFixed(1)}%`);if(rate<c.minIn)fails++;if(c.name==='wide left'&&counts.wide<1450)fails++;if(c.name==='wide right'&&counts.wide<1450)fails++;}
 // Exercise the full power/error/aim grid so the test covers the same shared shot model used in the browser.
 for(const power of [0,.3,.6,1])for(const err of [0,.35,.7,1])for(const aim of [-1.2,0,1.2]){for(let i=0;i<80;i++){const shot=predictShot({power,err,aim,side:'player'});assert.ok(Number.isFinite(shot.velocity.x)&&Number.isFinite(shot.velocity.y)&&Number.isFinite(shot.velocity.z));if(Math.abs(aim)>1&&Math.abs(shot.landing.x)>2.7)assert.equal(shot.outcome,'wide')}}
 // Hard shots must be substantially faster than soft shots.
 const slow=predictShot({power:0,err:0}),fast=predictShot({power:1,err:0});assert.ok(fast.speed>=slow.speed*1.7);assert.equal(fails,0);
}
function fullMatch(level,seed){let seedN=seed>>>0;const rng=()=>{seedN=(1664525*seedN+1013904223)>>>0;return seedN/4294967296};const g=createGame({level,rng});g.start();let time=0,playerCooldown=0,steps=0;
 while(g.state.phase!=='over'&&time<240&&steps<40000){const s=g.state;g.setController(Math.sin(time*.73)*.48);if(s.phase==='playing'&&s.canHit==='player'&&s.ball.z>=3.35&&s.ball.z<=4.55&&playerCooldown<=0){g.swing({power:.30+rng()*.18,direction:(rng()-.5)*.16,lift:(rng()-.5)*.15,age:.1});playerCooldown=.24}const ev=g.step(1/60);if(playerCooldown>0)playerCooldown-=1/60;time+=1/60;steps++;for(const n of [s.ball.x,s.ball.y,s.ball.z,s.velocity.x,s.velocity.y,s.velocity.z,s.scores.player,s.scores.bot])assert.ok(Number.isFinite(n),`NaN in ${level} match`);}
 assert.equal(g.state.phase,'over',`${level} match ${seed} did not finish in ${time.toFixed(1)}s`);assert.ok(Math.max(g.state.scores.player,g.state.scores.bot)>=11);assert.ok(Math.abs(g.state.scores.player-g.state.scores.bot)>=2);return {score:`${g.state.scores.player}-${g.state.scores.bot}`,time};}
function serveReaction(){for(const level of ['easy','medium','hard']){const g=createGame({level});g.start();assert.equal(g.state.botSwingAt,Core.levels[level].reaction,`${level} bot must wait after the player's serve`);g.state.server='bot';g.serve();assert.equal(g.state.botSwingAt,0,`${level} bot should not delay when it is serving`)}console.log('SERVE REACTION: bot waits the configured delay when receiving serve.')}
function matches(){for(const level of ['easy','medium','hard']){let longest=0;for(let i=0;i<60;i++){const r=fullMatch(level,1000+i);longest=Math.max(longest,r.time)}console.log(`${level.toUpperCase()}: 60/60 simulated matches finished; longest ${longest.toFixed(1)}s; no NaNs`);}}
distribution();serveReaction();matches();console.log('\nPASS: shot distributions, serve timing, speed scaling, and 180 complete match simulations.');
