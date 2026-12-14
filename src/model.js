import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {vec,rad,x0,z0,L,M,D,A,B} from './kin.js'
const pi=Math.PI,TAU=2*pi
const mat=(color,m=.4,r=.4,extra={})=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,...extra})
const au=mat(0xffb834,.84,.276), pale=mat(0xffcd61,.88,.24), darkAu=mat(0xbc7013,.83,.32), graphite=mat(0x252930,.72,.305), black=mat(0x101216,.45,.415),rubber=mat(0x15171b,.16,.54),iron=mat(0x5b626c,.84,.31),steel=mat(0xbac4cf,.91,.231),chrome=mat(0xe4e9f2,.94,.182),hole=mat(0x06080b,.2,.6), paint=mat(0x32383e,.61,.384), blue=mat(0x23669b,.43,.367), light=mat(0xa5ffca,.2,.32,{emissive:0x00ff88,emissiveIntensity:1.5}), safety=mat(0xeeae2a,.35,.44),alum=mat(0xc4ccd1,.74,.32), orange=mat(0xea5113,.43,.32)
function place(p,o,x=0,y=0,z=0){p.add(o);o.position.set(x,y,z);return o}
function group(p,...pos){return place(p,new T.Group(),...pos)}
function mesh(p,g,m,...pos){let a=place(p,new T.Mesh(g,m),...pos);a.castShadow=a.receiveShadow=true;return a}
for(const metal of [au,pale,steel,iron,alum,paint]){
 metal.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 castPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncastPosition=position;')
  shader.fragmentShader='varying vec3 castPosition;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 u=fract(castPosition*vec3(1121.223,1323.713,1091.317));
    u+=dot(u,u.zyx+19.19);
    vec3 nGrain=fract((u.xxy+u.yzz)*u.zyx)-.5;
    roughnessFactor=clamp(roughnessFactor+.04*nGrain.x,.15,1.);
    normal=normalize(normal+nGrain*.016);
  `)
 }
}
const geos=new Map()
function geo(key,fn){if(!geos.has(key))geos.set(key,fn());return geos.get(key)}
function box(p,m,x,y,z,l,w,h,b=0){
 const g=geo(['b',l,w,h,b].join(),()=>b?new RoundedBoxGeometry(l,w,h,2,b):new T.BoxGeometry(l,w,h))
 return mesh(p,g,m,x,y,z)
}
function cyl(p,m,x,y,z,r,h,axis='z',r2=r,n=48){
 const g=geo(['c',r,h,r2,n].join(),()=>new T.CylinderGeometry(r2,r,h,n))
 const a=mesh(p,g,m,x,y,z)
 if(axis==='z')a.rotation.x=pi/2
 if(axis==='x')a.rotation.z=-pi/2
 return a
}
function ring(p,m,x,y,z,r,t,axis='z'){
 const g=geo(['r',r,t].join(),()=>new T.TorusGeometry(r,t,8,64))
 let a=mesh(p,g,m,x,y,z); if(axis=='y')a.rotation.x=pi/2; if(axis=='x')a.rotation.y=pi/2;return a
}
function turned(p,m,x,y,z,axis,points){
 const g=new T.LatheGeometry(points.map(([u,v])=>new T.Vector2(v,u)),64)
 const a=mesh(p,g,m,x,y,z)
 if(axis=='z')a.rotation.x=pi/2
 if(axis=='x')a.rotation.z=-pi/2
 return a
}
function shell(p,m,y,depth,b,points){
 const s=new T.Shape()
 for(const [i,pt] of points.entries()) if(i===0)s.moveTo(...pt);else if(pt.length==2)s.lineTo(...pt);else if(pt.length==4)s.quadraticCurveTo(...pt);else s.bezierCurveTo(...pt)
 s.closePath()
 const g=new T.ExtrudeGeometry(s,{depth:depth-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:5,curveSegments:12})
 g.scale(100,100,100);toCreasedNormals(g,pi/4);g.scale(.01,.01,.01)
 g.rotateX(pi/2)
 return mesh(p,g,m,0,y+depth/2-b,0)
}
function bolt(p,x,y,z,r=.009,axis='z',dir=1,color=steel){
 const a=group(p,x,y,z)
 if(axis=='x')a.rotation.y=dir*pi/2
 if(axis=='y')a.rotation.x=-dir*pi/2
 if(axis=='z'&&dir<0)a.rotation.x=pi
 cyl(a,hole,0,0,0,r*1.29,r*.16,'z',r*1.29,18)
 cyl(a,color,0,0,r*.33,r,r*.65,'z',r*.88,18)
 cyl(a,hole,0,0,r*.669,r*.51,r*.022,'z',r*.51,6)
}
function bolts(p,x,y,z,r,count,size,axis='z',dir=1,start=0,color){
 for(let i=0;i<count;i++){
  const t=i*TAU/count+start,u=r*Math.cos(t),v=r*Math.sin(t)
  bolt(p,x+(axis=='x'?0:u),y+(axis=='y'?0:axis=='x'?u:v),z+(axis=='z'?0:v),size,axis,dir,color)
 }
}
function label(p,x,y,z,w,h,txt,opt={}){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.ceil(1024*h/w)
 const ctx=c.getContext('2d')
 if(opt.bg){ctx.fillStyle=opt.bg;ctx.fillRect(0,0,c.width,c.height)}
 if(opt.paint)opt.paint(ctx,c.width,c.height)
 else{
  ctx.fillStyle=opt.ink||'#15171b';ctx.font=(opt.font||'900')+' '+Math.round(c.height*.91)+'px Arial, sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,c.width/2,c.height*.542,c.width*.99)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const a=mesh(p,new T.PlaneGeometry(w,h),mat(0xffffff,.1,.55,{map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z)
 a.rotation.set(opt.floor?0:pi/2,0,opt.angle||0)
 if(opt.back)a.rotation.y=pi
 a.castShadow=false
 return a
}
function warning(p,x,y,z,w=.056){
 label(p,x,y,z,w,w*.71,'',{paint:(c,w,h)=>{
  c.fillStyle='#15171a';c.fillRect(0,0,w,h);c.fillStyle='#ffd12a';c.beginPath();c.moveTo(w*.25,h*.75);c.lineTo(w*.5,h*.11);c.lineTo(w*.75,h*.75);c.fill()
  c.fillStyle='#111';c.font='bold '+h*.52+'px Arial';c.textAlign='center';c.fillText('!',w*.5,h*.684)
  c.fillStyle='white';c.font='bold '+h*.145+'px Arial';c.fillText('CAUTION',w*.5,h*.94)
 }})
}
function serial(p,x,y,z,w,h){
 label(p,x,y,z,w,h,'',{paint:(ctx,w,h)=>{
  ctx.fillStyle='#171a1e';ctx.fillRect(0,0,w,h);ctx.fillStyle='#dde2e6'
  ctx.font='bold 86px Arial';ctx.fillText('AURUM   /   AR-06',45,108);ctx.font='50px monospace';ctx.fillText('MODEL  06     S/N  260013',45,181)
  let i=42;while(i<965){let n=(i*17%21)+4;ctx.fillRect(i,220,n,h-255);i+=n+7}
 }})
}
function fixed(p){
 const batches=new Map(),all=[]
 p.updateWorldMatrix(true,true)
 const inv=p.matrixWorld.clone().invert()
 p.traverse(a=>{
  if(!a.isMesh||a.material.map||a.material.transparent)return
  const g=a.geometry.index?a.geometry.toNonIndexed():a.geometry.clone()
  g.applyMatrix4(inv.clone().multiply(a.matrixWorld))
  if(!batches.has(a.material))batches.set(a.material,[])
  batches.get(a.material).push(g);all.push(a)
 })
 for(const a of all)a.removeFromParent()
 for(const [m,gg] of batches){mesh(p,mergeGeometries(gg),m);gg.forEach(g=>g.dispose())}
}
function cable(p,pts,r,m=rubber,seg=48){
 const curve=new T.CatmullRomCurve3(pts.map(q=>vec(...q)))
 return mesh(p,new T.TubeGeometry(curve,seg,r,12,false),m)
}
function bundle(p,pts,r){
 cable(p,pts,r,rubber,68)
 const curve=new T.CatmullRomCurve3(pts.map(q=>vec(...q))),n=Math.ceil(curve.getLength()/.012)
 const shape=new T.TorusGeometry(r,.0018,5,14)
 for(let i=0;i<n;i++){
  const a=mesh(p,shape,black);a.position.copy(curve.getPointAt(i/n));a.quaternion.setFromUnitVectors(vec(0,0,1),curve.getTangentAt(i/n))
 }
}
function cap(p,x,y,z,r,sg=-1,main=true){
 const a=group(p,x,y,z)
 if(sg>0)a.rotation.x=pi
 const disc=(m,yy,rr,h,r2=rr)=>cyl(a,m,0,-yy*r,0,rr*r,h*r,'y',r2*r)
 disc(black,.019,1,.056)
 disc(iron,.049,.964,.035)
 disc(main?au:graphite,.086,.903,.077,.945)
 disc(main?pale:iron,.135,.84,.023,.89)
 disc(black,.154,.702,.031)
 disc(graphite,.183,.662,.049,.675)
 disc(main?au:paint,.218,.565,.059,.641)
 disc(main?pale:iron,.252,.521,.012,.546)
 ring(a,darkAu,0,-.26*r,0,.43*r,.006*r,'y')
 bolts(a,0,-.15*r,0,.79*r,12,.046*r,'y',-1,pi/12,graphite)
 if(main)for(let i=-1;i<=1;i++)box(a,graphite,i*.112*r,-.264*r,0,.073*r,.012*r,.301*r).rotation.y=.41
 else bolts(a,0,-.26*r,0,.408*r,6,.048*r,'y',-1)
}
function baseModel(scene){
 const p=group(scene)
 box(p,graphite,0,0,.021,.52,.51,.042,.013)
 box(p,iron,0,0,.044,.506,.496,.008,.004)
 for(const x of [-1,1])for(const y of [-1,1]){
   bolt(p,x*.215,y*.21,.049,.016);cyl(p,black,x*.214,y*.142,.0485,.009,.001)
 }
 turned(p,au,0,0,0,'z',[[.048,0],[.048,.219],[.053,.221],[.077,.221],[.081,.217],[.082,.193],[.094,.181],[.131,.17],[.139,.169],[.146,.169],[.146,0]])
 bolts(p,0,0,.082,.203,12,.011,'z',1,pi/12)
 cyl(p,graphite,0,0,.16,.178,.033)
 cyl(p,steel,0,0,.151,.179,.009)
 cyl(p,iron,0,0,.173,.18,.005)
 ring(p,black,0,0,.179,.175,.005)
 box(p,black,-.08,.179,.108,.157,.053,.086,.012)
 for(let i=-1;i<=1;i++){
   cyl(p,steel,-.08+i*.046,.219,.109,.018,.036,'y',.018,8)
   cable(p,[[-.08+i*.046,.22,.11],[-.08+i*.046,.3,.1],[-.21+i*.039,.413,.023],[-.57,.482+i*.033,.016],[-1.03,.45+i*.032,.016],[-1.92,.81+i*.032,.016],[-3.33,1.19+i*.032,.016],[-5.5,1.92+i*.032,.016]],.014)
 }
 fixed(p)
}
function turret(p){
 turned(p,au,0,0,0,'z',[[.181,0],[.181,.171],[.187,.179],[.208,.179],[.217,.174],[.237,.153],[.243,.145],[.244,0]])
 ring(p,pale,0,0,.19,.178,.002)
 shell(p,au,.017,.262,.024,[[-.126,.222],[.13,.222],[.21,.252,.239,.367],[.252,.451],[.222,.538,.158,.549],[.013,.52],[-.096,.399],[-.144,.283]])
 box(p,au,-.096,.024,.304,.166,.242,.193,.038)
 box(p,graphite,-.146,.021,.312,.09,.235,.147,.024)
 box(p,black,-.187,.015,.308,.031,.192,.119,.01)
 cyl(p,au,x0,.044,z0,.162,.225,'y')
 cap(p,x0,.156,z0,.148,1,false)
 cyl(p,black,x0,-.072,z0,.155,.026,'y')
 cyl(p,steel,x0,-.087,z0,.149,.012,'y')
 serial(p,-.061,-.116,.285,.128,.055)
 box(p,graphite,.124,-.116,.288,.087,.008,.035,.004)
 label(p,.124,-.121,.288,.072,.022,'AR–06',{ink:'#e2e5e9'})
 for(let i=0;i<7;i++)box(p,graphite,-.179+i*.012,.008,.413,.006,.124,.007,.002)
 fixed(p)
}
function upper(p){
 const pts=[[-.129,-.033],[-.117,-.102,-.064,-.128],[.03,-.141,.116,-.097,.132,-.012],[.124,.09],[.096,.242,.089,.424],[.088,.597,.111,.738],[.132,.865,.05,.898],[-.078,.922,-.118,.835],[-.105,.591,-.104,.41],[-.106,.215,-.133,.083]]
 shell(p,au,-.146,.136,.025,pts)
 cyl(p,au,0,-.142,0,.164,.145,'y')
 cap(p,0,-.215,0,.153)
 cyl(p,au,0,-.141,L,.143,.15,'y')
 cap(p,0,-.216,L,.131)
 cyl(p,iron,0,-.064,L,.136,.012,'y')
 cyl(p,black,0,-.053,L,.133,.011,'y')
 shell(p,darkAu,-.215,.007,.003,[[-.076,.154],[.079,.154],[.06,.387],[.073,.643],[-.063,.643],[-.073,.63],[-.066,.38]])
 shell(p,au,-.22,.01,.005,[[-.068,.16],[.071,.16],[.052,.39],[.064,.636],[-.058,.636],[-.064,.628],[-.058,.38]])
 label(p,0,-.226,.401,.304,.064,'AURUM',{angle:pi/2,font:'bold italic'})
 for(let x of [-.052,.052])for(let z of [.179,.616])bolt(p,x,-.226,z,.005,'y',-1,iron)
 for(let i of [-1,1])box(p,pale,i*.097,-.111,.398,.014,.019,.361,.006)
 warning(p,.001,-.226,.203,.045)
 box(p,graphite,-.119,-.138,.32,.052,.09,.264,.012)
 for(let z of [.223,.411])box(p,iron,-.145,-.14,z,.028,.107,.029,.006)
 bundle(p,[[-.133,-.143,.195],[-.164,-.141,.31],[-.16,-.14,.524],[-.174,-.113,.7],[-.197,-.038,.823],[-.15,.046,.872]],.021)
 cable(p,[[-.116,-.1,.183],[-.13,-.103,.363],[-.127,-.102,.56],[-.155,-.06,.695],[-.148,.012,.824]],.008,black)
 fixed(p)
}
function elbowHousing(p){
 shell(p,au,.048,.19,.024,[[-.092,-.088],[-.135,-.029,-.105,.067],[-.034,.131,.046,.113],[.135,.093],[.267,.077],[.288,.054],[.287,-.056],[.134,-.092],[.028,-.119],[-.063,-.117]])
 cyl(p,au,0,.055,0,.142,.189,'y')
 cap(p,0,.154,0,.131,1)
 cyl(p,graphite,-.132,.049,0,.099,.179,'x')
 cyl(p,iron,-.225,.049,0,.094,.017,'x')
 cyl(p,graphite,-.245,.049,0,.089,.03,'x',.092)
 bolts(p,-.261,.049,0,.074,8,.006,'x',-1)
 for(let i=-3;i<=3;i++)box(p,black,-.19,-.045+.002*i*i,i*.017,.067,.009,.007,.002)
 box(p,au,.19,.005,0,.234,.184,.19,.031)
 box(p,pale,.218,-.083,.006,.121,.013,.137,.009)
 warning(p,.212,-.091,.01,.064)
 cyl(p,au,.291,0,0,.121,.069,'x')
 cyl(p,black,.327,0,0,.116,.012,'x')
 cyl(p,steel,.337,0,0,.115,.009,'x')
 cyl(p,graphite,.347,0,0,.113,.012,'x')
 box(p,graphite,.103,.024,.127,.082,.119,.044,.009)
 box(p,iron,.103,.025,.15,.066,.101,.013,.005)
 for(let y of [-.003,.05]){
   cyl(p,steel,.103,y,.167,.02,.03,'z',.02,8)
   cyl(p,graphite,.103,y,.187,.02,.014,'z')
  }
 bundle(p,[[-.199,.068,.071],[-.205,.064,.154],[-.138,.052,.217],[.013,.052,.224],[.086,.05,.205],[.103,.05,.163]],.018)
 fixed(p)
}
function fore(p){
 turned(p,au,0,0,0,'x',[[.352,0],[.352,.107],[.358,.115],[.388,.115],[.396,.112],[.43,.106],[.622,.088],[.68,.088],[.69,.081],[.69,0]])
 for(const [x,r,t,m] of [[.383,.115,.003,pale],[.407,.11,.001,darkAu],[.634,.088,.002,darkAu],[.659,.088,.003,pale],[.69,.081,.004,graphite]])ring(p,m,x,0,0,r,t,'x')
 box(p,au,.52,0,0,.286,.196,.128,.028)
 label(p,.531,-.099,0,.137,.039,'AR-06',{font:'italic 900'})
 box(p,graphite,.591,0,.094,.083,.099,.049,.008)
 box(p,iron,.591,0,.12,.075,.078,.014,.004)
 for(let i of [-1,1])cyl(p,steel,.593,i*.021,.136,.015,.03,'z',.015,8)
 cyl(p,graphite,.712,0,0,.083,.048,'x')
 cyl(p,iron,.718,0,0,.085,.018,'x')
 shell(p,au,.047,.091,.014,[[.716,-.06],[.836,-.077],[.918,-.069,.94,-.02],[.94,.046,.888,.073],[.806,.067],[.718,.057]])
 cyl(p,au,M,.054,0,.098,.099,'y')
 cap(p,M,.103,0,.087,1,false)
 cyl(p,steel,M,.002,0,.085,.009,'y')
 fixed(p)
}
function pitch(p){
 cyl(p,graphite,0,-.046,0,.094,.091,'y')
 cyl(p,au,0,-.051,0,.091,.082,'y')
 cap(p,0,-.092,0,.084,-1,false)
 shell(p,au,-.045,.081,.01,[[-.01,-.066],[.098,-.055],[.104,.055],[-.02,.069]])
 cyl(p,au,.097,0,0,.074,.081,'x',.067)
 ring(p,darkAu,.114*1,0,0,.072,.002,'x')
 cyl(p,black,.136,0,0,.067,.013,'x')
 cyl(p,steel,.147,0,0,.065,.013,'x')
 fixed(p)
}
function tool(p){
 cyl(p,graphite,.16,0,0,.068,.017,'x')
 cyl(p,steel,.173,0,0,.071,.013,'x')
 bolts(p,.18,0,0,.06,8,.005,'x',1,pi/8)
 box(p,graphite,.201,0,0,.048,.207,.102,.009)
 box(p,iron,.229,0,0,.018,.214,.1,.004)
 box(p,black,.242,0,0,.011,.203,.064,.003)
 for(let i of [-1,1]){
  box(p,alum,.247,0,i*.029,.016,.215,.012,.003)
  for(let j of [-1,1])bolt(p,.204,i*.086,j*.052,.006,'z',j)
  box(p,blue,.201,i*.105,0,.028,.009,.051,.002)
 }
 box(p,light,.204,0,.052,.009,.037,.003,.001)
 for(let j of [-1,1]){
  cyl(p,steel,.2,j*.053,-.057,.009,.02,'z',.009,6)
  cable(p,[[.2,j*.053,-.067],[.186,j*.055,-.083],[.148,j*.051,-.087],[.117,j*.03,-.069]],.005,blue)
 }
 fixed(p)
 const fingers=[-1,1].map(sign=>{
  const f=group(p)
  box(f,iron,.269,0,0,.038,.04,.073,.004)
  box(f,black,.321,sign*.003,0,.112,.027,.058,.005)
  box(f,steel,.336,-sign*.008,0,.079,.015,.062,.002)
  box(f,rubber,.342,-sign*.018,0,.065,.005,.053,.001)
  for(const i of [-1,1])bolt(f,.278,0,.037*i,.005,'z',i)
  for(let x of [.304,.351])bolt(f,x,sign*.017,0,.005,'y',sign)
  for(let k=0;k<6;k++)box(f,iron,.321+k*.009,sign*.017,0,.003,.002,.045)
  fixed(f);return f
 })
 return fingers
}

function fixtures(scene){
 const p=group(scene)
 for(const [i,[x,y]] of [A,B].entries()){
  const a=group(p,x,y,0)
  box(a,black,0,0,.015,.398,.354,.03,.008)
  box(a,iron,0,0,.038,.392,.35,.022,.004)
  for(const k of [-1,1]){
   box(a,graphite,k*.155,0,.065,.068,.345,.031,.004)
   for(const j of [-1,1]){
    bolt(a,k*.163,j*.138,.081,.011)
    box(a,steel,k*.109,j*.09,.074,.014,.037,.044,.002)
   }
   box(a,steel,0,k*.091,.061,.18,.015,.02,.002)
  }
  box(a,paint,0,0,.065,.211,.162,.032,.006)
  for(let i=-2;i<=2;i++)box(a,iron,.041*i,0,.085,.035,.15,.008,.0015)
  box(a,black,.199,.012,.038,.003,.096,.034,.001)
  label(a,.201,.012,.038,.052,.031,i?'B':'A',{ink:'#e2e5eb'}).rotation.set(pi/2,0,pi/2)
  label(a,.279,0,.001,.085,.076,i?'B':'A',{floor:true,ink:'#a4adb6'})
  for(const k of [-1,1])for(const j of [-1,1]){
    box(a,safety,k*.199,j*.197,.0006,.055,.006,.001)
    box(a,safety,k*.224,j*.176,.0006,.006,.045,.001)
  }
 }
 fixed(p)
}
function billet(scene){
 const p=group(scene)
 box(p,steel,0,0,-.037,.166,.112,.022,.005)
 box(p,orange,0,0,-.002,.174,.111,.065,.006)
 box(p,alum,0,0,.037,.167,.111,.022,.004)
 for(let i of [-1,1])for(let j of [-1,1])bolt(p,.066*i,.037*j,.048,.006,'z',1,iron)
 cyl(p,graphite,0,0,.048,.038,.0015)
 ring(p,chrome,0,0,.05,.036,.002)
 cyl(p,iron,0,0,.049,.029,.001)
 cyl(p,black,0,0,.05,.025,.001)
 for(let j of [-1,1])box(p,paint,.087*j,0,0,.003,.066,.03,.001)
 fixed(p);return p
}
function liveCable(scene,r,m){
 const path=new T.CatmullRomCurve3([vec(),vec(1,0,0)])
 const o=mesh(scene,new T.TubeGeometry(path,48,r,12,false),m)
 o.frustumCulled=false
 return (...pts)=>{
   path.points=pts;path.updateArcLengths()
   const frames=path.computeFrenetFrames(48,false),g=o.geometry.attributes
   for(let i=0;i<=48;i++){
     let center=path.getPointAt(i/48)
     for(let j=0;j<=12;j++){
      const q=j*TAU/12,n=frames.normals[i].clone().multiplyScalar(-Math.cos(q)).addScaledVector(frames.binormals[i],Math.sin(q))
      const ndx=i*13+j
      g.normal.setXYZ(ndx,n.x,n.y,n.z)
      g.position.setXYZ(ndx,center.x+r*n.x,center.y+r*n.y,center.z+r*n.z)
     }
   }
   g.position.needsUpdate=g.normal.needsUpdate=true
 }
}
export function robot(scene){
 baseModel(scene);fixtures(scene)
 const block=billet(scene)
 const j1=group(scene);turret(j1)
 const j2=group(j1,x0,0,z0);upper(j2)
 const j3=group(j2,0,0,L);elbowHousing(j3)
 const j4=group(j3);fore(j4)
 const j5=group(j4,M);pitch(j5)
 const j6=group(j5);const fingers=tool(j6)
 const cables=[liveCable(scene,.018,rubber),liveCable(scene,.009,black),liveCable(scene,.005,blue),liveCable(scene,.022,rubber)]
 const at=(p,x,y,z)=>vec(x,y,z).applyMatrix4(p.matrixWorld)
 function set(q,g){
   j1.rotation.z=q[0]*rad;j2.rotation.y=q[1]*rad;j3.rotation.y=q[2]*rad;j4.rotation.x=q[3]*rad;j5.rotation.y=q[4]*rad;j6.rotation.x=q[5]*rad
   fingers[0].position.y=-.0765-(1-g)*.041
   fingers[1].position.y=-fingers[0].position.y
   j1.updateMatrixWorld(true)
   for(let i=0;i<3;i++){
    const b=i*.027-.003
    const turn=(x,r,t)=>vec(x,b,r).applyAxisAngle(vec(1,0,0),q[3]*rad*t).applyMatrix4(j3.matrixWorld)
    const low=1-Math.min(1,Math.abs(q[3])/180)*.245
    cables[i](at(j3,.103,b,.166),turn(.126,(.261-i*.023)*low,.04),turn(.23,(.33-i*.031)*low,.19),turn(.35,(.35-i*.034)*low,.43),turn(.472,(.32-i*.032)*low,.69),turn(.554,(.256-i*.023)*low,.9),at(j4,.593,b-.013,.176),at(j4,.593,b-.013,.14))
   }
   cables[3](at(j1,-.149,-.036,.327),at(j1,-.231,-.052,.36),at(j1,-.269,-.107,.466),at(j2,-.222,-.139,.124),at(j2,-.134,-.141,.224))
 }
 return {block,set,flange:j6}
}

