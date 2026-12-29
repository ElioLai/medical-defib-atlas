const $=id=>document.getElementById(id)
const names=['共模试验','差模试验','能量减少'], leads=['RA','LA','LL']
const targets=['底部金属箔','非导电外壳接触箔','未保护接地的外壳及已接导联连接器','信号输入／输出端口','其他应用部分的患者连接','未用或断开的连接']
const hints=['先问哪些连接应并在一起，再切换极性。将读数从 1.00 调到 1.01 V，比较结论。','轮换 RA、LA、LL，观察其余两线。再把恢复检查设为异常，讨论峰值合格能否结束。','先输入 270 和 300 J，再把 E1 降为 269.9 J。请学员解释为什么不能用 400 J 作分母。']
let mode=0,diagram=false,zoom=false,lab,records=[]
try{lab=laboratory($('scene'))}catch(error){console.warn(error);diagram=true;$('view').disabled=true;$('reset').hidden=true}
const link=(p,title)=>'<small>'+title+' · FV 第 '+(p-452)+' 页</small>'
const options=(id,label,items)=>'<label>'+label+'<select id="'+id+'">'+items.map(x=>'<option>'+x+'</option>').join('')+'</select></label>'
const player=createPlayer()
const tabs=[...document.querySelectorAll('nav button')]
tabs.forEach((button,i)=>button.onclick=()=>{
 player.pause()
 tabs.forEach((b,j)=>b.classList.toggle('on',i===j))
 document.querySelectorAll('main>section').forEach((s,j)=>s.hidden=i!==j)
 window.scrollTo(0,0)
})
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>$('full').textContent=document.fullscreenElement?'退出全屏':'全屏演示'
$('guide').onclick=()=>$('hint').hidden=!$('hint').hidden
$('view').onclick=()=>{diagram=!diagram;refresh(true)}
$('reset').onclick=()=>lab.home()
$('zoom').onclick=()=>{zoom=!zoom;plot();player.draw()}
function equivalentLoad(){
 return 1/(1/100+1/(400+Number($('shunt').value)))
}
function plot(){
 const energy=mode===2,L=energy?.025:.0005,R=energy?111:105,C=32e-6
 const a=R/(2*L),b=Math.sqrt(a*a-1/(L*C)),p=a-b,q=a+b
 const voltage=t=>5000*100*(Math.exp(-p*t)-Math.exp(-q*t))/(2*b*L)
 const tp=Math.log(q/p)/(q-p),peak=voltage(tp)
 const duration=zoom?(energy?.001:.00005):.016
 const neg=$('pol').selectedIndex===1
 const y=v=>neg?14+v*.021:119-v*.021
 let svg='<svg viewBox="0 0 620 150" font-size="13" fill="#496277">'
 for(let i=0;i<=5;i++){
   const x=53+107*i,h=y(i*1000)
   svg+='<path d="M53 '+h+'H588 M'+x+' 14V119" stroke="#dce6ed"/><text x="42" y="'+(h+4)+'" text-anchor="end">'+(neg?-i:i)+'</text><text x="'+x+'" y="140" text-anchor="middle">'+Number((i*duration*(zoom?1e6:1000)/5).toFixed(2))+'</text>'
 }
 let points=[]
 for(let i=0;i<=900;i++){const f=(i/900)**2;points.push((53+535*f).toFixed(2)+','+y(voltage(f*duration)).toFixed(2))}
 $('wave').innerHTML=svg+'<text y="17">kV</text><text x="602" y="140">'+(zoom?'µs':'ms')+'</text><polyline stroke="#008c81" stroke-width="3" fill="none" points="'+points.join(' ')+'"/><circle cx="'+(53+535*tp/duration)+'" cy="'+y(peak)+'" r="4" fill="#ed752b"/></svg>'
 if(energy&&$('shunt').value){
   const load=equivalentLoad(),alpha=(11+load)/(2*L),beta=Math.sqrt(alpha*alpha-1/(L*C))
   const overlay=points.map((_,i)=>{
     const f=(i/900)**2,t=f*duration
     const v=5000*load*(Math.exp((-alpha+beta)*t)-Math.exp((-alpha-beta)*t))/(2*beta*L)
     return (53+535*f)+','+y(v)
   })
   $('wave').firstChild.insertAdjacentHTML('beforeend','<polyline stroke="#d45c17" stroke-width="2.5" stroke-dasharray="6 4" fill="none" points="'+overlay.join(' ')+'"/>')
 }
 $('wave').firstChild.insertAdjacentHTML('beforeend','<g id="sweep"><path d="M0 10V122" stroke="#274564" stroke-width="1.5" stroke-dasharray="4 3"/><circle r="5" fill="#ffb43f" stroke="#17364b"/></g>')
 $('waveInfo').textContent='绿色基准（仅 100 Ω 负载） · '+(energy?'25 mH / 11 Ω':'500 µH / 假定线圈 5 Ω')+' · 峰值约 '+Math.round(peak)+' V（幅值） · 30–90% 约 '+(energy?'176':'9')+' µs'
 if(energy&&$('shunt').value)$('waveInfo').textContent+='。橙色虚线为接入后。等效负载 R = 100 Ω ∥ (400 Ω + 设备电阻)，E1 = 400 J × R² / [100 Ω × (11 Ω + R)]，用显示值判断。'
 $('zoom').textContent=zoom?'完整波形':'放大前沿'
}
const lessonSettings=new Map()
function lesson(i,continuous=false){
 if(!continuous)player.stopSeries()
 const controls=[...$('panel').querySelectorAll('select,input')]
 if(controls.length)lessonSettings.set(mode,controls.map(el=>[el.id,el.value,el.readOnly]))

 mode=i
 $('modes').innerHTML=names.map((n,j)=>'<button class="'+(j===i?'on':'')+'">'+n+'<small>图 '+(9+j)+'　/　'+['共接','逐线施加','能量比'][j]+'</small></button>').join('')
 ;[...$('modes').children].forEach((b,j)=>b.onclick=()=>lesson(j))
 $('hint').textContent=hints[i]
 $('figure').textContent='图 '+(9+i)+'　'+names[i]
 $('panel').innerHTML='<small>0'+(i+1)+'　/　03　　仿真练习</small><h2>'+['能量会传到哪里？','哪根导联承受脉冲？','负载还得到多少能量？'][i]+'</h2><p>'+['同一功能的三根线并接，逐个检查观察点。','选中一根导联，其余两根接地。逐线重复。','比较同一极性下接入和移除设备时，100 Ω 负载获得的能量。'][i]+'</p>'+
 '<div class="pair">'+options('pol','试验极性',['正向 +','反向 −'])+(i?options('lead','施加导联',leads):'')+'</div>'+
 (i===2?'<label>等效设备支路（纯电阻教学模型）<select id="shunt"><option value="">手动填入能量</option><option value="0">0 Ω · 强分流</option><option value="500">500 Ω</option><option value="1000">1 kΩ</option><option value="5000">5 kΩ · 弱分流</option></select></label><div class="pair"><label>接入 E1 / J<input type="number" id="e1" min="0" step="0.1" value="270"></label><label>移除 E2 / J<input type="number" id="e2" min="0.1" step="0.1" value="300"></label></div><p>比较 E1 ≥ 0.90 × E2。两次使用同一试验网络，反极性另做一组。</p>':
 options('pe','保护接地（PE）',['接通','断开'])+options('target','Y1–Y2 观察对象',targets)+'<label>示例峰值（幅值）　<b id="value"></b><input id="peak" type="range" min="0" max="160" value="85"></label>'+options('recover','规定恢复时间后',['尚未核查','基本安全与基本性能均满足','基本安全或基本性能异常']))+
 '<button class="primary" id="run">判读并记录</button><div id="result" role="status"></div>'+link(540+i,'图 '+(9+i))+'　'+link(542,'程序与判据')
 $('panel').oninput=refresh
 if(i===2)$('shunt').onchange=()=>{
   const useModel=$('shunt').value!==''
   $('e1').readOnly=$('e2').readOnly=useModel
   if(useModel){
     const load=equivalentLoad()
     // Integral of i² through the series RLC times the effective power factor for 100 Ω.
     $('e1').value=(400*load*load/(100*(11+load))).toFixed(1)
     $('e2').value=(400*100/111).toFixed(1)
   }
   refresh()
 }
 for(const [id,value,locked] of lessonSettings.get(mode)||[]){
   $(id).value=value
   if(locked!==undefined)$(id).readOnly=locked
 }
 $('run').onclick=run
 refresh()
}
function refresh(keepTime=false){
 const a=mode?[$('lead').selectedIndex]:[0,1,2]
 const polarity=$('pol').selectedIndex?'−':'+'
 $('scene').hidden=diagram;$('diagram').hidden=!diagram
 $('view').textContent=diagram?'三维台架':'原理图'
 $('reset').disabled=diagram
 const bottom=mode!==2&&$('target').value==='底部金属箔'
 if(!diagram)lab.update(['CM','DM','ENERGY'][mode]+'   '+polarity,a,bottom,mode===2)
 $('foilNote').textContent=mode===2?'接入设备时，底部金属箔等规定部位接地。':bottom?'监护仪放在金属箔上，箔面积至少等于设备底面积。当前测量底部箔。':'底部金属箔保留在监护仪下。当前选测：'+$('target').value
 $('caption').innerHTML='<b style="color:#bd411c">● 施加　'+a.map(i=>leads[i]).join(' + ')+'</b>'+(mode?'<b style="color:#135899">● 接地　'+leads.filter((_,i)=>!a.includes(i)).join('、')+'</b>':'')+'<i>'+(diagram?'连接逻辑示意':'拖动旋转台架')+'</i>'
 const energy=mode===2
 $('diagram').innerHTML='<svg viewBox="0 0 600 255" fill="#16354a" font-size="16"><rect x="14" y="34" width="166" height="150" rx="12" fill="white"/><text x="33" y="64">'+polarity+'5 kV · 32 µF</text><text x="33" y="96">'+(energy?'25 mH · 11 Ω':'500 µH · ≤10 Ω')+'</text><text x="33" y="135">脉冲源</text><rect x="403" y="22" width="180" height="175" rx="12" fill="white"/><text x="437" y="50">ECG 监护仪</text><path d="M180 75H198V148" stroke="#bd411c" stroke-width="3"/><g class="device"><path d="M198 75H226 L232 69 L238 81 L244 69 L250 81 L256 75 H305V165" stroke="#bd411c" stroke-width="3"/><text x="219" y="54">'+(energy?'400':'50')+' Ω →</text>'+
 leads.map((n,i)=>'<path stroke-width="3" stroke="'+(a.includes(i)?'#bd411c':'#135899')+'" d="M403 '+(75+45*i)+'H'+(a.includes(i)?305:346)+'"/><text x="419" y="'+(81+45*i)+'">'+n+'　'+(a.includes(i)?'施加':'接地')+'</text>'+(a.includes(i)?'':'<text x="324" y="'+(81+45*i)+'">⏚</text>')).join('')+'</g><text x="183" y="165">100 Ω ↓ 地</text><g class="device"><path d="M395 200H591" stroke="#067978" stroke-width="5"/><text x="492" y="222" text-anchor="middle" font-size="14" fill="#056064">'+(energy?'底部箔 → 地':bottom?'底部箔 → 测量网络':'底部箔 · 未选测')+'</text></g><text x="20" y="248">'+(energy?'E1 接入设备　→　E2 移除设备　｜　两次均测 100 Ω 上的能量':'观察点 → 测量网络 → Y1–Y2　｜　PE '+$('pe').value+'，外部 FE 移除')+'</text></svg>'
 if(!energy)$('value').textContent=($('peak').value/100).toFixed(2)+' V'
 $('result').className=''
 $('result').textContent=energy?'先预测能量比是否达到 90%。':'先预测 Y1–Y2 是否超过 1 V，再检查恢复情况。'
 plot()
 if(keepTime===true)player.draw()
 else player.reset()
}
function run(){
 let verdict,reading,ok,extra='—'
 if(mode===2){
   const x=$('e1').valueAsNumber,y=$('e2').valueAsNumber
   if(!$('e1').validity.valid||!$('e2').validity.valid||!(x>=0&&x<=400&&y>0&&y<=400)){
     $('result').textContent='能量请保留至多一位小数。标称模型为 0–400 J，E2 必须大于零。';return
   }
   ok=Math.round(x*10)*10>=9*Math.round(y*10)
   reading=($('shunt').value?$('shunt').value+' Ω · ':'')+'E1 '+x+' J / E2 '+y+' J'
   verdict='能量比 '+Number((100*x/y).toFixed(5))+'%　'+(ok?'达到':'低于')+' 90% 门槛。E1 至少需 '+Number((.9*y).toFixed(6))+' J。'
 }else{
   const v=Number($('peak').value),r=$('recover').selectedIndex
   extra=$('recover').value
   reading=(v/100).toFixed(2)+' V'
   ok=v<=100&&r===1
   verdict=reading+(v>100?' 超过 1 V。':' 未超过 1 V。')+['恢复情况待核查。','恢复检查满足。','恢复异常，需要调查。'][r]
 }
 $('result').className=ok?'good':'bad'
 $('result').textContent=verdict+'仅覆盖本次设置。'
 records.unshift([names[mode],mode?$('lead').value:'三线并接',$('pol').value,mode===2?'—':$('pe').value,mode===2?'100 Ω':$('target').value,reading,extra,verdict])
 logRows()
}
const headings=['模拟项目','施加点','极性','PE','观察点','示例值','恢复','本次判断']
function logRows(){
 $('count').textContent=' · '+records.length+' 条'
 $('log').innerHTML='<table>'+[headings,...records].map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>'
}
$('clear').onclick=()=>{if(records.length&&confirm('清空本页的演示记录？')){records=[];logRows()}}
$('save').onclick=()=>{
 const a=document.createElement('a')
 a.download='防除颤-教学模拟.csv'
 a.href=URL.createObjectURL(new Blob(['\ufeff'+[headings,...records].map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}))
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const refs=[
 [538,'6.2 / 8.5.5.1　先确定范围','防除颤分类适用于整个应用部分。BF、CF 本身不能证明具备防除颤能力。先查预期用途及应用部分划分，再逐个评估。'],
 [513,'7.2.10　标识与附件','查对应标识 5841、5334、5336（B、BF、CF）。若保护部分依靠患者电缆，相关插口附近需有 W001 警告，说明书需解释正确选线的重要性。见下页。'],
 [539,'8.5.5.1 a)　危险能量','外壳和已接导联连接器、信号端口、面积不小于底面的金属箔、其他应用部分及未用连接均需考虑。完全身体佩戴设备豁免此项，不能据此省略所有其他检查。已脱离设备的连接导线及其连接器另见注 1。'],
 [539,'8.5.5.1 a)　金属箔铺在哪里？','被测设备放在试验用金属箔上，箔面积至少等于设备底面积。这里从下到上依次为桌面、金属箔、监护仪。图 9、10 的底部箔和贴在非导电外壳上的箔是不同观察点。未保护接地的规定部位逐一接入测量网络。'],
 [542,'8.5.5.2 a)　为什么图 11 没画底部箔？','图 11 简化了设备。接入设备测 E1 时，正文要求 8.5.5.1 a) 所列部位接地，包含底部金属箔。测 E2 时将设备从试验电路移除。两次都测 100 Ω 负载获得的能量。'],
 [540,'图 9　共模','同一功能的患者连接并接，排除已保护接地或功能接地的连接。多功能时一次测一个功能，断开其他功能。观察隔离屏障及跨屏障耦合。'],
 [541,'图 10　差模','逐个患者连接施加，其余同一应用部分的连接接地。单连接不做此差模。预期完全在体内、彼此紧邻且可认为除颤时等电位的多连接也不做此项。'],
 [542,'8.5.5.1　条件与恢复','按说明书接网运行。除永久安装设备外，保护接地导体接通和断开分别试验（如适用），移除外部功能接地。应用部分的绝缘表面覆金属箔或适用时浸 0.9% 盐水。未保护接地的观察点逐一测量，反极性重复。Y1–Y2 峰值不超过 1 V。随附文件规定的恢复时间后检查相关要求、基本安全及基本性能。'],
 [543,'8.5.5.2　图 11 能量减少','采用说明书推荐附件，逐个应用部分或连接试验，其余同一应用部分连接接地，8.5.5.1 a) 所列部位接地。完全在体内且紧邻的多个连接视为一个。先接设备测 E1，再移除测 E2，均取无感 100 Ω 上的能量。每个极性独立验证 E1 ≥ 90% E2。'],
 [573,'8.9.1.15　绝缘距离','为满足 8.5.5.1 所需的爬电距离和电气间隙均至少 4 mm。仍要核对其他绝缘要求。8.5.4 确定工作电压时不计可能的除颤电压。'],
 [713,'附录 A　为什么检查未用接口？','联想监护仪只接 ECG，操作者同时接触未用 IBP 接口的情形。翻到下一页阅读风险解释。授课时区分附录解释和正文要求。'],
 [542,'读图练习　三个电压如何区分？','5 kV 是电容充电电压，曲线是忽略设备分流的串联 RLC 计算值。图 9、10 的 50 Ω 及图 11 的 400 Ω 位于设备支路。Y1–Y2 是观察点经过测量网络的输出，须独立测量。']]
$('refs').innerHTML=refs.map(([p,t,s])=>'<div class="card"><b>'+t+'</b><p>'+s+'</p>'+link(p,'依据')+'</div>').join('')
const quiz=[
 ['ECG 共模时，三个未接地的患者连接如何处理？',['只接 RA','同一功能三线并接','逐线接地'],1,'同功能并接，其他功能断开。',540],
 ['图 10 选中 LA 后，RA 和 LL 怎么处理？',['都接地','都悬空','与 LA 并接'],0,'同一应用部分剩余连接接地。',541],
 ['Y1–Y2 为 1.00 V，尚未核查恢复，能下什么结论？',['超过限值','整机合格','峰值未超限，恢复待查'],2,'还须检查基本安全和基本性能，并覆盖其余条件。',542],
 ['接入 269 J，移除 300 J，如何判断？',['满足','不足 90%'],1,'最低需要 270 J，不能先将百分比取整。',542],
 ['完全身体佩戴的设备能否据此取消所有防除颤验证？',['不能','能'],0,'豁免有明确范围，仍需评估恢复和能量减少等要求。',539],
 ['换用不含原限流元件的导联线，能直接沿用结果吗？',['可以','需重新评估'],1,'线缆可能承担保护功能，并改变分流。',514]]
function start(){
 let done=0,right=0
 $('score').textContent='共 6 题，选择后查看依据。'
 $('questions').innerHTML=''
 quiz.forEach(([q,answers,key,why,p],i)=>{
   const box=document.createElement('div');box.className='card'
   box.innerHTML='<h3>'+(i+1)+'　'+q+'</h3>'+answers.map(x=>'<button>'+x+'</button>').join(' ')+'<p></p>'
   const buttons=box.querySelectorAll('button')
   buttons.forEach((b,j)=>b.onclick=()=>{
     buttons.forEach(x=>x.disabled=true)
     buttons[key].className='on'
     if(j===key)right++
     else b.style.background='#ffe6dc'
     box.querySelector('p').innerHTML=(j===key?'正确。':'再看一下。')+why+' '+link(p,'依据')
     $('score').textContent='已答 '+(++done)+' / 6　答对 '+right+' 题'
   })
   $('questions').append(box)
 })
}
$('retry').onclick=start
start();lesson(0);logRows()
