import * as T from 'three'
// Contact shading. Reconstruct positions in view space from the primary depth buffer.
export function finish(renderer,scene,camera){
 const gl=renderer.getContext()
 const simple=()=>renderer.render(scene,camera)
 if(!gl.getExtension('EXT_color_buffer_float')||!gl.getExtension('OES_texture_float_linear'))return simple
 const supported=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES)
 if(!supported.length)return simple
 const depth=new T.DepthTexture(1,1)
 const rt=new T.WebGLRenderTarget(1,1,{depthTexture:depth,type:T.HalfFloatType,samples:Math.min(4,supported[0]),generateMipmaps:false})
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),sz=new T.Vector2(1,1)
 const m=new T.ShaderMaterial({
  uniforms:{tex:{value:rt.texture},zTex:{value:depth},sz:{value:sz},invProj:{value:camera.projectionMatrixInverse}},
  vertexShader:`varying vec2 v;
  void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;
  uniform sampler2D tex,zTex;
  uniform vec2 sz;
  uniform mat4 invProj;
  vec3 pos(vec2 st){
   vec4 h=invProj*vec4(2.*vec3(st,texture2D(zTex,st).x)-1.,1.);
   return h.xyz/h.w;
  }
  vec3 diff(vec3 p,vec2 stepUV){
   vec3 a=pos(v+stepUV)-p,b=p-pos(v-stepUV);
   return abs(a.z)<abs(b.z)?a:b;
  }
  void main(){
   vec3 p=pos(v),c=texture2D(tex,v).rgb;
   float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   if(p.z>-7.0){
    vec3 n=normalize(cross(diff(p,vec2(1./sz.x,0.)),diff(p,vec2(0.,1./sz.y))));
    float d=6.28318*noise,ao=0.;
    vec2 a=vec2(cos(d),sin(d));
    float metric=1./max(.025,-p.z)*1.74;
    for(int i=0;i<20;i++){
     float k=(float(i)+.55)/20.;
     vec2 offset=a*(1.65+sz.y*metric*(.122*k*k))/sz;
     vec3 nearP=pos(v+offset),delta=nearP-p;
     float l=length(delta);
     float face=max(0.,dot(n,delta)/max(l,.0001)-.098);
     ao+=face*(1.-smoothstep(.012,.154,l));
     a=mat2(-.73737,.67549,-.67549,-.73737)*a;
    }
    float f=1.-smoothstep(5.,7.,-p.z);
    c*=mix(1.,max(.20,exp(-ao*.235)),f);
   }
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb+=(noise-.5)*.009;
  }`,
  depthTest:false,depthWrite:false
 })
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),m))
 return ()=>{
  renderer.getDrawingBufferSize(sz);rt.setSize(sz.x,sz.y)
  renderer.setRenderTarget(rt);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(screen,ortho)
 }
}
