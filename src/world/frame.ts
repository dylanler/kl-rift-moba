// The bridge at screen center always has midtones. Ignore alpha, which is
// opaque even on a blank framebuffer. Read pixels only on the first draw.
export function checkBridge(pixels:Uint8Array|Uint8ClampedArray){
  if(!pixels.some((value,i)=>i%4!==3&&value>0&&value<255)){
    throw new Error('Empty first frame')
  }
}

export function checkWebGL(gl:WebGLRenderingContext,firstFrame:boolean){
  if(gl.isContextLost())throw new Error('Lost the WebGL context')
  if(!firstFrame)return
  const pixels=new Uint8Array(8*8*4)
  const x=Math.floor(gl.drawingBufferWidth/2)-4
  const y=Math.floor(gl.drawingBufferHeight/2)-4
  gl.readPixels(x,y,8,8,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  checkBridge(pixels)
}
