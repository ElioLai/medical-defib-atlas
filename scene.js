function laboratory(host){
 const T=THREE, scene=new T.Scene(), camera=new T.PerspectiveCamera(30,1,.01,20)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(2,devicePixelRatio))
 host.append(renderer.domElement)
 const k=createModelKit(scene),{assets,block,panel,texture,jack,route,contact}=k
 scene.add(new T.HemisphereLight(0xffffff,0xb6c7df,2))
 const light=new T.DirectionalLight(0xfff4df,2.1)
 light.position.set(1,3,2)
 scene.add(light)
 scene.add(assets.table({center:[0,-.023,0],size:[1.56,.046,.73],legSize:[.06,.7,.06],legY:-.396,legX:[-.69,.69],legZ:[-.3,.3],wood:'wood'}))
 const monitor=assets.housing('display',[.49,.36,.18],[.34,.2,-.065])
 scene.add(monitor,assets.screen([.37,.237],[.325,.218,.027]))
 block(scene,[.34,.016,-.065],[.42,.032,.21],k.ink,.008)
 block(scene,[-.34,.15,-.08],[.53,.286,.29],k.white,.018)
 block(scene,[-.34,.15,.065],[.5,.254,.012],k.ink,.005)
 for(const x of [-.34,.34])contact(scene,[x,.002,-.055],.68,.42,.76)
 const display=texture(800,220)
 panel(scene,[-.34,.196,.073],[.445,.121],display,true)
 const wires=[]
 for(let i=0;i<3;i++){
   const x=-.49+i*.15,u=.22+i*.12
   const start=jack(scene,[x,.081,.074],[0,0,1],k.steel)
   const end=jack(scene,[u,.065,.029],[0,0,1],k.steel)
   wires.push(route(scene,[start,[x,.04,.21],[x+.09,.009,.31-i*.045],[u-.06,.009,.27-i*.04],[u,.03,.16],end],.006,0x263746))
   const label=texture(120,42,c=>{c.fillStyle='#182c42';c.fillRect(0,0,120,42);c.fillStyle='white';c.font='bold 34px Arial';c.fillText(['RA','LA','LL'][i],35,33)})
   panel(scene,[u,.096,.029],[.067,.023],label,true)
 }
 let yaw=-.14,tilt=.32,drag
 function render(){
   const w=host.clientWidth,h=host.clientHeight
   if(!w||!h)return
   if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h)renderer.setSize(w,h)
   camera.aspect=w/h
   const r=Math.max(1.46,2.96/camera.aspect)
   camera.position.set(r*Math.sin(yaw)*Math.cos(tilt),.155+r*Math.sin(tilt),r*Math.cos(yaw)*Math.cos(tilt))
   camera.lookAt(0,.155,0)
   camera.updateProjectionMatrix()
   renderer.render(scene,camera)
 }
 host.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,tilt];host.setPointerCapture(e.pointerId)}
 host.onpointermove=e=>{if(drag){yaw=drag[2]-(e.clientX-drag[0])*.008;tilt=Math.max(.04,Math.min(1.35,drag[3]+(e.clientY-drag[1])*.007));render()}}
 host.onlostpointercapture=()=>drag=null
 new ResizeObserver(render).observe(host)
 return {home(){yaw=-.14;tilt=.32;render()},update(title,active){
   const c=display.image.getContext('2d')
   c.fillStyle='#081c2a';c.fillRect(0,0,800,220)
   c.fillStyle='#8af9db';c.font='bold 46px Arial';c.fillText('DEFIB   /   '+title,32,72)
   c.font='bold 64px Arial';c.fillStyle='white';c.fillText('5.0 kV',32,169)
   c.strokeStyle='#ffbc56';c.lineWidth=7;c.beginPath();c.moveTo(360,170);c.lineTo(410,170);c.lineTo(421,87);c.quadraticCurveTo(501,168,752,170);c.stroke()
   display.needsUpdate=true
   wires.forEach((w,i)=>w.material.color.set(active.includes(i)?0xe94d22:0x1763ae))
   render()
 }}
}
