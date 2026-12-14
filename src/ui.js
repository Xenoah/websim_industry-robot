import {createView} from './scene.js'
import {A,B,home,fk,ik,legal,rad,vec,quaternion,cartLimits,jointLimits,demo,motion,clamp,lerp,ease} from './kin.js'
const $=id=>document.getElementById(id)
const icons={
 muted:'M11 5 6 9H3v6h3l5 4z M16 10l5 5m0-5-5 5',
 audio:'M11 5 6 9H3v6h3l5 4z M15 8q4 4 0 8m3-11q7 7 0 14',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 exit:'M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.7 2.4Q12 12.4 12 14m0 3h.01',
 home:'M3 10 12 3l9 7v10h-6v-7H9v7H3z',
 grid:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1M9 3v18m6-18v18M3 9h18M3 15h18',
 cube:'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5M12 12v10',
 route:'M7 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M7 6h9a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h9',
 focus:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 tune:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h3m4 0h11M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0m-8 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 cross:'M12 2v5m0 10v5M2 12h5m10 0h5m-2 0a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 grip:'M12 2v5M6 7h12v4H6z M7 11l-3 5 4 5 2-2m7-8 3 5-4 5-2-2',
 down:'M6 9l6 6 6-6',
 sequence:'M3 5h18M3 12h9M3 19h9M16 11l6 4.5-6 4.5z',
 restart:'M3 11a9 9 0 1 1 2.4 7.3M3 5v6h6',
 play:'M7 4l13 8-13 8z',pause:'M6.5 5h3v14h-3zM14.5 5h3v14h-3z',
 next:'M5 5l10 7-10 7zM19 5v14',loop:'M16 2l4 4-4 4M4 11V9a3 3 0 0 1 3-3h13M8 22l-4-4 4-4m12-1v2a3 3 0 0 1-3 3H4',
 points:'M3 6a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M3 18a2.5 2.5 0 1 1 5 0 2.5 2.5 0 1 1-5 0M12 6h9m-9 12h9M5.5 9v6',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',close:'m6 6 12 12m0-12L6 18',
 load:'M4 15v5h16v-5M12 16V3M7 8l5-5 5 5',
 save:'M4 15v5h16v-5M12 3v13M7 11l5 5 5-5',
 trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',edit:'M14 5l5 5M4 20l5-1L21 7l-4-4L5 15z'
}
function ico(k,size=20){
 const fill=['play','pause','next'].includes(k)?'currentColor':'none'
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="'+fill+'"><path d="'+icons[k]+'"/></svg>'
}
function icon(el,k){
 el.innerHTML=ico(k,({down:15,home:16,cross:16,play:24,pause:24,next:19,sequence:19})[k])
 if(el.title)el.setAttribute('aria-label',el.title)
}
document.querySelectorAll('[data-icon]').forEach(e=>icon(e,e.dataset.icon))
const press=(id,on)=>$(id).setAttribute('aria-pressed',String(on)),on=id=>$(id).getAttribute('aria-pressed')==='true'
const click=(id,fn)=>$(id).addEventListener('click',fn)
let notice
function toast(s){$('notice').textContent=s;$('notice').classList.remove('hidden');clearTimeout(notice);notice=setTimeout(()=>$('notice').classList.add('hidden'),2400)}
function start(){
 const view=createView($('stage'),$('triad'))
 const programs=[demo(),[]]
 let q=home.slice(),g=0,t=0,prog=0,playing=false,speed=1,manual=false,anim=null,cart=false,sound=null
 let block=vec(...A),blockRot=quaternion(0,0,0),held=false,drop=null
 const program=()=>programs[prog],duration=()=>program().at(-1)?.t||0
 const names=['ピック＆プレース','教示プログラム']
 const fixed=x=>(Math.abs(x)<.049?0:x).toFixed(1)
 const fmt=x=>{const n=Math.round(x*10);return String(Math.floor(n/600)).padStart(2,'0')+':'+String(Math.floor(n%600/10)).padStart(2,'0')+'.'+n%10}
 const bar=(el,v)=>{el.value=v;el.style.setProperty('--p',clamp((v-Number(el.min))/(el.max-el.min||1)*100,0,100)+'%')}
 let hold=null,points=[],localKey='aurum-ar06-v1'
 const labels=[['J1','旋回'],['J2','肩'],['J3','肘'],['J4','手首旋回'],['J5','手首曲げ'],['J6','手首回転']]
 const cartLabels=[['X','前後'],['Y','左右'],['Z','上下'],['Rx','ロール'],['Ry','ピッチ'],['Rz','ヨー']]
 function makeRows(){
  $('rows').replaceChildren()
  ;(cart?cartLabels:labels).forEach(([id,name],i)=>{
   const [min,max]=(cart?cartLimits:jointLimits)[i],unit=cart&&i<3?'mm':'°'
   const r=document.createElement('div');r.className='axis'
   r.innerHTML='<div class="info"><strong>'+id+'</strong><span>'+name+'</span><label><input type="number" step="0.1" min="'+min+'" max="'+max+'" aria-label="'+id+' 数値">'+ '<small>'+unit+'</small></label></div><div class="slider"><button title="'+id+' マイナス">'+ico('minus',16)+'</button><input type="range" aria-label="'+id+' '+name+'" min="'+min+'" max="'+max+'" step="0.1"><button title="'+id+' プラス">'+ico('plus',16)+'</button></div>'
   $('rows').append(r)
   const [num,range]=r.querySelectorAll('input')
   range.oninput=()=>jog(i,+range.value)
   num.onfocus=()=>{stop();num.select()}
   num.onkeydown=e=>{if(e.key==='Enter')num.blur();if(e.key==='Escape'){num.value=fixed(read()[i]);num.blur()}}
   num.onchange=()=>{if(num.value!=='')jog(i,Number(num.value))}
   num.onblur=()=>{num.value=fixed(read()[i])}
   r.querySelectorAll('button').forEach((el,j)=>{
    const sign=j?1:-1
    el.onpointerdown=e=>{
     if(e.button!==0)return
     e.preventDefault();el.setPointerCapture(e.pointerId)
     jog(i,read()[i]+sign)
     hold={i,sign,when:performance.now()+310}
    }
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{hold=null}
    el.onclick=e=>{if(!e.detail)jog(i,read()[i]+sign)}
   })
   r.num=num;r.range=range
  })
  press('joint',!cart);press('xyz',cart);show()
 }
 const read=()=>cart?fk(q).cart:q
 function show(){
  const tcp=fk(q).cart,values=cart?tcp:q
  Array.from($('rows').children).forEach((r,i)=>{
    if(document.activeElement!==r.num)r.num.value=fixed(values[i])
    bar(r.range,values[i])
  })
  ;['x','y','z'].forEach((k,i)=>$(k).textContent=fixed(tcp[i]))
  press('open',g<.5);press('close',g>=.5)
  $('status').textContent=playing?'自動運転中':anim||manual?'手動操作':t>0&&t<duration()?'一時停止':'待機中'
  $('step').textContent=manual?'手動操作':!program().length?'未登録':t<.0001?(prog?'P01':'待機位置'):t>=duration()?'完了':motion(program(),t).label
  $('seek').max=Math.max(1,duration()*1000);bar($('seek'),Math.round(t*1000))
  $('current').textContent=fmt(t);$('length').textContent=fmt(duration())
  $('next').disabled=program().length<2
  view.update(q,g,block,blockRot)
 }
 function stop(){
  playing=false;anim=null
  $('play').title='再生（Space）';icon($('play'),'play')
  show()
 }
 function manualStart(){
  stop();manual=true;t=0
 }
 function moveBlock(){
  const {p,s}=fk(q)
  const rot=s.clone().multiply(quaternion(0,-90,0))
  const angle=rot.angleTo(blockRot)
  if(!held&&g>.97&&p.distanceTo(block)<.022&&Math.min(angle,Math.abs(Math.PI-angle))<15*rad&&vec(0,0,1).applyQuaternion(rot).z>.95)held=true
  if(held){
   drop=null;block.copy(p);blockRot.copy(rot)
   if(g<.965){
    held=false
    const ground=[A,B].some(([x,y])=>Math.abs(block.x-x)<.19&&Math.abs(block.y-y)<.17)?.137:.048
    if(manual&&block.z>ground+.006)drop={ground,start:block.z,age:0,rot:blockRot.clone()}
    else {block.z=ground;blockRot.identity()}
   }
  }
 }
 function jog(i,v){
  manualStart()
  const values=[...read()],bounds=(cart?cartLimits:jointLimits)[i],goal=clamp(v,...bounds)
  function probe(frac){
   const n=values.slice();n[i]+=(goal-values[i])*frac
   const a=cart?ik(n,q):n
   return legal(a)?a:null
  }
  let dest=probe(1)
  if(!dest){
    let lo=0,hi=1
    for(let k=0;k<14;k++){const m=(lo+hi)/2,mid=probe(m);if(mid){dest=mid;lo=m}else hi=m}
    toast('可動範囲の限界です')
  }else if(v!==goal)toast('軸の上限・下限に達しました')
  if(dest)q=dest
  moveBlock();show()
 }
 function smoothTo(to,grip,dt){
  if(!legal(to))return
  manualStart()
  if(!reachable(q,to)){toast('移動経路が可動範囲を外れます');return}
  anim={a:q,b:to,g0:g,g1:grip,dt,time:0};show()
 }
 function reachable(a,b){
  for(let i=0;i<=48;i++)if(!legal(lerp(a,b,i/48)))return false
  return true
 }
 function resetBlock(){drop=null;block=vec(...A);blockRot.identity();held=false}
 function seek(time,rebuild=true){
  manual=false;t=clamp(time,0,duration())
  if(rebuild)resetBlock()
  if(!program().length){q=home.slice();g=0;show();return}
  if(rebuild)for(const v of program()){
   if(v.t>t)break
   q=v.q;g=v.g;moveBlock()
  }
  const m=motion(program(),t)
  q=m.q;g=m.g;moveBlock();show()
 }
 function reset(){stop();seek(0)}
 function play(){
  if(playing){stop();return}
  if(program().length<2){edit(true);toast('2点以上の位置を記録してください');return}
  if(prog&&program().some((v,i)=>i&&!reachable(program()[i-1].q,v.q))){toast('可動範囲を外れる区間があります');return}
  if(manual||anim||t>=duration()||t===0)reset()
  playing=true
  $('play').title='一時停止（Space）';icon($('play'),'pause');show()
 }
 function path(){view.showPath(program(),on('path'))}
 function switchProgram(id,keep=false){
  stop();prog=id;$('programName').textContent=names[id]
  if(keep){t=0;manual=true;show()}else seek(0)
  path()
 }
 click('play',play);click('reset',reset)
 click('next',()=>{const next=program().find(x=>x.t>t+.0001);stop();seek(next?.t||0)})
 click('loop',()=>press('loop',!on('loop')))
 $('seek').onpointerdown=stop
 $('seek').oninput=()=>{const value=+$('seek').value/1000;stop();seek(value)}
 click('joint',()=>{cart=false;makeRows()})
 click('xyz',()=>{cart=true;makeRows()})
 click('home',()=>smoothTo(home,g,1.15))
 click('open',()=>smoothTo(q,0,.32));click('close',()=>smoothTo(q,1,.32))
 click('path',()=>{press('path',!on('path'));path()})
 click('grid',()=>{press('grid',!on('grid'));view.grid(on('grid'))})
 function angle(mode,label){view.orient(mode);$('viewLabel').textContent=label}
 click('frame',()=>angle('iso','自由視点'))
 const menus=[]
 function closeMenus(){
  for(const [id,list] of menus){$(list).classList.add('hidden');$(id).setAttribute('aria-expanded','false')}
 }
 function menu(id,list,fn,active){
  menus.push([id,list])
  click(id,e=>{
    e.stopPropagation()
    const open=$(list).classList.contains('hidden')
    closeMenus()
    if(open){
     $(list).classList.remove('hidden');$(id).setAttribute('aria-expanded','true')
     for(const b of $(list).children)b.classList.toggle('on',active(b))
    }
  })
  for(const b of $(list).children)b.onclick=()=>{fn(b);closeMenus()}
 }
 document.addEventListener('click',closeMenus)
 menu('angle','camMenu',b=>angle(b.dataset.view,b.textContent),b=>b.dataset.view===view.mode)
 menu('speed','speedList',b=>{speed=parseFloat(b.textContent);$('speedLabel').textContent=b.textContent},b=>speed===parseFloat(b.textContent))
 menu('programBtn','programList',b=>{switchProgram(+b.dataset.prog);edit(!!prog)},b=>prog===+b.dataset.prog)
 function edit(visible){
  press('teach',visible);$('teachPanel').classList.toggle('hidden',!visible)
  if(visible){stop();listPoints()}
 }
 click('teach',()=>edit(!on('teach')));click('hideTeach',()=>edit(false))
 const pointName=i=>'P'+String(i+1).padStart(2,'0')
 const validate=data=>Array.isArray(data)&&data.length<=99&&data.every(pt=>Array.isArray(pt.q)&&pt.q.length===6&&legal(pt.q)&&[0,1].includes(pt.g)&&Number.isFinite(pt.dt)&&pt.dt>=.2&&pt.dt<=30)
 function compile(){
  let tt=0
  programs[1]=points.map((v,i)=>({...v,t:(tt+=i?v.dt:0),label:pointName(i)}))
 }
 function store(){
  compile()
  try{localStorage.setItem(localKey,JSON.stringify(points))}catch{toast('ブラウザに保存できません。JSONで保存してください')}
  switchProgram(1,true);listPoints()
 }
 function listPoints(){
  const el=$('list');el.replaceChildren()
  if(!points.length)el.innerHTML='<div class="tip">教示点はまだありません。</div>'
  points.forEach((pt,i)=>{
   const row=document.createElement('div');row.className='point'
   row.innerHTML='<button title="この姿勢に移動">'+pointName(i)+'　'+(pt.g?'閉':'開')+'</button>'+(i?'<input type="number" min="0.2" max="30" step="0.1" aria-label="'+pointName(i)+' 移動時間" value="'+pt.dt+'"><span>秒</span>':'<span>開始点</span>')+'<button title="現在位置で上書き">'+ico('edit',16)+'</button><button title="削除">'+ico('trash',16)+'</button>'
   const [go,overwrite,del]=row.querySelectorAll('button')
   go.onclick=()=>{smoothTo(pt.q,pt.g,.72);el.querySelectorAll('.active').forEach(v=>v.classList.remove('active'));row.classList.add('active')}
   overwrite.onclick=()=>{pt.q=[...q];pt.g=Math.round(g);store();toast(pointName(i)+' を上書きしました')}
   del.onclick=()=>{points.splice(i,1);store()}
   if(i)row.querySelector('input').onchange=e=>{pt.dt=+clamp(Number(e.target.value)||1,.2,30).toFixed(1);store()}
   el.append(row)
  })
 }
 click('record',()=>{
  if(points.length>=99){toast('記録できるのは99点までです');return}
  const prev=points.at(-1)
  const dt=prev&&prev.q.every((v,i)=>Math.abs(v-q[i])<.01)?.5:1.5
  points.push({q:[...q],g:Math.round(g),dt});store()
  $('list').scrollTop=$('list').scrollHeight
 })
 click('save',()=>{
  if(!points.length){toast('保存する教示点がありません');return}
  const u=URL.createObjectURL(new Blob([JSON.stringify({model:'AR-06',points},null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=u;a.download='AR-06-program.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)
 })
 click('load',()=>$('file').click())
 $('file').onchange=async()=>{
  try{
   const f=$('file').files[0];if(!f)return
   if(f.size>120000)throw Error()
   const data=JSON.parse(await f.text())
   if(data.model!=='AR-06'||!validate(data.points)||!data.points.length)throw Error()
   if(!points.length||confirm('現在の教示点を読み込んだ内容に入れ替えますか？')){
     points=data.points.map(({q,g,dt})=>({q,g,dt}));store();toast('教示データを読み込みました')
   }
  }catch{toast('AR-06 の有効な教示データを選んでください')}
  $('file').value=''
 }
 try{const p=JSON.parse(localStorage.getItem(localKey));if(validate(p))points=p}catch{}
 compile()
 click('help',()=>{stop();$('guide').showModal()});click('cancel',()=>$('guide').close())
 $('guide').addEventListener('click',e=>{if(e.target===$('guide')&&e.clientX<$('guide').getBoundingClientRect().left)$('guide').close()})
 click('fullscreen',async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast('この環境では全画面表示を利用できません')}
 })
 document.addEventListener('fullscreenchange',()=>icon($('fullscreen'),document.fullscreenElement?'exit':'full'))
 window.addEventListener('keydown',e=>{
  if($('guide').open||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape'){closeMenus();stop();edit(false);return}
  if(e.target.type==='number'||e.repeat)return
  if(e.code==='Space'){e.preventDefault();play()}
  if(e.code==='KeyF')$('frame').click()
  if(e.code==='KeyH')$('home').click()
 })
 window.addEventListener('blur',()=>hold=null)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(sound){sound.gain.gain.cancelScheduledValues(0);sound.gain.gain.value=0}}})
 click('audio',async()=>{
  try{
   if(!sound){
    const ctx=new AudioContext(),osc=ctx.createOscillator(),o2=ctx.createOscillator(),gain=ctx.createGain()
    osc.type='sine';o2.type='triangle';gain.gain.value=0;osc.connect(gain);o2.connect(gain);gain.connect(ctx.destination);osc.start();o2.start()
    sound={ctx,osc,o2,gain}
   }
   await sound.ctx.resume()
   press('audio',!on('audio'));icon($('audio'),on('audio')?'audio':'muted')
  }catch{toast('動作音を初期化できませんでした')}
 })
 let last=performance.now(),lastQ=q,lastGrip=g
 function frame(now){
  const dt=Math.min(.18,Math.max(0,(now-last)/1000));last=now
  if(hold&&now>hold.when)jog(hold.i,read()[hold.i]+hold.sign*dt*(cart&&hold.i<3?190:35))
  if(playing){
   let next=t+dt*speed
   if(next>=duration()){
    if(on('loop'))seek(next%duration())
    else {seek(duration());stop()}
   }else seek(next,false)
  }else if(anim){
   anim.time+=dt
   let v=ease(Math.min(1,anim.time/anim.dt))
   q=lerp(anim.a,anim.b,v);g=anim.g0+(anim.g1-anim.g0)*v
   if(v>=1)anim=null
   moveBlock();show()
  }
  if(drop){
   drop.age+=dt
   block.z=Math.max(drop.ground,drop.start-4.905*drop.age**2)
   blockRot.copy(drop.rot).slerp(quaternion(0,0,0),clamp((drop.start-block.z)/(drop.start-drop.ground),0,1))
   if(block.z===drop.ground)drop=null
   view.update(q,g,block,blockRot)
  }
  if(sound){
   const rate=Math.min(1,(q.reduce((s,a,i)=>s+Math.abs(a-lastQ[i]),0)+Math.abs(lastGrip-g)*28)/(Math.max(.001,dt)*135))
   const {ctx,osc,o2,gain}=sound
   gain.gain.setTargetAtTime(on('audio')?.027*Math.sqrt(rate):0,ctx.currentTime,.045)
   osc.frequency.setTargetAtTime(187+rate*497,ctx.currentTime,.045)
   o2.frequency.setTargetAtTime(93+rate*240,ctx.currentTime,.04)
  }
  lastQ=q;lastGrip=g
  view.draw()
  requestAnimationFrame(frame)
 }
 makeRows();seek(0);view.draw();$('loader').classList.add('hidden');requestAnimationFrame(frame)
}
try{start()}catch(e){
 console.error(e)
 $('loader').textContent='3D表示を開始できません。\nWebGL 2 とハードウェアアクセラレーションを有効にして、Chrome または Edge で開いてください。'
}
