
"use strict";
const rupees=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:0});
const $=id=>document.getElementById(id),main=$('main'),modal=$('modal'),key='aangan-web-v1',money=n=>Number.isFinite(n)?rupees.format(n):'Unknown',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),txt=s=>esc(s).replace(/\n/g,'<br>'),num=n=>Number(n)||0;
const pages={home:'Home',ledger:'This month',family:'Household',future:'Future',products:'Explore',tools:'Tools',sources:'Data & privacy'},paths=['M3 11 12 3 21 11V21H15V14H9V21H3Z','M3 6H21V21H3ZM7 3V8M17 3V8M3 11H21M8 16H11','M7 12A4 4 0 1 0 7 4A4 4 0 1 0 7 12M1 21Q1 14 7 14T13 21M15 5Q22 8 15 12M16 15Q22 15 22 21','M3 3V21H21M6 15L11 10 14 13 21 5M15 5H21V11','M17 10A7 7 0 1 0 3 10A7 7 0 1 0 17 10M15 15 22 22','M4 3H20V21H4ZM8 7H16M8 12H9M15 12H16M8 16H9M15 16H16']
function blank(){return{version:1,demo:false,month:new Date().toLocaleDateString('sv-SE').slice(0,7),opening:0,cash:0,inflation:5,horizon:10,down:4,up:3,archives:[],ledger:[],people:[],expenses:[],goals:[],loans:[],cards:[],policies:[],investments:[]}}
function sample(){return{...blank(),demo:true,opening:18000,cash:100000,people:[{name:'Meera',age:38,income:65000,growth:5,until:60},{name:'Arun',age:41,income:35000,growth:4,until:60},{name:'Child',age:9,income:0,growth:0,until:0}],expenses:[{name:'Home & rent',amount:24000,inflation:''},{name:'Food',amount:13000,inflation:6},{name:'School',amount:8000,inflation:7},{name:'Travel & bills',amount:10500,inflation:''}],loans:[{name:'Vehicle',balance:180000,apr:9,months:24}],investments:[{name:'Example holding',id:'',opening:100000,sip:12000,rate:9}],policies:[{name:'Family health',cover:500000,premium:18000,month:6,id:''}],goals:[{name:'Home deposit',amount:1000000,year:5,inflation:5}],ledger:[['Salary',65000,2,'In',true],['Rent',24000,3,'Out',true],['Food',9000,6,'Out',true],['School fees',8000,9,'Out',true],['Second income',35000,15,'In',false],['Loan payment',8223,17,'Out',false],['Monthly investment',12000,19,'Out',false],['Bills & travel',10500,22,'Out',false],['Groceries',4000,26,'Out',false]].map(([name,amount,day,kind,done])=>({name,amount,day,kind,done}))}}
let plan=blank(),page='home',section='people',scenario='Base',dirty=false,data,records=[],byId=new Map(),dialogSource,edited=null;
const btn=(text,attr='',cls='')=>`<button type="button" ${attr} class="${cls}">${esc(text)}</button>`,nav=(p,s,cls='')=>btn(s||pages[p],`data-nav="${p}"`,cls),metric=(s,value,hint='',cls='')=>`<div class="tile metric"><small>${esc(s)}</small><div class="value ${cls}">${esc(value)}</div>${hint?`<small>${esc(hint)}</small>`:''}</div>`,amount=(label,n)=>metric(label,money(n),'',n<0?'neg':''),head=(title,sub='',actions='')=>`<div class="heading between"><div><h1>${esc(title)}</h1><div class="sub">${esc(sub)}</div></div>${actions}</div>`,info=(s,cls='notice')=>`<div class="${cls}">${esc(s)}</div>`,table=(titles,rows,label)=>`<div class="scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table><thead><tr>${titles.map(t=>`<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(v=>`<td>${esc(v)}</td>`).join('')+'</tr>').join('')}</tbody></table></div>`;
function show(title,body,wide=false){if(!modal.open)dialogSource=document.activeElement;modal.className=wide?'wide':'';modal.innerHTML=`<div class="top between"><h2 tabindex="-1" id="dlgTitle">${esc(title)}</h2>${btn('Close','data-close')}</div>${body}`;if(!modal.open)modal.showModal();modal.scrollTop=0;$('dlgTitle').focus()}
function closeBox(){modal.close();dialogSource?.isConnected?dialogSource.focus():main.focus()}
function notice(s){$('status').innerHTML=s?info(s,'good'):''}
function confirmBox(title,msg,yes,fn){show(title,`<p>${esc(msg)}</p><div class="row">${btn(yes,'id="confirm"','primary')}${btn('Cancel','data-close')}</div>`);$('confirm').onclick=()=>{closeBox();fn()}}
function monthly(p){
 let actual=p.opening,received=0,paid=0,futureIn=0,futureOut=0;
 let entries=p.ledger.map((e,i)=>({...e,i})).sort((a,b)=>a.day-b.day||Number(b.done)-Number(a.done)||Number(a.kind==='In')-Number(b.kind==='In'));
 for(let e of entries)if(e.done)e.kind==='In'?received+=e.amount:paid+=e.amount;else e.kind==='In'?futureIn+=e.amount:futureOut+=e.amount;
 actual+=received-paid;let balance=p.opening,low=balance,first=low<0?0:null;
 for(let e of entries){balance+=(e.kind==='In'?1:-1)*e.amount;e.running=balance;if(balance<low)low=balance;if(balance<-.004&&first===null)first=e.day}
 // Start from settled cash and reserve every unpaid bill without crediting expected income.
 let reserved=actual,shortDay=actual<-.004?0:null;
 for(const e of entries)if(!e.done&&e.kind==='Out'){
   reserved-=e.amount;
   if(reserved<-.004&&shortDay===null)shortDay=e.day;
 }
 const income=p.people.reduce((total,r)=>total+(r.until&&r.age>=r.until?0:r.income),0);
 const spent=p.expenses.reduce((total,r)=>total+r.amount,0);
 return {actual,received,paid,futureIn,futureOut,entries,close:balance,low,first,reserved,shortDay,income,spent,budget:income-spent}
}
const period=()=>new Date(plan.month+'-01T12:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'}),gap=m=>{
 let warnings='';
 if(m.shortDay!==null)warnings+=info(`Without further income, the shortfall is ${money(-m.reserved)} after all listed bills. ${m.shortDay?'Cash first runs short on day '+m.shortDay+'.':'Cash is already short.'} Only mark income received once it arrives.`,'error');
 if(m.first!==null&&m.entries.length&&(m.shortDay===null||m.first!==m.shortDay||Math.abs(m.low-m.reserved)>.004))
   warnings+=info(`Timing gap even if all income arrives as listed. First gap at ${m.first?'day '+m.first:'opening'}, largest shortfall ${money(-m.low)}. Check the payment order.`,'error');
 if(!m.entries.length)warnings+=info('No payments entered. Add the opening balance and dated entries to check this month.');
 return warnings
};
function home(){
 const m=monthly(plan),projection=Finance.project(plan),y=projection.years[0],upcoming=m.entries.filter(e=>!e.done).slice(0,3),spent=m.spent
 return head('Your household at a glance',period()+' · Based on entries in This month',btn('＋ Add money in or out','data-edit="ledger"','primary'))+`<div class="stack">${gap(m)}
 <div class="heroGrid"><section class="hero">
 <svg class="art" aria-hidden="true" viewBox="0 0 460 340"><defs><linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffe19d"/><stop offset="1" stop-color="#e8ae70"/></linearGradient></defs><circle cx="330" cy="105" r="60" fill="url(#haze)"/><g fill="none" stroke="#ffffff" opacity=".3"><circle cx="330" cy="105" r="80"/><circle cx="330" cy="105" r="100"/><circle cx="330" cy="105" r="120"/></g><path fill="#579a84" d="M0 260Q120 178 201 184T460 64V340H0Z"/><path fill="#317d6e" d="M0 280Q184 103 347 164T460 111V340H0Z"/><path fill="#91c3a2" d="M66 307Q213 175 460 163V340H66Z"/><path fill="#fcdf9e" d="M254 154L301 119 345 154V211H254Z"/><path fill="#f5c281" d="M345 154H405V211H345Z"/><path fill="#a95135" d="M236 157L300 107 366 157H344L300 122 255 157Z"/><path fill="#e38354" d="M300 107H370L420 157H362Z"/><path fill="#15534c" d="M286 211V184A14 14 0 0 1 314 184V211ZM363 170H387V190H363Z"/><g fill="#11584d"><path d="M199 235Q167 81 211 121T224 235ZM411 233Q398 53 437 114T439 233Z"/><path d="M0 275Q204 188 460 221V340H0Z"/></g><path fill="#073d39" d="M0 303Q310 263 460 180V340H0Z"/><path d="M195 74Q209 71 219 84 225 67 241 65M167 100Q177 96 184 107 190 94 200 94" stroke="#c0e9cc" fill="none" stroke-width="3"/></svg>
 <div><h2>${!m.entries.length?'Opening balance':m.actual<0?'Cash shortfall so far':'Cash available so far'}</h2><div class="big">${money(m.entries.length?Math.abs(m.actual):m.actual)}</div><p class="message">${plan.ledger.length?'After money received and payments made. Upcoming bills still matter.':'Enter your opening balance, income and bills to begin.'}</p>${nav('ledger','Check this month →')}</div>
 <div class="foot">${[['Opening',plan.opening],['Received',m.received],['Paid',m.paid]].map(([s,n])=>`<div><small>${s}</small><b>${money(n)}</b></div>`).join('')}</div></section>
 <section class="panel"><div class="between"><h2>Awaiting confirmation</h2><span class="pill">${m.entries.filter(x=>!x.done).length} planned</span></div>
 ${upcoming.map(e=>`<div class="line row"><span class="pill dim">Day ${e.day}</span><span>${esc(e.name)}</span><span class="sum ${e.kind==='In'?'pos':''}">${e.kind==='In'?'+':'−'}${money(e.amount)}</span></div>`).join('')||'<p>No upcoming entries yet.</p>'}
 ${m.entries.length?`<div class="between mt"><span>After bills, with no more income</span><b class="value ${m.reserved<0?'neg':''}">${money(m.reserved)}</b></div>
 <small>${money(m.futureOut)} still due.</small>${m.futureIn?`<div class="between mt"><span>If all income arrives</span><b class="value ${m.close<0?'neg':''}">${money(m.close)}</b></div><small>Includes ${money(m.futureIn)} awaiting confirmation.</small>`:''}`:nav('ledger','Enter payments')}</section></div>
 <div class="duo"><section class="panel"><div class="between"><h2>Monthly spending plan</h2>${btn('Edit plan','data-section="expenses"','link')}</div>${plan.people.length||plan.expenses.length?`<div class="value ${m.budget<0?'neg':''}">${m.budget<0?'Gap ':'Left '}${money(Math.abs(m.budget))}</div><small>Monthly income ${money(m.income)} less expenses ${money(spent)}, before loans, premiums, cards, goals and investments.</small>`:'<p>Add income and monthly expenses to see your budget.</p>'}${plan.expenses.slice().sort((a,b)=>b.amount-a.amount).slice(0,4).map(e=>`<div class="between mt"><span>${esc(e.name)}</span><b>${money(e.amount)}</b></div><div class="meter"><i style="width:${spent?100*e.amount/spent:0}%"></i></div>`).join('')}</section>
 <section class="panel"><div class="between"><h2>Looking ahead</h2>${nav('future','See projection','link')}</div><div class="value">${money(y.nominal)}</div><small>Estimated net wealth after year 1 · Base plan</small>${chart(projection.years)}${y.skipped>0||projection.firstGap!==null?info('This plan has a funding gap. Check Future for timing and unfunded amounts.','error'):''}</section></div>
 ${info('This month tracks actual and expected payments. The household plan is a separate forecast. Editing one does not change the other.','good')}</div>`
}


const nameField=['name','Short label','text'],productField=['id','Product reference','product'],val=(k,s,min=0,max=1e10,step='any',optional=false)=>[k,s,'number',min,max,step,optional],infl=val('inflation','Inflation % · blank uses household',-20,60,'any',true);
const fields={
ledger:[nameField,['kind','Direction',['In','Out']],val('amount','Amount ₹',.01),val('day','Day of month',1,31,1),['done','Status',['Planned','Completed']]],
people:[['name','Name or nickname','text'],val('age','Age now',0,120,1),val('income','Monthly take-home ₹'),val('growth','Annual income growth %',-100,50),val('until','Stop earning at age · 0 for no cutoff',0,120,1)],
expenses:[nameField,val('amount','Monthly amount ₹'),infl],
loans:[nameField,val('balance','Outstanding principal ₹',1),val('apr','Nominal annual interest %',0,100),val('months','Months left',1,600,1)],
cards:[nameField,productField,val('spend','Eligible monthly spend ₹'),val('reward','Realised reward %',0,100),val('cap','Monthly reward cap ₹ · optional',0,1e7,'any',true),val('fee','Annual cost incl. tax ₹',0,1e7,'any',true),val('balance','Old unpaid balance ₹'),val('apr','Interest on old balance % p.a.',0,100,'any',true),val('payment','Monthly old debt payment ₹')],
policies:[nameField,productField,val('cover','Coverage ₹ (blank if unknown)',0,1e10,'any',true),val('premium','Annual premium ₹ · blank if unknown',0,1e9,'any',true),val('month','Due in plan month 1–12',1,12,1)],
investments:[nameField,productField,['owner','Owner or separate holding label','text'],val('opening','Current value ₹'),val('sip','Monthly investment ₹'),val('rate','Net annual return % · assumption',-99,70,'any',true)],
goals:[nameField,val('amount','Cost today ₹',1),val('year','Due at end of year',1,30,1),infl],
settings:[val('cash','Available opening cash ₹',-1e10),val('horizon','Projection years',1,30,1),val('inflation','Household inflation %',-20,60),val('down','Downside reduction · points',0,50),val('up','Upside increase · points',0,50)],
month:[['month','Calendar month','month'],val('opening','Cash at start ₹',-1e10)]
};
const labels={people:'People',expenses:'Expenses',loans:'Loans',cards:'Cards',policies:'Insurance',investments:'Investments',goals:'Goals',settings:'Assumptions'},single={people:'person',expenses:'expense',loans:'loan',cards:'card',policies:'policy',investments:'investment',goals:'goal',ledger:'entry'},notes={
ledger:'Use the date money actually moves. Enter a credit card payment here only if you left its purchases out of this cash ledger. This does not update the annual plan.',
people:'Include each person once. Enter zero income for dependents. Use a cautious average for irregular pay and record exact receipts in This month.',
expenses:'Count shared expenses once. Include purchases made on cards. Leave out loan payments, card repayments, premiums and investments handled elsewhere.',
loans:'Fixed monthly repayments are calculated from the outstanding balance. Use the loan interest rate, excluding upfront fees. Enter 0% only for an interest-free loan. No new borrowing is assumed.',
cards:'Monthly purchases already belong in Expenses. Enter the value of rewards you expect to use. Old unpaid balances need an annual interest rate. Enter 0% only if interest-free. Verify fees yourself. Enter zero if confirmed free.',
policies:'Use your own quote, including tax. Cover is a reference only. An unknown premium is left out of costs and flagged. Month 1 is the first month of each plan year.',
investments:'Use a hypothetical effective annual return after expenses and any allowed tax. This model never deducts TER again. Blank rates assume no growth. Contributions occur at month-end.',
goals:'Year-end cash purchases are inflated from today. Enter a down payment separately from any existing loan. A goal beyond the forecast is excluded.',
settings:'These assumptions apply only to Future. Start with liquid cash excluding the investments above. Downside and upside are changes to investment returns in percentage points.',
month:'Use this only to correct this calendar or its opening balance. For another month, cancel and choose Start new month or Open another month.'};
function inputField(f,v,k){let [n,title,t,min,max,step,optional]=f,base=`name="${n}" id="f-${n}" ${optional||t==='product'?'':'required'}`,field;
 if(t==='product'){let rows=records.filter(r=>r.select&&r.group===k);field=`<select ${base}><option value="">Custom entry</option>${v&&!rows.some(r=>r.id===v)?`<option selected value="${esc(v)}">Unavailable · ${esc(v)}</option>`:''}${rows.map(r=>`<option value="${esc(r.id)}" ${r.id===v?'selected':''}>${esc(r.id+' · '+r.name)}</option>`).join('')}</select>`}
 else if(Array.isArray(t)){if(n==='done')v=v?'Completed':'Planned';field=`<select ${base}>${t.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('')}</select>`}
 else field=`<input ${base} type="${t}" value="${esc(v)}" ${t==='number'?`min="${min}" max="${max}" step="${step}"`:t==='month'?'min="1900-01" max="2200-12"':'maxlength="180"'}>`;
 return `<label>${esc(title)}${field}</label>`}
function instrument(id){return /Nippon India ETF Gold BeES/i.test(byId.get(id)?.name||"")?"INF204KB17I5":id}
function holdingKey(v){return instrument(v.id)+'|'+(v.owner||'Household').trim().toLowerCase().replace(/\s+/g,' ')}
function edit(k,i=-1,prod){
 const category=!!single[k],old=category?plan[k][i]:plan,values=old||{name:prod?.name?.slice(0,180)||'',id:prod?.id||'',age:30,growth:0,until:60,income:0,day:1,month:1,year:1,opening:0,sip:0,balance:0,apr:'',payment:0,spend:0,reward:0,cover:'',kind:'Out'};
 show(category?(old?'Edit ':'Add ')+single[k]:labels[k]||'Correct month or opening balance',`<form autocomplete="off" id="entry"><p class="small">${esc(notes[k])}</p><div id="switchNote" role="status"></div><div class="fields">${fields[k].map(f=>inputField(f,values[f[0]]??(f[0]==='owner'?'Household':''),k)).join('')}</div><div id="reference"></div>${k==='investments'?'<small>Keep the same owner label for one holding. For a separate holding use a different nickname.</small>':''}${k==='cards'?'<label id="omit" hidden><input type="checkbox" id="omitFee"> I understand this estimate excludes the unknown annual cost. I will check the actual fee.</label>':''}<div id="issue" role="alert"></div><div class="row"><button class="primary" type="submit">Apply changes</button>${btn('Cancel','data-close')}</div></form>`);
 function ref(){let r=byId.get($('f-id').value);$('reference').innerHTML=r?info(`${r.name} · ${r.id} · ${r.date}. ${r.status}. ${r.fee!=null?'Published fee '+money(r.fee)+'. ':''}${r.rate!=null?'Reference rate '+percent(r.rate)+'. ':''}No assumptions filled automatically.`,'good'):''}
 if(k==='cards'){let fee=$('f-fee'),update=()=>{$('omit').hidden=fee.value!=='';$('omitFee').required=fee.value==='';$('omitFee').checked=false};fee.oninput=update;update()}
 if(k==='cards'){
   const balance=$('f-balance'),interest=$('f-apr');
   const requireRate=()=>{interest.required=balance.valueAsNumber>0};
   balance.oninput=balance.onchange=requireRate;
   requireRate()
 }
 if($('f-id')){
   const picker=$('f-id');
   let previous=picker.value;
   picker.onchange=()=>{
     if(picker.value===previous)return;
     const p=byId.get(picker.value);
     previous=picker.value;
     if(p)$('f-name').value=p.name.slice(0,180);
     else if(k==='cards'||k==='policies')$('f-name').value='';
     if(k==='policies'){
       $('f-cover').value=$('f-premium').value='';
       $('switchNote').innerHTML=info('Policy changed. A fresh quote is needed. Check cover, annual premium and payment month. Blank premiums are excluded from the forecast.')
     }
     if(k==='cards'){
       $('f-fee').value=$('f-apr').value=$('f-cap').value='';
       $('f-reward').value=0;
       $('f-fee').oninput();
       $('switchNote').innerHTML=info('Card changed. Check the fee and interest rate again. Rewards are reset to zero. Review the spending, balance and payment you kept.')
     }
     ref()
   };
   ref()
 }
 $('entry').onsubmit=e=>{e.preventDefault();let item={};for(let [n,,t] of fields[k]){let v=$('f-'+n).value.trim();item[n]=t==='number'&&v!==''?Number(v):n==='done'?v==='Completed':v}
 let next=structuredClone(plan);if(category){if(i>=0)next[k][i]=item;else next[k].push(item)}else Object.assign(next,item);
 try{if(k==='investments'&&item.id&&plan.investments.some((x,j)=>j!==i&&holdingKey(x)===holdingKey(item)))throw Error('Already included for this owner. Edit the existing holding, or enter a different label for a separate holding.');validate(next);if(item.id&&(!byId.get(item.id)?.select||byId.get(item.id).group!==k))throw Error('Pick a current reference or use a custom entry.')}catch(err){$('issue').innerHTML=info(err.message,'error');return}
 if(k==='month'&&item.month!==plan.month&&(plan.ledger.length||plan.opening!==0)){
   confirmBox('Correct the month label?', 'Move all '+plan.ledger.length+' entries, including completed payments, from '+plan.month+' to '+item.month+' with opening '+money(item.opening)+'? The old month will no longer exist. To keep it, cancel and choose Start new month.', 'Correct label',()=>applyMonth(next));
   return
 }
 plan=next;closeBox();dirty=true;if(k==='ledger'||k==='month')go('ledger');else if(page==='future'&&k==='settings')go('future');else{section=k;go('family')}notice('Changes applied to this session. Keep this tab open.')};
}
function validate(p){
 const fail=s=>{throw Error(s)},keys=Object.keys(blank());if(!p||p.version!==1||typeof p.demo!=='boolean'||Object.keys(p).some(k=>!keys.includes(k)))fail('Use an Aangan version 1 plan.');
 function checkSection(p,k,fs){let list=single[k]?p[k]:[p];if(!Array.isArray(list)||list.length>500)fail('Each section supports up to 500 entries.');
 for(let r of list){if(!r||typeof r!=='object'||(single[k]&&Object.keys(r).some(q=>!fs.some(f=>f[0]===q))))fail('Unexpected field in '+k);
 for(let [n,title,t,min,max,step,opt] of fs){if(n==='owner'&&r.owner===undefined)r.owner='Household'; let v=r[n],ok=t==='number'?(opt&&v==='')||(Number.isFinite(v)&&v>=min&&v<=max&&(step!==1||Number.isInteger(v))):t==='product'?typeof v==='string'&&/^[A-Za-z0-9._-]{0,90}$/.test(v):t==='text'?typeof v==='string'&&v.trim()&&v.length<=180:t==='month'?typeof v==='string'&&/^(19|20|21|22)\d\d-(0[1-9]|1[0-2])$/.test(v)&&v<='2200-12':n==='done'?typeof v==='boolean':t.includes(v);
 if(!ok)fail('Check '+title+' in '+k+'.');
 // A removed product may still be a real prior holding. Only reject known mismatches.
 if(t==='product'&&v&&byId.has(v)&&byId.get(v).group!==k)fail('Product reference belongs to another section. Check '+k+'.');
 }
 if(k==='ledger'&&r.day>new Date(+p.month.slice(0,4),+p.month.slice(5),0).getDate())fail('This day does not exist in the selected month. Check your entries.');
 if(k==='cards'&&r.balance>0&&r.apr==='')fail('Enter an annual interest rate for the unpaid card balance. Use 0 only if interest-free.');
 if(k==='people'&&r.income>0&&r.until&&r.until<=r.age)fail('Earning must stop after the current age. Use zero for no cutoff.');
 }}
 if(p.archives===undefined)p.archives=[];
 if(!Array.isArray(p.archives)||p.archives.length>3611)fail('Check the saved calendars.');
 checkSection(p,'month',fields.month);
 for(const [k,fs] of Object.entries(fields))if(k!=='month')checkSection(p,k,fs);
 const months=new Set([p.month]);
 for(const a of p.archives){
   if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['month','opening','ledger'].includes(k)))fail('Unexpected saved calendar format.');
   checkSection(a,'month',fields.month);
   if(months.has(a.month))fail('That month already exists. Cancel and use Open another month.');
   months.add(a.month);
   checkSection(a,'ledger',fields.ledger);
 }
 if(p.archives.length&&new Blob([JSON.stringify(p)]).size>3e6)fail('This session has reached the 3 MB limit.');
 const unique=new Set();for(const v of p.investments){if(!v.id)continue;let h=holdingKey(v);if(unique.has(h))fail('Duplicate holding for the same owner. Use a separate owner label for separate holdings.');unique.add(h)}
 return p
}
function lineActions(k,i){return btn('Edit',`data-edit="${k}" data-i="${i}"`)+btn('Remove',`data-remove="${k}" data-i="${i}"`,'danger')}
function applyMonth(next){
 plan=next;dirty=true;go('ledger');
 notice('Now viewing '+period()+'. Use Session to keep all months.')
}
function monthBox(reopen){
 const target=new Date(plan.month+'-01T12:00:00');
 target.setMonth(target.getMonth()+1);
 const nextMonth=target.getFullYear()+'-'+String(target.getMonth()+1).padStart(2,'0');
 const choices=plan.archives.map(a=>a.month).sort().reverse().map(m=>'<option>'+esc(m)+'</option>').join('');
 const inputs=reopen?'<label>Month to open<select id="f-month" required>'+choices+'</select></label>':
   inputField(fields.month[0],nextMonth<='2200-12'?nextMonth:'','month')+inputField(fields.month[1],'','month');
 const pending=reopen?[]:plan.ledger.filter(r=>!r.done);
 const copyFields=pending.length?'<h3>Copy pending items (optional)</h3><p>Enter a new day only for items to copy. Leave blank to skip. Copies remain planned until you mark them received or paid.</p>'+
   pending.map((r,i)=>'<div class="line"><label for="carryDay'+i+'">'+(r.kind==='In'?'Expected income':'Payment due')+' / '+esc(r.name)+' / '+money(r.amount)+'<small>Old day '+r.day+' / New day (blank to skip)</small></label><input id="carryDay'+i+'" type="text" inputmode="numeric" autocomplete="off" placeholder="Skip"></div>').join('')+
   '<p aria-live="polite" id="carrySummary"></p>':'';
 show(reopen?'Open another month':'Start new month',
  '<form autocomplete="off" id="entry"><p>'+esc(period())+' stays in this session. '+(reopen?'Open an earlier calendar with its own balance and entries.':'Enter the opening cash yourself, even if zero. Nothing carries over automatically.')+'</p><div class="fields">'+inputs+'</div>'+copyFields+'<div id="issue" role="alert" tabindex="-1"></div><div class="row"><button class="primary" type="submit">'+(reopen?'Open month':'Start empty month')+'</button>'+btn('Cancel','data-close')+'</div></form>');
 const form=$('entry');
 function collect(){
   const month=$('f-month').value,last=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
   const rows=[],keys=new Set();let error='',bad;
   pending.forEach((r,i)=>{
     const day=$('carryDay'+i),v=day.value.trim();
     day.removeAttribute('aria-invalid');day.setCustomValidity('');
     if(!v)return;
     const key=r.kind+'|'+r.name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
     const message=!last?'Choose a valid calendar month.':month<=plan.month?'Copy pending items to a later month only.':
       !/^\d{1,2}$/.test(v)||+v<1||+v>last?'Enter a day from 1 to '+last+' or leave blank.':
       keys.has(key)?'Matching names in the same direction. Choose one or give separate items distinct names in the original calendar.':'';
     if(message){day.setAttribute('aria-invalid','true');error ||= message;bad ??= day}
     keys.add(key);
     rows.push({...r,done:false,day:+v});
   });
   if(pending.length){
     const totals=monthly({...blank(),ledger:rows});
     $('carrySummary').textContent=error||rows.length+' selected / Expected '+money(totals.futureIn)+' / Due '+money(totals.futureOut);
     form.querySelector('button[type=submit]').textContent=rows.length?'Start month with '+rows.length+' planned':'Start empty month';
   }
   return {rows,error,bad}
 }
 if(pending.length){form.oninput=()=>{$('issue').textContent='';collect()};collect()}
 form.onsubmit=e=>{
   e.preventDefault();if(!modal.open||!form.isConnected)return;
   const month=$('f-month').value,next=structuredClone(plan),i=next.archives.findIndex(a=>a.month===month);
   try{
     if(month===next.month)throw Error('This month is already open.');
     if(reopen&&i<0)throw Error('Choose an existing calendar.');
     if(!reopen&&i>=0)throw Error('That month already exists. Cancel and use Open another month.');
     const {rows,error,bad}=collect();
     if(error){bad.setCustomValidity(error);bad.reportValidity();bad.setCustomValidity('');return}
     const active=reopen?next.archives.splice(i,1)[0]:{month,opening:$('f-opening').valueAsNumber,ledger:rows};
     next.archives.push({month:next.month,opening:next.opening,ledger:next.ledger});
     Object.assign(next,active);
     validate(next)
   }catch(error){$('issue').innerHTML=info(error.message,'error');$('issue').focus();return}
   applyMonth(next)
 }
}
function ledgerPage(){
 let m=monthly(plan),firstPending=m.entries.findIndex(e=>!e.done);
 return head('This month',period()+' · Track the day money moves','<div class="row">'+btn('Start new month','data-new-month')+(plan.archives.length?btn('Open another month','data-open-month'):'')+btn('Correct month or opening balance','data-edit="month"')+'</div>')+`<div class="stack">${gap(m)}<div class="four">${amount('Received',m.received)}${amount('Already paid',m.paid)}${amount('Available now',m.actual)}${m.entries.length?amount('After bills, no further income',m.reserved):metric('Month-end','No payments entered')}</div>
 <div class="panel"><div class="between"><h2>Cash calendar</h2>${btn('Copy from household budget','data-copy-budget')}${btn('＋ Add money in or out','data-edit="ledger"','primary')}</div><p>Opening ${money(plan.opening)} · Expected in ${money(m.futureIn)} · Still due ${money(m.futureOut)}</p><p class="small">Cash now includes completed entries only. The projection below assumes all income arrives on the listed days. Completed entries come first each day, then planned payments before planned income.</p>
 ${m.entries.length?`<p><b>Month-end if all income arrives</b> ${money(m.close)}</p>`:''}<p class="small">Update planned dates if money is late.</p>
 ${m.entries.map((e,index)=>`<div class="line row"><div class="grow"><b>Day ${e.day} · ${esc(e.name)}</b><br><strong>${e.kind==='In'?(e.done?'Received':'Waiting to receive'):(e.done?'Paid':'Due · not yet paid')}</strong><br><small>${firstPending>=0&&index>=firstPending?'If all goes to plan through this entry':'Balance after this entry'} ${money(e.running)}</small></div><b class="${e.kind==='In'?'pos':'neg'}">${e.kind==='In'?'+':'−'}${money(e.amount)}</b>${((action)=>btn(action,`data-toggle="${e.i}" aria-label="${action} for ${esc(e.name)}, ${money(e.amount)}, day ${e.day}" aria-description="Updates this local record only. No bank transaction is made or reversed." title="Updates this local record only. No bank transaction is made or reversed."`))(e.kind==='In'?(e.done?'Undo receipt':'Mark received'):(e.done?'Undo payment':'Mark paid'))}${lineActions('ledger',e.i)}</div>`).join('')||info('Begin with your opening cash, then add received income, bills and expected payments.','good')}</div>${info('Calendars are separate from your future plan. All months stay in this tab only. Nothing rolls forward automatically.','good')}</div>`
}


function stale(){return ['cards','investments','policies'].flatMap(k=>plan[k].filter(r=>r.id&&(!byId.get(r.id)?.select||byId.get(r.id).group!==k)).map(r=>`${r.id} is no longer a selectable ${single[k]}. Review the retained assumptions.`))}
function family(){
 function goalPreview(g){
   const rate=g.inflation===''?plan.inflation:g.inflation;
   const due=money(g.amount*(1+rate/100)**g.year);
   const action=g.year>plan.horizon?
     '<small>Outside this forecast. Extend the years in Assumptions to include this cost.</small>':
     btn('Inspect year '+g.year+' in Future',`data-goal-year="${g.year}" aria-label="Inspect year ${g.year} in Future for ${esc(g.name)}"`,'link');
   return `<div class="row"><b>Year ${g.year} cost ${due}</b>${action}</div>`;
 }
 const k=section,rows=plan[k],steps=Object.keys(labels),idx=steps.indexOf(k),preview=Finance.project(plan),year=preview.years[0];
 const firstSkip=preview.months.find(row=>row.skipped>0);
 function investmentGap(){
   if(!firstSkip)return '';
   const edits=plan.investments.map((v,i)=>v.sip>0?
     btn('Edit '+v.name+' ('+(v.owner||'Household')+')',`data-edit="investments" data-i="${i}" aria-describedby="investment-gap"`):'').filter(Boolean);
   const skipped=firstSkip.skipped<.005?'less than '+money(.01):money(firstSkip.skipped);
   return `<section class="notice" aria-labelledby="investment-gap"><strong id="investment-gap">First investment gap in forecast month ${firstSkip.month} &middot; ${skipped} skipped</strong>
     <p>The base plan invests ${money(firstSkip.contributions)} of ${money(firstSkip.contributions+firstSkip.skipped)} that month. It skips the rest without borrowing.${edits.length>1?' Available cash is split in proportion to your planned amounts.':''}</p>
     <div class="row">${edits.join('')}</div></section>`;
 }
 return head('Household plan','Enter what usually happens. Use This month for actual payments.',nav('ledger','This month'))+`<div class="stack"><div class="stepper">${steps.map((s,i)=>btn((i+1)+' · '+labels[s],`data-section="${s}" aria-pressed="${k===s}"`)).join('')}</div>
 ${stale().map(x=>info(x,'error')).join('')}<section class="panel"><div class="between"><h2>${idx+1} · ${labels[k]}</h2>${btn(single[k]?'＋ Add '+single[k]:'Edit assumptions',`data-edit="${k}"`,'primary')}</div><p class="muted">${notes[k]}</p>
 ${k==='settings'?fields.settings.map(([n,t])=>`<div class="line between"><span>${esc(t)}</span><b>${n==='cash'?money(plan[n]):plan[n]}</b></div>`).join(''):rows.map((r,i)=>`<div class="line row"><div class="grow"><b>${esc(r.name)}</b>${r.id?` ${btn(r.id,`data-detail="${esc(r.id)}"`,'link')}`:''}<div class="small">${fields[k].slice(1).filter(f=>f[0]!=='id').map(([n,t])=>esc(t.split(' ·')[0].replace(' ₹','').replace(' %',''))+' '+(r[n]===''?(n==='inflation'?plan.inflation+'% (global)':n==='cap'?'uncapped':n==='apr'&&!r.balance?'no debt':'unknown'):t.includes('₹')?money(r[n]):esc(r[n])+(t.includes('%')?'%':''))).join(' · ')}${k==='loans'?' · Monthly payment '+money(Finance.emi(r.balance,r.apr,r.months)):''}</div>${k==='goals'?goalPreview(r):''}</div>${lineActions(k,i)}</div>`).join('')||info('No entries here. Add one or continue if this does not apply.','good')}
 <div class="between mt">${['investments','policies','cards'].includes(k)?btn('Browse product references',`data-browse="${k}"`):'<span></span>'}${idx===steps.length-1?nav('future','See projection →','primary'):btn('Next · '+labels[steps[idx+1]]+' →',`data-section="${steps[idx+1]}"`,'primary')}</div></section>
 <div class="trio">${amount('Year 1 income',year.income)}${amount('Year 1 closing cash',year.cash)}${amount('Year 1 investments skipped',year.skipped)}</div>${investmentGap()}${preview.warnings.filter(w=>!firstSkip||!w.startsWith('Some planned investments could not be funded.')).map(w=>info(w)).join('')}${nav('future','Review the full forecast')}</div>`
}
function chart(rows){
 const values=rows.flatMap(r=>[r.real,r.nominal]),lo=Math.min(0,...values),hi=Math.max(1,...values),y=n=>164-(n-lo)*143/(hi-lo),x=i=>rows.length===1?230:15+i*430/(rows.length-1);
 return `<svg class="chart" viewBox="0 0 460 202" role="img" aria-label="Year ${rows.length} projected wealth ${money(rows.at(-1).nominal)}, worth ${money(rows.at(-1).real)} in today's money."><g fill="none" stroke="#dbe4de">${[21,69,117,164].map(t=>`<path d="M15 ${t}H445"/>`).join('')}<path d="M15 ${y(0)}H445" stroke="#647771"/></g>${['nominal','real'].map((k,i)=>`<g fill="${i?'#ae591b':'#00695d'}"><polyline stroke="currentColor" style="color:${i?'#ae591b':'#00695d'}" stroke-width="3.2" stroke-linejoin="round" stroke-dasharray="${i?'7 5':'none'}" fill="none" points="${rows.map((v,j)=>x(j)+','+y(v[k])).join(' ')}"/>${rows.map((v,j)=>`<circle cx="${x(j)}" cy="${y(v[k])}" r="3.6"><title>Year ${j+1} · ${k} · ${money(v[k])}</title></circle>`).join('')}</g>`).join('')}<g fill="#405b56" font-size="15"><text x="15" y="191">Year 1</text>${rows.length>1?`<text x="445" y="191" text-anchor="end">Year ${rows.length}</text>`:''}</g></svg><div class="legend"><span>Future rupees</span><span>Today’s money</span></div>`
}
function forecastYearHandler(years,readout){
 return ({target})=>{
   if(target.id!=='forecast-year')return;
   const row=years[target.selectedIndex],values=$('forecast-values');
   if(row&&values)values.innerHTML=readout(row);
 };
}
function future(){
 const names=['Downside','Base','Upside'],p=Finance.project(plan,scenario),last=p.years.at(-1),y=p.years[0],flow=(rows,lab)=>table([lab,'Income','Expenses','Loan payments','Premiums','Net card cost','Goals','Invested','Skipped','Cash left','Investments','Debt','Net wealth','Today’s money'],rows.map((r,i)=>[i+1,...['income','expenses','emi','premiums','cardCost','goals','contributions','skipped','cash','portfolio','debt','nominal','real'].map(k=>money(r[k]))]),lab+' details');
 // Keep the year while comparing scenarios. Picking a year only updates the readout.
 const selectedYear=Math.min(Number($('forecast-year')?.value)||last.year,last.year);
 const readout=row=>`<h3>Year ${row.year} forecast</h3>`+[
   ['Net wealth in future rupees',row.nominal],
   ["Worth in today's money",row.real],
   ['Goals due this year',row.goals]
 ].map(([label,value])=>`<div class="between line"><span>${label}</span><b class="${value<0?'neg':''}">${money(value)}</b></div>`).join('');
 const yearPicker=`<label for="forecast-year" class="mt">Inspect a forecast year</label>
 <select id="forecast-year" aria-controls="forecast-values">${p.years.map(r=>`<option value="${r.year}"${r.year===selectedYear?' selected':''}>Year ${r.year}</option>`).join('')}</select>
 <div id="forecast-values" role="status" aria-live="polite" aria-atomic="true">${readout(p.years[selectedYear-1])}</div>`;
 // main survives render(). Delegate before the new select receives its first change.
 if(future.onYear)main.removeEventListener('change',future.onYear);
 future.onYear=forecastYearHandler(p.years,readout);
 main.addEventListener('change',future.onYear);
 const revision=future.revision=Symbol();
 queueMicrotask(()=>{
   if(revision!==future.revision)return;
   const detail=$('monthly-projection');
   if(!detail)return;
   const showMonths=()=>{
     if(!detail.open || detail.querySelector('table'))return;
     detail.insertAdjacentHTML('beforeend',flow(p.months,'Month'));
     detail.removeEventListener('toggle',showMonths);
   };
   detail.addEventListener('toggle',showMonths);
   showMonths();
 });
 return head('Your future plan','Compare return assumptions for the same household.',btn('Change assumptions','data-edit="settings"'))+`<div class="stack"><div class="trio">${names.map((n,i)=>`<button class="tile metric" aria-pressed="${scenario===n}" data-scenario="${n}"><b>${n} · ${['−'+plan.down+' points','as entered','+'+plan.up+' points'][i]}</b><span>Year ${last.year} net wealth</span><span class="value">${money(Finance.project(plan,n).years.at(-1).nominal)}</span></button>`).join('')}</div>${[...stale(),...p.warnings].map(w=>info(w)).join('')}
 <section class="heroGrid"><div class="panel"><h2>${scenario} · Net wealth</h2>${chart(p.years)}${yearPicker}<p class="small mt">Today's money adjusts for ${plan.inflation}% annual inflation. Net wealth already includes the cost of goals due by the selected year.</p></div>
 <div class="panel"><h2>How year 1 adds up</h2>${[['Income',y.income],['Living costs',-y.expenses],['Loan payments',-y.emi],['Premiums',-y.premiums],['Net card impact',-y.cardCost],['Goals',-y.goals],['Invested',-y.contributions],['Cash change',y.cash-plan.cash]].map(([a,n])=>`<div class="between line"><span>${a}</span><b>${money(n)}</b></div>`).join('')}</div></section>
 <div class="row">${btn('Edit returns & contributions','data-section="investments"','primary')}${btn('Edit goals','data-section="goals"')}${btn('Edit loans','data-section="loans"')}</div>
 <section class="panel"><h2>Year by year</h2><p class="small">Scroll across for debt, wealth and purchasing power. Skipped contributions earn nothing.</p>${flow(p.years,'Year')}</section><details id="monthly-projection"><summary>Monthly projection · ${p.months.length} months</summary></details>
 ${plan.goals.length?`<section class="panel"><h2>Goals at future prices</h2>${plan.goals.map(g=>`<div class="between line"><span>${esc(g.name)} · Year ${g.year} ${g.year>plan.horizon?'(outside plan)':''}</span><b>${money(g.amount*(1+(g.inflation===''?plan.inflation:g.inflation)/100)**g.year)}</b></div>`).join('')}</section>`:''}
 <details><summary>How to read the figures</summary><p>Net wealth is cash plus investments less outstanding loans and unpaid card balances. Cash can be negative. Shortfalls are carried without new interest or automatic sales. Month-end contributions share available cash proportionately. Within-month timing belongs in This month.</p><p>Returns are user-entered net annual rates. Growth compounds monthly. Scenarios move those rates by the chosen percentage points. A 9% net rate on ₹1 lakh yields ₹1.09 lakh after one year without contributions. No extra fund expense deduction applies.</p><p>Loan payments include interest and principal. Net card cost includes old balance payments and annual fees less estimated rewards. Premiums recur annually. Goals are paid at year-end. Forecasts are illustrations, with no automatic taxes, loads or maturity reinvestment decisions.</p></details></div>`
}

function sources(){
 return head('Data & privacy','Aangan • web edition')+`<div class="stack"><section class="panel"><h2>Only on this device</h2><p>The link opens a blank plan. Your plan lasts only in this tab. No browser save or sync. Anyone can see a session left open. On shared devices use separate profiles or close the tab when finished. This public host shares its domain with other projects. Use rounded figures and avoid sensitive information.</p><p>There is no account, recovery or sync. Use nicknames. Never enter bank details, medical records, passwords or card numbers. The host receives standard page requests. Your plan is never sent to it.</p></section><section class="panel"><h2>How to read the numbers</h2><p>This month records cash movements separately from the annual projection. Enter returns after fund costs. Do not subtract the TER again. Scenarios illustrate possibilities. They do not predict results.</p><p>Explore is a partial directory as of 24 December 2026. Follow the dated references for current eligibility, fees, liquidity and policy wording. Official sites have their own privacy policies. No applications or transactions are made here.</p><a href="./">Back to introduction</a></section></div>`
}
let sessionSaved=false;
function renderMode(){
 $('mode').innerHTML=`<div class="mode"><span><b>${plan.demo?'Fictional example':'My household'}</b> · ${'Tab only · no save'}</span><div class="row">${plan.demo?btn('Start blank','data-new'):btn('Try example','data-demo','link')}${nav('sources','Privacy','link')}</div></div>`
}

function saveBox(){show('Session only',info('Reloading or closing clears your entries. No browser saves, uploads or sync. Use estimates and nicknames, never private account details. The public domain can host other projects. Use a separate profile on shared devices.')+'<div class="row">'+btn('Clear this session','data-new')+btn('Try example','data-demo')+nav('sources','Privacy')+'</div>')}
window.addEventListener('pageshow',e=>{if(e.persisted)replacePlan(blank())});
window.addEventListener('pagehide',()=>{plan=blank();main.replaceChildren();modal.replaceChildren();$('status').replaceChildren()});

function replacePlan(p,fromBackup=false,fromSave=false){
 sessionSaved=fromSave;
 if(modal.open)closeBox();
 modal.replaceChildren();
 dialogSource=null;
 edited=null;
 resetExplorer();
 plan=p;
 scenario='Base';
 section='people';
 dirty=fromBackup;
 // Replacing the page also discards the transient calculator inputs.
 go('home');
}
function render(){
 $('tabs').innerHTML=Object.entries(pages).slice(0,6).map(([k,v],i)=>`<button data-nav="${k}" ${page===k?'aria-current="page"':''}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[i]}"/></svg>${v}</button>`).join('');
 renderMode();
 main.innerHTML=({home,ledger:ledgerPage,family,future,products:productsPage,tools:toolsPage,sources})[page]();document.title=pages[page]+' · Aangan';if(page==='products')paintResults()
}
function go(to){if(modal.open)closeBox();page=to;notice('');render();main.focus({preventScroll:true});window.scrollTo(0,0)}
function previewBudget(){
 const last=new Date(+plan.month.slice(0,4),+plan.month.slice(5),0).getDate();
 const keyFor=r=>r.kind+'|'+r.name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const rows=[...plan.people.map(p=>({name:p.name,kind:'In',amount:p.income})),...plan.expenses.map(x=>({name:x.name,kind:'Out',amount:x.amount}))].filter(x=>x.amount>0);
 const ledgerKeys=new Set(plan.ledger.map(keyFor)),counts=new Map();
 for(const r of rows)counts.set(keyFor(r),(counts.get(keyFor(r))||0)+1);
 const eligible=rows.filter(r=>!ledgerKeys.has(keyFor(r))&&counts.get(keyFor(r))===1);
 const skipped=rows.filter(r=>!eligible.includes(r));
 const preview=eligible.map((r,i)=>{
   const other=plan.ledger.find(x=>x.kind===r.kind&&x.amount===r.amount);
   return `<div class="line"><label for="budgetDay${i}">${r.kind==='In'?'Income':'Expense'} · ${esc(r.name)} · ${money(r.amount)}<small>Day of month (1–${last}), blank to skip</small></label>
    ${other?info('Same amount as '+other.name+' on day '+other.day+'. Leave blank if already counted.'):''}
    <input type="text" inputmode="numeric" autocomplete="off" id="budgetDay${i}" placeholder="Skip"></div>`
 }).join('');
 const skippedItems=[...new Map(skipped.map(r=>[keyFor(r),r]))].map(([key,r])=>{
   const indexes=plan.ledger.flatMap((x,i)=>keyFor(x)===key?[i]:[]);
   const kind=r.kind==='In'?'income':'bill';
   if(counts.get(key)!==1||indexes.length!==1){
     return info('Skipped '+kind+' '+r.name+'. Matching budget items: '+counts.get(key)+'. Matching calendar entries: '+indexes.length+'. Review them separately before making changes.')
   }
   const i=indexes[0],x=plan.ledger[i];
   const title='Edit this month\u2019s '+kind;
   return '<div class="line"><div id="match'+i+'">Skipped '+esc(x.name)+' &middot; Day '+x.day+' &middot; '+money(x.amount)+' ('+(x.done?'completed':'planned')+')<br><small>The household budget stays at '+money(r.amount)+'.</small></div>'+btn(title,'data-edit="ledger" data-i="'+i+'" aria-describedby="match'+i+'"')+'</div>'
 }).join('');
 show('Preview budget for '+period(),`<form autocomplete="off" id="budgetCopy" class="stack">
 ${eligible.length?'<p>Enter a day only for the items you want to add as planned. Check for payments under other names, split bills or card purchases already counted. No money is marked received or paid.</p>':rows.length?'':info('Add monthly income or expenses above zero in Household first.')}
 ${skippedItems}
 ${preview}
 <div id="budgetIssue" role="alert" tabindex="-1"></div>
 ${eligible.length?'<div id="budgetTotals" aria-live="polite"></div><div class="row"><button class="primary" type="submit">Add as planned</button>'+btn('Cancel','data-close')+'</div>':rows.length?btn('Back to calendar','data-close'):btn('Go to Household','data-nav="family"')}
 </form>`);
 if(!eligible.length)return;
 function collect(){
   const added=[];let bad=null;
   eligible.forEach((r,i)=>{
     const f=$('budgetDay'+i),v=f.value.trim();
     const invalid=!!v&&(!/^\d{1,2}$/.test(v)||+v<1||+v>last);
     f.setAttribute('aria-invalid',String(invalid));
     if(invalid){bad??=f;return}
     if(v)added.push({...r,day:+v,done:false})
   });
   const totals=monthly({...blank(),ledger:added});
   $('budgetTotals').textContent=bad?'Check the day for each selected item.':added.length+' selected · Expected '+money(totals.futureIn)+' · Due '+money(totals.futureOut);
   return {added,bad}
 }
 const form=$('budgetCopy'),issue=$('budgetIssue');
 form.addEventListener('click',e=>{
   if(!e.target.closest('[data-edit="ledger"]')||!form.querySelector('input:is(:not(:placeholder-shown))'))return;
   e.stopPropagation();
   issue.innerHTML=info('Add the selected days first, or clear them to edit an existing entry.');issue.focus()
 });
 form.oninput=()=>{issue.textContent='';collect()};collect();
 form.onsubmit=e=>{
   e.preventDefault();if(!modal.open||!form.isConnected)return;
   const {added,bad}=collect();
   if(bad||!added.length){issue.innerHTML=info(bad?'Enter a whole day from 1 to '+last+' or leave blank.':'Enter at least one day to add a planned item.','error');(bad||$('budgetDay0')).focus();return}
   const next=structuredClone(plan),existing=new Set(next.ledger.map(keyFor));
   try{
     if(added.some(r=>existing.has(keyFor(r))))throw Error('An entry already exists. Close and preview again.');
     next.ledger.push(...added);validate(next)
   }catch(err){issue.innerHTML=info(err.message,'error');issue.focus();return}
   plan=next;dirty=true;go('ledger');notice('Added '+added.length+' planned. Cash received and paid is unchanged. Keep this tab open.')
 }
}

