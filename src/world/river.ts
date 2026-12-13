import * as T from 'three'
import { canvas,grain,random,texture,TAU } from './craft'

// Distant skyline matte, in screen-aligned coordinates. A separate reflection sample
// keeps the windows, bridge LEDs and the ripples below them registered as the camera moves.
function skyline(){
  const c=canvas(4096,1024),rand=random(6383)
  c.scale(2,2);c.translate(336,275)
  function rect(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function haze(x:number,y:number,r:number,color:string,sy=1){
    c.save();c.translate(x,y);c.scale(1,sy)
    const g=c.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore()
  }
  const sky=c.createLinearGradient(0,-120,0,205)
  for(const [i,col] of ['#040f25','#102956','#3e468e','#965197','#f88199'].entries())sky.addColorStop(i/4,col)
  c.fillStyle=sky;c.fillRect(-336,-275,2048,512)
  haze(280,100,210,'#288cff88')
  for(let i=0;i<230;i++)haze(rand()*1350-155,rand()*170-25,rand()*95+10,rand()<.5?'#66b8fd20':'#04195228',.08)
  for(let i=0;i<350;i++)rect(rand()*1500-250,rand()*302-180,1,1,'#d9e5fc99')
  const colors=['#37eaff','#fa54cf','#ffcc8d','#9dbdfa','#3583fa','#c5f9f8']
  for(let l=0;l<3;l++){
    for(let x=-335;x<1700;){
      const w=10+rand()*22,h=15+rand()*(100-l*20),y=208-h
      rect(x,y,w,h,['#5f5586','#272d68','#101942'][l])
      rect(x,y,w*.38,h,'#03073048')
      const color=colors[Math.floor(rand()*colors.length)]
      rect(x,y,w,1,color)
      if(rand()<.44){
        rect(x+3,y-8,w-6,8,'#1b2455')
        rect(x+6,y-16,1,11,'#122253');rect(x+6,y-16,1,1,'#ff7388')
      }
      if(rand()<.3)rect(x+2,y,1,h,color)
      for(let a=2;a<w-2;a+=3)for(let b=3;b<h;b+=4){
        if(rand()>.47)rect(x+a,y+b,1+rand(),1.4,rand()>.6?color+'99':'#63aeff80')
      }
      x+=w+rand()*7
    }
    haze(285,170,470,l===2?'#1796de44':'#3c4e9778',.22)
    if(l===0){
      // Menara Kuala Lumpur
      const x=456
      rect(x-2,85,4,113,'#171c4b');rect(x-1,38,2,73,'#ffeaae')
      rect(x,18,.8,22,'#ffd1df');haze(x,19,4,'#ff2266')
      for(let j=0;j<25;j++){
        const r=5+6*Math.sin(Math.PI*j/25)
        rect(x-r,65+j,r*2,1,j%4===0?'#ffc6a3':j>10?'#dd4e8e':'#242359')
      }
      haze(x,78,18,'#ff97ad77')
    }
  }
  for(const x of [260,326]){
    haze(x,108,49,'#00d8ff6a',2.2)
    rect(x-.65,12,1.3,53,'#c2faff')
    for(let i=0;i<5;i++)rect(x-i*.51-1,22+5*i,i+2,2,'#c0f3ff')
    const beacon=c.createRadialGradient(x,12,0,x,12,6)
    beacon.addColorStop(0,'#fff3fa');beacon.addColorStop(.3,'#ff6298');beacon.addColorStop(1,'#f3438900')
    c.fillStyle=beacon;c.fillRect(x-6,6,12,12)
    for(let i=0;i<81;i++){
      const y=38+i*2.05
      const r=i<6?3+i*.7:i<11?8:i<16?10:i<25?12:i<41?14:i<58?16:18
      rect(x-r,y,r*2,2.2,'#152951')
      for(const [a,w,col] of [[-1,.19,'#a1f7ff'],[-.81,.27,'#4ab6e8'],[-.54,.22,'#2363ba'],[-.32,.27,'#9dedff'],[-.05,.32,'#3097d4'],[.27,.28,'#105296'],[.55,.26,'#3688db'],[.81,.19,'#96eeff']] as const){
        rect(x+a*r,y,r*w,i<15?1.7:1.06,col)
        rect(x+a*r,y,1,2.1,col)
        if(rand()<.1)rect(x+a*r,y,r*w,1.5,'#fcfffd')
      }
      if([6,11,16,25,41,58].includes(i))rect(x-r-1,y,r*2+2,2,'#cdfbff')
    }
    haze(x,52,19,'#95fdff6f',1.7)
  }
  rect(273,119,40,6,'#1b3153')
  for(let i=0;i<3;i++)rect(273,119+3*i,40,1,'#b8f6ff')
  for(let i=0;i<12;i++)rect(276+i*3,119,1,6,'#adfeff')
  for(let i=0;i<19;i++){
    rect(293-i,125+i,1.4,1.2,'#81bbeb');rect(293+i,125+i,1.4,1.2,'#81bbeb')
  }
  haze(291,179,180,'#5faae650',.4)
  for(let i=0;i<900;i++)rect(rand()*1600-285,185+rand()*17,2,1.6,colors[i%6])
  rect(-336,202,2048,35,'#061334')
  for(let i=0;i<150;i++)rect(rand()*1500-245,203,2+rand()*10,1.2,'#93dbff')
  // Interlaced Saloma Link ribbons, seen across the water.
  const led=(fn:(t:number)=>[number,number],col:string,w:number)=>{
    c.lineWidth=w;c.strokeStyle=col;c.beginPath()
    for(let i=0;i<=120;i++)c.lineTo(...fn(i/120))
    c.stroke()
  }
  const spans=[[-245,18,81],[18,198,102],[198,426,44],[426,603,86],[603,820,103]]
  for(const [a,b,h] of spans){
    const curve=(t:number,k:number):[number,number]=>[a+(b-a)*t+Math.sin(Math.PI*t)*k*19,
      222-h*Math.pow(Math.sin(Math.PI*t),.77)*(1+k*.41*Math.cos(t*Math.PI))-(1-k*k)*5]
    led(t=>[a+(b-a)*t,213],'#0a163a',16)
    for(let i=0;i<2;i++)led(t=>[a+(b-a)*t,208+i*7],i?'#17b6e9':'#f075ae',1)
    for(let i=0;i<=40;i++){
      const t=i/40
      const [x,y]=curve(t,0)
      led(k=>[x,y+k*(210-y)],'#0d1b38aa',1)
    }
    for(let d=0;d<2;d++)for(let i=0;i<26;i++){
      const t=i/26, s=Math.min(1,t+.13)
      const A=curve(t,d?-1:1),B=curve(s,d?1:-1)
      led(k=>[A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k],d?'#fc52c7':'#30cbff',1.2)
    }
    for(let j=-1;j<=1;j+=2){
      const col=j===1?'#00eaff':'#ff27b4'
      led(t=>curve(t,j),'#0d1637',6)
      c.shadowColor=col;c.shadowBlur=13
      led(t=>curve(t,j),col,4)
      led(t=>curve(t,j),j===1?'#a9fbff':'#ffbadd',1.4)
      c.shadowBlur=0
    }
    rect(a-6,216,12,21,'#11152c')
    rect(a-9,213,18,5,'#122446')
    rect(a-9,214,18,1.5,'#1cd9fb')
  }
  return texture(c)
}
export function river(scene:T.Scene){
  const noise=grain(256,117)
  const map=new T.DataTexture(Uint8Array.from(noise,f=>Math.max(0,Math.min(255,f*83+128))),256,256,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  const uniforms={city:{value:skyline()},noise:{value:map},clock:{value:0},focus:{value:0},slope:{value:0}}
  const mat=new T.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec2 ground;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        ground=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 ground;
      uniform sampler2D city,noise;
      uniform float clock,focus,slope;
      float N(vec2 p){return texture2D(noise,p).r;}
      vec3 sky(vec2 p){return texture2D(city,vec2((p.x+336.)/2048.,(237.-p.y)/512.)).rgb;}
      float strip(float x,float center,float width){return max(0.,1.-abs(x-center)/width);}
      void main(){
        float x=ground.x+ground.y;
        float y=(ground.y-ground.x)*slope;
        vec2 uv=vec2(x+688.-focus*.88,y+384.+focus*slope+44.);
        float horizon=236.;
        if(uv.y<horizon && ground.y<0.){
          vec3 col=sky(uv);
          gl_FragColor=vec4(col*(.68+1.05*max(col.r,max(col.g,col.b))),1.);
          return;
        }
        float depth=uv.y-horizon;
        vec2 st=vec2(x*.00185,y*.016);
        float t=clock*.046;
        float wave=N(st+vec2(t,-t))*.64+N(st*3.6+vec2(-t,t))*.36;
        float wave2=N(st*.38+vec2(0.,t))-.5;
        float w=(wave-.5);
        vec2 shift=vec2(w*34.+wave2*16.,w*42.+wave2*36.);
        vec3 rgb=vec3(.003,.024,.068)*(wave+.5);
        if(ground.y<0.){
          vec2 samplePoint=vec2(uv.x,horizon-depth*.84)+shift*(.5+depth*.014);
          vec3 reflected=sky(vec2(samplePoint.x,clamp(samplePoint.y,-120.,235.)));
          rgb+=reflected*vec3(.56,.87,1.)*(.18+smoothstep(.38,.7,wave)*1.65)*exp(-depth*.009);
        }else{
          float u=x+shift.x*2.;
          float f=.13+smoothstep(.42,.71,wave)*1.3;
          rgb+=f*(vec3(.71,.014,.24)*strip(u,490.,55.)+vec3(.07,.43,.68)*strip(u,434.,59.)+
            vec3(.73,.24,.03)*strip(u,361.,22.)+vec3(.014,.22,.46)*strip(u,50.,92.));
        }
        float band=abs(ground.y)-164.;
        rgb+=vec3(.0,.26,.39)*exp(-abs(band-49.+shift.x)*.023)*(.3+wave*wave);
        rgb+=vec3(.43,.87,1.3)*smoothstep(.74,.87,wave);
        gl_FragColor=vec4(rgb,1.);
      }`
  })
  const water=new T.Mesh(new T.PlaneGeometry(6000,6000),mat)
  water.rotation.x=-Math.PI/2;water.position.y=-36;water.renderOrder=-1000
  scene.add(water)
  return (t:number,focus:number,slope:number)=>{
    uniforms.clock.value=t;uniforms.focus.value=focus;uniforms.slope.value=slope
  }
}
