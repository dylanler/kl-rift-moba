import * as T from 'three'
import { canvas,texture } from './craft'

// A twilight dome with reflected shopfronts and long soft highlights for polished metal.
function dusk(renderer:T.WebGLRenderer){
  const ctx=canvas(512,256)
  const sky=ctx.createLinearGradient(0,0,0,256)
  for(const [i,c] of ['#85baff','#284887','#e3929c','#423654','#0f2549','#020d28'].entries())sky.addColorStop(i/5,c)
  ctx.fillStyle=sky;ctx.fillRect(0,0,512,256)
  for(const [x,y,w,h,tint] of [[40,68,55,13,'#78faff'],[173,44,95,25,'#fff4db'],[320,91,46,18,'#ff65b7'],[455,60,20,40,'#72c9ff']] as const){
    ctx.fillStyle=tint;ctx.fillRect(x,y,w,h)
  }
  const env=texture(ctx)
  env.mapping=T.EquirectangularReflectionMapping
  const baker=new T.PMREMGenerator(renderer)
  const result=baker.fromEquirectangular(env)
  env.dispose();baker.dispose()
  return result.texture
}
const vertexShader=`
  varying vec2 vUv;
  void main() { vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`
function pass(fragmentShader:string,uniforms:Record<string,T.IUniform>){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,vertexShader,
    fragmentShader:'varying vec2 vUv; uniform sampler2D hdr;\n'+fragmentShader
  }))
}

// RenderKit order: linear HDR scene, extract bright pixels, bloom pyramid, filmic output.
// The UI is composited separately at native resolution and never passes through the grade.
export class Lighting {
  readonly renderer:T.WebGLRenderer
  readonly scene=new T.Scene()
  private sun=new T.DirectionalLight(0xffe0bf,2.13)
  private hdr=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4})
  private highlights=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  private pick=pass(`
    void main(){
      vec3 col=texture2D(hdr,vUv).rgb;
      float peak=max(max(col.r,col.g),col.b);
      gl_FragColor=vec4(min(col,vec3(12.))*smoothstep(.84,1.65,peak),1.);
    }`,{hdr:{value:this.hdr.texture}})
  private output=pass(`
    uniform sampler2D highlights;
    uniform vec2 pixel;
    uniform bool capture;
    vec3 blur(float mip){
      vec2 d=pixel*exp2(mip)*1.3;
      return .25*(textureLod(highlights,vUv+d,mip).rgb+textureLod(highlights,vUv-d,mip).rgb
         +textureLod(highlights,vUv+vec2(d.x,-d.y),mip).rgb+textureLod(highlights,vUv-vec2(d.x,-d.y),mip).rgb);
    }
    void main(){
      vec4 source=texture2D(hdr,vUv);
      vec3 c=source.rgb;
      vec3 bloom=blur(1.)*.21+blur(2.6)*.27+blur(4.4)*.28;
      vec2 pos=2.*vUv-1.;
      c=(c+bloom)*(capture?1.:1.-.13*dot(pos,pos));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722))),gl_FragColor.rgb,1.12);
      #include <colorspace_fragment>
      if(capture){
        float opacity=max(source.a,min(1.,max(max(gl_FragColor.r,gl_FragColor.g),gl_FragColor.b)));
        gl_FragColor=vec4(gl_FragColor.rgb/max(.001,opacity),opacity);
      }
    }`,{hdr:{value:this.hdr.texture},highlights:{value:this.highlights.texture},pixel:{value:new T.Vector2()},capture:{value:false}})
  constructor(target:HTMLCanvasElement,capture=false){
    this.output.material.uniforms.capture.value=capture
    const renderer=this.renderer=new T.WebGLRenderer({canvas:target,alpha:capture,premultipliedAlpha:!capture,powerPreference:'high-performance'})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=1.02
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    this.scene.environment=dusk(renderer)
    this.scene.environmentIntensity=1.04
    const {sun,scene}=this
    sun.castShadow=true
    sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-625,right:625,top:510,bottom:-510,near:20,far:2150})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.0003;sun.shadow.normalBias=.53;sun.shadow.radius=3.2
    const rim=new T.DirectionalLight(0x68c2ff,1.7)
    rim.position.set(470,285,-55)
    const fill=new T.DirectionalLight(0xb9aeff,.78)
    fill.position.set(-200,55,280)
    scene.add(sun,sun.target,rim,fill)
  }
  resize(w:number,h:number,dpr:number){
    this.renderer.setPixelRatio(dpr)
    this.renderer.setSize(w,h,false)
    const {width,height}=this.renderer.domElement
    this.hdr.setSize(width,height)
    this.highlights.setSize(Math.ceil(width/2),Math.ceil(height/2))
    this.output.material.uniforms.pixel.value.set(1/width,1/height)
  }
  render(camera:T.Camera,x:number){
    const {renderer,sun}=this
    // Snap the shadow camera to light-space texels to keep bevels stable while panning.
    const snap=Math.round(x*2048/1250)*1250/2048
    sun.target.position.x=snap
    sun.position.set(snap-530,860,-280)
    renderer.setRenderTarget(this.hdr)
    renderer.render(this.scene,camera)
    renderer.setRenderTarget(this.highlights)
    renderer.render(this.pick,camera)
    renderer.setRenderTarget(null)
    renderer.render(this.output,camera)
  }
}
