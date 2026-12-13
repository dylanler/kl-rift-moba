import * as T from 'three'
import { batch,beam,box,brass,bronze,canvas,cylinder,gem,gilt,group,ink,light,mesh,midnight,oval,PI,pool,random,ring,sweep,TAU,texture } from './craft'

const wood='#793622',warm=light('#ffb946',3.2)
const rand=random(487)
function marquee(title:string){
  const c=canvas(768,208)
  c.fillStyle='#0e0c23';c.fillRect(0,0,768,208)
  c.strokeStyle='#fa217e';c.lineWidth=10;c.shadowColor='#ff0874';c.shadowBlur=18
  c.beginPath();c.roundRect(10,10,748,188,28);c.stroke()
  c.strokeStyle='#ffa4cf';c.lineWidth=4;c.stroke()
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 145px sans-serif'
  c.fillStyle='#ff4489'
  c.shadowBlur=37;c.fillText(title,449,117,544)
  c.shadowBlur=18;c.fillStyle='#ffadd3';c.fillText(title,449,117,544)
  c.lineWidth=8;c.shadowColor='#00edff';c.strokeStyle='#2cfbff'
  c.beginPath();c.roundRect(47,79,85,71,12)
  c.moveTo(132,88);c.bezierCurveTo(165,85,165,135,132,131)
  c.moveTo(33,163);c.lineTo(147,163)
  for(let i=0;i<3;i++){
    const x=66+i*23;c.moveTo(x,65);c.bezierCurveTo(x-12,42,x+12,45,x,28)
  }
  c.stroke()
  return new T.MeshBasicMaterial({map:texture(c),color:new T.Color(3.8,2,2.5)})
}
function flag(){
  const c=canvas(512,256)
  for(let i=0;i<14;i++){
    c.fillStyle=i%2?'#fffdf0':'#ec1636';c.fillRect(0,i*256/14,512,19)
  }
  c.fillStyle='#121578';c.fillRect(0,0,256,147)
  c.fillStyle='#ffd324';c.beginPath();c.arc(110,73,57,0,TAU);c.fill()
  c.fillStyle='#121578';c.beginPath();c.arc(123,73,51,0,TAU);c.fill()
  c.fillStyle='#ffd324';c.beginPath()
  for(let i=0;i<28;i++){
    const r=i%2?18:46
    c.lineTo(166+r*Math.sin(i*PI/14),73+r*Math.cos(i*PI/14))
  }
  c.fill()
  return new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide})
}
function lantern(){
  const o=new T.Group()
  cylinder(o,bronze,0,-5,0,.62,.62,10)
  oval(o,light('#ff2b07',2.8),0,-18,0,7.9,10.5,7.9)
  for(let i=-3;i<=3;i++)ring(o,light('#ff8516',2),0,-18+i*2.38,0,7.8*Math.sqrt(1-(i*.23)**2),.45,14)
  for(const y of [-8,-28])cylinder(o,brass,0,y,0,4,4,2)
  cylinder(o,'#ed2424',0,-33,0,1,1.9,9)
  oval(o,gilt,0,-30,0,1.75)
  return batch(o)
}
function stall(parent:T.Group,name:string){
  const o=group(parent)
  // Wood piles and an open-sided counter on a timber jetty.
  for(let i=-7;i<=7;i++)box(o,i%2?'#74362c':'#995434',i*11,-2,0,10.65,4,118)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      cylinder(o,wood,s*78,-7,t*56,4,5,38)
      cylinder(o,gilt,s*78,12,t*56,4.6,4.6,2)
    }
    box(o,wood,s*55,31,-6,4,65,54)
    box(o,bronze,s*55,31,19,4.4,66,4.4)
    box(o,warm,s*52,40,15,1.5,29,2)
  }
  box(o,wood,0,31,-32,116,62,4)
  box(o,light('#ff8f22',1.86),0,40,-29,103,32,2)
  box(o,ink,0,26,-12,112,45,22)
  box(o,wood,0,12,19,110,24,9)
  box(o,bronze,0,14,24,108,18,1.2)
  for(let i=-8;i<=8;i++){
    const x=i*6
    box(o,wood,x,13,25,3.6,21,1.5)
    box(o,midnight,x,40,-25,.58,30,1)
    for(let j=0;j<2;j++){
      const h=5+rand()*5
      cylinder(o,[midnight,bronze,gilt,'#5b9768'][Math.floor(rand()*4)],x,27+14*j+h*.5,-22,1.8,1.95,h)
      cylinder(o,brass,x,27+14*j+h,-22,1,1,2)
    }
  }
  for(const y of [26,40])box(o,wood,0,y,-21,109,2,14)
  box(o,midnight,0,25,19,116,4,19,1)
  box(o,brass,0,26,29,117,1,1)
  box(o,warm,0,23.4,28,110,.8,1)
  for(let i=0;i<3;i++){
    const x=-30+i*30
    cylinder(o,'#d71623',x,14,44,8,8,3,14)
    ring(o,'#e22e25',x,5,44,6,.75,12)
    for(const s of [-1,1])for(const d of [-1,1])beam(o,'#cc1221',[x+s*5,0,44+d*5],[x+s*3,13,44+d*3],1.2)
    cylinder(o,gilt,x,30,18,2.6,2.4,6)
    cylinder(o,'#fff5bf',x,33,18,2.45,2.45,1)
    oval(o,bronze,x+9,27.6,21,5,.8,5)
    oval(o,'#ffd274',x+9,28.6,21,4.6,.8,4.6)
  }
  for(let i=0;i<3;i++){
    box(o,midnight,37,39,10+i*6,22,1,5)
    cylinder(o,brass,-39+i*7,32,19,3.6,3.6,9)
    oval(o,gilt,-39+i*7,37,19,3.7,.85,3.7)
  }
  for(let i=-6;i<=6;i++){
    const x=i*10,col=i%2?'#e32e31':'#ffdf99'
    box(o,col,x,63,2,10.1,3,82).rotation.x=.27
    box(o,col,x,51,41,10.1,5,2)
    oval(o,col,x,49,41,5,2.6,1)
  }
  box(o,ink,0,83,14,112,33,6,2)
  const sign=mesh(o,new T.PlaneGeometry(109,30),marquee(name),0,83,22)
  sign.rotation.x=-.25
  for(const x of [-48,48])box(o,brass,x,65,14,3,16,4)
  batch(o)
  pool(o,0,.4,22,164,96,'#ff8a19',.38)
  pool(o,0,.5,-4,156,164,'#ff2b54',.26)
  const pendants=[-57,57].map(x=>{
    const obj=lantern();obj.position.set(x,55,39);o.add(obj)
    return obj
  })
  const glow=new T.PointLight(0xff9a48,3560,68,1.8)
  glow.position.set(0,43,18);o.add(glow)
  return {o,pendants}
}

