// With Vite running, invoke node art/bake.mjs [Vite URL] [optional layer names].
import {chromium} from 'playwright'
import {writeFile,mkdir} from 'node:fs/promises'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  page.on('pageerror',console.error)
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.goto((process.argv[2]||'http://localhost:5173')+'/art/atlas.html')
  await page.waitForFunction(()=>!!window.scenery)
  await mkdir('public/cache',{recursive:true})
  for(const key of process.argv.length>3?process.argv.slice(3):['people','towers','water','scenery']){
    const data=await page.evaluate(fn=>window[fn](),key)
    await writeFile('public/cache/'+key+'.webp',Buffer.from(data.split(',')[1],'base64'))
    console.log(key,data.length)
  }
}finally{await browser.close()}
