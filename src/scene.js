import {finish} from './finish.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {robot} from './model.js'
import {vec,rad,fk,motion} from './kin.js'
export function createView(canvas,triad) {
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.02,90)
 camera.up.set(0,0,1)
 const render=new T.WebGLRenderer({antialias:true,canvas,alpha:false,powerPreference:'high-performance'})
 render.shadowMap.enabled=true;render.shadowMap.type=T.PCFShadowMap
 render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.04
 const sky=new T.Scene();sky.background=new T.Color(.136,.151,.176)
 function panel(x,y,z,w,h,b,warm=0){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(b*(1+warm*.12),b,b*(1-warm*.145)),side:T.DoubleSide}))
  m.position.set(x,y,z);m.lookAt(0,0,0);sky.add(m)
 }
 panel(0,0,6,13,10,.42)
 panel(0,0,-4,16,16,.048)
 panel(-4,-4,3,3.1,6,6.1,.35);panel(-3,-5,2,1.9,5,2.6)
 panel(-5,-.7,.4,1.02,7,1.75); panel(-5,2,.8,2,9,.052)
 panel(.2,-5,1.6,2.6,4.5,.049);panel(1,-5,.35,7,.68,1.45)
 panel(4,-3,2.5,1.26,6.9,3.5,-.6);panel(5,-1,1,.58,6,1.64)
 panel(4,3,2,5,2.6,4.9,-.9);panel(3,4,-1,3,2,.12)
 panel(-1.8,4,2.7,1.5,4,5);panel(-2,0,4,1.6,7,4.2)
 panel(1,0,4,.45,8,4.5);panel(1.75,0,4,.45,8,4.5)
 const pm=new T.PMREMGenerator(render),env=pm.fromScene(sky,0,.1,46,{size:128})
 scene.environment=env.texture;scene.environmentIntensity=.78
 sky.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});pm.dispose()
 scene.background=new T.Color(0x191d23);scene.fog=new T.FogExp2(0x191d23,.036)
 const key=new T.DirectionalLight(0xfff5e1,2.05)
 key.position.set(-1.6,-3.8,6);key.target.position.set(.35,0,.43);scene.add(key,key.target)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{left:-2.15,right:2.15,bottom:-2.15,top:2.15,near:1,far:13})
 key.shadow.bias=-.00014;key.shadow.normalBias=.002;key.shadow.radius=4.7
 const rim=new T.DirectionalLight(0xd7e8ff,2.2);rim.position.set(2.3,2.5,3.6);scene.add(rim)
 const glow=new T.DirectionalLight(0xffe5bc,.75);glow.position.set(2,-3,.3);scene.add(glow)
 const floorMat=new T.MeshStandardMaterial({color:0x454c56,metalness:.3,roughness:.76,envMapIntensity:.29})
 const grid={value:1.0}
 floorMat.onBeforeCompile=s=>{
  s.uniforms.grid=grid
  s.fragmentShader='uniform float grid;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 w = (vec4(-vViewPosition,1.) * viewMatrix).xyz + cameraPosition;
    vec2 uv = w.xy;
    float dist = length(uv-vec2(.42,.0));
    float f = exp(-.53*dist*dist);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))-.5;
    vec2 c=uv*5.;
    vec2 line=abs(fract(c-.5)-.5) / max(fwidth(c),vec2(.00001));
    float g=1.-min(min(line.x,line.y),1.);
    vec2 k=abs(fract(uv-.5)-.5)/max(fwidth(uv),vec2(.00001));
    float g2=1.-min(min(k.x,k.y),1.);
    float crosshair=(1.-smoothstep(.8,1.8,min(k.x,k.y)))*(1.-smoothstep(4.,6.,max(k.x,k.y)));
    float ao=1.;
    vec2 dd=abs(uv)-vec2(.255,.25);
    ao*=1.-.86*exp(-length(max(dd,0.))*24.);
    vec2 ee=abs(vec2(uv.x-.79,abs(uv.y)-.34))-vec2(.195,.176);
    ao*=1.-.83*exp(-length(max(ee,0.))*33.);
    float gv=(.019*g+.016*g2+.061*crosshair)*grid;
    outgoingLight=(outgoingLight*(.315*f+.045)+vec3(.011,.014,.019)+gv*vec3(.69,.82,1.)*exp(-.117*dist*dist))*ao;
    outgoingLight+=grain*(f*.005+.0016);
    #include <opaque_fragment>`)
 }
 const floor=new T.Mesh(new T.PlaneGeometry(100,100),floorMat);floor.receiveShadow=true;scene.add(floor)
 const arm=robot(scene)
 let dirty=true,tracking=false
 const controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.dampingFactor=.12;controls.maxPolarAngle=Math.PI*.494;controls.minDistance=.39;controls.maxDistance=9
 controls.minPolarAngle=.002;controls.zoomSpeed=1.22;controls.screenSpacePanning=true
 controls.addEventListener('change',()=>{dirty=true})
 const ctx=triad.getContext('2d')
 function axes(){
  const inv=camera.quaternion.clone().invert(),axes=[[vec(1,0,0),'X','#ed7e72'],[vec(0,1,0),'Y','#82cb9c'],[vec(0,0,1),'Z','#78adff']]
  ctx.clearRect(0,0,200,200);ctx.lineWidth=3.3;ctx.lineCap='round'
  for(const [v] of axes)v.applyQuaternion(inv)
  for(let [v,l,c] of axes.sort((a,b)=>a[0].z-b[0].z)){
    ctx.strokeStyle=ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(100,100);ctx.lineTo(100+v.x*53,100-v.y*53);ctx.stroke()
    ctx.beginPath();ctx.arc(100+v.x*53,100-v.y*53,4,0,Math.PI*2);ctx.fill()
    ctx.font='bold 24px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(l,100+v.x*74,100-v.y*74)
  }
  ctx.fillStyle='#c2cad4';ctx.beginPath();ctx.arc(100,100,6,0,Math.PI*2);ctx.fill()
 }
 let view='iso',dist=3.59,initialized=false
 function orient(mode='iso'){
  const dir={iso:vec(.55,-1,.465),front:vec(0,-1,.021),side:vec(1,0,.06),top:vec(0,-.003,1),tool:vec(.56,-1,.45)}[mode]
  view=mode;tracking=mode==='tool'
  controls.target.set(.377,0,canvas.clientWidth<591?.599:.612)
  if(view==='side')controls.target.x=.31
  if(view==='top')controls.target.z=.25
  if(tracking)controls.target.copy(arm.flange.localToWorld(vec(.284,0,0)))
  camera.position.copy(controls.target).addScaledVector(dir.normalize(),tracking?1.26:dist)
  controls.update();dirty=true
 }
 function resize(){
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  const old=dist;camera.aspect=w/h
  dist=Math.max(w<591?4.32:3.96,3.55/camera.aspect)
  camera.updateProjectionMatrix()
  render.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(3600000/(w*h))))
  render.setSize(w,h,false)
  if(!initialized){orient();initialized=true}
  else if(!tracking)camera.position.sub(controls.target).multiplyScalar(dist/old).add(controls.target)
  dirty=true
 }
 new ResizeObserver(resize).observe(canvas)
 resize()
 const shaded=finish(render,scene,camera)
 function draw(){
  if(tracking){const t=arm.flange.localToWorld(vec(.284,0,0));camera.position.add(t.clone().sub(controls.target));controls.target.copy(t)}
  controls.update()
  if(!dirty)return
  shaded();axes();dirty=false
 }
 let path=null
 function showPath(program,on){
  if(path){scene.remove(path);path.geometry.dispose();path.material.dispose();path=null}
  if(on && program.length>1){
   const pts=[]
   for(let k=1;k<program.length;k++)for(let i=0;i<=32;i++){
     const t=program[k-1].t+(program[k].t-program[k-1].t)*i/32
     pts.push(fk(motion(program,t).q).p)
   }
   path=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineDashedMaterial({color:0xffd068,dashSize:.022,gapSize:.012,transparent:true,opacity:.92,toneMapped:false}))
   path.computeLineDistances();scene.add(path)
  }
  dirty=true
 }
 function update(q,g,p,rot){
  arm.set(q,g);arm.block.position.copy(p);arm.block.quaternion.copy(rot);dirty=true
 }
 return {draw,orient,update,showPath,grid(on){grid.value=+on;dirty=true},get mode(){return view}}
}