function palm(parent:T.Group,x:number,z:number,h:number){
  const trunk=group(parent,x,-33,z)
  const bend=rand()*19-9
  sweep(trunk,wood,[[0,0,0],[bend,h*.6,2],[0,h,0]],[6,4,3])
  for(let i=0;i<13;i++){
    const frond=group(trunk,0,h,0)
    frond.rotation.y=i*2.4;frond.rotation.z=rand()*.52-.27
    const scale=(.5+rand()*.47)*Math.min(h/72,1.25)
    frond.scale.setScalar(scale)
    const col=['#154738','#238563','#0f655a','#174957'][i%4]
    const mid=(t:number):[number,number,number]=>[78*t,78*t-107*t*t,0]
    const positions:number[]=[],colors:number[]=[],uv:number[]=[]
    function leaf(p:number[],f:number){
      positions.push(...p)
      colors.push(...new T.Color(col).multiplyScalar(f).toArray())
      uv.push(p[0]*.02,p[1]*.02)
    }
    for(let j=0;j<17;j++){
      const t=j/17, a=mid(t),b=mid(t+.067)
      const w=(4+10*Math.sin(t*PI))*(.8+rand()*.36)
      for(const s of [-1,1]){
        const tip=mid(t+.16)
        const end=[tip[0],tip[1]-w*.62,s*w]
        const edge=[tip[0]+4,tip[1]-w*.54,s*w*.87]
        leaf(a,1.24);leaf(b,1.3);leaf(end,.53)
        leaf(b,1.3);leaf(edge,.74);leaf(end,.53)
      }
    }
    const g=new T.BufferGeometry()
    for(const [key,array,n] of [['position',positions,3],['color',colors,3],['uv',uv,2]] as const)g.setAttribute(key,new T.Float32BufferAttribute(array,n))
    g.computeVertexNormals()
    mesh(frond,g,leafMaterial)
    sweep(frond,col,[mid(0),mid(.5),mid(1.1)],[1.4,1,.12],1,4)
  }
  batch(trunk)
}
const leafMaterial=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.74})
function lilies(parent:T.Group,x:number,z:number){
  const bed=group(parent,x,-35, z)
  for(let i=0;i<14;i++){
    const x=rand()*97-42,z=rand()*51-25,r=5+rand()*9
    const leaf=cylinder(bed,i%2?'#16827a':'#1b7050',x,0,z,r,r,.7)
    leaf.rotation.z=rand()*.13
    if(i%5===1){
      for(let k=0;k<7;k++){
        const petal=group(bed,x,2,z);petal.rotation.y=k*TAU/7
        oval(petal,k%2?'#ff638c':'#ff9ccf',2.6,1,0,4.5,1.6,2.3).rotation.z=.66
      }
      oval(bed,warm,x,5,z,2)
    }
  }
  batch(bed)
}
export function market(scene:T.Scene){
  const bank=group(scene)
  const {o,pendants}=stall(bank,'MAMAK')
  o.position.set(137,-24,355);o.rotation.y=-.3
  const pole=group(o,69,0,-5)
  cylinder(pole,gilt,0,48,0,.8,1,96)
  const cloth=mesh(pole,new T.PlaneGeometry(37,18.5,18,3),flag(),18.5,83,0)
  cloth.rotation.x=-.24
  const vertices=cloth.geometry.attributes.position
  for(const [x,z,h] of [[289,401,140],[280,374,65],[103,544,61],[-61,312,82],[-236,296,56],[-177,339,97],
    [-480,-273,42],[-493,-202,65],[-548,-302,80],[550,-264,42],[575,-252,90],[-335,362,111],[615,289,89],[734,398,64]])palm(bank,x,z,h)
  for(const [x,z] of [[22,325],[249,273],[-232,-302],[-337,-260],[-72,404],[-162,269],[526,337],[719,288],[-744,-289],[-829,-268]])lilies(bank,x,z)
  return (t:number)=>{
    pendants.forEach((p,i)=>{p.rotation.z=.14*Math.sin(t*1.7+i*.9)})
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i)+18.5
      vertices.setZ(i,x*.09*Math.sin(t*4.5-x*.34))
    }
    vertices.needsUpdate=true
  }
}
