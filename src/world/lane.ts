import * as T from 'three'
import { alloy,batch,beam,box,brass,bronze,canvas,cylinder,gem,gilt,grain,group,ink,light,mesh,midnight,oval,PI,pool,random,ring,TAU,texture } from './craft'

function slate(){
  const n=1024,rand=random(16),c=canvas(n),h=canvas(n)
  c.fillStyle='#121b34';c.fillRect(0,0,n,n)
  h.fillStyle='#141414';h.fillRect(0,0,n,n)
  const rough=canvas(n),normals=canvas(n)
  for(let row=0;row<8;row++)for(let col=-1;col<6;col++){
    const x=(col+(row%2)*.5)*n/6,y=row*128
    const l=x+1,t=y+1,r=x+n/6-1,b=y+127
    const tile=new Path2D()
    tile.moveTo(l+2,t);tile.lineTo(r-2-rand()*5,t);tile.lineTo(r,t+2+rand()*5)
    tile.lineTo(r,b-2);tile.lineTo(r-2,b);tile.lineTo(l+2+rand()*4,b);tile.lineTo(l,b-2-rand()*4)
    tile.lineTo(l,t+3);tile.closePath()
    const shade=rand()*17,high=129+rand()*20
    c.fillStyle='rgb('+(48+shade)+','+(61+shade)+','+(89+shade)+')'
    c.fill(tile)
    h.fillStyle='rgb('+high+',0,0)';h.fill(tile)
    c.save();c.clip(tile)
    c.translate(2,2);c.strokeStyle='#11152a88';c.lineWidth=4;c.stroke(tile)
    c.translate(-3.5,-3.5);c.strokeStyle='#8facc388';c.lineWidth=3;c.stroke(tile)
    c.restore()
    h.strokeStyle='#550000';h.lineWidth=2;h.stroke(tile)
    if(rand()<.32){
      const crack=new Path2D()
      let xx=x+rand()*120,yy=t
      crack.moveTo(xx,yy)
      for(let k=0;k<7;k++){xx+=rand()*14-4;yy+=rand()*11;crack.lineTo(xx,yy)}
      c.strokeStyle='#0a15273d';c.lineWidth=1.5;c.stroke(crack)
      h.strokeStyle='#640000';h.lineWidth=1;h.stroke(crack)
    }
  }
  const a=c.getImageData(0,0,n,n),b=h.getImageData(0,0,n,n)
  const r=rough.createImageData(n,n),nm=normals.createImageData(n,n)
  const noise=grain(n,17),heights=new Float32Array(n*n)
  for(let i=0;i<n*n;i++){
    const k=i*4, f=noise[i],wet=Math.max(0,Math.min(1,(noise[(i*17)%(n*n)]*.22+f-.19)*7))
    const patina=f*24+rand()*12-6-wet*13
    for(let j=0;j<3;j++)a.data[k+j]+=patina
    r.data.set([0,157-wet*105+f*26+rand()*13,72-wet*22,255],k)
    heights[i]=b.data[k]*.53+f*66+rand()*3
  }
  for(let i=0;i<n*n;i++){
    const dx=heights[i%n===n-1?i-n+1:i+1]-heights[i]
    const dy=heights[(i+n)%(n*n)]-heights[i]
    nm.data.set([128-dx*2.8,128+dy*2.8,255,255],i*4)
  }
  c.putImageData(a,0,0);normals.putImageData(nm,0,0);rough.putImageData(r,0,0)
  const tiles=[texture(c),texture(normals,false),texture(rough,false)]
  for(const t of tiles)t.repeat.set(8,1)
  return new T.MeshStandardMaterial({map:tiles[0],normalMap:tiles[1],roughnessMap:tiles[2],
    roughness:.93,metalnessMap:tiles[2],metalness:.9})
}

function songket(){
  const c=canvas(1024)
  c.translate(512,512)
  const gold='#deb879',dark='#182738'
  const circle=(r:number,w:number,col=gold)=>{
    c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  circle(413,64,'#1c3046da')
  circle(439,7);circle(450,2);circle(385,5);circle(283,3);circle(121,4)
  circle(360,2,'#48ccd9')
  for(let i=0;i<32;i++){
    c.rotate(TAU/32)
    c.beginPath();c.moveTo(-40,413);c.lineTo(0,389);c.lineTo(40,413);c.lineTo(0,437);c.closePath()
    c.strokeStyle=gold;c.lineWidth=3;c.stroke()
    c.fillStyle=i%4?'#9d8660':'#63edf8'
    c.beginPath();c.arc(0,413,i%4?6:13,0,TAU);c.fill()
    if(i%4===0){
      c.beginPath();c.moveTo(-76,163);c.lineTo(0,337);c.lineTo(76,163);c.lineTo(0,92);c.closePath()
      c.lineWidth=14;c.strokeStyle=dark;c.stroke();c.strokeStyle=gold;c.lineWidth=6;c.stroke()
      c.beginPath();c.moveTo(-48,167);c.lineTo(0,283);c.lineTo(48,167);c.lineTo(0,115);c.closePath()
      c.fillStyle='#284455b0';c.fill();c.lineWidth=3;c.stroke()
      c.beginPath();c.moveTo(-18,187);c.lineTo(0,256);c.lineTo(18,187);c.lineTo(0,146);c.closePath()
      c.fillStyle=gold;c.fill()
      c.beginPath();c.moveTo(-25,447);c.lineTo(0,500);c.lineTo(25,447);c.lineTo(0,466);c.closePath();c.fill()
    }
  }
  for(let i=0;i<8;i++){
    c.rotate(TAU/8);c.beginPath();c.ellipse(0,58,16,49,0,0,TAU);c.fill()
  }
  const map=texture(c)
  return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.46,metalness:.53,emissiveMap:map,emissive:0xa58768,emissiveIntensity:.68})
}

