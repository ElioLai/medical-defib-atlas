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
 // Thin foil lies on the bench directly under the EUT, not under the pulse source.
 const foilFinish=new T.MeshStandardMaterial({color:0xb1bed0,metalness:.28,roughness:.46})
 block(scene,[.34,.0005,-.035],[.615,.001,.39],foilFinish,0,'底部金属箔')
 block(scene,[.34,.017,-.065],[.42,.032,.21],k.ink,.008)
 const probe=new T.Group()
 scene.add(probe)
 const edge=block(scene,[.34,.0013,.156],[.615,.0006,.008],0x067978)
 const pickup=route(probe,[[.609,.006,.124],[.68,.026,.15],[.697,.008,.207],[.652,.026,.235]],.004,0x006762)
 block(probe,[.609,.007,.124],[.043,.011,.025],k.gold,.002)
 // Label denotes the circuit destination, not a separate physical instrument.
 const legend=texture(512,128)
 const tag=panel(probe,[.612,.038,.24],[.205,.052],legend,true)
 tag.rotation.x=-.49
 let foilSelected=false
 function setFoil(selected,earth){
   foilSelected=selected
   const ctx=legend.image.getContext('2d')
   const color=earth?'#226041':'#056064'
   edge.material.color.set(selected||earth?color:'#8192a7')
   pickup.material.color.set(color)
   ctx.fillStyle=color
   ctx.fillRect(0,0,512,128)
   ctx.fillStyle='white'
   ctx.textAlign='center'
   ctx.font='bold 64px "Microsoft YaHei",sans-serif'
   ctx.fillText(earth?'金属箔 → 地':'箔 → 测量网络',256,88,480)
   legend.needsUpdate=true
 }
 block(scene,[-.34,.15,-.08],[.53,.286,.29],k.white,.018)
 block(scene,[-.34,.15,.065],[.5,.254,.012],k.ink,.005)
 for(const x of [-.34,.34])contact(scene,[x,.002,-.055],.68,.42,.76)
 const display=texture(800,220)
 panel(scene,[-.34,.196,.073],[.445,.121],display,true)
 const wires=[],pulses=[],sockets=new T.Group()
 scene.add(sockets)
 const core=new T.MeshBasicMaterial({color:0xfff5a6})
 const glow=new T.MeshBasicMaterial({color:0xff9819,transparent:true,opacity:.38,depthWrite:false})
 const bead=new T.SphereGeometry(.012,16,12)
 const halo=new T.SphereGeometry(.021,16,12)
 for(let i=0;i<3;i++){
   const x=-.49+i*.15,u=.22+i*.12
   const start=jack(sockets,[x,.081,.074],[0,0,1],k.steel)
   const end=jack(sockets,[u,.065,.029],[0,0,1],k.steel)
   wires.push(route(scene,[start,[x,.04,.21],[x+.09,.009,.31-i*.045],[u-.06,.009,.27-i*.04],[u,.03,.16],end],.006,0x263746))
   const wire=wires[i]
   wire.material=wire.material.clone()
   const trail=new T.Group()
   for(let j=0;j<8;j++){
     const dot=new T.Mesh(bead,core)
     dot.add(new T.Mesh(halo,glow))
     dot.scale.setScalar(1-j*.09)
     trail.add(dot)
   }
   scene.add(trail)
   pulses.push(trail)
   const label=texture(120,42,c=>{c.fillStyle='#182c42';c.fillRect(0,0,120,42);c.fillStyle='white';c.font='bold 34px Arial';c.fillText(['RA','LA','LL'][i],35,33)})
   panel(scene,[u,.096,.029],[.067,.023],label,true)
 }
 let title='',active=[],lastText=''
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
 function animate({label,removed,pulse,step,part,energy}){
   const heading=removed?'LOAD ONLY':step===2&&!energy?'Y1 – Y2':title
   const text=heading+label
   if(text!==lastText){
     lastText=text
     const c=display.image.getContext('2d')
     c.fillStyle='#081c2a'
     c.fillRect(0,0,800,220)
     c.fillStyle='#8af9db'
     c.font='bold 46px Arial'
     c.fillText('DEFIB   /   '+heading,32,72)
     c.font='bold 64px Arial'
     c.fillStyle='white'
     c.fillText(label,32,169,440)
     c.strokeStyle='#ffbc56'
     c.lineWidth=7
     c.beginPath()
     const base=title.endsWith('−')?93:171
     c.moveTo(500,base)
     c.lineTo(540,base)
     c.lineTo(551,264-base)
     c.quadraticCurveTo(621,base,752,base)
     c.stroke()
     display.needsUpdate=true
   }
   probe.visible=!removed&&(foilSelected||energy)
   foilFinish.emissive.setHex(foilSelected&&step===2?0x005453:0)
   sockets.visible=!removed
   wires.forEach((wire,i)=>{
     const lit=active.includes(i)
     wire.visible=!removed
     wire.material.color.set(lit?0xe94d22:0x1763ae)
     const trail=pulses[i]
     trail.visible=lit&&pulse>0&&pulse<1
     wire.material.emissive.setHex(trail.visible?0x823000:0)
     if(trail.visible){
       const curve=wire.geometry.parameters.path
       trail.children.forEach((dot,j)=>{
         const u=pulse*1.16-j*.021
         dot.visible=u>=0&&u<=1
         if(dot.visible)curve.getPointAt(u,dot.position)
       })
     }
   })
   render()
 }
 return {
   home(){yaw=-.14;tilt=.32;render()},
   update(next,lines,selected,earth){
     title=next
     active=lines
     setFoil(selected,earth)
   },
   animate
 }
}
