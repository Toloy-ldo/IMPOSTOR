// Optional play counters. Only fixed numeric fields and a short-lived ticket leave this tab.
;(()=>{
'use strict'
const api='https://party-games-insights-mn.meanderingdulse32.chatgpt.site',key='pg-insights-1',ttl=1800000
const game=document.getElementById('app')?1:document.getElementById('root')?2:0
const probe=location.hash==='#pg-check'
let current=game,busy=false,notice='',enabled=false,started=false
const read=()=>{try{
 let v=JSON.parse(sessionStorage.getItem(key))
 if(v&&Array.isArray(v.a)&&Date.now()-v.time<ttl&&Date.now()-v.born<82800000)return v
 sessionStorage.removeItem(key)
}catch{}return null}
const save=v=>sessionStorage.setItem(key,JSON.stringify(v))
const request=(path,body)=>fetch(api+path,{method:body?'POST':'GET',body,credentials:'omit',mode:'cors',cache:'no-store',keepalive:true,referrerPolicy:'no-referrer',redirect:'error'})
const validTicket=t=>/^\d{10}\.[\da-f-]{36}\.[a-f\d]{64}$/.test(t)
async function send(){
 if(busy||!enabled||probe)return
 let s=read()
 if(!s||s.sent===s.a[1])return
 busy=true
 try{
 if(!s.a[0]){
 const ticket=await (await request('/ticket')).text()
 if(!validTicket(ticket))throw Error()
 const latest=read()
 if(!enabled||!latest||latest.born!==s.born)return
 latest.a[0]=latest.a[0]||ticket;save(latest);s=latest
 }
 const res=await request('/collect',JSON.stringify(s.a))
 if(!res.ok||await res.text()!=='ok')throw Error()
 let v=read()
 if(v&&v.a[0]===s.a[0]){v.sent=Math.max(v.sent,s.a[1]);save(v)}
 notice=''
 }catch{notice='Холбогдсонгүй. Дараагийн үйлдлээр дахин оролдоно.'}
 finally{
 busy=false
 let v=read()
 if(enabled&&v&&v.a[1]>s.a[1])void send()
 }
}
function track(stage,action){
 current=stage
 if(!enabled||probe)return
 try{
 const v=read()
 if(!v){enabled=false;paint();return}
 const a=v.a
 if(!a[2]&&game)a[2]=game
 if(action==='start'){
 started=true
 if(a[5]+a[7])a[9]=1
 a[game===1?4:6]++
 }else if(action==='finish'){
 if(!started)return
 started=false;a[game===1?5:7]++
 }else if(action==='skip')a[8]++
 else if(action==='empty')started=false
 else if(stage===a[3]&&a[1]&&Date.now()-v.time<3000){void send();return}
 a[1]++;a[3]=stage;v.time=Date.now();save(v);void send()
 }catch{}
}
const style=document.createElement('style')
style.textContent=`
#pg-choice,#pg-dialog,#pg-dialog button{font:500 14px/1.45 system-ui,sans-serif;letter-spacing:normal;text-transform:none;box-sizing:border-box}
#pg-choice{display:block;margin:6px auto 0;padding:9px 12px;min-height:40px;width:auto;background:transparent;border:0;box-shadow:none;color:#c6bfd6;text-decoration:underline;text-underline-offset:3px;cursor:pointer;font-size:13px}
#pg-dialog{position:fixed;inset:0;width:min(92vw,380px);max-height:85dvh;overflow:auto;background:#252039;border:1px solid #52476a;border-radius:22px;padding:22px;color:#faf8ff;margin:auto;text-align:left;z-index:10000}
#pg-dialog::backdrop{background:#0b081ad9}
#pg-dialog strong{font-size:20px;font-weight:750}#pg-dialog p{font:inherit;color:#e2ddef;margin:13px 0}
#pg-dialog button{width:100%;display:block;padding:13px 8px;margin:8px 0 0;background:#413855;border-radius:15px;color:#fff;border:0;min-height:46px;cursor:pointer;font-weight:700}
#pg-dialog button:first-of-type{background:#d3fa70;color:#171329}`
document.head.append(style)
const dialog=document.createElement('dialog'),choice=document.createElement('button')
dialog.id='pg-dialog';dialog.setAttribute('aria-labelledby','pg-title')
choice.id='pg-choice';choice.type='button'
document.body.append(dialog)
function paint(){
 choice.textContent=probe?'Холболт шалгах':enabled?'Статистик · Асаалттай':'Статистик хуваалцах уу?'
}
function mount(){
 const target=game===1?document.querySelector('#app .by'):game===2?document.querySelector('#root #start, #root .pg-other'):document.querySelector('footer')
 if(!target||choice.isConnected)return
 if(game===2)document.getElementById('root').append(choice)
 else target.after(choice)
 paint()
}
choice.onclick=()=>{
 if(!probe){enabled=!!read();paint()}
 dialog.innerHTML='<strong id="pg-title">Тоглолтын статистик</strong><p>Аль тоглоомыг сонгож, хэдэн үе эхлүүлж, дуусгасан, хэд алгассан, хаана зогссоныг түр дугаар, цагийн хамт Party Games рүү илгээнэ. Нэр, үг, хариулт явуулахгүй.</p><p>Зөвхөн энэ табд, 30 минут завсарлах хүртэл үйлчилнэ. Сүүлийн 30 хоногийн дүнг эзэмшигч харна. Эндээс хүссэн үедээ зогсоож болно. Тоглоход заавал зөвшөөрөх шаардлагагүй.</p><p role="status"></p><button type="button"></button><button type="button"></button>'
 const [yes,no]=dialog.querySelectorAll('button'),status=dialog.querySelector('[role=status]')
 status.textContent=notice
 yes.textContent=probe?'Турших':enabled?'Илгээхээ болих':'Зөвшөөрөх'
 no.textContent=enabled||probe?'Хаах':'Үгүй, баярлалаа'
 no.onclick=()=>dialog.close()
 yes.onclick=async()=>{
 if(probe){
 yes.disabled=true
 try{const t=await(await request('/ticket')).text()
 if(!validTicket(t)||await(await request('/check',JSON.stringify([t,1,0,0,0,0,0,0,0,0]))).text()!=='ok')throw Error()
 status.textContent='Холболт хэвийн. Тайланд нэмээгүй.'}catch{status.textContent='Холболт амжилтгүй.'}finally{yes.disabled=false}
 return}
 try{
 if(enabled){sessionStorage.removeItem(key);enabled=false;started=false;notice=''}
 else{
 const now=Date.now()
 save({born:now,time:now,sent:0,a:['',0,game,current,0,0,0,0,0,0]})
 enabled=true;track(current)
 }
 paint();dialog.close()
 }catch{status.textContent='Энэ хөтөч түр хадгалахыг зөвшөөрөхгүй байна. Статистик унтраалттай.'}
 }
 dialog.showModal()
}
window.pgStep=track
new MutationObserver(mount).observe(document.querySelector('#app,#root')||document.body,{childList:true,subtree:true})
enabled=!probe&&!!read()
mount();track(game)
addEventListener('pageshow',e=>{if(e.persisted){enabled=!probe&&!!read();paint();track(current)}})
addEventListener('online',send)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&enabled&&!read()){enabled=false;paint()}else void send()})
})()

