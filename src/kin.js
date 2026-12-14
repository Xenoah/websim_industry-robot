import {Vector3,Quaternion,Euler} from 'three'
export const rad=Math.PI/180, vec=(...a)=>new Vector3(...a), clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
export const jointLimits=[[-170,170],[-85,115],[-78,85],[-190,190],[-125,125],[-360,360]]
export const cartLimits=[[-1830,1830],[-1830,1830],[0,2400],[-180,180],[-85,85],[-180,180]]
export const x0=.105,z0=.435,L=.790,M=.860,D=.340
export const home=[-8,-10,29,0,71,-8]
export const quaternion=(a,b,c,order='XYZ')=>new Quaternion().setFromEuler(new Euler(a*rad,b*rad,c*rad,order))
const F=quaternion(0,90,0)
export function fk(q){
 const [a,b,c,d,e,f]=q
 const s=quaternion(0,0,a)
 const shoulder=vec(x0,0,z0).applyQuaternion(s)
 const elbow=vec(0,0,L).applyQuaternion(quaternion(0,b,0)).applyQuaternion(s).add(shoulder)
 s.multiply(quaternion(0,b+c,0))
 const wrist=vec(M,0,0).applyQuaternion(s).add(elbow)
 s.multiply(quaternion(d,e,0)).multiply(quaternion(f,0,0))
 const p=vec(D,0,0).applyQuaternion(s).add(wrist)
 const t=new Euler().setFromQuaternion(s.clone().multiply(F.clone().invert()),'ZYX')
 return {p,s,shoulder,elbow,wrist,cart:[p.x*1000,p.y*1000,p.z*1000,t.x/rad,t.y/rad,t.z/rad]}
}
export function legal(q){
 if(!q || q.some((v,i)=> !Number.isFinite(v)||v<jointLimits[i][0]-.0001||v>jointLimits[i][1]+.0001)) return false
 const {p,s,wrist,elbow}=fk(q)
 if(elbow.z<.165 || wrist.z<.114 || p.z<.03) return false
 const tip=vec(.035,0,0).applyQuaternion(s).add(p)
 const edge=Math.abs(vec(0,.126,0).applyQuaternion(s).z)+Math.abs(vec(0,0,.04).applyQuaternion(s).z)
 if(tip.z-edge<.002 || p.clone().lerp(wrist,.35).z<.103)return false
 if((wrist.z<.53 && Math.hypot(wrist.x,wrist.y)<.292) || (p.z<.43 && Math.hypot(p.x,p.y)<.29))return false
 return true
}
function near(v,ref){return v+360*Math.round((ref-v)/360)}
export function ik(cart,seed=home){
 const [x,y,z,rx,ry,rz]=cart
 const s=quaternion(rx,ry,rz,'ZYX').multiply(F)
 const w=vec(-D,0,0).applyQuaternion(s).add(vec(x*.001,y*.001,z*.001))
 const t=Math.atan2(w.y,w.x),r=Math.hypot(w.x,w.y),h=w.z-z0
 let best=null,cost=Infinity
 for(const dir of [1,-1]){
  const a=near(t/rad+(dir==1?0:180),seed[0])
  const u=r*dir-x0
  const v=(u*u+h*h-L*L-M*M)/(2*L*M)
  if(Math.abs(v)>1+1e-10) continue
  const delta=Math.acos(clamp(v,-1,1))
  const b=near((Math.atan2(u,h)-Math.atan2(M*Math.sin(delta),L+M*Math.cos(delta)))/rad,seed[1])
  const c=delta/rad-90
  const rot=quaternion(0,-b-c,0).multiply(quaternion(0,0,-a)).multiply(s)
  const ex=vec(1,0,0).applyQuaternion(rot),ey=vec(0,1,0).applyQuaternion(rot),ez=vec(0,0,1).applyQuaternion(rot)
  for(const sign of [1,-1]){
   const e=Math.acos(clamp(ex.x,-1,1))/rad*sign
   const d=Math.abs(e)<1e-6?seed[3]:near(Math.atan2(ex.y*sign,-ex.z*sign)/rad,seed[3])
   const f=near(Math.abs(e)<1e-6?Math.atan2(ey.z,ey.y)/rad-d:Math.atan2(ey.x*sign,ez.x*sign)/rad,seed[5])
   const q=[a,b,c,d,e,f]
   if(!legal(q))continue
   const score=q.reduce((x,v,i)=>x+(v-seed[i])**2,0)
   if(score<cost){best=q;cost=score}
  }
 }
 return best
}
export const A=[.79,-.34,.137],B=[.79,.34,.137]
export const ease=t=>t*t*t*(10+t*(6*t-15))
export const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const wp=(p,z)=>[p[0]*1000,p[1]*1000,z,0,0,0]
export function demo(){
 const a=[{q:home,g:0,t:0,label:'待機位置'}]
 function put(dest,g,dt,label,line=false){
   const prev=a.at(-1),q=dest===home?home:ik(dest,prev.q)
   if(!q)throw Error('位置の計算に失敗しました')
   a.push({q,g,t:+(prev.t+dt).toFixed(4),label,line})
 }
 for(const [from,to] of [[A,B],[B,A]]){
  let u=from===A?'A':'B',v=from===A?'B':'A'
  put(wp(from,360),0,1.25,u+' へ移動')
  put(wp(from,137),0,.9,'下降',true)
  put(wp(from,137),1,.5,'把持')
  put(wp(from,382),1,.84,'持ち上げ',true)
  const sign=from===A?1:-1
  put([920,0,493,sign*8,-5,sign*14],1,1.04,'搬送')
  put(wp(to,382),1,1.04,v+' へ移動')
  put(wp(to,137),1,.92,'下降',true)
  put(wp(to,137),0,.5,'開放')
  put(wp(to,360),0,.88,'上昇',true)
  put(home,0,1.33,'待機位置へ復帰')
 }
 return a
}
export function motion(program,time){
 const k=program.findIndex((v,i)=>i>0&&v.t>=time)
 if(k<1) return {...program.at(-1),index:program.length-1}
 const to=program[k],from=program[k-1],t=ease(clamp((time-from.t)/(to.t-from.t),0,1))
 const q0=lerp(from.q,to.q,t)
 const q=to.line?ik(lerp(fk(from.q).cart,fk(to.q).cart,t),q0):q0
 return {q:q||q0,g:from.g+(to.g-from.g)*t,index:k,label:to.label}
}