const led=light('#20eafa',2),amber=light('#ff962e',4.3)
function lamp(parent:T.Group,x:number,z:number){
  const o=group(parent,x,0,z)
  box(o,midnight,0,1,0,22,5,22,1)
  box(o,brass,0,4,0,19,1.4,19)
  box(o,ink,0,13,0,16,18,16,1.4)
  for(let i=0;i<4;i++){
    const side=group(o);side.rotation.y=i*PI/2
    gem(side,brass,0,13,8,4.2,7,1)
    gem(side,led,0,13,8.8,2,4,.6)
  }
  box(o,brass,0,23,0,22,3,22,1)
  cylinder(o,bronze,0,26,0,7,10,4,8)
  cylinder(o,amber,0,34,0,8,6,13,8)
  cylinder(o,light('#ffe494',5),0,34,0,8.15,6.65,9,8)
  for(let j=0;j<8;j++){
    const v=j*TAU/8
    beam(o,bronze,[6*Math.cos(v),27,6*Math.sin(v)],[8.4*Math.cos(v),41,8.4*Math.sin(v)],.76)
  }
  cylinder(o,brass,0,41,0,10.5,9,2,8)
  cylinder(o,midnight,0,44,0,3,11,5,8)
  oval(o,gilt,0,47,0,2.8,2.8,2.8)
  cylinder(o,gilt,0,51,0,0,1.9,7,8)
  pool(o,0,.48,z>0?-13:13,115,150,'#ff943c',.38)
}
function edge(parent:T.Group,sign:number){
  const az=sign*154,root=group(parent,0,0,az)
  box(root,midnight,0,-25,0,2560,46,26)
  box(root,bronze,0,-11,sign*13,2560,2,1)
  box(root,led,0,-15,sign*13,2560,2,1)
  box(root,ink,0,1.3,0,2560,4,23)
  box(root,brass,0,3.5,0,2560,.9,21)
  box(root,midnight,0,5.5,0,2560,3,20)
  box(root,led,0,6,-8*sign,2560,1.5,1.8)
  box(root,ink,0,18,0,2560,3.5,6)
  box(root,brass,0,20,0,2560,1,5.4)
  for(const offset of [20,23,46,49]){
    box(root,offset%2?bronze:brass,0,.12,-sign*offset,2560,.22,.75)
  }
  for(let i=-6;i<=6;i++){
    const chunk=group(root,i*184+sign*21)
    lamp(chunk,0,0)
    box(chunk,ink,0,-33,0,26,68,28)
    box(chunk,brass,0,-19,0,27,3,29)
    box(chunk,midnight,0,-30,0,29,12,31,2)
    for(let j=0;j<8;j++){
      const x=11.5+j*23
      box(chunk,midnight,x,12,0,3,12,3)
      gem(chunk,brass,x,13,0,4,5,2)
      gem(chunk,bronze,x,.22,-sign*34,9,.32,6)
      gem(chunk,ink,x,.38,-sign*34,6,.3,4)
      if(j%2===0)gem(chunk,led,x,.55,-sign*34,2.4,.2,1.9)
    }
    batch(chunk)
  }
}
export function lane(scene:T.Scene){
  const surface=mesh(scene,new T.PlaneGeometry(2560,308),slate())
  surface.rotation.x=-PI/2;surface.castShadow=false
  const foil=songket()
  for(const x of [-820,0,820]){
    const emblem=mesh(scene,new T.PlaneGeometry(218,218),foil,x,.32,0)
    emblem.rotation.x=-PI/2;emblem.castShadow=false
  }
  const bridge=group(scene)
  for(const side of [1,-1])edge(bridge,side)
  // Thin copper borders and weathered scuppers along the length of the span.
  for(const side of [1,-1]){
    const z=side*139
    box(bridge,alloy('#b18d68'),0,1,z,2560,2,4)
    for(let i=-20;i<=20;i++)box(bridge,ink,i*57,1.5,z,4,2,4)
  }
}
