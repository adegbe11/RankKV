import fs from 'node:fs'
const markets=fs.readFileSync('App.tsx','utf8').match(/US NG GB [A-Z ]+/)[0].split(' ')
const out={}
for(let i=0;i<markets.length;i+=3)await Promise.all(markets.slice(i,i+3).map(async c=>{
 try{
 const res=await fetch('https://trends.google.com/trending/rss?geo='+c,{signal:AbortSignal.timeout(8500)})
 if(!res.ok)return
 const xml=await res.text()
 const items=Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/g),m=>'<item>'+[...m[1].matchAll(/<(title|ht:approx_traffic|pubDate)>[\s\S]*?<\/\1>/g)].map(t=>t[0]).join('')+'</item>')
 if(items.length)out[c]={snapshot:new Date().toISOString(),xml:'<rss xmlns:ht="https://trends.google.com/trending/rss"><channel>'+items.join('')+'</channel></rss>'}
 }catch{}
}))
console.log(Object.keys(out).length,Object.keys(out))
if(!out.US)throw Error('Missing US data')
fs.writeFileSync('snapshot.json',JSON.stringify(out))
