const $=s=>document.querySelector(s), modal=$('dialog'),main=$('main')
const languageCodes=['kk','ru','en']
const storedLanguage=localStorage.getItem('licenza.language')
let ru=languageCodes.includes(storedLanguage)?languageCodes.indexOf(storedLanguage):(['0','1','2'].includes(localStorage.getItem('lang'))?Number(localStorage.getItem('lang')):0),page=0,role=0
function setLanguage(i){if(!Number.isInteger(i)||i<0||i>2)return;ru=i;localStorage.setItem('licenza.language',languageCodes[i]);localStorage.setItem('lang',String(i));document.documentElement.lang=languageCodes[i]}
function languageControls(){return '<div class="langs notranslate" translate="no" role="group" aria-label="Language">'+['ҚАЗ','РУС','ENG'].map((v,j)=>'<button type="button" class="'+(j===ru?'on':'')+'" data-lang="'+j+'" aria-pressed="'+(j===ru)+'" title="'+['Қазақша','Русский','English'][j]+'">'+v+'</button>').join('')+'</div>'}
function bindLanguages(onChange){for(const button of document.querySelectorAll('[data-lang]'))button.addEventListener('click',()=>{setLanguage(Number(button.dataset.lang));onChange()})}
let theme=localStorage.theme==='dark'?'dark':'light'
document.documentElement.dataset.theme=theme
const locales=['kk-KZ','ru-RU','en-GB']
const themeIcons=['<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>','<path d="M20.9 13.35A9 9 0 0 1 10.65 3.1 9 9 0 1 0 20.9 13.35Z"/>']
function themeControls(){return '<div class="themes" role="group" aria-label="'+t('Түс тақырыбы|Цветовая тема|Color theme')+'">'+['light','dark'].map((v,j)=>{let label=t(j?'Қара|Тёмная|Dark':'Ақ|Светлая|Light');return '<button type="button" class="'+(theme===v?'on':'')+'" aria-pressed="'+(theme===v)+'" aria-label="'+label+'" title="'+label+'" onclick="setTheme('+j+')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+themeIcons[j]+'</svg></button>'}).join('')+'</div>'}
function setTheme(i){theme=i?'dark':'light';localStorage.theme=theme;document.documentElement.dataset.theme=theme;document.querySelector('.themes').outerHTML=themeControls()}
const t=s=>s.split('|')[ru]||s.split('|')[0],esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M14 14a6 6 0 1 0-4-4L2 18v4h4v-3h3v-3h3z M17 7h.1','M9 5H5v17h14V5h-4 M9 3h6v4H9z M9 12h6 M9 16h4','M4 20V10m7 10V4m7 16v-7','M4 12h16M12 4v16','M6 9l6 6 6-6','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2','M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12l3 3 5-6','M6 6l12 12M18 6L6 18']
const icon=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[i]+'"/></svg>'
const pages=['Басты бет|Главная|Home','Лицензиялар|Лицензии|Licenses','Өтінімдер|Заявки|Requests','Есептер|Отчёты|Reports'],roles=['Әкімші|Администратор|Administrator','IT маманы|IT-специалист|IT specialist','Қызметкер|Сотрудник|Employee'],people=['Дарын Жексенбаев','Айқын Абдраман',''],states=['Күтуде|Ожидает|Pending','Мақұлданды|Одобрена|Approved','Орындалды|Выполнена|Completed','Қабылданбады|Отклонена|Rejected','Жұмысқа қабылданды|Взята в работу|Accepted for work','Орнатылып жатыр|Идёт установка|Installing'],colors=['#ac6500','#2468cd','#00866b','#c34350','#6741bc','#087490'],bgs=['#fff4dc','#e9f2ff','#def7ef','#ffecef','#f0eaff','#ddf6ff']
function date(n=0){let d=new Date(Date.now()+18000000);d.setUTCDate(d.getUTCDate()+n);return [d.getUTCFullYear(),String(d.getUTCMonth()+1).padStart(2,0),String(d.getUTCDate()).padStart(2,0)].join('-')}
const fmt=s=>s.split('-').reverse().join('.')
let l=[],r=[],rev,login
const status=x=>x.end<date()?3:x.end<=date(30)?0:2,free=x=>status(x)==3?0:x.total-x.used
const tag=(i,s=states[i])=>'<span class="tag" style="color:'+colors[i]+';background:'+bgs[i]+'">'+t(s)+'</span>'
function logo(i){let a=['<svg viewBox="0 0 20 20"><path fill="#f35325" d="M0 0h9v9H0z"/><path fill="#81bc06" d="M11 0h9v9h-9z"/><path fill="#05a6f0" d="M0 11h9v9H0z"/><path fill="#ffba08" d="M11 11h9v9h-9z"/></svg>','Ps','A','<svg viewBox="0 0 20 30"><circle cx="5" cy="5" r="5" fill="#f54"/><circle cx="15" cy="5" r="5" fill="#ff9990"/><circle cx="5" cy="15" r="5" fill="#a259ff"/><circle cx="15" cy="15" r="5" fill="#0cf"/><circle cx="5" cy="25" r="5" fill="#0d9"/></svg>','∞','⊞','Ai','Z'];return '<div class="name"><span class="logo" style="background:'+(['#f5f6f7','#001e36','#dc2542','#202125','#7648bd','#168ae3','#381700','#357ef5'][i]||'#008674')+';color:'+(i==1?'#37baff':i==6?'orange':'white')+'">'+(a[i]||esc(l[i].n[0]))+'</span>'+esc(l[i].n)+'</div>'}
const visible=()=>r.filter(x=>role!=2||true),sum=f=>l.reduce((v,x)=>v+f(x),0)
function render(i=page){
page=i;document.documentElement.lang=['kk','ru','en'][ru];document.title='Licenza — '+t(pages[i])
$('#bar').innerHTML='<div class="brand"><svg viewBox="0 0 36 36"><path fill="#00af96" d="M18 1L35 10 18 19 1 10Z"/><path fill="#008678" d="M1 15L18 24 35 15V21L18 30 1 21Z"/><path fill="#07594f" d="M1 24L18 33 35 24V28L18 37 1 28Z"/></svg>Licenza</div><nav>'+pages.map((p,j)=>role==2&&j==3?'':'<button class="'+(j==i?'active':'')+'" onclick="render('+j+')">'+icon(j)+t(p)+'</button>').join('')+'</nav>'+languageControls()+themeControls()+'<button class="profile" onclick="switchRole()"><span class="avatar">'+esc(people[role].split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase())+'</span><span>'+esc(people[role])+'<small>'+t(roles[role])+'</small></span>'+icon(5)+'</button>'
let data=visible(),total=sum(x=>x.total),used=sum(x=>x.used),available=sum(free),expired=total-used-available,near=l.filter(x=>status(x)==0).length
let html='<div class="row title"><div><h1>'+t(i?pages[i]:'Басқару тақтасы|Панель управления|Dashboard')+'</h1><p>'+t(['Лицензиялар мен орнату өтінімдеріне шолу|Обзор лицензий и заявок на установку|Overview of licenses and installation requests','Бағдарламалар мен лицензия мерзімдері|Программы и сроки действия лицензий|Software and license expiration dates',role==2?'Менің өтінімдерім|Мои заявки|My requests':'Бағдарламаларды орнатуға өтінімдер|Заявки на установку программ|Software installation requests','Лицензияларды пайдалану және өтінімдер|Использование лицензий и заявки|License usage and requests'][i])+'</p></div>'+(i==3?'<button class="primary" onclick="csv()">CSV '+t('жүктеу|скачать|download')+'</button>':i==1&&role?'':'<button class="primary" onclick="'+(i==1?'licenseForm()':'requestForm()')+'">'+icon(4)+t(i==1?'Лицензия қосу|Добавить лицензию|Add license':'Жаңа өтінім|Новая заявка|New request')+'</button>')+'</div>'
if(!i||i==3){
html+='<div class="stats">'+['Барлық лицензиялар|Всего лицензий|Total licenses','Қолданыста|Используется|In use','Бос лицензиялар|Свободно|Available licenses','Күтудегі өтінімдер|Ожидают решения|Pending requests'].map((v,j)=>{
let c=['#009780','#387dea','#8954e7','#ef951b'][j],d=['M0 34L16 27 28 30 45 18 61 22 79 11 94 15 110 4','M0 33L14 26 27 28 41 17 60 24 77 12 91 16 110 5','M0 29L15 20 30 26 46 15 62 21 79 9 94 14 110 6','M0 32L18 22 34 27 50 12 68 20 82 14 94 18 110 6'][j]
return '<article class="stat"><div class="flex"><span class="tile" style="background:'+c+'16;color:'+c+'">'+icon([1,7,0,6][j])+'</span>'+t(v)+'</div><div class="row">'+[total,used,available,data.filter(x=>!x.s).length][j]+'<svg aria-hidden="true" class="spark" viewBox="0 0 110 42"><defs><linearGradient id="g'+j+'" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".23"/><stop offset="1" stop-color="'+c+'" stop-opacity="0"/></linearGradient></defs><path d="'+d+'V42H0Z" fill="url(#g'+j+')"/><path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="2.4" stroke-linejoin="round"/></svg></div></article>'}).join('')+'</div>'
let counts=[2,1,4,5,0,3].map(s=>data.filter(x=>x.s==s).length),cs=['#09aa90','#548df4','#8954e7','#13b2d3','#ffb544','#ed7171'],a=0
html+='<div class="grid"><article><div class="row head"><h2>'+t(i?'Лицензиялар есебі|Отчёт по лицензиям|License report':'Соңғы өтінімдер|Последние заявки|Recent requests')+'</h2><button class="link" onclick="render('+(i?1:2)+')">'+t('Барлығын көру|Смотреть все|View all')+'</button></div><div class="scroll" id="table"></div></article><article class="pad"><h2>'+t('Өтінімдер күйі|Статусы заявок|Request status')+'</h2><div class="ring" style="background:conic-gradient('+counts.map((n,k)=>{let b=a;a+=100*n/(data.length||1);return cs[k]+' '+b+'% '+a+'%'}).join(',')+')"><div>'+data.length+'<small>'+t('Барлығы|Всего|Total')+'</small></div></div>'+counts.map((n,k)=>'<div class="flex legend"><span class="dot" style="background:'+cs[k]+'"></span>'+t(states[[2,1,4,5,0,3][k]])+'<b>'+n+'</b></div>').join('')+'</article></div>'
}else html+='<article><div class="flex filters" style="padding-top:14px"><input id="q" oninput="rows()" placeholder="'+t('Іздеу…|Поиск…|Search…')+'"><select id="filter" onchange="rows()"><option value="">'+t('Барлық күй|Все статусы|All statuses')+'</option>'+(i==1?[2,0,3]:[0,1,4,5,2,3]).map(s=>'<option value="'+s+'">'+t(i==1?ls[s]:states[s])+'</option>').join('')+'</select></div><div id="table" class="scroll"></div></article>'
main.innerHTML='<div id="tools"></div>'+html;bindLanguages(()=>{if(modal.open)modal.close();render()});toolsBar();rows();extras()}
const ls=['30 күн ішінде аяқталады|Истекает за 30 дней|Expires within 30 days','','Белсенді|Активна|Active','Мерзімі өтті|Истекла|Expired']
function rows(){
let lic=page==1||page==3,q=$('#q')?.value.toLowerCase()||'',f=$('#filter')?.value||''
let body=(lic?l:visible()).filter(x=>(lic?x.n:l[x.a].n+' '+x.user+' '+x.pc).toLowerCase().includes(q)&&(f===''||+f==(lic?status(x):x.s))).slice(0,page?Infinity:6).map(x=>{
let i=lic?l.indexOf(x):r.indexOf(x)
return '<tr onclick="'+(lic?'licenseForm':'detail')+'('+i+')">'+(lic?[logo(i),x.used+' / '+x.total,free(x),fmt(x.end),tag(status(x),ls[status(x)])]:[logo(x.a),esc(x.user),fmt(x.day),tag(x.s)]).map(v=>'<td>'+v+'</td>').join('')+'</tr>'}).join('')
$('#table').innerHTML='<table><thead><tr>'+['Бағдарлама|Программа|Software',...lic?['Қолданыста / Барлығы|Занято / Всего|Used / Total','Бос|Свободно|Available','Мерзімі|Действует до|Valid until']:['Өтініш беруші|Заявитель|Requester','Күні|Дата|Date'],'Күйі|Статус|Status'].map(v=>'<th>'+t(v)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>'+(body?'':'<div class="pad">'+t('Ештеңе табылмады|Ничего не найдено|No results found')+'</div>')}
function show(title,body,fn){
modal.innerHTML='<div class="row"><h2>'+t(title)+'</h2><button onclick="modal.close()"> '+icon(8)+'</button></div>'+(fn?'<form>'+body+'<button class="primary">'+t('Сақтау|Сохранить|Save')+'</button></form>':body)
if(fn)$('form').onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(e.target)))}
modal.showModal()}
function field(label,key,val='',type='text',min=''){return '<label>'+t(label)+'<input required maxlength="48" name="'+key+'" type="'+type+'" value="'+esc(val)+'" min="'+min+'" '+(type=='text'?'pattern=".*\\S.*"':'')+'></label>'}
function requestForm(chosenPC=''){show('Жаңа өтінім|Новая заявка|New request','<p>'+esc(people[role])+'</p><label>'+t('Бағдарлама|Программа|Software')+'<select required name="a">'+l.map((x,i)=>'<option value="'+i+'" '+(free(x)?'':'disabled')+'>'+esc(x.n)+' ('+free(x)+')</option>').join('')+'</select></label>'+field('Компьютер атауы|Имя компьютера|Computer name','pc',chosenPC).replace('<input','<input list="pcNames"')+'<datalist id="pcNames">'+Object.keys(devices).map(n=>'<option value="'+esc(n)+'"></option>').join('')+'</datalist>',o=>{send('request',{a:+o.a,pc:o.pc})})}
function licenseForm(i){let x=l[i]||{n:'',total:1,used:0,end:date(365)}
if(role)return show('Лицензия|Лицензия|License',logo(i)+'<p>'+t('Бос орындар|Свободные места|Available seats')+' · '+free(x)+'</p><p>'+fmt(x.end)+'</p>')
show('Лицензия|Лицензия|License',field('Бағдарлама|Программа|Software','n',x.n)+field('Лицензия саны|Количество лицензий|License quantity','total',x.total,'number',Math.max(1,x.used))+field('Аяқталу күні|Дата окончания|Expiration date','end',x.end,'date'),o=>{send('license',{...o,i})})}
function change(i,s){send('change',{i,s})}
function csv(){let lines=[['Бағдарлама|Программа|Software','Қолданыста|Занято|Used','Барлығы|Всего|Total','Бос|Доступно|Available','Мерзімі|Срок|Expiration'].map(t),...l.map(x=>[x.n,x.used,x.total,free(x),fmt(x.end)]),[],['Бағдарлама|Программа|Software','Өтініш беруші|Заявитель|Requester','PC','Күні|Дата|Date','Күйі|Статус|Status'].map(t),...r.map(x=>[l[x.a].n,x.user,x.pc,fmt(x.day),t(states[x.s])])]
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+lines.map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv'}));a.download='Licenza-'+date()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function switchRole(){show('Жеке кабинет|Личный кабинет|My account','<p>'+esc(people[role])+' · '+t(roles[role])+'</p><small>'+esc(login)+'</small>'+(role===0?'<button class="primary" onclick="auditView()">'+t('Қызметкерлерді басқару|Управление сотрудниками|Manage staff')+'</button>':'')+'<button onclick="newPassword()">'+t('Құпиясөзді өзгерту|Изменить пароль|Change password')+'</button><button class="primary" onclick="send(\'logout\')">'+t('Шығу|Выйти|Log out')+'</button>')}
function newPassword(){modal.close();show('Құпиясөзді өзгерту|Изменить пароль|Change password',field('Жаңа құпиясөз|Новый пароль|New password','pass','','password'),o=>send('password',o))}
function auth(mode='login',email='',message=''){
let reg=mode==='register',forgot=mode==='forgot',reset=mode==='reset',recovery=forgot||reset
const heading=reg?'Тіркелу|Регистрация|Registration':forgot?'Құпиясөзді қалпына келтіру|Восстановление пароля|Password recovery':reset?'Жаңа құпиясөз|Новый пароль|New password':'Жүйеге кіру|Вход в систему|Sign in'
document.documentElement.lang=['kk','ru','en'][ru]
document.title='Licenza — '+t(heading)
$('#bar').innerHTML='<div class="brand" style="color:#007b69">Licenza</div>'+languageControls()+themeControls()
const emailField='<label>'+t('Электрондық пошта (Email)|Электронная почта (Email)|Email address')+'<input name="login" type="email" placeholder="name@example.com" required autocomplete="email" maxlength="254" value="'+esc(email)+'"></label>'
const passField='<label>'+t(reset?'Жаңа құпиясөз|Новый пароль|New password':'Құпиясөз|Пароль|Password')+'<input name="pass" type="password" autocomplete="'+(reg||reset?'new-password':'current-password')+'" required maxlength="128" '+(reg||reset?'minlength="8"':'')+'></label>'+(reg||reset?'<small>'+t('Кемінде 8 таңба.|Минимум 8 символов.|At least 8 characters.')+'</small>':'')+'<label class="flex"><input type="checkbox" style="width:auto;margin:0" onchange="this.form.elements.pass.type=this.checked?\'text\':\'password\'">'+t('Құпиясөзді көрсету|Показать пароль|Show password')+'</label>'
const codeField='<label>'+t('Қалпына келтіру коды|Код восстановления|Recovery code')+'<input name="code" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{8}" maxlength="8" required></label>'
let desc=reg?'Email арқылы аккаунт ашыңыз.|Создайте аккаунт с помощью email.|Create an account using your email address.':forgot?'Email енгізіңіз. Жергілікті нұсқада код сервер терминалында көрсетіледі.|Введите email. В локальной версии код выводится в терминале сервера.|Enter your email. In this local version the code appears in the server terminal.':reset?'8 таңбалы кодты және жаңа құпиясөзді енгізіңіз. Код 10 минут жарамды.|Введите 8-значный код и новый пароль. Код действует 10 минут.|Enter the 8-digit code and a new password. The code is valid for 10 minutes.':'Лицензиялар мен орнату өтінімдерін басқару|Управление лицензиями и заявками на установку|Software license and installation request management'
let submit=reg?'Тіркелу|Зарегистрироваться|Register':forgot?'Код алу|Получить код|Get code':reset?'Құпиясөзді сақтау|Сохранить пароль|Save password':'Кіру|Войти|Sign in'
main.innerHTML='<article style="max-width:455px;margin:7vh auto;padding:32px"><div class="tile">'+icon(1)+'</div><h1 style="margin-top:20px">'+t(heading)+'</h1><p>'+t(desc)+'</p><p id="authMessage" role="status" style="color:#008674">'+esc(message?t(message):'')+'</p><form>'+emailField+(reset?codeField:'')+(forgot?'':passField)+'<p role="alert" id="warning" style="color:#b52e41"></p><button class="primary">'+t(submit)+'</button></form>'+(mode==='login'?'<button type="button" id="forgotLink" class="link" style="margin:12px auto">'+t('Құпиясөзді ұмыттыңыз ба?|Забыли пароль?|Forgot password?')+'</button>':'')+(reset?'<button type="button" id="forgotLink" class="link" style="margin:12px auto">'+t('Кодты қайта алу|Получить код повторно|Request another code')+'</button>':'')+'<button type="button" id="authBack" class="link" style="margin:auto">'+t(reg||recovery?'Кіру|Войти|Sign in':'Жаңа аккаунт ашу|Создать аккаунт|Create an account')+'</button></article>'
let f=$('main form')
bindLanguages(()=>{const values=Object.fromEntries(new FormData(f));auth(mode,values.login,message);const next=$('main form');for(const key of ['pass','code'])if(next.elements[key]&&values[key])next.elements[key].value=values[key]})
$('#authBack').onclick=()=>auth(reg||recovery?'login':'register',f.elements.login.value)
if($('#forgotLink'))$('#forgotLink').onclick=()=>auth('forgot',f.elements.login.value)
f.onsubmit=e=>{e.preventDefault();send(mode,Object.fromEntries(new FormData(f)))}
}
async function send(op,o={}){
try{
let res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...o,op,rev})}),v=await res.json()
if(v.error){if($('#warning'))return $('#warning').textContent=t(v.error);return alert(t(v.error))}
if(v.resetRequested)return auth('reset',o.login,'Егер аккаунт бар болса, код сервер терминалында көрсетіледі.|Если аккаунт существует, код появится в терминале сервера.|If the account exists, the code appears in the server terminal.')
if(v.resetDone)return auth('login',o.login,'Құпиясөз өзгертілді. Жаңа құпиясөзбен кіріңіз.|Пароль изменён. Войдите с новым паролем.|Password changed. Sign in with your new password.')
if(v.audit)return drawAudit(v,o.s,o.i)
if(v.done){modal.close();return auditView('users',currentOffset)}
if(v.inbox){updateFeed(v.inbox);return inbox()}
if(v.alive){updateFeed(v.feed);if(signed){toolsBar();if(v.version>rev&&!modal.open&&!v.notice&&!$("#q")?.value&&!$("#filter")?.value)return send("state")};if(v.notice&&!modal.open)show('Әкімшіден ескерту|Предупреждение администратора|Administrator warning','<small>'+stamp(v.notice.sent)+'</small><p style="white-space:pre-wrap">'+esc(v.notice.body)+'</p><button class="primary" onclick="modal.close();send(\'seen\',{i:'+v.notice.id+'})">'+t('Оқыдым|Прочитано|Mark as read')+'</button>');return}
modal.close()
if(!v.me){accounts=[];currentOffset=0;login='';signed=false;chat=[];feed=[];devices={};l=[];r=[];page=0;return auth()}
devices=v.devices;feed=v.feed;role=v.me.role;login=v.me.login;people[role]=v.me.name;l=v.l;r=v.r;rev=v.rev;signed=true;render();if(op==="comment"||op==="change")detail(o.i);send("ping")
}catch(e){alert(t('Бетті жаңартып көріңіз|Обновите страницу|Please refresh the page'))}}
let signed=false,currentOffset=0,accounts=[]
function stamp(n){return n?new Date(Number(n)).toLocaleString(locales[ru],{timeZone:'Asia/Almaty'}):t('Уақыты белгісіз|Время неизвестно|Unknown time')}
function auditView(s='users',i=0){send('audit',{s,i})}
const staffActions={
 approve:['IT маманы ету|Назначить IT-специалистом|Promote to IT specialist','IT маманы рөлін бересіз бе?|Назначить IT-специалистом?|Assign IT specialist access?'],
 demote:['Қызметкер рөліне қайтару|Вернуть роль сотрудника|Change to employee','IT рұқсаттарын алып, қызметкер рөліне қайтарасыз ба?|Убрать права IT и вернуть роль сотрудника?|Remove IT access and assign the employee role?'],
 signout:['Жүйеден шығару|Завершить все сеансы|Sign out everywhere','Барлық сессияны аяқтайсыз ба? Қайта кіруге болады.|Завершить все сеансы? Можно будет войти снова.|End all sessions? The user can sign in again.'],
 block:['Кіруді бұғаттау|Заблокировать доступ|Block access','Жүйеден шығарып, қайта кіруді бұғаттайсыз ба? Өтінімдер сақталады.|Завершить сеансы и запретить вход? Заявки сохранятся.|End sessions and block access? Requests will be kept.'],
 unblock:['Кіруді қалпына келтіру|Восстановить доступ|Restore access','Қайта кіруге рұқсат бересіз бе?|Разрешить вход?|Allow sign-in again?']
}
function manage(idx){
 const x=accounts[idx]
 if(role!==0||!x||x.role===0)return
 modal.close()
 const action=k=>'<button class="'+(k==='block'?'danger':k==='signout'?'':'primary')+'" onclick="moderate('+idx+',\''+k+'\')">'+t(staffActions[k][0])+'</button>'
 show('Қызметкерді басқару|Управление доступом|Manage access',
 '<div class="note"><b>'+esc(x.name)+'</b>'+(x.name!==x.login?'<small>'+esc(x.login)+'</small>':'')+'<p>'+t(roles[x.role])+'</p>'+tag(x.blocked?3:2,x.blocked?'Бұғатталған|Заблокирован|Blocked':'Белсенді|Активен|Active')+'</div>'+
 action(x.role===2?'approve':'demote')+'<small>'+t('Рөл өзгергенде пайдаланушы жүйеге қайта кіреді.|После смены роли нужно войти заново.|A role change requires signing in again.')+'</small>'+
 (x.blocked?action('unblock'):action('signout')+action('block'))+
 '<details><summary>'+t('Ескерту жіберу|Отправить предупреждение|Send warning')+'</summary><label>'+t('Ескерту мәтіні|Текст предупреждения|Warning message')+'<textarea id="message" maxlength="500" rows="3" style="width:100%;font:inherit;padding:10px"></textarea></label><button onclick="moderate('+idx+',\'warn\')">'+t('Жіберу|Отправить|Send')+'</button></details><button class="link" onclick="auditView(\'users\',currentOffset)">'+t('Тізімге оралу|К списку|Back to list')+'</button>')
}
function moderate(idx,s){
 const x=accounts[idx],name=$('#message').value.trim()
 if(s==='warn'&&!name)return $('#message').focus()
 if(s!=='warn'&&!confirm(x.login+'\n'+t(staffActions[s][1])))return
 send('moderate',{login:x.login,s,name})
}
function drawAudit(v,s,i){
modal.close()
let users=s==='users'
if(users){accounts=v.audit;currentOffset=i}
let action=(label,key,offset,active=false)=>'<button class="'+(active?'primary':'')+'" onclick="auditView(\''+key+'\','+offset+')">'+t(label)+'</button>'
let labels={demote:'Қызметкер рөлі берілді|Возвращена роль сотрудника|Changed to employee',signout:'Сессиялар аяқталды|Сеансы завершены|Signed out everywhere',reset:'Құпиясөз қалпына келтірілді|Пароль восстановлен|Password reset',register:'Тіркелді|Регистрация|Registered',login:'Жүйеге кірді|Вход|Signed in',block:'Бұғатталды|Заблокирован|Blocked',unblock:'Бұғаттан шығарылды|Разблокирован|Unblocked',warn:'Ескерту жіберілді|Предупреждение отправлено|Warning sent',approve:'IT рөлі берілді|Назначен IT-специалистом|IT specialist role assigned'}
let items=v.audit.map((x,k)=>'<div class="entry"><div><b>'+esc(x.name)+'</b>'+(users&&x.login!==x.name?'<small>'+esc(x.login)+'</small>':'')+'<small>'+t(roles[x.role])+'</small>'+(x.blocked?tag(3,'Бұғатталған|Заблокирован|Blocked'):'')+'</div><div>'+(users?'<strong>'+t('Соңғы кіру|Последний вход|Last sign-in')+' · '+stamp(x.lastLogin)+'</strong><small>'+t('Тіркелу|Регистрация|Registration')+' · '+stamp(x.happened)+'</small>':tag(x.action==='login'?2:1,labels[x.action])+'<small>'+stamp(x.happened)+'</small>')+'</div>'+(users&&x.role!==0?'<button onclick="manage('+k+')">'+t('Басқару|Управление|Manage')+'</button>':'')+'</div>').join('')
show('Қызметкерлерді басқару|Управление сотрудниками|Manage staff','<div id="audit"><div class="flex">'+action('Аккаунттар|Аккаунты|Accounts','users',0,users)+action('Әрекеттер|События|Events','events',0,!users)+'</div><small>'+t('Алматы уақыты · UTC+5|Время Алматы · UTC+5|Almaty time · UTC+5')+'</small><div style="max-height:52vh;overflow:auto;margin-top:14px">'+(items||'<p>'+t('Жазбалар жоқ|Нет записей|No records')+'</p>')+'</div><div class="flex">'+(i?action('Алдыңғы|Назад|Previous',s,i-20):'')+(v.more?action('Келесі|Далее|Next',s,i+20):'')+'</div></div>')
}
setInterval(()=>{if(signed&&!document.hidden)send('ping')},15000)
document.addEventListener('visibilitychange',()=>{if(signed&&!document.hidden)send('ping')})
send('state')
function expiring(){return l.filter(y=>y.end<=date(30)).sort((a,b)=>a.end.localeCompare(b.end))}
function toolsBar(){
let host=$('#tools')
if(!host||role===2)return
let list=expiring(),late=list.filter(y=>y.end<date()).length
host.innerHTML='<button class="link" onclick="historyView()">'+icon(6)+t('Орнату тарихы|История установок|Installation history')+'</button><button class="alertBtn" onclick="expiryView()">'+icon(1)+t('Лицензиялар|Лицензии|Licenses')+' · '+t('Мерзімі өтті|Истекли|Expired')+' '+late+' · '+t('30 күнде аяқталады|Истекают за 30 дней|Expiring within 30 days')+' '+(list.length-late)+'</button>'}
function expiryView(){
show('Мерзім туралы хабарламалар|Уведомления о сроках|Expiration notifications',expiring().map(y=>'<div class="entry">'+logo(l.indexOf(y))+'<div>'+tag(status(y),ls[status(y)])+'<small>'+fmt(y.end)+'</small></div></div>').join('')||'<p>'+t('Хабарламалар жоқ|Нет уведомлений|No notifications')+'</p>')}
function historyView(){
let list=r.filter(x=>x.s===2).sort((a,b)=>(b.finished||0)-(a.finished||0))
show('Орнату тарихы|История установок|Installation history','<small>'+t('Алматы уақыты|Время Алматы|Almaty time')+'</small>'+ (list.map(x=>'<button class="record" onclick="detail('+r.indexOf(x)+')"><span>'+esc(x.software||l[x.a].n)+' · '+esc(x.pc)+'<small>'+esc(x.user)+'</small><small>'+(x.finished?stamp(x.finished)+' · '+esc(x.installer):t('Орнату уақыты белгісіз|Время установки неизвестно|Installation time unknown'))+'</small></span></button>').join('')||'<p>'+t('Орнатулар жоқ|Нет установок|No installations')+'</p>'))}
function detail(i){
modal.close()
let x=r[i],y=l[x.a],buttons='',btn=(s,label)=>'<button class="primary" onclick="change('+i+','+s+')">'+t(label)+'</button>'
if(role===0&&!x.s)buttons=btn(1,'Мақұлдау|Одобрить|Approve')+btn(3,'Қабылдамау|Отклонить|Reject')
if(role!==2){
if(x.s===1)buttons=btn(4,'Жұмысқа қабылдадым|Взять в работу|Accept for work')
if(x.s===4)buttons=btn(5,'Орнатуды бастау|Начать установку|Start installation')
if(x.s===5)buttons=free(y)?btn(2,'Орнатылды|Установлено|Installed'):'<p>'+t('Жарамды бос лицензия жоқ|Нет доступных лицензий|No valid licenses available')+'</p>'}
let timeline=[[x.accepted,states[4],x.assignee],[x.started,states[5]],[x.finished,states[2],x.installer]].filter(a=>a[0]).map(([at,label,by])=>'<small>'+t(label)+' · '+stamp(at)+(by?' · '+esc(by):'')+'</small>').join('')
let notes=(x.notes||[]).map(z=>'<div class="note"><b>'+esc(z.by)+'</b><small>'+stamp(z.at)+'</small><p style="white-space:pre-wrap">'+esc(z.text)+'</p></div>').join('')
show('Өтінім|Заявка|Request',logo(x.a)+'<p>'+esc(x.user)+' · '+fmt(x.day)+' · '+esc(x.pc)+'</p>'+tag(x.s)+timeline+buttons+'<h3>'+t('Түсініктемелер|Комментарии|Comments')+'</h3>'+notes+(role===2?(notes?'':t('Әзірге жоқ|Пока нет|None yet')):'<textarea id="note" maxlength="600" rows="3" placeholder="'+t('Өтінім иесіне көрінеді|Видно автору заявки|Visible to the requester')+'"></textarea><button onclick="postNote('+i+')">'+t('Түсініктеме қосу|Добавить комментарий|Add comment')+'</button>'))}
function postNote(i){let el=$('#note');if(!el.value.trim())return el.focus();send('comment',{i,name:el.value.trim()})}
