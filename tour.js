function switchTheme(b){
 let on=document.documentElement.classList.toggle('dark');b.setAttribute('aria-pressed',String(on));b.textContent=on?'☀ Light':'☾ Dark';b.setAttribute('aria-label',on?'Switch to light theme':'Switch to dark theme')
}

const el=id=>document.getElementById(id),box=el('tourBox'),play=el('play'),motion=matchMedia('(prefers-reduced-motion: reduce)');
const steps=[['home','Home shows what has arrived and what is still due.'],['ledger','This month keeps bills and expected deposits separate.'],['family','Household uses recurring amounts for the long-term plan.'],['future','Future shows year-by-year estimates. Change the scenario to see the difference.'],['products','Explore groups similar products. Choose two or three to compare their terms.']];
let i=-1,timer,running=false,ready=false;
function stop(){clearTimeout(timer);running=false;play.textContent='Play tour'}
function paint(){
 if(!ready)return;
 let w=box.contentWindow;
 w.document.documentElement.classList.toggle('dark',document.documentElement.classList.contains('dark'));
 w.go(steps[i][0]);if(!motion.matches)box.animate([{opacity:.35},{opacity:1}],{duration:500});
 el('caption').textContent=`${i+1} of ${steps.length} · ${steps[i][1]}`;
 if(i===steps.length-1)stop();else if(running)timer=setTimeout(step,6500)
}
function step(){
 i=(i+1)%steps.length;
 if(box.hidden){box.hidden=false;el('end').disabled=false;box.onload=()=>{if(!box.hidden){ready=true;box.contentWindow.replacePlan(box.contentWindow.sample());paint()}};box.src='planner.html'}else paint()
}
play.onclick=()=>{if(running)return stop();running=!motion.matches;play.textContent=running?'Pause tour':'Next step';if(i<0||i===steps.length-1||!running)step();else paint()};
el('next').onclick=()=>{stop();step()};
el('end').onclick=()=>{stop();box.hidden=true;box.onload=null;box.removeAttribute('src');ready=false;i=-1;el('caption').textContent='Tour finished. Start planning with a blank household.';el('end').disabled=true;play.focus()};
el('theme').onclick=e=>{switchTheme(e.currentTarget);if(ready)box.contentDocument.documentElement.classList.toggle('dark',document.documentElement.classList.contains('dark'))};
motion.onchange=stop;
