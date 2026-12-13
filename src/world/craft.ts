import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const PI=Math.PI, TAU=2*PI
export function random(seed:number){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
export function canvas(w:number,h=w){
  const surface=document.createElement('canvas')
  surface.width=w;surface.height=h
  return surface.getContext('2d')!
}
export function texture(c:CanvasRenderingContext2D,color=true,repeat=1){
  const t=new T.CanvasTexture(c.canvas)
  if(color)t.colorSpace=T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  t.repeat.set(repeat,repeat)
  return t
}

// Periodic value noise. The same relief drives pigment, gloss and normal maps.
export function grain(n:number,seed:number){
  const rand=random(seed)
  const result=new Float32Array(n*n)
  for(let grid=4;grid<=n;grid*=2){
    const field=Float32Array.from({length:grid*grid},()=>rand()-.5)
    const w=grid/n, amp=(grid/4)**-.32
    const smooth=(v:number)=>v*v*(3-2*v)
    for(let y=0;y<n;y++){
      const sy=y*w,a=Math.floor(sy),b=(a+1)%grid,v=smooth(sy-a)
      for(let x=0;x<n;x++){
        const sx=x*w,i=Math.floor(sx),j=(i+1)%grid,u=smooth(sx-i)
        result[x+y*n]+=amp*((1-v)*(field[i+a*grid]*(1-u)+field[j+a*grid]*u)+v*(field[i+b*grid]*(1-u)+field[j+b*grid]*u))
      }
    }
  }
  return result
}
function patina(){
  const n=256,noise=grain(n,8)
  const pigment=canvas(n),relief=canvas(n),gloss=canvas(n)
  const a=pigment.createImageData(n,n),h=relief.createImageData(n,n),r=gloss.createImageData(n,n)
  for(let i=0;i<n*n;i++){
    const c=230+noise[i]*48
    a.data.set([c,c,c,255],i*4)
    const px=noise[i%n===n-1?i-n+1:i+1],py=noise[(i+n)%(n*n)]
    h.data.set([128+(noise[i]-px)*66,128+(py-noise[i])*66,255,255],i*4)
    r.data.set([0,202+noise[i]*85,0,255],i*4)
  }
  pigment.putImageData(a,0,0);relief.putImageData(h,0,0);gloss.putImageData(r,0,0)
  return {map:texture(pigment),normalMap:texture(relief,false),roughnessMap:texture(gloss,false)}
}
const maps=patina()
const surfaces=new Map<string,T.Material>()
type Paint=string | T.Material
export function finish(color:string,metalness=.1,roughness=.68){
  const id=color+metalness+':'+roughness
  if(!surfaces.has(id))surfaces.set(id,new T.MeshStandardMaterial({
    ...maps,color,metalness,roughness,normalScale:new T.Vector2(.55,.55)
  }))
  return surfaces.get(id)!
}
export const alloy=(color:string)=>finish(color,.68,.37)
export const brass=alloy('#ffb442'),gilt=alloy('#ffe29a'),bronze=alloy('#b56831')
export const midnight=finish('#28345a',.42,.58),ink=finish('#101631',.24,.66)
export function light(color:string,power=1){
  const key=color+'lit'+power
  if(!surfaces.has(key))surfaces.set(key,new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power)}))
  return surfaces.get(key)!
}
export function place<P extends T.Object3D>(parent:T.Object3D,obj:P,x=0,y=0,z=0){
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
export const group=(p:T.Object3D,x=0,y=0,z=0)=>place(p,new T.Group(),x,y,z)
export function mesh(p:T.Object3D,g:T.BufferGeometry,m:Paint,x=0,y=0,z=0){
  const mat=typeof m==='string'?finish(m):m
  const obj=place(p,new T.Mesh(g,mat),x,y,z)
  obj.receiveShadow=obj.castShadow=mat instanceof T.MeshStandardMaterial
  return obj
}
const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry()
export function oval(p:T.Object3D,m:Paint,x:number,y:number,z:number,rx:number,ry=rx,rz=rx){
  const obj=mesh(p,sphere,m,x,y,z);obj.scale.set(rx,ry,rz)
  return obj
}
export function box(p:T.Object3D,m:Paint,x:number,y:number,z:number,w:number,h:number,d:number,bevel=0){
  if(bevel)return mesh(p,new RoundedBoxGeometry(w,h,d,1,bevel),m,x,y,z)
  const obj=mesh(p,cube,m,x,y,z);obj.scale.set(w,h,d)
  return obj
}
export function cylinder(p:T.Object3D,m:Paint,x:number,y:number,z:number,top:number,bottom:number,height:number,segments=12){
  return mesh(p,new T.CylinderGeometry(top,bottom,height,segments),m,x,y,z)
}
export function ring(p:T.Object3D,m:Paint,x:number,y:number,z:number,r:number,tube:number,segments=28){
  const obj=mesh(p,new T.TorusGeometry(r,tube,6,segments),m,x,y,z)
  obj.rotation.x=PI/2
  return obj
}
export type XYZ=[number,number,number]
export const vec=([x,y,z]:XYZ)=>new T.Vector3(x,y,z)
export function beam(p:T.Object3D,m:Paint,start:XYZ,end:XYZ,r:number,r2=r,n=8){
  const a=vec(start),b=vec(end),mid=a.clone().lerp(b,.5)
  const obj=cylinder(p,m,mid.x,mid.y,mid.z,r2,r,a.distanceTo(b),n)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return obj
}
// Tapered, curved sweep for hair, fabric, feathers, spires and foliage.
export function sweep(p:T.Object3D,m:Paint,path:XYZ[],widths:number[],depth=1,segments=8){
  const curve=new T.CatmullRomCurve3(path.map(vec)),steps=(path.length-1)*3
  const g=new T.TubeGeometry(curve,steps,1,segments,false)
  const pos=g.attributes.position
  const v=new T.Vector3()
  for(let i=0;i<=steps;i++){
    const pt=curve.getPointAt(i/steps)
    const f=i/steps*(widths.length-1),idx=Math.floor(f)
    const r=T.MathUtils.lerp(widths[idx],widths[idx+1]??widths[idx],f-idx)
    for(let j=0;j<=segments;j++){
      const k=i*(segments+1)+j
      v.fromBufferAttribute(pos,k).sub(pt).multiplyScalar(r)
      pos.setXYZ(k,pt.x+v.x,pt.y+v.y,pt.z+v.z*depth)
    }
  }
  g.computeVertexNormals()
  return mesh(p,g,m)
}
export function gem(p:T.Object3D,m:Paint,x:number,y:number,z:number,r:number,h:number,d=r){
  const obj=mesh(p,new T.OctahedronGeometry(),m,x,y,z)
  obj.scale.set(r,h,d)
  return obj
}

// Collapse rigid parts by material family, retaining the individual tints in vertex colours.
const vertexMaterials=new Map<string,T.Material>()
export function batch(root:T.Group){
  root.updateWorldMatrix(true,true)
  const inv=root.matrixWorld.clone().invert()
  const sets=new Map<T.Material,T.BufferGeometry[]>()
  const pieces:T.Mesh[]=[]
  root.traverse(child=>{
    if(child instanceof T.Mesh&&!child.material.transparent)pieces.push(child)
  })
  for(const part of pieces){
    const g=part.geometry.index ? part.geometry.toNonIndexed():part.geometry.clone()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,part.matrixWorld))
    let mat=part.material as T.Material
    if((mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshBasicMaterial)&&
      (!mat.map||mat.map===maps.map)&&!mat.vertexColors){
      const key=mat instanceof T.MeshStandardMaterial?'p'+mat.roughness+':'+mat.metalness:'light'
      if(!vertexMaterials.has(key)){
        const copy=mat.clone()
        copy.color.setRGB(1,1,1);copy.vertexColors=true
        vertexMaterials.set(key,copy)
      }
      const colors=new Float32Array(g.attributes.position.count*3)
      for(let i=0;i<colors.length;i+=3)mat.color.toArray(colors,i)
      g.setAttribute('color',new T.BufferAttribute(colors,3))
      mat=vertexMaterials.get(key)!
    }
    if(!sets.has(mat))sets.set(mat,[])
    sets.get(mat)!.push(g)
    part.removeFromParent()
  }
  for(const [mat,geos] of sets){
    const merged=geos.length===1?geos[0]:mergeGeometries(geos)
    mesh(root,merged,mat)
  }
  return root
}

const gradients=new Map<string,T.MeshBasicMaterial>()
export function pool(p:T.Object3D,x:number,y:number,z:number,w:number,d:number,color:string,power:number){
  const key=color+':'+power
  if(!gradients.has(key)){
    const c=canvas(128)
    const falloff=c.createRadialGradient(64,64,0,64,64,64)
    for(const [i,k] of [[0,1],[.24,.72],[.56,.28],[.8,.06],[1,0]])falloff.addColorStop(i,'rgba(255,255,255,'+k+')')
    c.fillStyle=falloff;c.fillRect(0,0,128,128)
    gradients.set(key,new T.MeshBasicMaterial({color,map:texture(c),transparent:true,opacity:power,depthWrite:false,
      blending:color==='#000000'?T.NormalBlending:T.AdditiveBlending}))
  }
  const o=mesh(p,new T.PlaneGeometry(w,d),gradients.get(key)!,x,y,z)
  o.rotation.x=-PI/2
  return o
}
