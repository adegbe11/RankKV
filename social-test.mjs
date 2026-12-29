import {chromium} from 'playwright'
import {engines,assisted,destination} from './engines.mjs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const p=await b.newPage({viewport:{width:375,height:816}})
 p.setDefaultTimeout(11000)
 p.on('pageerror',console.error)
 await p.goto(process.argv[2]||'http://127.0.0.1:4298/')
 await p.locator('form input').fill('recipes')
 for(const [i,key] of Object.keys(engines).filter(assisted).entries()){
 await p.getByText('All platforms',{exact:true}).click()
 assert.equal(await p.locator('.pickGrid button').count(),20)
 if(i===0)await p.screenshot({path:'../pick.png'})
 const response=p.waitForResponse(r=>r.url().includes('/api/ideas?')&&r.url().includes('platform='+key))
 await p.locator('.pickGrid button').filter({hasText:new RegExp('^'+engines[key]+'Google ideas')}).click()
 if(i===0)await p.locator('form button').click()
 const r=await response
 const d=await r.json()
 assert.equal(d.platform,key)
 const link=p.locator('.surface a')
 await link.waitFor()
 assert.equal(await link.getAttribute('href'),destination(key,'recipes','US'))
 assert.equal(await p.locator('.overview').count(),0)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=375))
 console.log(key,d.terms.length)
 if(i===0)await p.screenshot({path:'../social.png'})
 }
}finally{await b.close()}
