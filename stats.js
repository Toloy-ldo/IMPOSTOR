// Aggregate game counters. Nothing is sent for browsing or configuring a game.
;(()=>{
'use strict'
const api='https://party-games-insights-mn.meanderingdulse32.chatgpt.site'
const key='pg-rounds-2',ttl=1800000,hour=3600000
const game=document.getElementById('app')?'i':document.getElementById('root')?'n':''
const check=location.hash==='#pg-check'
let temp=null,memory=false,busy=false,retry=0,timer=null,active=false,round=null
function load(){
 if(memory)return temp
 try{return JSON.parse(sessionStorage.getItem(key))}catch{memory=true;return temp}
}
function save(state){
 temp=state
 if(!memory)try{sessionStorage.setItem(key,JSON.stringify(state))}catch{memory=true}
}
function request(path,data){
 return fetch(api+path,{method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',mode:'cors',redirect:'error',keepalive:true,signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(12000):undefined}).then(res=>{if(!res.ok)throw Error();return res.text()})
}
async function ticket(){
 const t=await request('/ticket')
 if(!/^\d{10}\.[\da-f-]{36}\.[a-f\d]{64}$/.test(t))throw Error()
 return t
}
async function flush(){
 if(busy)return
 busy=true
 clearTimeout(timer)
 try{
 while(true){
 const s=load(),e=s?.q?.[0]
 if(!e)break
 if(Date.now()-e.at>=23*hour){s.q.shift();save(s);continue}
 if(!e.t){
 const t=await ticket(),now=load()
 if(!now?.q?.length||now.q[0].index!==e.index)break
 now.q[0].t=now.q[0].t||t
 save(now);continue
 }
 // A misconfigured phone clock must not block later counts.
 const serverHour=Math.floor(Number(e.t.split('.')[0])/3600)
 const bucket=e.h>serverHour+1||e.h<serverHour-24?serverHour:e.h
 if(await request('/count',[e.t,bucket,e.code])!=='ok')throw Error()
 const fresh=load()
 if(fresh?.q?.[0]?.t===e.t){fresh.q.shift();save(fresh)}
 retry=0
 }
 }catch{timer=setTimeout(flush,Math.min(60000,1500*2**Math.min(6,retry++)))}
 finally{busy=false}
}
function count(stage,action){
 if(!game)return
 const now=Date.now()
 let s=load(),code=''
 if(action==='start'){
 if(!s||now-s.at>=ttl||now<s.at||now-s.born>=23*hour){
 s={born:now,h:Math.floor(now/hour),at:now,index:s?.index||0,q:s?.q||[],i:0,n:0,replay:false}
 code=game==='i'?'firstI':'firstN'
 }else if(!s.replay&&s.i+s.n>0){
 s.replay=true;code=game==='i'?'replayI':'replayN'
 }else code=game
 active=true;round={talk:false,vote:false,born:s.born}
 }else{
 if(!s||!active||s.born!==round.born)return
 if(stage===1||stage===2||stage===10){active=false;return}
 if(action==='finish'){
 active=false
 const total=s.i+s.n,k=s[game]
 code=game+(!total?'First':total===1?(k?'Double':'Mix'):k===0?'Other':k===1?'Again':'More')
 s[game]++
 }else if(action==='empty'){active=false;code='empty'}
 else if(action==='skip')code='skip'
 else if(stage===4&&!round.talk){round.talk=true;code='talk'}
 else if(stage===5&&!round.vote){round.vote=true;code='vote'}
 }
 s.at=now
 if(code){
 s.q.push({index:++s.index,h:s.h,code,at:now})
 if(s.q.length>512)s.q.shift()
 }
 save(s)
 void flush()
}
window.pgStep=(stage,action)=>{try{count(stage,action)}catch{}}
const note=document.createElement(check?'button':'small')
note.id='pg-info'
note.style.cssText='display:block;margin:6px auto 0;padding:5px 8px;text-align:center;font:12px/1.4 system-ui,sans-serif;color:#c6bfd6;max-width:100%;background:none;border:none'
note.textContent='Үеийн тоо, явцыг нэгтгэнэ. Нэр, хариулт илгээхгүй.'
if(check){
 note.textContent='Холболт шалгах'
 note.onclick=async()=>{
 note.disabled=true
 try{
 const t=await ticket()
 if(await request('/check',[t,Math.floor(Number(t.split('.')[0])/3600),'firstI'])!=='ok')throw Error()
 note.textContent='Холболт хэвийн. Тайланд нэмээгүй.'
 }catch{note.textContent='Холболт амжилтгүй.'}
 finally{note.disabled=false}
 }
}
function mount(){
 if(note.isConnected)return
 const target=game==='i'?document.querySelector('#app .by'):game==='n'?document.querySelector('#root #start,#root .pg-other'):document.querySelector('footer')
 if(!target)return
 if(game==='n')document.getElementById('root').append(note)
 else target.after(note)
}
new MutationObserver(mount).observe(document.querySelector('#app,#root')||document.body,{childList:true,subtree:true})
mount()
{
 try{sessionStorage.removeItem('pg-insights-1')}catch{}
 addEventListener('online',flush)
 addEventListener('pageshow',flush)
 document.addEventListener('visibilitychange',flush)
 void flush()
}
})()

