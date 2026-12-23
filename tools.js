let devices={},feed=[],chat=[],room='',pcList=[]
const mapTitle='Компьютерлер картасы|Карта компьютеров|Computer map',bellTitle='Хабарландырулар|Уведомления|Notifications',botTitle='AI көмекші|ИИ-помощник|AI assistant'
const glyph=d=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="'+d+'"/></svg>'
const monitor=glyph('M3 4h18v13H3z M12 17v4 M8 21h8'),bell=glyph('M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7 M10 20q2 3 4 0'),star=glyph('M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3 M19 2v6 M16 5h6')
function extras(){
main.insertAdjacentHTML('afterbegin','<div class="extras"><button onclick="mapView()">'+monitor+t(mapTitle)+'</button><button onclick="inbox()">'+bell+t(bellTitle)+'<b id="count"></b></button><button class="primary" onclick="assistantView()">'+star+t(botTitle)+'</button></div>')
updateFeed(feed)
}
function updateFeed(items){feed=items||[];if($('#count'))$('#count').textContent=feed.filter(x=>!x.seen).length||''}
const inventory=pc=>[...new Set(r.filter(x=>x.pc===pc&&x.s===2).map(x=>x.a))]
const severity=pc=>{let codes=inventory(pc).map(i=>status(l[i]));return [3,0,2].find(i=>codes.includes(i))??-1}
const neutral='Орнату тіркелмеген|Нет установок|No installations'
const headingRoom='Кабинет|Кабинет|Room'
function mapView(){
modal.close()
let rooms=[...new Set(Object.values(devices))].sort()
if(!rooms.includes(room))room=''
show(mapTitle,'<div id="mapbox"><div class="flex"><select aria-label="'+t(headingRoom)+'" onchange="room=this.value;drawMap()"><option value="">'+t('Барлық кабинеттер|Все кабинеты|All rooms')+'</option>'+rooms.filter(Boolean).map(n=>'<option '+(room===n?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select><input id="pcq" placeholder="'+t('Іздеу|Поиск|Search')+'" oninput="drawMap()"></div>'+(role===0?'<button onclick="deviceForm()">'+icon(4)+t('Компьютер қосу|Добавить компьютер|Add computer')+'</button>':'')+'<div class="key">'+[2,0,3,-1].map(i=>'<span style="border-color:'+(colors[i]||'#94a3b8')+'">'+t(ls[i]||neutral)+'</span>').join('')+'</div><div id="rooms"></div></div>')
drawMap()
}
function drawMap(){
let q=$('#pcq').value.toLowerCase()
pcList=Object.keys(devices).filter(n=>(!room||devices[n]===room)&&n.toLowerCase().includes(q)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))
$('#rooms').innerHTML=[...new Set(pcList.map(n=>devices[n]))].sort().map(h=>'<h3>'+ (h?t(headingRoom)+' '+esc(h):t('Кабинет белгісіз|Без кабинета|Unassigned'))+'</h3><div class="seats">'+pcList.map((n,j)=>devices[n]===h?'<button onclick="pcView('+j+')" style="--tone:'+(colors[severity(n)]||'#94a3b8')+'">'+monitor+esc(n)+'<small>'+inventory(n).length+' '+t('бағдарлама|прогр.|apps')+'</small></button>':'').join('')+'</div>').join('')||'<p>'+t('Компьютер табылмады|Компьютеры не найдены|No computers found')+'</p>'
}
function deviceForm(j){
let n=pcList[j]||''
modal.close()
show(mapTitle,field('Компьютер|Компьютер|Computer','pc',n).replace('<input',n?'<input readonly':'<input')+field(headingRoom,'room',devices[n]||room).replace('48','12'),o=>send('device',o))
}
function pcView(j){
const n=pcList[j],apps=inventory(n)
modal.close()
show(mapTitle,'<button class="link" onclick="mapView()">← '+t(mapTitle)+'</button><h2>'+esc(n)+'</h2><p>'+t(headingRoom)+' '+esc(devices[n]||'—')+'</p>'+ (apps.map(i=>'<div class="entry">'+logo(i)+tag(status(l[i]),ls[status(l[i])])+' '+fmt(l[i].end)+'</div>').join('')||'<p>'+t(neutral)+'</p>')+'<button class="primary" id="orderPC">'+t('Жаңа өтінім|Новая заявка|New request')+'</button>'+(role===0?'<button onclick="deviceForm('+j+')">'+t('Кабинетті өзгерту|Изменить кабинет|Change room')+'</button>':''))
$('#orderPC').onclick=()=>{modal.close();requestForm(n)}
}
function inbox(){
modal.close()
let names={new:'Жаңа өтінім|Новая заявка|New request',soon:ls[0],expired:ls[3],comment:'Жаңа пікір|Новый комментарий|New comment',warning:'Әкімші ескертуі|Предупреждение|Admin warning'}
show(bellTitle,'<div id="events">'+(feed.some(x=>!x.seen)?'<button onclick="send(\'readFeed\',{last:'+feed[0].id+'})">'+t('Барлығын оқылды деп белгілеу|Отметить все прочитанными|Mark all as read')+'</button>':'')+(feed.map(x=>'<div class="note '+(x.seen?'':'fresh')+'"><b>'+t(names[x.kind]||states[x.kind])+'</b><p>'+esc(x.body)+'</p><small>'+stamp(x.sent)+'</small></div>').join('')||t('Хабарлама жоқ|Нет уведомлений|No notifications'))+'</div>')
}
// Multilingual nearest-neighbour intent classifier, character n-grams.
const examples=[
['Қанша бос лицензия бар?|Сколько свободных лицензий?|How many licenses are available?','бос орын|свободно|free seats','қолжетімді|доступные|available'],
['Қай лицензияның мерзімі аяқталады?|Какие лицензии истекают?|Which licenses expire soon?','мерзімі өткен|просроченные|expired','аяқталады|заканчивается|expiry'],
['Өтінім күйі қандай?|Какой статус заявок?|Request status','өтінімдер саны|сколько заявок|pending requests','менің өтінімдерім|мои заявки|my requests'],
['Өтінімді қалай беремін?|Как подать заявку?|How do I request software?','қалай орнатамын|как установить|how to install','өтінім беру|создать заявку|new request'],
['Компьютерлер қайда?|Где компьютеры?|Where are the computers?','карта|кабинеты|rooms','компьютерлер картасы|карта компьютеров|computer map'],
['Қанша лицензия қолданыста?|Сколько лицензий используется?|How many licenses are in use?','барлық лицензиялар|всего лицензий|total licenses','қолданыста|занято|used seats']]
const grams=s=>{let a=' '+s.toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim()+' ',v=new Set();for(let n of [2,3,4])for(let i=0;i<=a.length-n;i++)v.add(a.slice(i,i+n));return v}
const samples=examples.flatMap((row,k)=>row.flatMap(z=>z.split('|').map(s=>[k,grams(s)])))
function answer(q){
let a=grams(q),score=0,k=-1
for(let [i,b] of samples){let sim=[...b].filter(x=>a.has(x)).length/Math.sqrt(a.size*b.size);if(sim>score){k=i;score=sim}}
let s=q.toLowerCase(),apps=l.filter(x=>x.n.toLowerCase().split(/\s+/).some(w=>w.length>=3&&s.includes(w))),list=apps.length?apps:l
let pc=Object.keys(devices).sort((a,b)=>b.length-a.length).find(n=>s.includes(n.toLowerCase())&&n.length>2)
if(pc)return pc+' · '+t(headingRoom)+' '+(devices[pc]||'—')+'\n'+(inventory(pc).map(i=>l[i].n+' · '+fmt(l[i].end)).join('\n')||t(neutral))
if(score<.24&&apps.length)k=0
else if(score<.24)return t('Бос лицензия, мерзім, өтінім немесе компьютер туралы сұраңыз.|Спросите о лицензиях, сроках, заявках или ПК.|Ask about licenses, expiry, requests or computers.')
if(k===1)return list.filter(x=>status(x)!==2).map(x=>x.n+' · '+fmt(x.end)+' · '+t(ls[status(x)])).join('\n')||t('Келесі 30 күнде аяқталатын немесе мерзімі өткен лицензия жоқ.|Нет истекающих за 30 дней или просроченных лицензий.|No expired licenses or renewals due within 30 days.')
if(k===2){let req=r.filter(x=>list.includes(l[x.a]));return t(pages[2])+' · '+req.length+'\n'+states.map((v,i)=>t(v)+' · '+req.filter(x=>x.s===i).length).join('\n')}
if(k===3)return t('«Өтінімдер» → «Жаңа өтінім». Бағдарламаны таңдап, компьютер атауын енгізіңіз де, «Сақтау» батырмасын басыңыз.|Заявки → Новая заявка. Выберите программу, введите имя компьютера и нажмите «Сохранить».|Requests → New request. Choose software, enter the computer name and select Save.')
if(k===4)return t(mapTitle)+' · '+Object.keys(devices).length+'\n'+t('Бағдарламалар мен лицензия мерзімдерін көру үшін картадан компьютерді таңдаңыз.|Выберите компьютер на карте, чтобы увидеть программы и сроки лицензий.|Select a computer to view its software and license expiration dates.')
return t('Бос / қолданыста / барлығы|Свободно / занято / всего|Available / used / total')+'\n'+[free,x=>x.used,x=>x.total].map(f=>list.reduce((a,x)=>a+f(x),0)).join(' / ')+'\n'+list.map(x=>x.n+' · '+free(x)+' / '+x.used+' / '+x.total).join('\n')
}
function assistantView(){
modal.close()
show(botTitle,'<div id="bot"><small>'+t('Жергілікті көмекші · Жүйедегі деректер|Локальный помощник · Данные системы|Local assistant · System data')+'</small><div id="talk"></div><div class="chips">'+examples.slice(0,4).map((row,i)=>'<button onclick="askBot('+i+')">'+t(row[0])+'</button>').join('')+'</div><form class="flex"><input name="question" required maxlength="250" placeholder="'+t('Сұрақ қойыңыз|Задайте вопрос|Ask a question')+'"><button class="primary">'+t('Жіберу|Отправить|Send')+'</button></form></div>')
$('#bot form').onsubmit=e=>{e.preventDefault();askBot()};drawTalk()
}
function drawTalk(){let el=$('#talk');el.innerHTML=chat.map(([q,a])=>'<p>'+esc(q)+'</p><div class="note">'+esc(a)+'</div>').join('');el.scrollTop=el.scrollHeight}
function askBot(i){let input=$('#bot input'),q=i===undefined?input.value.trim():t(examples[i][0]);if(!q)return;chat.push([q,answer(q)]);chat=chat.slice(-12);drawTalk();input.value='';input.focus()}
