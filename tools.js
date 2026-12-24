'use strict';
// Deliberately separate from the family and transaction records. Values live only in the page.
function toolsPage(){
  return toolsPage.render();
}
(function(){
  const rupees=(label,value)=>[label+' (₹)',value,0,1000000000,0.01];
  const percent=(label,value,min=0,max=100)=>[label+' (%)',value,min,max,0.0001];
  const years=(value)=>['Years',value,1,50,1];
  const net=()=>percent('Assumed annual return after fund costs',9,-95,50);
  function factors(rate,years){
    const logRate=Math.log1p(rate/100);
    return [Math.exp(logRate*years),rate===0 ? years*12 : Math.expm1(logRate*years)/Math.expm1(logRate/12)];
  }
  const calculators=[
    {
      name:'Loan payment', title:'What would I pay each month?',
      intro:'Estimate the equal monthly instalment (EMI) for a fixed rate loan.',
      fields:[rupees('Loan amount',500000),percent('Annual interest rate',9),['Months to repay',60,1,600,1]],
      solve([loan,rate,months]){
        const emi=Finance.emi(loan,rate,months);
        return [['Monthly payment',emi],['Total interest',Math.max(0,emi*months-loan)],['Total paid',emi*months]];
      },
      note:'Interest is calculated each month on the balance left, at the annual rate divided by 12. The first payment is one month from now. Fees, rate changes and extra payments are excluded. Totals use unrounded values.'
    },
    {
      name:'Bank deposit',title:'How much could a fixed deposit grow?',
      intro:'Check the estimated maturity amount alongside your other deposits at this bank.',
      fields:[rupees('New deposit',300000),percent('Annual interest rate',6.5,0,30),years(3),
        ['Interest added',4,[[1,'Yearly'],[2,'Half-yearly'],[4,'Quarterly'],[12,'Monthly']]],
        rupees('Other eligible balances at maturity',200000)],
      solve([deposit,rate,time,n,other]){
        const maturity=deposit*Math.pow(1+rate/100/n,n*time);
        return [['Maturity before tax',maturity],['Interest earned',maturity-deposit],['All eligible balances',maturity+other],
          ['Within DICGC limit',Math.min(maturity+other,500000)],['Above limit',Math.max(0,maturity+other-500000)]];
      },
      note:'This assumes interest is reinvested for whole years. Excludes tax, early withdrawal and bank rounding. The Deposit Insurance and Credit Guarantee Corporation (DICGC) covers up to ₹5 lakh of eligible principal and interest together per depositor per insured bank in the same right and capacity across all branches. Include savings and other eligible balances held that way. The actual balance on the applicable cut-off date matters. Check the bank’s insured status and any dues. Source checked 24 Dec 2026 at www.dicgc.org.in/FAQs.'
    },
    {
      name:'Health bill',title:'How much of a hospital bill could I pay?',
      intro:'Use a sample claim to see how exclusions, a deductible and a co-payment can add up.',
      fields:[rupees('Total hospital bill',150000),rupees('Items the policy excludes',10000),
        rupees('Remaining deductible',20000),percent('Your share after deductible',10),rupees('Remaining policy cover',300000)],
      solve([bill,excluded,deductible,share,limit]){
        if(excluded>bill) return 'Excluded items cannot exceed the hospital bill.';
        const eligible=bill-excluded, applied=Math.min(eligible,deductible), co=(eligible-applied)*share/100;
        const paid=Math.min(limit,eligible-applied-co);
        return [['You pay',bill-paid],['Insurer pays',paid],['Deductible used',applied],['Your co-payment',co],
          ['Beyond remaining cover',Math.max(0,eligible-applied-co-paid)]];
      },
      note:'This example removes excluded items first, then subtracts the deductible, applies your share and caps what the insurer pays. Your contract may use another order. Check waiting periods, room limits, network rules, sub-limits and whether the deductible is annual or per claim. This is an illustration only.'
    },
    {
      name:'Card value',title:'Would rewards cover the fees?',
      intro:'Use eligible purchases you already make and a realistic cash value for redeemed rewards.',
      fields:[rupees('Eligible spending each month',15000),percent('Reward value as a share of spend',1.5),
        rupees('Monthly reward limit',500),rupees('Yearly fee including tax after waivers',590),
        rupees('Yearly interest and other charges',0)],
      solve([spend,rate,cap,fee,charges]){
        const earned=Math.min(spend*rate/100,cap)*12, cost=fee+charges;
        return [['Net value per year',earned-cost],['Rewards after limit',earned],['Annual costs',cost],['Lost to reward limit',Math.max(0,spend*rate/100*12-earned)]];
      },
      note:'Enter zero for no rewards. For an uncapped card, set the limit at least as high as monthly eligible spending. Assume the same spending each month. Check category exclusions, redemption fees, reward expiry and waiver conditions. Carrying a balance can cost more than the rewards.'
    },
    {
      name:'Monthly investing',title:'What could regular investing grow to?',
      intro:'Try a monthly investment plan (SIP). Set the monthly amount to zero to test a lump sum alone.',
      fields:[rupees('Starting investment',100000),rupees('Monthly investment',5000),net(),years(10)],
      solve([opening,sip,rate,time]){
        const [growth,series]=factors(rate,time), total=opening*growth+sip*series, paid=opening+sip*time*12;
        return [['Estimated ending value',total],['Total put in',paid],['Gain or loss',Math.abs(total-paid)<0.005?0:total-paid]];
      },
      note:'Monthly investments arrive at month end. The annual return is an effective rate after fund costs, converted to an equivalent monthly rate. Fund expenses are already included once. Excludes personal tax and exit loads. Returns can be negative and will vary.'
    },
    {
      name:'Savings goal',title:'How much might I need to save each month?',
      intro:'Estimate the effect of rising costs on a future purchase. Include only savings set aside for it. We round monthly savings up to the next whole rupee.',
      fields:[rupees('Cost today',1000000),years(5),percent('Yearly price rise',5,-20,30),
        rupees('Already invested for this goal',100000),net()],
      solve([cost,time,inflation,opening,rate]){
        // Use the input precision (paise and 0.0001 percentage points) to
        // compare future balances exactly, including equality and one-paisa gaps.
        const years=BigInt(time),unit=100n*1000000n**years;
        const future=(amount,pct)=>BigInt(Math.round(amount*100))*BigInt(1000000+Math.round(pct*10000))**years;
        const asMoney=value=>Number(value/unit)+Number(value%unit)/Number(unit);
        const target=future(cost,inflation),saved=future(opening,rate);
        const shortfall=target>saved?target-saved:0n;
        const gap=asMoney(shortfall);
        const months=unit*BigInt(time*12);
        const required=!shortfall ? 0 : rate===0
          ? Number((shortfall+months-1n)/months)
          : Math.max(1,Math.ceil(gap/factors(rate,time)[1]));
        return [['Monthly amount needed',required],['Future cost',asMoney(target)],['Existing savings in future',asMoney(saved)],['Gap before new savings',gap]];
      },
      note:'We first grow the purchase price and your existing savings to the goal date. Equal deposits arrive at each month end. If your savings already cover the future cost, the monthly amount is zero. Otherwise we round up to a whole rupee, with a minimum of one rupee per month. Returns are annual estimates after fund costs and before personal tax and exit loads. Try a lower return or higher price rise.'
    }
  ];
  function results(calc,values){
    const rows=calc.solve(values);
    if(typeof rows==='string') return info(rows,'error');
    if(rows.some(([,v])=>!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER/100)) return info('This result is too large to show reliably. Try a shorter term or smaller amounts.','error');
    const [[label,v],...more]=rows;
    return '<div class="'+(v<0?'error':'good')+'"><strong>'+esc(label)+'</strong><div class="value">'+esc(money(v))+'</div></div>'+
      more.map(([s,n])=>'<div class="between line"><span>'+esc(s)+'</span><strong class="'+(n<0?'neg':'')+'">'+esc(n>0&&n<0.005?'Less than '+money(0.01):money(n))+'</strong></div>').join('');
  }
  function fields(calc,i){
    return calc.fields.map(([label,v,min,max,step],k)=>{
      const id='calc-'+i+'-'+k;
      const control=Array.isArray(min)?
        '<select id="'+id+'">'+min.map(([num,text])=>'<option value="'+num+'"'+(v===num?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select>':
        '<input type="number" required autocomplete="off" inputmode="'+(min<0?'text':step===1?'numeric':'decimal')+'" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'">';
      return '<label for="'+id+'">'+esc(label)+control+(min<0?'<small>Negative values are allowed.</small>':'')+'</label>';
    }).join('');
  }
  toolsPage.render=()=>head('Money calculators','Try fictional examples. Results update as you type. These figures stay separate from your plan and reset when you leave Tools.',
    btn('Skip to '+calculators[0].name+' inputs','id="skip-calc" aria-controls="calculator-0"','link'))+
    '<div id="calculators" class="stack"><div class="row compact" role="group" aria-label="Choose a calculator">'+
    calculators.map((c,i)=>btn(c.name,'data-calculator="'+i+'" aria-controls="calculator-'+i+'" aria-pressed="'+(i===0)+'"')).join('')+'</div>'+
    calculators.map((c,i)=>'<section class="panel" id="calculator-'+i+'" data-math="'+i+'" aria-labelledby="calc-title-'+i+'"'+(i?' hidden':'')+'>'+
      '<div class="between"><h2 id="calc-title-'+i+'">'+esc(c.title)+'</h2>'+btn('Reset example','data-calc-reset="'+i+'"','link')+'</div><p class="muted">'+esc(c.intro)+'</p>'+
      '<div class="heroGrid mt"><div><div class="fields" data-calc-inputs>'+fields(c,i)+'</div><small>Use digits without commas. Enter 0 for none.</small></div>'+
      '<div class="tile" role="region" tabindex="0" aria-label="'+esc(c.name)+' results" aria-describedby="calc-answer-'+i+'" aria-live="polite" aria-atomic="true" data-calc-results><div id="calc-answer-'+i+'">'+results(c,c.fields.map(f=>f[1]))+'</div></div></div>'+
      '<details class="mt"><summary>How this estimate works</summary><p>'+esc(c.note)+'</p></details></section>').join('')+'</div>';
  function update(section){
    const calc=calculators[+section.dataset.math];
    const controls=Array.from(section.querySelectorAll('input, select'));
    let error='';
    controls.forEach((el,k)=>{
      const [label,,min,max,step]=calc.fields[k];
      const invalid=!el.validity.valid || el.value==='';
      el.setAttribute('aria-invalid',String(invalid));
      if(invalid && !error){
        const instruction=step===1?'a whole number':step===0.01?'an amount with up to two decimal places':'a percentage with up to four decimal places';
        error=label+' needs '+instruction+' from '+min.toLocaleString('en-IN')+' to '+max.toLocaleString('en-IN')+'.';
      }
    });
    section.querySelector('[data-calc-results] > div').innerHTML=error?info(error,'error'):results(calc,controls.map(el=>Number(el.value)));
  }
  function focusInputs(){
    const first=document.querySelector('#calculators [data-math]:not([hidden]) [data-calc-inputs] input');
    first.focus({preventScroll:true});
    first.closest('label').scrollIntoView({block:'center'});
  }
  // Bring the answer into view on deliberate focus only, never while typing.
  document.addEventListener('focusin',event=>{
    if(!event.target.matches('#calculators [data-calc-results]'))return;
    const result=event.target;
    if(result.offsetHeight+24>window.innerHeight)result.firstElementChild.scrollIntoView({block:'start'});
    else result.scrollIntoView({block:'center'});
  });
  document.addEventListener('click',event=>{
    if(page!=='tools')return;
    if(event.target.closest('#skip-calc'))return focusInputs();
    const pick=event.target.closest('#calculators [data-calculator]');
    if(pick){
      const box=$('calculators');
      box.querySelectorAll('[data-calculator]').forEach(b=>b.setAttribute('aria-pressed',String(b===pick)));
      box.querySelectorAll('[data-math]').forEach(s=>s.hidden=s.dataset.math!==pick.dataset.calculator);
      const skip=$('skip-calc');
      skip.textContent='Skip to '+calculators[+pick.dataset.calculator].name+' inputs';
      skip.setAttribute('aria-controls',pick.getAttribute('aria-controls'));
      if(event.detail===0)focusInputs();
      return;
    }
    const reset=event.target.closest('#calculators [data-calc-reset]');
    if(reset){
      const i=+reset.dataset.calcReset,section=reset.closest('[data-math]');
      section.querySelector('[data-calc-inputs]').innerHTML=fields(calculators[i],i);
      update(section);
    }
  });
  function changed(event){
    if(page!=='tools'||!event.target.matches('#calculators input, #calculators select'))return;
    update(event.target.closest('[data-math]'));
  }
  document.addEventListener('input',changed);
  document.addEventListener('change',changed);
})();

