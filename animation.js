// One clock drives both the 3D rig and the teaching overlays, including when seeking.
function createPlayer(){
 const duration=18, stepTime=duration/4
 let time=0,frame=0,last=0,steps=[]
 const clamp=x=>Math.min(1,Math.max(0,x))
 const play=$('play'),seek=$('seek'),stepsBox=$('steps')
 let series=false
 function stopSeries(){
   series=false
   $('all').textContent='三项连播'
   $('all').setAttribute('aria-pressed','false')
 }
 $('all').onclick=()=>{
   if(series){pause();stopSeries();return}
   series=true
   $('all').textContent='停止连播'
   $('all').setAttribute('aria-pressed','true')
   lesson(0,true)
   play.click()
 }
 const pause=()=>{
   cancelAnimationFrame(frame)
   frame=0
   play.textContent=time>=duration?'↻ 重播':'▶ 播放'
 }
 function describe(step){
   const lead=mode?$('lead').value:'RA、LA、LL'
   const polarity=$('pol').selectedIndex?'负':'正'
   if(mode===2){
     const x=$('e1').valueAsNumber,y=$('e2').valueAsNumber
     if(![$('e1'),$('e2')].every(el=>el.validity.valid)||!(x>=0&&x<=400&&y>0&&y<=400))
       return '请先填写有效的 E1、E2，E2 必须大于零。'
     const pass=Math.round(x*10)*10>=9*Math.round(y*10)
     return [
       '选中 '+lead+'，其余导联接地。两次都测 100 Ω 负载获得的能量。',
       '设备接入，脉冲经过两个并联支路。100 Ω 负载获得 E1 = '+x+' J。',
       '移除设备支路，保持'+polarity+'极性再测一次。负载获得 E2 = '+y+' J。',
       '能量比 '+(x*100/y).toFixed(3)+'%，'+(pass?'达到':'低于')+' 90% 门槛。反极性还要再做一组。'
     ][step]
   }
   const voltage=Number($('peak').value)/100
   return [
     mode?'选中 '+lead+'，蓝色导联接地。每次只向一个患者连接施加脉冲。':'三根 ECG 导联并接，一起承受相对地的电压。观察患者侧隔离屏障。',
     polarity+'极性放电。'+(mode?'只向 '+lead+' 施加脉冲，其余两线保持接地。':'三根导联同时受激。注意下方源波形的峰值和衰减。'),
     $('target').value+'经测量网络得到示例峰值 '+voltage.toFixed(2)+' V，'+(voltage>1?'超过':'未超过')+' 1 V。',
     '规定恢复时间后，'+['基本安全和基本性能仍待核查。','示例中基本安全和基本性能均满足。','示例中存在异常，需调查。'][$('recover').selectedIndex]+(mode?'还需轮换导联并反极性。':'还需覆盖其他条件和极性。')
   ][step]
 }
 function draw(){
   const step=Math.min(3,Math.floor(time/stepTime)),part=time/stepTime-step
   const energy=mode===2,removed=energy&&step>=2
   const sweep=step===1||energy&&step===2
   const f=clamp((part-(removed?.19:.04))/(removed?.72:.86))
   seek.value=time
   $('timer').textContent='0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:18'
   ;[...stepsBox.children].forEach((b,i)=>b.classList.toggle('current',i===step))
   $('explain').textContent=describe(step)
   $('caption').hidden=removed
   $('detached').hidden=!removed
   $('foilNote').hidden=removed
   const cursor=$('sweep')
   cursor.style.display=sweep?'':'none'
   if(sweep){
     // Slow down the leading edge. The horizontal scale remains the plotted physical time.
     const progress=f*f
     const x=53+535*progress
     const line=$('wave').querySelectorAll('polyline')[energy&&!removed&&$('shunt').value?1:0]
     const pt=line.points.getItem(Math.round(f*900))
     cursor.setAttribute('transform','translate('+x+' 0)')
     cursor.lastElementChild.setAttribute('cy',pt.y)
   }
   const label=step===0?(time===0?'READY':(5*clamp(part*1.35)).toFixed(1)+' kV'):
     energy?(step===1?'E1  '+$('e1').value+' J':'E2  '+$('e2').value+' J'):
     step===1?'PULSE':step===2?($('peak').value/100).toFixed(2)+' V':'CHECK'
   if(!diagram)lab.animate({label,removed,pulse:step===1?f:-1,step,part,energy})
   else{
     $('diagram').classList.toggle('removed',removed)
     $('diagram').style.setProperty('--phase',String(-f*180))
     $('diagram').classList.toggle('passing',step===1&&f<1)
   }
   $('meter').hidden=!energy
   if(energy){
     for(const i of [1,2]){
       const el=$('e'+i),v=el.valueAsNumber
       const ratio=step<i?0:step>i?1:clamp(f*1.5)
       const valid=el.validity.valid&&v>=0&&v<=400&&(i===1||v>0)
       $('bar'+i).style.width=(valid?v/4*ratio:0)+'%'
       $('joule'+i).textContent=valid&&ratio===1?v+' J':'—'
     }
   }
 }
 function tick(now){
   time=Math.min(duration,time+(now-last)*Number($('rate').value)/1000)
   last=now
   draw()
   if(time>=duration){
     pause()
     if(series&&mode<2){
       lesson(mode+1,true)
       play.click()
     }else stopSeries()
   }
   else frame=requestAnimationFrame(tick)
 }
 function jump(t){
   time=t
   pause()
   draw()
 }
 play.onclick=()=>{
   if(frame){pause();return}
   if(time>=duration)time=0
   last=performance.now()
   play.textContent='Ⅱ 暂停'
   frame=requestAnimationFrame(tick)
 }
 $('rewind').onclick=()=>jump(0)
 seek.oninput=()=>jump(Number(seek.value))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 return {pause,draw,stopSeries,reset(){
   steps=mode===2?['准备','接入 E1','移除 E2','比较']:['连接与充电','施加脉冲','观察峰值','恢复核查']
   stepsBox.replaceChildren()
   steps.forEach((title,i)=>{
     const b=document.createElement('button')
     b.textContent=(i+1)+'  '+title
     b.onclick=()=>jump((i+(i===1?.42:.12))*stepTime)
     stepsBox.append(b)
   })
   jump(0)
 }}
}
