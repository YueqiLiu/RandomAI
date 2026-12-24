
const key='galaxy-ops-prototype-v1'
const seed={spaces:[
 {name:'North Studio',id:'WS-1001',plan:'Growth',cycle:'月付',quota:420,members:[['jamie@north.example',true],['alex@north.example',true]],owner:0,logs:[]},
 {name:'Forma Living',id:'WS-1002',plan:'Starter',cycle:'年付',quota:86,members:[['lee@forma.example',true],['sam@forma.example',false]],owner:0,logs:[]},
 {name:'Atelier Nine',id:'WS-1003',plan:'Free',cycle:'免费',quota:10,members:[['zoe@nine.example',true]],owner:0,logs:[]}],
 leads:[{brand:'North Studio',person:'Jamie',email:'jamie@north.example',focus:'达人邀约与报价',status:'已约演示',rep:'林悦',workspace:'WS-1001',history:[]},{brand:'Lumen Goods',person:'Avery',email:'avery@lumen.example',focus:'完整产品演示',status:'待联系',rep:'',workspace:null,history:[]}]}
let savedVersion=localStorage.getItem(key)
const db=JSON.parse(savedVersion||JSON.stringify(seed))
// Include the phone-registration example when opening a previously saved demo.
if(!db.spaces.some(s=>s.id==='WS-1004')){
 db.spaces.push({name:'Mori Home',id:'WS-1004',plan:'Starter',cycle:'月付',quota:95,
  members:[['+86 138 0000 0126',true],['team@mori.example',true]],owner:0,logs:[]})
}
const el=id=>document.getElementById(id)
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(text,act,n='')=>'<button data-act="'+act+'" data-n="'+n+'">'+text+'</button>'
const table=(cols,rows)=>'<table class="table"><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
let page='accounts',space=null,query='',tier='',commit
let startDate='',endDate=''
const benefits=[
 ['search','本周期剩余搜索次数','次'],
 ['invites','每月首次邀约额度','次'],
 ['campaigns','同时进行的 Campaign 上限','个'],
 ['videos','同时监控视频上限','条'],
 ['pool','每次搜索候选达人上限','人'],
 ['seats','团队席位','席']
]
const defaults={Free:[20,1,10,50,1],Starter:[300,5,100,200,2],Growth:[1500,20,500,500,5],Scale:[5000,'不限',2000,1000,15],Enterprise:['定制','不限','定制','定制','定制']}
const demoExpiry={'WS-1001':'2027-01-01','WS-1002':'2027-12-03','WS-1004':'2027-01-07'}
db.spaces.forEach((s,i)=>{
 s.planExpiresOn??=demoExpiry[s.id]??null
 s.members.forEach((m,j)=>{m[2]??='2026-12-'+String(1+i*2+j).padStart(2,'0')})
 s.limits??=Object.fromEntries(benefits.map(([key],j)=>[key,j===0?s.quota:defaults[s.plan][j-1]]))
})
function identity(login){return login.includes('@')?login.toLowerCase():login.replace(/[^0-9]/g,'').replace(/^86(?=1[0-9]{10}$)/,'')}
function benefitTable(s){
 return table(['权益项','当前值','操作'],benefits.map(([key,label,unit],i)=>{
 const value=s.limits[key]
 return [label,typeof value==='number'?value+' '+unit:value,button('调整','quota',i)]
 }))
}
function today(){
 return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
}
const staff=db.staff??=[
 {uid:'admin',name:'后台管理',role:'后台管理员'},
 {uid:'OP-201',name:'林悦',role:'普通员工',manager:'OP-101'},
 {uid:'OP-101',name:'陈宁',role:'市场管理员'},
 {uid:'OP-102',name:'周晴',role:'市场管理员'}
]
db.gifts??=[]
if(!db.approvalExamplesAdded){
 const examples=[
  ['WS-1002','Starter',3,'已批准','补偿邀约服务中断的三天','已核实服务中断时长'],
  ['WS-1001','Growth',30,'已驳回','申请延长一个月用于下一轮活动','本次活动已结束，请确认下轮排期后再提交'],
  ['WS-1004','Starter',7,'待审批','为新团队延长一周培训时间',''],
  ['WS-1003','Starter',14,'待审批','商家希望试用达人邀约功能两周','']
 ]
 const samples=[]
 examples.forEach(([id,plan,days,status,reason,decision],i)=>{
  const s=db.spaces.find(w=>w.id===id)
  if(!s)return
  samples.push({space:id,plan,days,status,reason,sender:'OP-201',manager:'OP-101'})
  const day='2026/12/'+(10+i)
  const content=plan+' '+days+' 天'
  if(decision)s.logs.push({time:day+' 15:30',uid:'OP-101',name:'陈宁',message:status+' · '+content,reason:decision})
  s.logs.push({time:day+' 10:00',uid:'OP-201',name:'林悦',message:'提交赠送申请 · '+content,reason})
 })
 db.gifts.unshift(...samples)
 db.approvalExamplesAdded=true
}
let actor=staff.find(u=>!u.closed&&u.uid===sessionStorage.getItem('ops-login-demo'))
function staffName(uid){
 const user=staff.find(u=>u.uid===uid)
 return user.name+'（'+user.uid+'）'
}
if(actor && (actor.passwordVersion||0)!==Number(sessionStorage.getItem('ops-password-version')))actor=null
async function passwordProof(password,salt){
 const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new Uint8Array(salt),iterations:600000},material,256)
 return Array.from(new Uint8Array(bits)).join('.')
}
async function passwordMatches(user,password){
 return user.credential?await passwordProof(password,user.credential.salt)===user.credential.proof:password==='GalaxyDemo26'
}
el('operator').onclick=()=>navigate('profile')
function profile(){
 el('app').innerHTML='<h1>个人中心</h1><section><h2>账号信息</h2><dl><dt>姓名</dt><dd>'+esc(actor.name)+'</dd><dt>UID</dt><dd>'+esc(actor.uid)+'</dd><dt>角色</dt><dd>'+esc(actor.role)+'</dd></dl>'+button('修改密码','changePassword')+'</section>'
}
function changePassword(){
 const user=actor
 dialog('修改我的密码','<label>当前密码<input type="password" autocomplete="current-password" name="current" required></label><label>新密码（至少 8 位）<input type="password" autocomplete="new-password" name="password" minlength="8" required></label><label>确认新密码<input type="password" autocomplete="new-password" name="confirm" required></label><p id="passwordError" role="alert"></p>',async v=>{
  const fail=message=>{el('passwordError').textContent=message;return false}
  if(v.password.length<8||v.password!==v.confirm)return fail('新密码至少 8 位，两次输入须一致')
  if(!await passwordMatches(user,v.current))return fail('当前密码不正确')
  if(v.current===v.password)return fail('新密码须与当前密码不同')
  const salt=Array.from(crypto.getRandomValues(new Uint8Array(16)))
  const proof=await passwordProof(v.password,salt)
  if(localStorage.getItem(key)!==savedVersion)return fail('账号数据已更新，请刷新后重试')
  user.credential={salt,proof};user.passwordVersion=(user.passwordVersion||0)+1
  sessionStorage.setItem('ops-password-version',String(user.passwordVersion))
  db.staffLogs??=[]
  db.staffLogs.unshift({time:new Date().toISOString(),operator:user.uid,name:user.name,target:user.uid,action:'修改本人密码'})
 },'保存新密码')
}
el('loginForm').onsubmit=async e=>{
 e.preventDefault()
 const form=e.currentTarget
 const user=staff.find(u=>!u.closed&&u.uid.toLowerCase()===form.elements.uid.value.trim().toLowerCase())
 const password=form.elements.password.value
 const valid=user && await passwordMatches(user,password)
 if(!valid){
  el('loginError').textContent='账号或密码有误，请重新输入';return
 }
 actor=user
 sessionStorage.setItem('ops-password-version',String(user.passwordVersion||0))
 sessionStorage.setItem('ops-login-demo',user.uid)
 form.reset();el('loginError').textContent=''
 navigate('accounts')
}
el('logout').onclick=()=>{
 sessionStorage.removeItem('ops-login-demo')
 actor=null;startDate='';endDate=''
 navigate('accounts')
 el('loginForm').elements.uid.focus()
}
el('approvals').onclick=()=>navigate('approvals')
function auditTable(s){
 if(!s.logs.length)return '暂无操作记录'
 return table(['操作时间','操作人 UID','姓名','操作内容','原因'],s.logs.map(r=>typeof r==='string'?
 ['历史记录','-','-',esc(r),'-']:[r.time,r.uid,r.name,esc(r.message),esc(r.reason)]))
}
function applyGift(s,g){
 const base=s.planExpiresOn>today()&&s.plan!=='Free'?s.planExpiresOn:today()
 const date=new Date(base+'T00:00:00Z')
 date.setUTCDate(date.getUTCDate()+g.days)
 if(s.plan==='Free'){
 s.plan=g.plan;s.cycle='赠送'
 benefits.slice(1).forEach(([key],i)=>{s.limits[key]=defaults[g.plan][i]})
 }
 s.planExpiresOn=date.toISOString().slice(0,10)
}
function approvalList(){
 const items=db.gifts.flatMap((g,i)=>{
 if(g.sender!==actor.uid&&g.manager!==actor.uid)return []
 const canReview=actor.role==='市场管理员'&&actor.uid===g.manager&&g.status==='待审批'
 return [[db.spaces.find(s=>s.id===g.space).name,'会员赠送',g.plan+' · '+g.days+' 天',staffName(g.sender),staffName(g.manager),esc(g.reason),g.status,canReview?button('批准','approve',i)+' '+button('驳回','reject',i):'—']]
 }).reverse()
 el('app').innerHTML='<h1>操作审批</h1><section>'+(items.length?table(['商家','申请类型','申请内容','申请人','对应管理员','申请原因','状态','操作'],items):'当前账号暂无审批记录')+'</section>'
}
let repFilter=''
const leadRanges={applied:[],followed:[]}
const leadPickers=[]
function repOptions(){
 return staff.filter(u=>!u.closed&&u.uid!=='admin').map(u=>'<option value="'+u.uid+'">'+esc(u.name)+'</option>').join('')
}
function leadDateField(key,label){
 return '<div class="date-field"><input id="'+key+'" aria-label="'+label+'" placeholder="'+label+'" readonly><button type="button" id="'+key+'Clear" aria-label="清除'+label+'" hidden>×</button></div>'
}
const topics=['创建营销活动','筛选合作达人','达人邀约与报价','跟踪履约与交付','分析营销效果','了解完整流程']
const statuses=['待联系','已联系','已约演示','已完成演示','已关闭']
let siteFilter='',countryFilter='',statusFilter='',topicFilter=[]
function leadTopics(l){
 const values=(Array.isArray(l.focus)?l.focus:[l.focus]).filter(Boolean).map(x=>x==='完整产品演示'?'了解完整流程':x)
 return [...topics.filter(x=>values.includes(x)),...values.filter(x=>!topics.includes(x))]
}
function canFollow(l){return actor && (actor.role==='市场管理员'||actor.uid===l.repUid)}
function filterSelect(id,label,options){
 return '<select id="'+id+'" aria-label="'+label+'"><option value="">全部'+label+'</option>'+options.map(x=>'<option>'+esc(x)+'</option>').join('')+'</select>'
}
function leadFilters(){
 const field=(title,html)=>'<div class="lead-field"><span>'+title+'</span>'+html+'</div>'
 const countries=[...new Set(db.leads.map(l=>l.country).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'zh-CN'))
 return field('站点',filterSelect('leadSite','站点',['国内版','海外版']))+
 field('国家/地区',filterSelect('leadCountry','国家/地区',countries))+
 field('跟进状态',filterSelect('leadStatus','状态',statuses))+
 field('负责人','<select id="repFilter" aria-label="负责人"><option value="">全部负责人</option><option value="none">未分配</option>'+repOptions()+'</select>')+
 field('演示重点','<details id="topicMenu"><summary aria-label="筛选演示重点">'+(topicFilter.length?'已选 '+topicFilter.length+' 项':'全部重点')+'</summary><div class="topic-menu">'+topics.map(x=>'<label><input type="checkbox" class="topic-filter" value="'+x+'" '+(topicFilter.includes(x)?'checked':'')+'>'+x+'</label>').join('')+'</div></details>')+
 field('申请日期',leadDateField('applied','选择申请日期区间'))+
 field('最新跟进日期',leadDateField('followed','选择最新跟进日期区间'))

}
function bindLeadFilters(){
 const bar=el('search').closest('.toolbar')
 bar.classList.add('lead-toolbar')
 bar.parentElement.classList.add('lead-card')
 const search=el('search')
 const top=document.createElement('div')
 top.className='lead-search'
 bar.before(top)
 top.append(search)
 top.insertAdjacentHTML('beforeend','<span id="leadCount" role="status"></span><button type="button" id="resetLeads">重置筛选</button>')
 el('resetLeads').onclick=()=>{navigate('leads');el('search').focus()}
 el('leadCountry').value=countryFilter
 el('leadCountry').onchange=e=>{countryFilter=e.target.value;rows()}
 el('leadSite').value=siteFilter
 el('leadStatus').value=statusFilter
 el('leadSite').onchange=e=>{siteFilter=e.target.value;rows()}
 el('leadStatus').onchange=e=>{statusFilter=e.target.value;rows()}
 document.querySelectorAll('.topic-filter').forEach(input=>input.onchange=()=>{
  topicFilter=Array.from(document.querySelectorAll('.topic-filter:checked'),x=>x.value)
  input.closest('details').querySelector('summary').textContent=topicFilter.length?'已选 '+topicFilter.length+' 项':'全部重点'
  rows()
 })
 el('repFilter').value=repFilter
 el('repFilter').onchange=e=>{repFilter=e.target.value;rows()}
 for(const key of Object.keys(leadRanges)){
  const clear=el(key+'Clear')
  clear.hidden=!leadRanges[key].length
  const calendar=flatpickr(el(key),{mode:'range',locale:'zh',dateFormat:'Y-m-d',defaultDate:leadRanges[key],
   onChange(dates,_,instance){
    if(dates.length===1)return
    leadRanges[key]=dates.map(d=>instance.formatDate(d,'Y-m-d'))
    clear.hidden=!dates.length;rows()
   },
   onClose(dates,_,instance){if(dates.length===1)instance.setDate(leadRanges[key],false)}
  })
  clear.onclick=()=>calendar.clear()
  leadPickers.push(calendar)
 }
}
document.addEventListener('click',event=>{
 const menu=el('topicMenu')
 if(menu?.open&&!menu.contains(event.target))menu.open=false
})
document.addEventListener('keydown',event=>{
 const menu=el('topicMenu')
 if(event.key==='Escape'&&menu?.open){menu.open=false;menu.querySelector('summary').focus()}
})
function withinRange(date,range){return !range.length||(date>=range[0]&&date<=range[1])}
if(!db.domesticLeadExamples){
 db.leads.push(
  {brand:'青禾家居',person:'许宁',wechat:'qinghe_demo',email:'xu@qinghe.example',country:'中国',site:'国内版',focus:['达人邀约与报价','了解完整流程'],link:'https://qinghe.example',channel:'朋友或同事推荐',source:'/',applied:'2026-12-17',status:'待联系',rep:'',history:[]},
  {brand:'山谷户外',person:'陈川',phone:'+86 138 0000 0128',country:'中国',site:'国内版',focus:'筛选合作达人',applied:'2026-12-18',status:'待联系',rep:'',history:[]}
 )
 db.domesticLeadExamples=true
}
function primaryContact(l,i){
 if(l.site==='国内版'&&l.wechat)return esc(l.wechat)+' '+button('复制微信','copyWechat',i)
 if(l.site==='国内版'&&l.phone)return esc(l.phone)
 if(l.email)return '<a href="mailto:'+esc(encodeURIComponent(l.email))+'">'+esc(l.email)+'</a>'
 return esc(leadContacts(l)[0]||'-')
}
function leadContacts(l){
 return [['微信',l.wechat],['手机',l.phone],['邮箱',l.email]].filter(([,value])=>value).map(([type,value])=>type+'：'+value)
}
for(const l of db.leads){
 const overseasExample={'jamie@north.example':'美国','avery@lumen.example':'英国'}[l.email]
 if(overseasExample){l.country??=overseasExample;l.site??='海外版'}
 l.repUid??=staff.find(u=>u.name===l.rep)?.uid||''
 l.applied??=({'North Studio':'2026-12-15','Lumen Goods':'2026-12-17'})[l.brand]||''
 const oldDate=String(l.history[0]||'').match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/)
 l.followed??=oldDate?[oldDate[1],oldDate[2].padStart(2,'0'),oldDate[3].padStart(2,'0')].join('-'):''
}
let picker
function staffList(){
 const members=staff.flatMap((u,i)=>u.uid==='admin'?[]:[[esc(u.uid),esc(u.name),u.role,u.manager?esc(staffName(u.manager)):'-',u.closed?'已注销':'正常',u.closed?'—':button('修改权限','editStaff',i)+' '+button('注销','closeStaff',i)+' '+button('重置密码','resetStaff',i)]])
 el('app').innerHTML='<h1>运营账号管理</h1><section>'+button('添加运营账号','newStaff')+table(['UID','姓名','角色','审批管理员','状态','操作'],members)+'</section>'
}
el('staffNav').onclick=()=>navigate('staff')
function nextOperatorUid(){
 const largest=staff.reduce((max,user)=>{
  const match=/^OP-(\d+)$/.exec(user.uid)
  return match?Math.max(max,Number(match[1])):max
 },0)
 return 'OP-'+String(largest+1).padStart(6,'0')
}
function manageStaff(action,i){
 const u=action==='newStaff'?null:staff[i]
 if(actor?.uid!=='admin'||(u&&(u.closed||u.uid==='admin')))return
 if(action==='resetStaff'){
  if(!u)return
  dialog('重置密码','<p>确定将 '+esc(staffName(u.uid))+' 的密码重置为默认密码吗？</p><p>重置后，该账号需要重新登录。</p>',()=>{
   delete u.credential
   u.passwordVersion=(u.passwordVersion||0)+1
   db.staffLogs??=[]
   db.staffLogs.unshift({time:new Date().toISOString(),operator:actor.uid,name:actor.name,target:u.uid,action:'重置密码',reason:'恢复默认密码'})
  },'确认重置')
  return
 }
 const closing=action==='closeStaff'
 const managers=staff.filter(m=>!m.closed&&m.role==='市场管理员'&&m!==u)
 const managerOptions=managers.map(m=>'<option value="'+m.uid+'">'+esc(m.name)+' · '+m.uid+'</option>').join('')
 const html=u?'<p>'+esc(staffName(u.uid))+'</p>':'<p>运营账号 UID 将在创建时自动生成。</p><label>姓名<input name="name" maxlength="30" required></label>'
 const roles='<label>角色<select name="role"><option>普通员工</option><option>市场管理员</option></select></label><label id="managerField">审批管理员<select name="manager">'+managerOptions+'</select></label>'
 const handoff=u&&u.role==='市场管理员'&&(staff.some(m=>!m.closed&&m.manager===u.uid)||db.gifts.some(g=>g.manager===u.uid&&g.status==='待审批'))
 dialog(closing?'注销运营账号':u?'修改运营账号权限':'添加运营账号',html+(closing?'<p>注销后无法登录，历史操作记录将保留。</p>':roles)+(handoff?'<label id="handoffField">移交下属员工及待审批申请至<select name="handoff">'+managerOptions+'</select></label>':'')+'<p id="staffError" role="alert"></p>'+reason,v=>{
  const fail=msg=>{el('staffError').textContent=msg;return false}
  const uid=u?.uid||nextOperatorUid()
  if(!u&&staff.some(m=>m.uid.toUpperCase()===uid))return fail('该 UID 已使用')
  if(!u&&(!v.name.trim()||/[<>&"']/.test(v.name)))return fail('请输入有效姓名')
  if(!closing&&v.role==='普通员工'&&!managers.some(m=>m.uid===v.manager))return fail('请选择有效的审批管理员')
  if(handoff&&(closing||v.role!=='市场管理员')){
   if(!managers.some(m=>m.uid===v.handoff))return fail('请先添加可接任的市场管理员')
   staff.filter(m=>!m.closed&&m.manager===uid).forEach(m=>m.manager=v.handoff)
   db.gifts.filter(g=>g.manager===uid&&g.status==='待审批').forEach(g=>g.manager=v.handoff)
  }
  if(closing){u.closed=true;db.leads.filter(l=>l.repUid===uid).forEach(l=>{l.repUid='';l.rep=''})}
  else{
   const member=u||{uid,name:v.name.trim()}
   member.role=v.role;member.manager=v.role==='普通员工'?v.manager:''
   if(!u)staff.push(member)
   if(member.manager)db.gifts.filter(g=>g.sender===uid&&g.status==='待审批').forEach(g=>g.manager=member.manager)
  }
 })
 const form=el('actionForm').elements
 if(!closing){
  form.role.value=u?.role||'普通员工'
  if(u?.manager)form.manager.value=u.manager
  form.role.onchange=()=>{el('managerField').hidden=form.role.value!=='普通员工';if(handoff)el('handoffField').hidden=form.role.value==='市场管理员'}
  form.role.onchange()
 }
}
window.addEventListener('storage',e=>{if(e.key===key)location.reload()})
function render(){
 leadPickers.splice(0).forEach(calendar=>calendar.destroy())
 el('loginPanel').hidden=!!actor
 el('workspace').hidden=!actor
 el('logout').hidden=!actor
 el('operator').hidden=!actor
 if(!actor){picker?.destroy();picker=null;el('app').innerHTML='';el('operator').textContent='';return}
 el('operator').textContent='个人中心 · '+actor.role+' · '+staffName(actor.uid)

 picker?.destroy();picker=null
 el('accounts').className=page==='accounts'?'active':'';el('leads').className=page==='leads'?'active':''
 el('approvals').className=page==='approvals'?'active':''
 const admin=actor.uid==='admin'
 for(const id of ['accounts','leads','approvals'])el(id).hidden=admin
 el('staffNav').hidden=!admin
 if(page==='profile'){el('staffNav').className='';profile();return}
 if(admin){el('staffNav').className='active';staffList();return}
 if(page==='approvals'){approvalList();return}
 if(space){detail();return}
 el('app').innerHTML='<h1>'+(page==='accounts'?'账号管理':'Demo 申请')+'</h1><section><div class="toolbar"><input id="search" aria-label="搜索" placeholder="'+(page==='accounts'?'搜索商家、邮箱、手机号或空间 ID':'搜索品牌、联系人、联系方式或空间 ID')+'">'+(page==='accounts'?'<select class="form-select w-auto" id="tier" aria-label="套餐"><option value="">全部套餐</option>'+['Free','Starter','Growth','Scale','Enterprise'].map(x=>'<option>'+x+'</option>').join('')+'</select><div class="date-filter"><div class="date-field"><input id="registeredRange" aria-label="选择注册日期区间" placeholder="选择注册日期区间" readonly><button id="clearRange" type="button" aria-label="清除日期" title="清除日期" hidden>×</button></div></div>':leadFilters())+'</div><div id="results"></div></section>'
 el('search').value=query;el('search').oninput=e=>{query=e.target.value;rows()}
 if(page==='leads')bindLeadFilters()
 if(el('registeredRange')){
 const saved=()=>[startDate,endDate].filter(Boolean)
 el('clearRange').hidden=!startDate
 picker=flatpickr(el('registeredRange'),{
  mode:'range',locale:'zh',dateFormat:'Y-m-d',defaultDate:saved(),
  onChange(dates,_,instance){
   if(dates.length===1)return
   startDate=dates[0]?instance.formatDate(dates[0],'Y-m-d'):''
   endDate=dates[1]?instance.formatDate(dates[1],'Y-m-d'):''
   el('clearRange').hidden=!startDate
   rows()
  },
  onClose(dates,_,instance){
   if(dates.length===1)instance.setDate(saved(),false)
  }
 })
 el('clearRange').onclick=()=>picker.clear()
 }
 if(el('tier')){el('tier').value=tier;el('tier').onchange=e=>{tier=e.target.value;rows()}}
 rows()
}
function rows(){
 const matches=s=>s.toLowerCase().includes(query.trim().toLowerCase())
 let cols,data
 if(page==='accounts'){
 const digits=query.replace(/\D/g,'')
 const phoneMatch=login=>digits && /^[+\d\s()-]+$/.test(query) && !login.includes('@') && login.replace(/\D/g,'').includes(digits)
 if(startDate&&endDate&&startDate>endDate){el('results').textContent='结束日期须晚于或等于起始日期';return}
 cols=['商家 / 工作空间','主账号','套餐','套餐到期日期','成员数','']
 data=db.spaces.flatMap((s,i)=>{
 if(tier&&s.plan!==tier)return []
 const [login,,date]=s.members[s.owner]
 const searchText=[s.name,s.id,...s.members.map(m=>m[0])].join(' ')
 const dateMatches=s.members.some(member=>(!startDate||member[2]>=startDate)&&(!endDate||member[2]<=endDate))
 if(!dateMatches)return []
 if(!matches(searchText)&&!phoneMatch(login)&&!s.members.some(member=>phoneMatch(member[0])))return []
 return [['<b>'+esc(s.name)+'</b><br><small>'+esc(s.id)+'</small>',esc(login),s.plan,s.plan==='Free'?'-':esc(s.planExpiresOn||'-'),s.members.filter(m=>m[1]).length,button('查看详情','open',i)]]
 })
 }else{
 cols=['品牌 / 公司','国家/地区','联系人','申请日期','演示重点','状态','负责人','最新跟进日期','']
 data=db.leads.map((l,i)=>({l,i})).sort((a,b)=>(b.l.submittedAt||b.l.applied||'').localeCompare(a.l.submittedAt||a.l.applied||'')).flatMap(({l,i})=>{
  if(countryFilter&&l.country!==countryFilter)return []
  if(siteFilter&&l.site!==siteFilter || statusFilter&&l.status!==statusFilter || topicFilter.length&&!leadTopics(l).some(x=>topicFilter.includes(x)))return []
  if(!matches([l.brand,l.person,l.email,l.wechat,l.phone,l.workspace].join(' ')) && !(l.phone && /^[+0-9 ()-]+$/.test(query) && l.phone.replace(/\D/g,'').includes(query.replace(/\D/g,''))))return []
  if(repFilter&&repFilter!==(l.repUid||(l.rep?'legacy':'none')))return []
  if(!withinRange(l.applied,leadRanges.applied)||!withinRange(l.followed,leadRanges.followed))return []
  return [[esc(l.brand)+'<br><small>'+esc(l.site||'-')+'</small>',esc(l.country||'-'),esc(l.person)+'<br><small>'+primaryContact(l,i)+'</small>',l.applied||'-',leadTopics(l).map(esc).join('、'),l.status,esc(l.rep||'未分配'),l.followed||'-',button('申请详情','leadDetail',i)+' '+(canFollow(l)?button('跟进','lead',i)+' ':'')+button('跟进记录（'+l.history.length+'）','records',i)]]
 })
 }
 if(page==='leads'){
  el('leadCount').textContent=data.length+' 条申请'
  el('resetLeads').disabled=!(query||topicFilter.length||repFilter||countryFilter||siteFilter||statusFilter||leadRanges.applied.length||leadRanges.followed.length)
 }
 el('results').innerHTML=data.length?table(cols,data):'<p>没有匹配的记录</p>'
}
function detail(){
 const s=space
 el('app').innerHTML=button('← 账号管理','back')+'<h1>'+s.name+'</h1><span class="muted">'+s.id+'</span><section><h2>套餐与权益</h2><p><b>'+s.plan+'</b> · '+s.cycle+' · 到期日 '+(s.planExpiresOn||'-')+'</p>'+button('赠送会员','gift')+benefitTable(s)+'</section><section><div class="section-head"><h2>工作空间成员</h2>'+button('添加子账号','add')+'</div>'+table(['登录账号','角色','注册日期','空间访问状态','操作'],s.members.map(([login,on,date],i)=>[esc(login)+'<br><small>'+(login.includes('@')?'邮箱注册':'手机号注册')+'</small>',i===s.owner?'<span class="pill">主账号</span>':'子账号',date,on?'正常':'已停用',i===s.owner?button('变更主账号','owner'):button(on?'停用':'恢复','toggle',i)]))+'</section><section><h2>操作记录</h2>'+auditTable(s)+'</section>'
}
function navigate(p){siteFilter='';countryFilter='';statusFilter='';topicFilter=[];repFilter='';leadRanges.applied=[];leadRanges.followed=[];page=p;space=null;query='';tier='';el('notice').textContent='';render()}
el('accounts').onclick=()=>navigate('accounts');el('leads').onclick=()=>navigate('leads')
const reason='<label>操作原因<textarea name="reason" required maxlength="200"></textarea></label>'
function dialog(title,html,save,confirmLabel='确认保存'){el('actionConfirm').textContent=confirmLabel;el('actionTitle').textContent=title;el('fields').innerHTML=html;commit=save;el('modal').showModal()}
el('cancel').onclick=()=>el('modal').close()
el('actionForm').onsubmit=async e=>{
 e.preventDefault();const v=Object.fromEntries(new FormData(e.target))
 if('reason' in v&&!v.reason.trim()){e.target.elements.reason.focus();return}
 if(localStorage.getItem(key)!==savedVersion){el('modal').close();el('notice').textContent='数据已更新，请刷新后重新操作';return}
 if(await commit(v)===false)return;savedVersion=JSON.stringify(db);localStorage.setItem(key,savedVersion);el('modal').close();render();el('notice').textContent='已保存到本地演示数据'
}
function log(message,why,target=space){
 target.logs.unshift({time:new Date().toLocaleString('zh-CN'),uid:actor.uid,name:actor.name,message,reason:why.trim()})
}
function recordMarkup(r){
 if(typeof r==='string')return '<article class="entry"><p>'+esc(r)+'</p></article>'
 return '<article class="entry"><strong>'+esc(r.time)+' · '+esc(r.actor)+'</strong>'+
  (r.note?'<p>'+esc(r.note)+'</p>':'')+
  r.changes.map(change=>'<div class="muted">'+esc(change)+'</div>').join('')+'</article>'
}
el('closeRecords').onclick=()=>el('records').close()
function detailFields(title,fields){
 return '<h3>'+title+'</h3><dl class="lead-info">'+Object.entries(fields).map(([label,value])=>'<dt>'+esc(label)+'</dt><dd>'+esc(value||'—')+'</dd>').join('')+'</dl>'
}
function showRecords(n,detail=false){
 const l=db.leads[n]
 el('recordTitle').textContent=l.brand+' · '+(detail?'申请详情':'跟进记录')
 el('recordContact').textContent=[l.person,...leadContacts(l)].join(' · ')
 const history=l.history.length?l.history.map(recordMarkup).join(''):'<p>暂无跟进记录</p>'+(canFollow(l)?'<button id="firstFollow">添加首次跟进</button>':'')
 let info=''
 if(detail){
  info=detailFields('商家提交信息',{'品牌或公司':l.brand,'联系人':l.person,'国家/地区':l.country,'演示重点':leadTopics(l).join('、'),'官网、店铺或商品链接':l.link,'获知渠道':l.channel,'商家备注':l.message})
  const tracking=Object.entries(l.utm||{})
  info+=detailFields('申请来源',{'站点版本':l.site,'申请时间':l.submittedAt||l.applied,'来源页面':l.source,...(tracking.length?Object.fromEntries(tracking):{'UTM 参数':''})})
  info+=detailFields('跟进信息',{'关联工作空间':l.workspace||'未关联','负责人':l.rep||'未分配','跟进状态':l.status})+'<h3>员工跟进记录</h3>'
 }
 el('recordBody').innerHTML=info+history
 if(!l.history.length&&canFollow(l))el('firstFollow').onclick=()=>{el('records').close();openLead(n)}
 el('records').showModal()
}
function openLead(n){
 const l=db.leads[n],states=['待联系','已联系','已约演示','已完成演示','已关闭']
 if(!canFollow(l))return
 const contacts=[l.email,l.phone].filter(Boolean).map(identity)
 const candidates=db.spaces.flatMap(s=>{
  const idx=s.members.findIndex(([login])=>contacts.includes(identity(login)))
  return idx<0?[]:[{id:s.id,label:s.name+' · '+s.id+' · '+(idx===s.owner?'主账号':'子账号')}]
 })
 const spaceField='<label>关联工作空间 ID<input name="workspace" placeholder="输入空间 ID，清空可解除关联" value="'+esc(l.workspace||'')+'"></label>'+
 (candidates.length?'<label>匹配的工作空间<select id="candidate"><option value="">选择候选空间</option>'+candidates.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.label)+'</option>').join('')+'</select></label>':'')
 const currentOwner=l.repUid||(l.rep?'legacy':'')
 dialog('跟进 Demo 申请','<p>'+esc(l.brand)+' · '+esc(l.person)+'<br>'+leadContacts(l).map(esc).join('<br>')+'<br>演示重点：'+leadTopics(l).map(esc).join('、')+'</p>'+spaceField+'<label>跟进状态<select name="status">'+states.map(x=>'<option '+(x===l.status?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>负责人<select name="rep"><option value="">未分配</option>'+repOptions()+(!l.repUid&&l.rep?'<option value="legacy">'+esc(l.rep)+'（历史负责人）</option>':'')+'</select></label><label>本次跟进备注<textarea name="note"></textarea></label>',v=>{
  const changes=[],note=v.note.trim()
  if(!canFollow(l))return false
  const id=v.workspace.trim()
  if(id && id!==l.workspace && !db.spaces.some(s=>s.id===id)){alert('未找到该工作空间 ID');return false}
  if(v.status==='已关闭'&&l.status!==v.status&&!note){alert('请在本次跟进备注中填写关闭原因');return false}
  if(id!==(l.workspace||'')){changes.push('关联空间：'+(l.workspace||'未关联')+' → '+(id||'未关联'));l.workspace=id||null}
  if(v.status!==l.status)changes.push('状态：'+l.status+' → '+v.status)
  if(actor.role==='市场管理员'&&v.rep!==currentOwner){
   const name=staff.find(u=>u.uid===v.rep)?.name||''
   changes.push('负责人：'+(l.rep||'未分配')+' → '+(name||'未分配'))
   l.repUid=v.rep;l.rep=name
  }
  if(!changes.length&&!note){
   el('modal').close();el('notice').textContent='没有新的跟进内容';return false
  }
  l.status=v.status;l.followed=today()
  const time=new Date().toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false})
  l.history.unshift({time,actor:staffName(actor.uid),note,changes})
 })
 el('actionForm').elements.rep.value=currentOwner
 el('actionForm').elements.rep.disabled=actor.role!=='市场管理员'
 if(el('candidate'))el('candidate').onchange=e=>{if(e.target.value)el('actionForm').elements.workspace.value=e.target.value}
}
el('app').onclick=e=>{
 const b=e.target.closest('button[data-act]');if(!b)return
 const n=Number(b.dataset.n),s=space
 if(actor&&page==='profile'&&b.dataset.act==='changePassword'){changePassword();return}
 if(actor?.uid==='admin'){
  if(['newStaff','editStaff','resetStaff','closeStaff'].includes(b.dataset.act))manageStaff(b.dataset.act,n)
  return
 }
 switch(b.dataset.act){
 case 'gift':{
 const plan=s.plan==='Free'?'Starter':s.plan
 const needsApproval=actor.role==='普通员工'
 dialog(needsApproval?'申请赠送会员':'赠送会员','<p>'+s.name+' · '+plan+'</p><p>有效会员从当前到期日顺延，其余从生效当天起算。</p>'+
 (needsApproval?'<p>审批人：'+staffName(actor.manager)+'</p>':'')+
 '<label>赠送天数<input name="days" type="number" min="1" max="3650" step="1" required></label>'+reason,v=>{
 const g={space:s.id,plan,days:Number(v.days),reason:v.reason.trim(),sender:actor.uid,manager:actor.manager||actor.uid,status:needsApproval?'待审批':'已直接赠送'}
 db.gifts.push(g)
 if(!needsApproval)applyGift(s,g)
 log((needsApproval?'提交赠送申请，审批人 '+staffName(g.manager):'赠送生效')+' · '+plan+' '+g.days+' 天',v.reason)
 });break}
 case 'approve':
 case 'reject':{
 const g=db.gifts[n],approve=b.dataset.act==='approve'
 if(!g||actor.role!=='市场管理员'||g.manager!==actor.uid||g.status!=='待审批')break
 const target=db.spaces.find(w=>w.id===g.space)
 dialog(approve?'批准赠送':'驳回申请','<p>'+target.name+' · '+g.plan+' '+g.days+' 天</p><p>申请人：'+staffName(g.sender)+'</p><p>申请原因：'+esc(g.reason)+'</p>'+reason,v=>{
 if(g.status!=='待审批'||g.manager!==actor.uid)return false
 if(approve)applyGift(target,g)
 g.status=approve?'已批准':'已驳回'
 log(g.status+' · '+g.plan+' '+g.days+' 天 · 申请人 '+staffName(g.sender),v.reason,target)
 });break}
 case 'back':space=null;render();break
 case 'open':space=db.spaces[n];el('notice').textContent='';render();break
 case 'toggle':{
 const m=s.members[n],verb=m[1]?'停用':'恢复'
 dialog(verb+'成员访问','<p>'+m[0]+' 在 '+s.name+' 的访问权限将被'+verb+'。</p>'+reason,v=>{m[1]=!m[1];log(verb+' '+m[0],v.reason)});break}
 case 'owner':{
 const options=s.members.flatMap(([email,on],i)=>on&&i!==s.owner?['<option value="'+i+'">'+email+'</option>']:[])
 if(!options.length){el('notice').textContent='当前没有可接任的启用成员';break}
 dialog('变更主账号','<p>当前主账号 '+s.members[s.owner][0]+' 将转为子账号。新主账号接管此空间的订阅权限。</p><label>新主账号<select name="owner">'+options.join('')+'</select></label>'+reason,v=>{log('主账号 '+s.members[s.owner][0]+' → '+s.members[v.owner][0],v.reason);s.owner=Number(v.owner)});break}
 case 'add':{
 dialog('添加子账号','<p>'+s.name+' · 新成员角色为子账号</p><label>邮箱或手机号<input name="login" required maxlength="254"></label><p id="memberError" role="alert"></p>'+reason,v=>{
 const login=v.login.trim(),id=identity(login)
 let error=''
 if(!/^[^\s<>@"&]+@[^\s<>@"&]+\.[^\s<>@"&]+$/.test(login)&&!/^\+?[\d ()-]+$/.test(login))error='请输入有效邮箱或手机号'
 if(!login.includes('@')&&!/^\d{7,15}$/.test(id))error='请输入有效手机号'
 if(s.members.some(m=>identity(m[0])===id))error='该账号已在当前工作空间中'
 if(typeof s.limits.seats==='number'&&s.members.length>=s.limits.seats)error='团队席位已满，请先调整团队席位'
 if(error){el('memberError').textContent=error;return false}
 const existing=db.spaces.flatMap(w=>w.members).find(m=>identity(m[0])===id)
 s.members.push([login,true,existing?.[2]??today()]);log('添加子账号 '+login,v.reason)
 });break}
 case 'quota':{
 const [key,label,unit]=benefits[n],before=s.limits[key]
 const min=key==='seats'?s.members.length:0
 dialog('调整'+label,'<p>'+s.name+' · 当前值 '+before+(typeof before==='number'?' '+unit:'')+'</p><label>调整后（'+unit+'）<input name="value" type="number" min="'+min+'" step="1" max="99999999" required></label>'+reason,v=>{
 const after=Number(v.value);s.limits[key]=after;if(key==='search')s.quota=after;log(label+' '+before+' → '+after+' '+unit,v.reason)
 });break}
 case 'copyWechat':navigator.clipboard.writeText(db.leads[n].wechat).then(()=>el('notice').textContent='微信号已复制').catch(()=>el('notice').textContent='请选中微信号复制');break
 case 'leadDetail':showRecords(n,true);break
 case 'records':showRecords(n);break
 case 'lead':openLead(n);break
 }
}
render()