function handle(e){
 let b=e.target.closest('button,a');if(!b||!data)return;let a=b.dataset;
 if(a.nav){e.preventDefault();go(a.nav)}
 else if('close'in a)closeBox()
 else if('returnSaved'in a)saveBox(true)
 else if('save'in a||b.id==='storage')saveBox()
 else if(b.id==='theme')switchTheme(b)
 else if('new'in a||'demo'in a){let reset='new'in a;confirmBox(reset?'Start your household?':'Open the fictional example?','This replaces the current session. Closing or reloading this tab clears your entries.',reset?'Start blank':'Open example',()=>{replacePlan(reset?blank():sample());if(reset)go('family')})}
 else if(a.section){section=a.section;go('family')}
 else if(a.goalYear){
   go('future');
   const picker=$('forecast-year');
   if(!picker||!Array.from(picker.options).some(o=>o.value===a.goalYear)){
     notice('This year is unavailable. Check your forecast assumptions.');return;
   }
   picker.value=a.goalYear;
   picker.dispatchEvent(new Event('change',{bubbles:true}));
   picker.focus({preventScroll:true});
   picker.scrollIntoView({block:'center'});
 }
 else if('newMonth'in a||'openMonth'in a)monthBox('openMonth'in a)
 else if(a.edit)edit(a.edit,Number(a.i??-1))
 else if(a.remove){let k=a.remove,i=+a.i;confirmBox('Remove '+plan[k][i].name+'?','This changes only this session.','Remove',()=>{plan[k].splice(i,1);dirty=true;go(page)})}
 else if('copyBudget'in a)previewBudget()
 else if('toggle'in a){
   const x=plan.ledger[+a.toggle];x.done=!x.done;dirty=true;render();
   const state=x.done?(x.kind==='In'?'marked received':'marked paid'):(x.kind==='In'?'back to expected':'back to unpaid');
   notice(x.name+' '+money(x.amount)+' is '+state+'. Local record only. No bank transaction was made or reversed. This tab only.');
   document.querySelector(`[data-toggle="${a.toggle}"]`)?.focus()
 }
 else if(a.scenario){scenario=a.scenario;render();document.querySelector(`[data-scenario="${scenario}"]`)?.focus()}
 else productClick(b)
}
async function init(){
 try{data=true;
readProducts();validate(plan);document.addEventListener('click',handle);render()}
 catch(err){console.error(err);main.innerHTML='<h1>The planner could not open.</h1><p>Reload the page to try again. </p>'+info(err.message,'error')}
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
init()

function switchTheme(b){
 let on=document.documentElement.classList.toggle('dark');b.setAttribute('aria-pressed',String(on));b.textContent=on?'☀ Light':'☾ Dark';b.setAttribute('aria-label',on?'Switch to light theme':'Switch to dark theme')
}
