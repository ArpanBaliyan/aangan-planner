function switchTheme(b){
 let on=document.documentElement.classList.toggle('dark');b.setAttribute('aria-pressed',String(on));b.textContent=on?'☀ Light':'☾ Dark';b.setAttribute('aria-label',on?'Switch to light theme':'Switch to dark theme')
}


const outlines={
card:'M2 7Q2 4 5 4H19Q22 4 22 7V17Q22 20 19 20H5Q2 20 2 17ZM2 9H22M6 15H10M17 15H18',
fund:'M3 20H21M5 16V13M11 16V10M17 16V8M3 9L10 5L14 6L21 2',
bank:'M2 9L12 3L22 9ZM3 21H21M5 18H19M6 12V17M12 12V17M18 12V17',
bond:'M6 21H3V3H19V10M7 7H15M7 11H11M12 16A4 4 0 1 0 20 16A4 4 0 1 0 12 16M14 20L13 23M18 20L19 23',
metal:'M3 13H10L12 20H1ZM14 13H21L23 20H12ZM9 4H15L17 10H7Z',
shield:'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6ZM8 12L11 15L16 9',
family:'M6 8A4 4 0 1 0 14 8A4 4 0 1 0 6 8M2 21Q2 14 10 14Q18 14 18 21M17 5Q23 8 17 11M19 14Q22 15 22 20',
month:'M3 5H21V21H3ZM3 10H21M7 3V7M17 3V7M8 15L11 18L16 13',
goal:'M20 12A8 8 0 1 1 12 4M16 12A4 4 0 1 1 12 8M12 12L22 2M17 3V7H21',
cost:'M3 6H18V10M3 6V20H20V10H3M3 6L16 2V5M20 13H14V17H20',
tool:'M5 2H19V22H5ZM8 6H16V9H8ZM9 13H10M14 13H15M9 17H10M14 17H15',
compare:'M3 4H9V20H3ZM15 4H21V20H15Z',
add:'M4 12H20M12 4V20',edit:'M3 21L4 16L17 3L21 7L8 20ZM14 6L18 10',undo:'M3 11L9 5M3 11L9 17M4 11H14Q21 11 21 19',
info:'M3 12A9 9 0 1 0 21 12A9 9 0 1 0 3 12M12 11V16M12 7V7.4',
go:'M4 12H20M14 6L20 12L14 18',down:'M3 5L10 13L14 9L21 18M15 18H21V12',
search:'M2 10A8 8 0 1 0 18 10A8 8 0 1 0 2 10M16 16L22 22',
clear:'M5 5L19 19M19 5L5 19',ok:'M3 13L9 19L21 5',
base:'M2 12H22M6 8V16M18 8V16',light:'M8 17Q1 9 8 4Q12 1 16 4Q23 9 16 17ZM9 21H15',home:'M2 11L12 2L22 11M5 10V21H10V15H14V21H19V10'
};
const pict=k=>`<svg class="glyph" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${outlines[k]}"/></svg>`;
const symbols=['card','fund','bank','bond','metal','shield'];
const meaning=[
 [/^(undo|reset|restore|back|previous|reopen)/i,'undo'],[/^(save|apply|received|paid|confirm|mark|done|record)/i,'ok'],[/^(add|new|create)/i,'add'],[/^(edit|change|adjust)/i,'edit'],[/^(clear|remove|delete|cancel|close|discard)/i,'clear'],[/^compare/i,'compare'],[/^downside/i,'down'],[/^base/i,'base'],[/^(upside|future|forecast|growth|invest|fund|wealth|sip|projection)/i,'fund'],[/^(loan|emi|debt|fixed deposit)/i,'bank'],[/^(household|people|family|member|earner)/i,'family'],[/^(credit|card)/i,'card'],[/^(insur|polic|privacy|protect|cover|sources|what stays)/i,'shield'],[/^(goal|target|milestone)/i,'goal'],[/^(tools|calculator|calculate|estimate)/i,'tool'],[/^(this month|month|upcoming|calendar|due|today)/i,'month'],[/^(explore|find|browse|search|select)/i,'search'],[/^(expense|spend|income|budget|cash|bill|rent|payment|balance|surplus|money|shortfall)/i,'cost'],[/^(try|example|sample|learn|demo|preset|fictional|before you)/i,'light'],[/^(home|overview|your plan)/i,'home'],[/^(start|open|continue|use|show|next)/i,'go'],[/^(details|why|help|how|assumption|about|check|review)/i,'info']
];
function polish(){
 document.querySelectorAll('button,h2,.intro article>b,a.cta,summary,h1:not(.intro h1)').forEach(e=>{
 if(e.querySelector('svg')||e.id==='theme'||e.closest('.shelves')||(e.childElementCount>2&&!e.dataset.scenario))return;
 const key=meaning.find(([re])=>re.test(e.textContent.trim().replace(/^\d+\s*·\s*/,'')))?.[1]||('calculator' in e.dataset?'tool':e.matches('button[data-preset]')?'light':null);
 if(key)(e.dataset.scenario?e.querySelector('b'):e).insertAdjacentHTML('afterbegin',pict(key))
 })
}
let scheduled=false;new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(()=>{scheduled=false;polish()})}}).observe(document.body,{childList:true,subtree:true});polish();

const player=document.querySelector('#movie'),play=document.querySelector('#play'),message=document.querySelector('#mediaMsg');
document.querySelector('#theme').onclick=e=>switchTheme(e.currentTarget);
function fail(){message.textContent="The video couldn’t play. Use the transcript below or try the playback controls."}
async function startAt(t){
 if(!player.hasAttribute('src')){player.controls=true;player.src='tour.mp4'}
 if(t!=null)player.currentTime=t;
 try{await player.play();message.textContent=''}catch{fail()}
}
player.onerror=fail;player.onplay=()=>play.textContent='Pause walkthrough';
player.onpause=()=>play.textContent=player.ended?'Play again':'Resume walkthrough';
play.onclick=()=>player.paused?startAt(null):player.pause();
player.onclick=()=>{if(!player.hasAttribute('src'))startAt(0)};
document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>startAt(Number(b.dataset.time)));

