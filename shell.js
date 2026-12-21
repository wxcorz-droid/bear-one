const modules = [
 ['daily','日常管理','M4 6h16v15H4z M8 3v6m8-6v6M8 15l3 3 5-6'],
 ['night','夜唱','M16 6a4 4 0 0 0-8 0v6a4 4 0 0 0 8 0z M5 11a7 7 0 0 0 14 0M12 18v4'],
 ['songs','点歌台','M9 17V6l11-3v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0']
]
const screens=new Map()
const links=modules.map(([id,label,path])=>{
 const a=document.createElement('a')
 a.href='#'+id
 a.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+label
 document.querySelector('nav').append(a)
 return a
})
function syncTheme(frame){
 if(frame.hidden)return
 const root=frame.contentDocument.documentElement
 document.body.classList.toggle('dark',frame.id==='daily'?!root.classList.contains('light'):root.dataset.theme==='dark'||root.classList.contains('dark'))
}
function show(){
 const [id,label]=modules.find(([key])=>location.hash==='#'+key)||modules[0]
 links.forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+id))
 let frame=screens.get(id)
 if(!frame){
  frame=document.createElement('iframe')
  frame.id=id
  frame.allow='microphone; fullscreen'
  frame.title=label
  frame.src='./'+id+'/index.html'
  frame.onload=()=>{
   syncTheme(frame)
   new MutationObserver(()=>syncTheme(frame)).observe(frame.contentDocument.documentElement,{attributes:true,attributeFilter:['class','data-theme']})
  }
  screens.set(id,frame)
  document.body.append(frame)
 }
 screens.forEach(f=>f.hidden=f!==frame)
 syncTheme(frame)
 document.title=label+' · 熊仔 Studio'
}
addEventListener('hashchange',show)
show()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn)