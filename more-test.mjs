import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:375,height:815}})
p.on('pageerror',console.error)
for(let i=11;i<=13;i++){
await p.goto('http://127.0.0.1:4298/#tool-'+i)
const input=p.locator('fieldset input')
if(i===11)await input.fill('rankkv.com')
else await input.setInputFiles({name:'metrics.csv',mimeType:'text/csv',buffer:Buffer.from(i===12?'Keyword,Avg. monthly searches,Searches: Jan 2026\nexample,500,402':'Date,Country,Query,Position,Clicks,Impressions\n2026-01-01,nga,example,8,2,200\n2026-01-02,nga,example,5,4,210')})
await p.locator('fieldset button').click()
await p.locator('section[aria-live] > p').waitFor({timeout:15000})
console.log(i,(await p.locator('section[aria-live]').innerText()).slice(0,225))
await p.locator('.back').click()
await p.locator('.cards').waitFor()
}
}finally{await b.close()}
