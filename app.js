'use strict';
const $=(id)=>document.getElementById(id);
const CONTENT=$('content'), DIALOG=$('recipe-dialog');
const KEY='meal-planner.state.v1', customKey='meal-planner.plan.v1';
// Estimated grams per original ingredient unit; exact signature match only.
// Generic composition approximations; not manufacturer-verified.
const MACRO_REFERENCE=Object.freeze({"chicken":["Chicken breast","lb",550,102.0,0.0,15.0],"turkey":["Ground turkey (93% lean)","lb",680,86.0,0.0,36.0],"beef":["Lean ground beef","lb",700,90.0,0.0,38.0],"steak":["Thin-sliced lean beef","lb",720,90.0,0.0,40.0],"salmon":["Salmon fillets","lb",900,90.0,0.0,60.0],"shrimp":["Peeled shrimp","lb",390,91.0,1.0,3.0],"sausage":["Dairy-free Italian sausage","lb",1150,65.0,6.0,97.0],"pepper":["Bell peppers","each",35,1.0,8.0,0.0],"onion":["Onions","each",45,1.0,11.0,0.0],"spinach":["Baby spinach","oz",7,0.8,1.0,0.1],"tomato":["Cherry tomatoes","pint",80,4.0,17.0,1.0],"broccoli":["Broccoli florets","lb",155,13.0,30.0,2.0],"avocado":["Avocados","each",240,3.0,13.0,22.0],"garlic":["Garlic","clove",4,0.2,1.0,0.0],"ginger":["Fresh ginger","tbsp",5,0.1,1.0,0.0],"carrot":["Carrots","lb",185,4.0,43.0,1.0],"zucchini":["Zucchini","each",35,2.5,6.0,0.6],"cabbage":["Small cabbage","head",180,9.0,42.0,1.0],"lime":["Limes","each",20,0.5,7.0,0.1],"lemon":["Lemons","each",20,0.6,7.0,0.2],"romaine":["Romaine lettuce","head",100,7.0,20.0,1.0],"sweetpotato":["Sweet potatoes","lb",390,7.0,91.0,0.3],"greenbean":["Green beans","lb",140,8.0,32.0,1.0],"cucumber":["Cucumbers","each",30,1.5,7.0,0.2],"apple":["Apples","each",95,0.5,25.0,0.3],"banana":["Bananas","each",105,1.3,27.0,0.4],"orange":["Oranges","each",70,1.3,17.0,0.2],"berries":["Berries (fresh or frozen)","cup",80,1.0,19.0,0.5],"rice":["Rice (dry)","cup",675,13.0,148.0,1.5],"pasta":["Pasta (dry)","oz",100,3.5,21.0,0.5],"bread":["Dairy-free whole-grain bread","slice",90,4.0,16.0,1.0],"roll":["Dairy-free rolls","each",160,5.0,29.0,3.0],"bun":["Dairy-free burger buns","each",150,5.0,28.0,2.0],"tortilla":["Corn tortillas","each",60,1.5,12.0,0.8],"pita":["Dairy-free pita","each",165,5.5,33.0,1.0],"granola":["Dairy-free granola","cup",440,10.0,64.0,16.0],"cereal":["Whole-grain cereal","cup",160,4.0,33.0,1.0],"oats":["Rolled oats (dry)","cup",300,10.0,54.0,5.0],"coconut":["Full-fat coconut milk (13.5 oz)","can",700,7.0,11.0,70.0],"blackbeans":["Black beans (15 oz, drained)","can",330,21.0,60.0,1.5],"kidneybeans":["Kidney beans (15 oz, drained)","can",330,22.0,60.0,1.5],"corn":["Corn (15 oz, drained)","can",300,10.0,65.0,4.0],"tomatoes":["Diced tomatoes (14.5 oz)","can",90,4.0,18.0,0.8],"crushed":["Crushed tomatoes (14.5 oz)","can",110,5.0,22.0,0.8],"chickpeas":["Chickpeas (15 oz, drained)","can",350,18.0,57.0,6.0],"tomatosauce":["Tomato sauce (15 oz)","can",110,5.0,23.0,0.7],"marinara":["Dairy-free marinara","oz",17,0.5,2.5,0.6],"pesto":["Dairy-free pesto","oz",130,2.0,2.0,13.0],"salsa":["Salsa","cup",70,3.0,14.0,0.5],"yogurt":["Coconut yogurt, unsweetened","cup",160,1.0,9.0,13.0],"milk":["Fortified unsweetened coconut milk beverage","cup",45,0.0,1.0,4.5],"egg":["Eggs","each",72,6.3,0.4,4.8],"hummus":["Hummus","tbsp",30,1.0,2.5,1.8],"pb":["Peanut butter","tbsp",95,4.0,3.5,8.0],"almond":["Almonds","oz",165,6.0,6.0,14.0],"trail":["Dairy-free trail mix","oz",145,4.0,13.0,9.0],"protein":["Dairy-free protein powder","scoop",120,22.0,4.0,2.0],"oil":["Olive or avocado oil","tbsp",120,0.0,0.0,13.5],"soy":["Soy sauce","tbsp",10,1.5,0.8,0.0],"honey":["Honey","tbsp",64,0.0,17.0,0.0],"teriyaki":["Dairy-free teriyaki sauce","tbsp",25,0.7,5.5,0.0],"sugar":["Brown sugar","tbsp",48,0.0,12.0,0.0],"cornstarch":["Cornstarch","tbsp",30,0.0,7.5,0.0],"mustard":["Mustard","tbsp",10,0.5,1.0,0.5],"curry":["Curry powder","tbsp",20,0.9,3.5,1.0],"taco":["Dairy-free taco seasoning","tbsp",20,0.5,4.0,0.5],"chili":["Chili powder","tbsp",20,0.9,3.8,0.9],"cumin":["Ground cumin","tsp",8,0.4,0.9,0.5],"garam":["Garam masala","tbsp",18,0.6,3.0,0.7],"oregano":["Dried oregano","tsp",3,0.1,0.7,0.04],"salt":["Salt","tsp",0,0.0,0.0,0.0],"blackpepper":["Black pepper","tsp",5,0.2,1.3,0.1]});
const MACRO_KEYS=["proteinPerUnit","carbsPerUnit","fatPerUnit"];
const DEFAULTS={startDate:'',checks:{},cooked:{},hideChecked:false,dailyTarget:2000};
let state={...DEFAULTS},plan,recipes=new Map(),active='today',selectedDay=0,week=0,recipeFilter='main',search='',openRecipe='',scaledServings=1,toastTimer;
let cloud=null,cloudState=null,sharedReady=false,rotationId='',dataFingerprint='',prefsFingerprint='',legacy=null,legacyAvailable=false,bundled=null,uiError='',signedInUid='';
let openBatchKey='',portionMemo=null,portionFingerprint='';
let profileDraft=null,profileBase=null,profileNotice='';
const icons={
  progress:'<path d="M3 3v18h18M7 15l4-4 4 2 5-7"/><circle cx="7" cy="15" r=".6"/><circle cx="11" cy="11" r=".6"/><circle cx="15" cy="13" r=".6"/>',
  fitness:'<path d="M4 9v6m4-8v10m8-10v10m4-8v6M8 12h8M2 12h2m16 0h2"/>',
  nutrition:'<path d="M5 3v7a3 3 0 0 0 6 0V3M8 3v18M18 3c-2 2-4 5-4 8h4v10M18 3v8"/>',
  profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  today:'<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  plan:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2M8 17h2"/>',
  shop:'<path d="M3 4h2l3 12h11l2-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  cook:'<path d="M7 14c-2.6 0-4-1.7-4-4a4 4 0 0 1 5.5-3.7 4 4 0 0 1 7 0A4 4 0 1 1 17 14v6H7zM7 17h10"/>',
  recipes:'<path d="M5 3h13a1 1 0 0 1 1 1v17H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3m-3 15a3 3 0 0 1 3-3h13M8 7h6m-6 4h6"/>',
  previous:'<path d="m14 18-6-6 6-6"/>',
  next:'<path d="m10 6 6 6-6 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  external:'<path d="M14 4h6v6m0-6-9 9M20 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h6"/>'
};
const svg=(n)=>'<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[n]+'</svg>';
const esc=(s)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function format(n){return Math.round(n).toLocaleString('en-US')}
function parseDate(str){return new Date(str+'T12:00:00')}
function ymd(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function defaultStart(){let d=new Date();d.setDate(d.getDate()+(7-d.getDay())%7);return ymd(d)}
function dateOf(i){let d=parseDate(state.startDate);d.setDate(d.getDate()+i);return d}
function dateLabel(d,options){return d.toLocaleDateString('en-US',options)}
function dayIndexToday(){const now=new Date(),start=parseDate(state.startDate);return Math.round((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(start.getFullYear(),start.getMonth(),start.getDate()))/86400000)}
function clamp(n,a,b){return Math.min(Math.max(n,a),b)}
function notify(msg){clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').classList.add('show');toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3000)}
// Version 1 local-storage keys are read only. Shared writes go through Firestore.
function read(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch(e){return null}}
function idok(x){return typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','prototype','constructor'].includes(x)}
function validDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(parseDate(x).getTime())&&ymd(parseDate(x))===x}
function validatePlan(p){
  const fail=(s)=>{throw new Error(s)};
  if(!p||p.schemaVersion!==1||typeof p.title!=='string'||!p.title.trim()||p.title.length>160||p.household!==2)fail('Use a version 1 plan for a household of two.');
  if(!p.items||typeof p.items!=='object'||Array.isArray(p.items))fail('Missing ingredient catalog.');
  const entries=Object.entries(p.items);if(!entries.length||entries.length>500)fail('Ingredient catalog must contain 1–500 entries.');
  for(const [id,i] of entries){if(!idok(id)||!i||!['name','unit','category'].every(k=>typeof i[k]==='string'&&i[k].trim()&&i[k].length<=150)||!Number.isFinite(i.kcalPerUnit)||i.kcalPerUnit<0)fail('Invalid ingredient: '+id)}
  for(const [id,i] of entries){
    const provided=MACRO_KEYS.filter(k=>Object.hasOwn(i,k));
    if(provided.length&& (provided.length!==3||!MACRO_KEYS.every(k=>Number.isFinite(i[k])&&i[k]>=0&&i[k]<=100000)))fail('Invalid macro estimates for ingredient: '+id);
    if(!provided.length&&Object.hasOwn(MACRO_REFERENCE,id)){
      const [name,unit,kcal,...values]=MACRO_REFERENCE[id];
      if(i.name===name&&i.unit===unit&&i.kcalPerUnit===kcal)MACRO_KEYS.forEach((k,j)=>i[k]=values[j]);
    }
  }
  if(!Array.isArray(p.recipes)||p.recipes.length<1||p.recipes.length>500)fail('Missing or oversized recipe list.');
  const seen=new Set(), lookup=new Map();
  for(const r of p.recipes){
    if(!r||!idok(r.id)||seen.has(r.id)||typeof r.name!=='string'||!r.name.trim()||r.name.length>150||!['main','breakfast','snack'].includes(r.kind)||!Number.isInteger(r.servings)||r.servings<1||r.servings>8||!Number.isInteger(r.minutes)||r.minutes<0||r.minutes>29||!Array.isArray(r.ingredients)||!r.ingredients.length||r.ingredients.length>80||!Array.isArray(r.steps)||!r.steps.length||r.steps.length>30||r.steps.some(s=>typeof s!=='string'||s.length>1200))fail('Invalid recipe or recipe time/serving count.');
    if(r.kind==='main'&&(r.servings<4||r.servings>8))fail('Main recipes must make 4–8 portions.');
    if(r.kind!=='main'&&r.servings!==1)fail('Breakfast and snack recipes must make one portion.');
    seen.add(r.id); lookup.set(r.id,r);
    for(const ing of r.ingredients)if(!ing||!idok(ing.item)||!Object.hasOwn(p.items,ing.item)||!Number.isFinite(ing.quantity)||ing.quantity<=0||ing.quantity>10000)fail('Invalid ingredient quantity in '+r.name);
    const c=Math.round(r.ingredients.reduce((sum,i)=>sum+p.items[i.item].kcalPerUnit*i.quantity,0)/r.servings);
    if(!Number.isFinite(c)||c<1||c>5000)fail('Invalid calorie estimate for '+r.name);
    r.calories=c;
    if(typeof r.emoji!=='string'||r.emoji.length>16)r.emoji='🍽️';
    if(typeof r.tag!=='string'||r.tag.length>80)r.tag=r.kind;
  }
  if(!Array.isArray(p.days)||!p.days.length||p.days.length>35)fail('Plan must have 1–35 days.');
  const stock=new Map();
  for(const [index,d] of p.days.entries()){
    if(!d||!Array.isArray(d.snacks)||d.snacks.length>15||!Array.isArray(d.cook)||d.cook.length>3||lookup.get(d.breakfast)?.kind!=='breakfast'||lookup.get(d.lunch)?.kind!=='main'||lookup.get(d.dinner)?.kind!=='main'||d.snacks.some(id=>lookup.get(id)?.kind!=='snack')||d.cook.some(id=>lookup.get(id)?.kind!=='main'))fail('Invalid meal reference on day '+(index+1));
    for(const id of d.cook)stock.set(id,(stock.get(id)||0)+lookup.get(id).servings);
    for(const id of [d.lunch,d.dinner]){
      const left=(stock.get(id)||0)-p.household;
      if(left<0)fail('Not enough cooked portions on day '+(index+1)+' for '+lookup.get(id).name);
      stock.set(id,left);
    }
  }
  if(!p.calorieGoal||p.calorieGoal.min!==1900||p.calorieGoal.max!==2100)fail('The planning range must be 1,900–2,100 calories per person.');
  if(!Array.isArray(p.preferences)||p.preferences.some(x=>typeof x!=='string'||x.length>160))p.preferences=[];
  return p;
}
function setPlan(p){portionMemo=null;plan=validatePlan(p);recipes=new Map(plan.recipes.map(r=>[r.id,r]));$('plan-title').textContent=plan.title;week=clamp(week,0,Math.ceil(plan.days.length/7)-1);selectedDay=clamp(selectedDay,0,plan.days.length-1)}
function recipe(id){return recipes.get(id)}
function dailyCal(d){return [d.breakfast,d.lunch,d.dinner,...d.snacks].reduce((a,id)=>a+recipe(id).calories,0)}
function mealEntries(d,n){
  return [{key:'d'+n+'-b',id:d.breakfast,label:'Breakfast'},{key:'d'+n+'-l',id:d.lunch,label:'Lunch'},{key:'d'+n+'-d',id:d.dinner,label:'Dinner'},...d.snacks.map((id,i)=>({key:'d'+n+'-s'+i,id,label:d.snacks.length>1?'Snack '+(i+1):'Snack'}))];
}
function portionText(n){return Number(n.toFixed(3)).toLocaleString('en-US',{maximumFractionDigits:3})}
function mealPortions(key){
  const own=cloudState?.user?.uid, rows=cloudState?.portions||[];
  let yours=4,other=4;
  for(const row of rows)if(row.mealKey===key){
    if(row.uid===own)yours=row.quarters;else other=row.quarters;
  }
  return {yours:yours/4,other:other/4,total:(yours+other)/4};
}
// Each default main-meal portion consumes stock from existing batches FIFO.
// Real demand is assigned to the same source batches, proportional to the
// original allocation; preserve any deliberately unused original batch stock.
function portionPlan(){
  if(portionMemo)return portionMemo;
  const inventory=new Map(),jobs=new Map(),meals=new Map();
  for(const [day,d] of plan.days.entries()){
    for(const [index,id] of d.cook.entries()){
      const r=recipe(id),key=cookKey(day,id,index);
      const batch={key,id,day,index,original:r.servings,left:r.servings,demand:0};
      jobs.set(key,batch);
      if(!inventory.has(id))inventory.set(id,[]);
      inventory.get(id).push(batch);
    }
    for(const m of mealEntries(d,day)){
      const portions=mealPortions(m.key);
      meals.set(m.key,{...m,day,...portions});
      if(recipe(m.id).kind!=='main')continue;
      let remaining=plan.household;
      for(const batch of inventory.get(m.id)||[]){
        const take=Math.min(batch.left,remaining);
        batch.left-=take;remaining-=take;
        batch.demand+=portions.total*take/plan.household;
        if(!remaining)break;
      }
      if(remaining)throw new Error('Invalid batch allocation.');
    }
  }
  for(const batch of jobs.values())batch.servings=batch.demand+batch.left;
  portionMemo={jobs,meals};
  return portionMemo;
}
function mealInfo(key){return portionPlan().meals.get(key)}
function recipeNutrition(r,count=1){
  const total={calories:r.calories*count,protein:0,carbs:0,fat:0,complete:true};
  if(count===0)return total;
  for(const ing of r.ingredients){
    const item=plan.items[ing.item],q=ing.quantity*count/r.servings;
    if(!MACRO_KEYS.every(k=>Number.isFinite(item[k]))){total.complete=false;continue;}
    total.protein+=item.proteinPerUnit*q;total.carbs+=item.carbsPerUnit*q;total.fat+=item.fatPerUnit*q;
  }
  return total;
}
function dayNutrition(n,person='yours'){
  const total={calories:0,protein:0,carbs:0,fat:0,complete:true};
  for(const m of mealEntries(plan.days[n],n)){
    const v=recipeNutrition(recipe(m.id),mealInfo(m.key)[person]);
    for(const k of ['calories','protein','carbs','fat'])total[k]+=v[k];
    total.complete=total.complete&&v.complete;
  }
  return total;
}
function macroPills(v){
  return '<div class="macro-grid">'+[['Protein',v.protein],['Carbs',v.carbs],['Fat',v.fat]].map(([label,n])=>'<div><span class="small">'+label+'</span><strong>'+(v.complete?format(n)+' g':'—')+'</strong></div>').join('')+'</div>'+(!v.complete?'<small class="macro-missing">Macro estimates unavailable for one or more ingredients.</small>':'');
}
function canEditPortions(){return ['ready','cached'].includes(cloudState?.portionStatus)}
function portionStatusView(){
  const status=cloudState?.portionStatus;
  if(status==='ready')return '';
  if(status==='cached')return '<p class="notice">Cached portions · quantities may be incomplete until reconnecting.</p>';
  if(status==='error')return '<div class="card portion-notice"><p class="small">'+esc(cloudState.portionError||'Shared portions unavailable.')+' Original quantities shown. Review before shopping.</p><button class="button secondary" data-action="retry-portions">Retry portions</button></div>';
  return '<p class="notice">Loading shared portions. Original quantities shown until they arrive.</p>';
}
function weekDays(){return plan.days.slice(week*7,week*7+7)}
function weekRange(){return dateLabel(dateOf(week*7),{month:'short',day:'numeric'})+' – '+dateLabel(dateOf(Math.min(week*7+6,plan.days.length-1)),{month:'short',day:'numeric'})}
function weekTabs(){return '<div class="week-tabs" style="grid-template-columns:repeat('+Math.ceil(plan.days.length/7)+',minmax(0,1fr))" aria-label="Choose week">'+Array.from({length:Math.ceil(plan.days.length/7)},(_,i)=>'<button data-action="week" data-value="'+i+'" class="'+(week===i?'active':'')+'" aria-pressed="'+(week===i)+'">Week '+(i+1)+'</button>').join('')+'</div>'}
function nav(){const tabs=[['today','Today'],['plan','Plan'],['shop','Shop'],['cook','Cook'],['recipes','Recipes'],['nutrition','Nutrition'],['fitness','Fitness'],['progress','Progress'],['profile','Profile']];$('nav').innerHTML=tabs.map(([id,label])=>'<button class="nav-btn '+(active===id?'active':'')+'" data-action="nav" data-value="'+id+'" '+(active===id?'aria-current="page"':'')+'>'+svg(id)+'<span>'+label+'</span></button>').join('')}
function heading(title,sub,action=''){return '<div class="page-heading"><div><h1>'+esc(title)+'</h1>'+(sub?'<p class="muted small">'+esc(sub)+'</p>':'')+'</div>'+action+'</div>'}
function dateNav(){let t=dayIndexToday();return '<div class="day-nav"><button class="icon-button" data-action="prev" aria-label="Previous day" '+(selectedDay===0?'disabled':'')+'>'+svg('previous')+'</button><div class="date">'+esc(dateLabel(dateOf(selectedDay),{weekday:'long',month:'short',day:'numeric'}))+'<br><span class="small muted">Week '+(Math.floor(selectedDay/7)+1)+' · Day '+(selectedDay+1)+(selectedDay===t?' · Today':'')+'</span></div><button class="icon-button" data-action="next" aria-label="Next day" '+(selectedDay===plan.days.length-1?'disabled':'')+'>'+svg('next')+'</button></div>'}
function portionPicker(m){
  return '<label class="portion-picker"><span class="small muted">Your planned portion</span><select class="field" data-portion="'+esc(m.key)+'" aria-label="'+esc(m.label)+' planned portion" '+(canEditPortions()?'':'disabled')+'>'+Array.from({length:17},(_,q)=>'<option value="'+q+'" '+(q===m.yours*4?'selected':'')+'>'+(q===0?'Not joining':portionText(q/4)+' '+(q===4?'portion':'portions'))+'</option>').join('')+'</select></label>';
}
function mealRow(m){const r=recipe(m.id),v=recipeNutrition(r,m.yours);return '<div class="meal-entry"><button class="meal-row" data-action="recipe" data-value="'+esc(m.id)+'"><div class="emoji" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><span class="label">'+esc(m.label)+'</span><strong>'+esc(r.name)+'</strong></div><div class="cals">'+format(v.calories)+'<br><span class="small muted">cal</span></div><span class="chev" aria-hidden="true">›</span></button><div class="meal-portion-row">'+portionPicker(m)+'<div class="portion-summary small"><span class="muted">Other member: '+portionText(m.other)+'</span><strong>Combined: '+portionText(m.total)+'</strong></div></div>'+macroPills(v)+'</div>'}
function todayView(){const d=plan.days[selectedDay],v=dayNutrition(selectedDay),other=dayNutrition(selectedDay,'other'),t=dayIndexToday();
  const action=t>=0&&t<plan.days.length&&t!==selectedDay?'<button class="button secondary" data-action="jump-today">Today</button>':'';
  const jobs=d.cook.map((id,i)=>portionPlan().jobs.get(cookKey(selectedDay,id,i))),batchTotal=jobs.reduce((a,j)=>a+j.servings,0);
  return heading('Daily meals','Shared meals · your planned portions',action)+dateNav()+portionStatusView()+
    (t<0?'<p class="notice">Your plan starts '+esc(dateLabel(dateOf(0),{weekday:'long',month:'long',day:'numeric'}))+'. You can browse it now or change the start date in Settings.</p>':t>=plan.days.length?'<p class="notice">This rotation has ended. Change the start date or import a new plan in Settings.</p>':'')+
    '<div class="two-col"><div class="stack"><section class="hero"><div class="hero-top"><div><div class="small">Your planned nutrition</div><div class="stat">'+format(v.calories)+' <span class="small">cal</span></div></div><span class="pill">Estimate</span></div>'+macroPills(v)+'<div class="row between small"><span>Your target '+format(state.dailyTarget)+'</span><span>'+format(v.calories+other.calories)+' cal combined</span></div></section>'+
    (jobs.length?'<div class="callout"><div class="symbol" aria-hidden="true">🍳</div><div class="grow"><h3>'+(d.cook.every((id,i)=>state.cooked[state.startDate+'|'+Math.floor(selectedDay/7)]?.[cookKey(selectedDay,id,i)])?'Cooking complete':'Cooking day')+'</h3><p class="small">'+esc(d.cook.map(id=>recipe(id).name).join(' · '))+' · '+portionText(batchTotal)+' planned portions</p></div><button class="button soft" data-action="batch-recipe" data-value="'+esc(jobs[0].key)+'">Cook ›</button></div>':'<div class="callout"><div class="symbol" aria-hidden="true">🥡</div><div class="grow"><h3>Leftovers day</h3><p class="small">Reheat your prepared meals; no batch cooking.</p></div></div>')+
    (ymd(dateOf(selectedDay))<=ymd(new Date())?'<button class="button secondary nutrition-link" data-action="nut-from-today">Log actual intake</button>':'')+
    '<p class="notice">Planned portions are shared for grocery and cooking quantities, not actual food intake. Calories retain the existing estimates; macros are generic estimates, not exact product labels.</p></div>'+
    '<section class="card meal-list">'+mealEntries(d,selectedDay).map(m=>mealRow(mealInfo(m.key))).join('')+'</section></div>';
}
function planView(){const ds=weekDays(),avg=Math.round(ds.reduce((a,d,i)=>a+dayNutrition(week*7+i).calories,0)/ds.length),sessions=ds.reduce((a,d)=>a+d.cook.length,0);
  return heading('Meal plan',plan.title+' · '+weekRange())+weekTabs()+portionStatusView()+
  '<div class="card row between"><div><div class="small muted">Your daily planned average</div><h2>'+format(avg)+' cal</h2></div><div><div class="small muted">Cooking sessions</div><h2>'+sessions+' this week</h2></div></div>'+
  '<div class="section-head"><h2>Week '+(week+1)+'</h2><span class="small muted">Tap a day for details</span></div><div class="days-grid">'+ds.map((d,i)=>{const n=week*7+i,dt=dateOf(n);return '<button class="day-card '+(n===dayIndexToday()?'active':'')+'" data-action="day" data-value="'+n+'"><div class="day-date"><span>'+esc(dateLabel(dt,{weekday:'short'}))+'</span><strong>'+dt.getDate()+'</strong></div><div><div class="day-main">'+esc(recipe(d.dinner).name)+'</div><div class="day-meta">'+(d.cook.length?'Cooking · '+d.cook.map(id=>recipe(id).minutes+' min').join(' + '):'Leftovers')+' · '+esc(recipe(d.breakfast).name)+'</div></div><div class="day-cal">'+format(dayNutrition(n).calories)+' cal</div></button>'}).join('')+'</div>';
}
function quantitiesForWeek(){
  const totals=new Map();
  function add(id,count){if(count<=0)return;let r=recipe(id);for(const ing of r.ingredients){const q=ing.quantity*count/r.servings;totals.set(ing.item,(totals.get(ing.item)||0)+q)}}
  for(const [i,d] of weekDays().entries()){
    const n=week*7+i;
    for(const [j,id] of d.cook.entries())add(id,portionPlan().jobs.get(cookKey(n,id,j)).servings);
    for(const m of mealEntries(d,n))if(recipe(m.id).kind!=='main')add(m.id,mealInfo(m.key).total);
  }
  return Array.from(totals,([id,qty])=>({id,qty,...plan.items[id]}));
}
function adjustedWeek(){
  const from=week*7,to=from+7,p=portionPlan();
  return [...p.jobs.values()].some(j=>j.day>=from&&j.day<to&&j.servings!==j.original)||
    [...p.meals.values()].some(m=>m.day>=from&&m.day<to&&recipe(m.id).kind!=='main'&&m.total!==plan.household);
}
function prettyQty(q,unit){q=Math.round(q*1000)/1000;let whole=Math.floor(q),frac=q-whole;const glyphs=[[.125,'⅛'],[.25,'¼'],[1/3,'⅓'],[.375,'⅜'],[.5,'½'],[.625,'⅝'],[2/3,'⅔'],[.75,'¾'],[.875,'⅞']];let matched=glyphs.find(([v])=>Math.abs(v-frac)<.006);let num=matched?(whole?whole+' ':'')+matched[1]:Number(q.toFixed(2)).toString();
  if(unit==='each')return num;
  let label=unit;if(q>1&&['can','cup','slice','clove','scoop','pint','head'].includes(unit))label+='s';
  return num+' '+label;
}
// Build standard public product-search links. No Safeway account, API or background requests.
const SAFEWAY_TERMS=Object.freeze({
  'Chicken breast':'boneless skinless chicken breast',
  'Ground turkey (93% lean)':'93% lean ground turkey',
  'Thin-sliced lean beef':'thin sliced lean beef',
  'Berries (fresh or frozen)':'berries',
  'Rice (dry)':'rice',
  'Pasta (dry)':'pasta',
  'Rolled oats (dry)':'rolled oats',
  'Full-fat coconut milk (13.5 oz)':'canned full fat coconut milk',
  'Black beans (15 oz, drained)':'canned black beans',
  'Kidney beans (15 oz, drained)':'canned kidney beans',
  'Corn (15 oz, drained)':'canned corn',
  'Diced tomatoes (14.5 oz)':'canned diced tomatoes',
  'Crushed tomatoes (14.5 oz)':'canned crushed tomatoes',
  'Chickpeas (15 oz, drained)':'canned chickpeas',
  'Tomato sauce (15 oz)':'canned tomato sauce',
  'Coconut yogurt, unsweetened':'unsweetened dairy free coconut yogurt',
  'Fortified unsweetened coconut milk beverage':'unsweetened fortified coconut milk beverage'
});
function safewaySearchUrl(name){
  const query=Object.hasOwn(SAFEWAY_TERMS,name)?SAFEWAY_TERMS[name]:name.trim();
  const params=new URLSearchParams({q:query});
  return 'https://www.safeway.com/shop/search-results.html?'+params.toString().replace(/\+/g,'%20');
}
function shopRow(x,checked){
  const linkContent='Safeway '+svg('external');
  const link=checked
    ? '<span class="safeway-link is-disabled" aria-hidden="true">'+linkContent+'</span>'
    : '<a class="safeway-link" href="'+esc(safewaySearchUrl(x.name))+'" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" aria-label="Search Safeway for '+esc(x.name)+' (opens in a new tab)">'+linkContent+'</a>';
  return '<div class="shop-row"><label class="shop-item '+(checked?'checked':'')+'"><input type="checkbox" data-shop="'+esc(x.id)+'" '+(checked?'checked':'')+'><span class="grow"><span class="shop-name">'+esc(x.name)+'</span><span class="shop-qty">'+esc(prettyQty(x.qty,x.unit))+'</span></span></label>'+link+'</div>';
}
function shopView(){const list=quantitiesForWeek(),key=state.startDate+'|'+week,checked=state.checks[key]||{},done=list.filter(x=>checked[x.id]).length;
  const categories=['Meat & seafood','Produce','Grains & bread','Canned & jarred','Refrigerated & alternatives','Pantry & snacks','Seasonings'];
  for(const x of list)if(!categories.includes(x.category))categories.push(x.category);
  return heading('Shopping list','Shared household · '+weekRange())+weekTabs()+portionStatusView()+
  (adjustedWeek()?'<p class="notice">Portions have changed this week’s combined quantities. Existing checkmarks are retained; review checked items and package sizes before shopping.</p>':'')+
  '<section class="card shopping-summary"><div class="grow"><div class="small muted">Groceries checked</div><strong id="shop-count">'+done+' / '+list.length+'</strong><div class="progress" style="margin:6px 0;background:var(--soft)"><span id="shop-progress" style="width:'+(list.length?100*done/list.length:0)+'%;background:var(--accent)"></span></div></div><button class="button secondary" data-action="reset-checks">Reset</button></section>'+
  '<div class="shop-tools"><button class="text-button" data-action="hide-checked">'+(state.hideChecked?'Show all items':'Hide checked items')+'</button><div class="shop-copy-tools"><button class="text-button" data-action="copy-remaining" '+(done===list.length?'disabled':'')+'>Copy remaining</button><button class="text-button" data-action="copy-list">Copy all</button></div></div>'+
  '<p class="small muted safeway-intro">Tap Safeway to find an ingredient, then check it off here once you have added it to your cart. Review package sizes and dairy-free labels before ordering.</p>'+
  categories.map(c=>{const rows=list.filter(x=>x.category===c&&(!state.hideChecked||!checked[x.id])).sort((a,b)=>a.name.localeCompare(b.name));if(!rows.length)return '';return '<div class="section-head"><h2>'+esc(c)+'</h2></div><section class="card check-list">'+rows.map(x=>shopRow(x,Boolean(checked[x.id]))).join('')+'</section>'}).join('')+
  (state.hideChecked&&done===list.length?'<p class="card empty">Everything is checked off.</p>':'')+
  '<p class="notice">Quantities are exact recipe amounts before package rounding. Buy whole packages as needed and check your existing pantry. This list uses both members’ planned portions and the cooking dates, not temporary recipe scaling. Checkmarks are retained when portions change; review checked quantities.</p>';
}
function cookView(){const jobs=weekDays().flatMap((d,i)=>d.cook.map((id,index)=>({id,day:week*7+i,key:cookKey(week*7+i,id,index),servings:portionPlan().jobs.get(cookKey(week*7+i,id,index)).servings})));return heading('Cooking guide',weekRange()+' · '+jobs.length+' planned batches')+weekTabs()+portionStatusView()+
  '<div class="card row between"><div><div class="small muted">Batch portions</div><h2>'+portionText(jobs.reduce((a,j)=>a+j.servings,0))+'</h2></div><div><div class="small muted">Estimated cooking</div><h2>'+jobs.reduce((a,j)=>a+recipe(j.id).minutes,0)+' min</h2></div></div>'+
  (adjustedWeek()?'<p class="notice">If a batch is already cooked, review the revised portion plan; its cooked checkmark remains unchanged.</p>':'')+'<div class="section-head"><h2>Weekly schedule</h2></div><div class="stack">'+jobs.map(j=>{const r=recipe(j.id);return '<section class="card cook-entry"><button class="cooking-card" data-action="batch-recipe" data-value="'+esc(j.key)+'"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><div class="small muted">'+esc(dateLabel(dateOf(j.day),{weekday:'long',month:'short',day:'numeric'}))+'</div><strong>'+esc(r.name)+'</strong><div class="small muted">'+r.minutes+' min · '+portionText(j.servings)+' planned portions · '+r.calories+' cal each</div></div><span class="chev" aria-hidden="true">›</span></button><label class="shop-item cooked-check"><input type="checkbox" data-cooked="'+esc(j.key)+'" '+(state.cooked[state.startDate+'|'+week]?.[j.key]?'checked':'')+'><span class="grow">Batch cooked</span><span class="small muted">Shared</span></label>'+(j.servings!==r.servings?'<p class="small muted batch-note">Adjusted from '+r.servings+' original portions. '+(j.servings===0?'No batch needed for planned portions.': 'Check ingredients and cooking time.')+'</p>':'')+'</section>'}).join('')+'</div>'+
  '<div class="section-head"><h2>Prep and storage</h2></div><div class="card stack"><p>Thaw protein before cooking. Use a large pot or two pans and cook rice or pasta alongside the main dish. Times are estimates and may be longer in a small kitchen.</p><p>Portion evenly into shallow containers. Refrigerate within 2 hours (1 hour above 90°F), use within 3–4 days, and reheat to 165°F. Keep fresh toppings separate.</p><p>Check labels for dairy, including bread, pesto, sausage, sauces, cereal and protein powder. Coconut yogurt and milk beverages vary widely in calories.</p><p class="small">Use a thermometer: chicken and turkey 165°F; ground beef and pork sausage 160°F; beef steak 145°F with a 3-minute rest; salmon 145°F; shrimp opaque throughout. Poultry sausage: 165°F. <a href="https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" target="_blank" rel="noopener">FoodSafety.gov</a> · <a href="https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely" target="_blank" rel="noopener">USDA leftovers guidance</a></p></div>';
}
function recipeTiles(){const filtered=plan.recipes.filter(r=>(recipeFilter==='all'||r.kind===recipeFilter)&&[r.name,r.tag,...r.ingredients.map(i=>plan.items[i.item].name)].join(' ').toLowerCase().includes(search.toLowerCase()));return filtered.length?'<div class="grid-2">'+filtered.map(r=>'<button class="card recipe-tile" data-action="recipe" data-value="'+esc(r.id)+'"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><span class="small muted">'+esc(r.tag)+'</span><strong>'+esc(r.name)+'</strong><div class="small muted">'+r.minutes+' min · '+r.calories+' cal</div><div class="small muted">'+(recipeNutrition(r).complete?format(recipeNutrition(r).protein)+' g protein':'Macros unavailable')+'</div></button>').join('')+'</div>':'<div class="card empty">No recipes match your search.</div>'}
function recipesView(){return heading('Recipes',plan.recipes.filter(r=>r.kind==='main').length+' batch meals, plus breakfast and snacks')+'<input class="search" id="recipe-search" type="search" placeholder="Search recipes or ingredients" aria-label="Search recipes" value="'+esc(search)+'"><div class="filter-row" aria-label="Recipe categories">'+[['main','Batch meals'],['breakfast','Breakfast'],['snack','Snacks'],['all','All']].map(([v,l])=>'<button data-action="filter" data-value="'+v+'" class="'+(recipeFilter===v?'active':'')+'" aria-pressed="'+(recipeFilter===v)+'">'+l+'</button>').join('')+'</div><div id="recipe-results">'+recipeTiles()+'</div>'}
function cookKey(day,id,index){return 'd'+day+'-'+index+'-'+id}
// Private actual-intake logging. The calendar is independent of meal rotations.
const NUTRIENT_FIELDS=[['calories','Calories','cal'],['protein','Protein','g'],['carbs','Carbs','g'],['fat','Fat','g']];
const NUT_CATEGORIES=[['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],['snack','Snacks'],['other','Other']];
let nutritionDate='',nutritionTab='day',nutritionDraft=null,nutritionEditing=null,nutritionNotice='',nutritionPortions={},nutritionGoalDraft=null,nutritionGoalBase=null;
function resetNutritionUI(){
  nutritionDate='';nutritionTab='day';nutritionDraft=nutritionEditing=null;nutritionNotice='';nutritionPortions={};nutritionGoalDraft=nutritionGoalBase=null;
}
function shiftNutritionDate(date,days){const d=parseDate(date);d.setDate(d.getDate()+days);return ymd(d)}
function nutritionWindow(date){
  const d=parseDate(date),first=ymd(new Date(d.getFullYear(),d.getMonth(),1)),last=ymd(new Date(d.getFullYear(),d.getMonth()+1,0));
  const weekStart=shiftNutritionDate(date,-((d.getDay()+6)%7)),weekEnd=shiftNutritionDate(weekStart,6);
  return {from:first<weekStart?first:weekStart,to:last>weekEnd?last:weekEnd,first,last,weekStart,weekEnd};
}
function watchNutritionDate(force=false){
  if(!nutritionDate)nutritionDate=ymd(new Date());
  const w=nutritionWindow(nutritionDate);
  cloud?.watchNutrition(w.from,w.to,force);
}
function changeNutritionDate(date){
  if(!validDate(date)||date<'1900-01-01'||date>ymd(new Date())||cloudState?.nutritionSaving)return;
  if(date!==nutritionDate&&nutritionEditing&&!confirm('Discard the unfinished food entry?')){render();return;}
  if(date!==nutritionDate){nutritionDraft=nutritionEditing=null;nutritionPortions={};nutritionNotice='';}
  nutritionDate=date;watchNutritionDate();render();
}
function nutritionCanEdit(){return cloudState?.online!==false&&cloudState?.nutritionStatus==='ready'&&!cloudState?.nutritionSaving}
function nutritionLoaded(){return ['ready','cached'].includes(cloudState?.nutritionStatus)}
function nutritionRows(date=nutritionDate){return (cloudState?.nutritionEntries||[]).filter(e=>e.date===date)}
function nutritionEntry(id){return (cloudState?.nutritionEntries||[]).find(e=>e.id===id)}
function nutritionDay(date=nutritionDate){return cloudState?.nutritionDays?.[date]||{date,complete:false,revision:0}}
function nutritionTotals(rows){
  const override=rows.find(e=>e.source==='total'),effective=override?[override]:rows.filter(e=>e.source!=='total');
  const result={count:effective.length,override:!!override,values:{}};
  for(const [key] of NUTRIENT_FIELDS){
    const known=effective.filter(e=>typeof e[key]==='number'&&Number.isFinite(e[key]));
    result.values[key]={value:known.length?known.reduce((sum,e)=>sum+e[key],0):null,complete:effective.length>0&&known.length===effective.length,known:known.length};
  }
  return result;
}
function nutritionNumber(n){return n===null||n===undefined?'—':Number(n.toFixed(1)).toLocaleString('en-US',{maximumFractionDigits:1})}
function nutritionStat(v,unit){return v?.value===null||v?.value===undefined?'—':nutritionNumber(v.value)+' '+unit+(v.complete?'':'*')}
function nutrientInput(key,label,unit,value,prefix){
  return '<label><span class="setting-label">'+esc(label)+' ('+esc(unit)+')</span><input class="field" id="'+prefix+key+'" name="'+key+'" type="number" min="'+(prefix==='nut-goal-'?'0.1':'0')+'" max="'+(key==='calories'?100000:10000)+'" step="0.1" inputmode="decimal" placeholder="Unknown / blank" value="'+esc(value??'')+'"></label>';
}
function nutritionValue(id){
  const raw=$(id).value.trim();
  if(raw==='')return null;
  const value=Number(raw);
  if(!Number.isFinite(value)||value<0||value>(id.endsWith('calories')?100000:10000))throw new Error('Check your nutrition values.');
  return value;
}
function nutritionMetrics(totals,reference=null){
  return '<div class="nutrition-metrics">'+NUTRIENT_FIELDS.map(([k,label,unit])=>'<div class="nutrition-metric"><span class="small muted">'+label+'</span><strong>'+nutritionStat(totals.values[k],unit)+'</strong>'+(reference&&reference[k]!==null&&reference[k]!==undefined?'<span class="small muted">Reference '+nutritionNumber(reference[k])+' '+unit+'</span>':'')+'</div>').join('')+'</div>'+
    (Object.values(totals.values).some(v=>v.value!==null&&!v.complete)?'<p class="small muted">* Subtotal of known values. Other entries have missing nutrition data.</p>':'');
}
function plannedMealsForDate(date){
  if(!plan||!validDate(date))return [];
  const a=parseDate(state.startDate),b=parseDate(date);
  const day=Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000);
  if(day<0||day>=plan.days.length)return [];
  return mealEntries(plan.days[day],day).map(m=>mealInfo(m.key));
}
function mealSlot(m){return m.key.slice(m.key.indexOf('-')+1)}
function plannedEntryId(date,m){return date+'_p_'+mealSlot(m)}
function actualQuarters(m){
  const saved=nutritionPortions[m.key];
  return Number.isInteger(saved)&&saved>=1&&saved<=16?saved:(m.yours>0?Math.round(m.yours*4):4);
}
function plannedEntry(date,m,q){
  const r=recipe(m.id),v=recipeNutrition(r,q/4),slot=mealSlot(m),round=n=>Math.round(n*10)/10;
  return {date,source:'plan',slot,name:r.name,category:slot==='b'?'breakfast':slot==='l'?'lunch':slot==='d'?'dinner':'snack',
    quantity:String(q/4)+' '+(q===4?'portion':'portions'),calories:round(v.calories),
    protein:v.complete?round(v.protein):null,carbs:v.complete?round(v.carbs):null,fat:v.complete?round(v.fat):null,notes:''};
}
function openNutritionEditor(mode,entry=null){
  if(!nutritionCanEdit())throw new Error('Reconnect and load your log before editing.');
  if(entry&&entry.date!==nutritionDate)throw new Error('Open this food’s date first.');
  if(nutritionEditing&&!confirm('Discard the unfinished food entry?'))return;
  const id=entry?.id||(mode==='total'?nutritionDate+'_total':nutritionDate+'_m_'+crypto.randomUUID());
  nutritionEditing={id,base:entry?{...entry}:null,source:entry?.source||(mode==='total'?'total':'manual'),slot:entry?.slot||'',date:nutritionDate};
  nutritionDraft={name:entry?.name||(mode==='total'?'Daily total':''),category:entry?.category||(mode==='total'?'total':'other'),quantity:entry?.quantity||'',
    calories:entry?.calories??'',protein:entry?.protein??'',carbs:entry?.carbs??'',fat:entry?.fat??'',notes:entry?.notes||''};
  nutritionNotice='';nutritionTab='day';render();
  $('nutrition-editor')?.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function captureNutritionDraft(){
  if(!nutritionEditing||!$('nutrition-entry-form'))return;
  const t=nutritionEditing.source==='total';
  nutritionDraft={name:t?'Daily total':$('nut-name').value,category:t?'total':$('nut-category').value,quantity:t?'':$('nut-quantity').value,
    ...Object.fromEntries(NUTRIENT_FIELDS.map(([key])=>[key,$('nut-'+key).value])),notes:$('nut-notes').value};
}
function captureNutritionGoals(){
  if(!nutritionGoalDraft||!$('nutrition-goals-form'))return;
  nutritionGoalDraft=Object.fromEntries(NUTRIENT_FIELDS.map(([key])=>[key,$('nut-goal-'+key).value]));
}
function nutritionEditorView(){
  if(!nutritionEditing||!nutritionDraft)return '';
  const v=nutritionDraft,t=nutritionEditing.source==='total',disabled=!nutritionCanEdit()?'disabled':'';
  return '<section class="card nutrition-editor" id="nutrition-editor"><h2>'+esc(nutritionEditing.base?'Edit '+(t?'daily total':'food entry'):t?'Enter daily total':'Add food manually')+'</h2>'+
    (t?'<p class="small muted">Enter totals for the whole day. While this total exists, itemized foods are not added again. Remove it to use itemized entries instead.</p>':'<p class="small muted">Enter nutrition for the amount actually eaten, using a label or an estimate. Leave unknown values blank, not zero.</p>')+
    '<form id="nutrition-entry-form"><fieldset '+disabled+'>'+
    (t?'':'<label><span class="setting-label">Food / meal</span><input class="field" id="nut-name" maxlength="150" required value="'+esc(v.name)+'"></label><label><span class="setting-label">Meal category</span><select class="field" id="nut-category">'+NUT_CATEGORIES.map(([key,label])=>'<option value="'+key+'" '+(key===v.category?'selected':'')+'>'+label+'</option>').join('')+'</select></label><label><span class="setting-label">Amount eaten (optional)</span><input class="field" id="nut-quantity" maxlength="80" placeholder="e.g. 1 bowl" value="'+esc(v.quantity)+'"></label>')+
    '<div class="nutrition-form-grid">'+NUTRIENT_FIELDS.map(([key,label,unit])=>nutrientInput(key,label,unit,v[key],'nut-')).join('')+'</div>'+
    '<label><span class="setting-label">Notes (optional)</span><textarea id="nut-notes" class="field" maxlength="500" rows="3">'+esc(v.notes)+'</textarea></label>'+
    '<div class="row nutrition-actions"><button class="button" type="submit">'+(cloudState?.nutritionSaving?'Saving…':'Save entry')+'</button><button class="button secondary" type="button" data-action="nut-cancel-edit">Cancel</button></div></fieldset></form></section>';
}
function nutritionGoalsView(){
  const status=cloudState?.nutritionGoalsStatus,goals=cloudState?.nutritionGoals;
  if(status==='error')return '<section class="card nutrition-editor"><h2>Optional nutrition references</h2><p class="small muted">'+esc(cloudState.nutritionGoalsError||'Unavailable')+'</p><button class="button secondary" data-action="nut-retry">Retry</button></section>';
  if(!goals)return '';
  const enabled=cloudState?.online!==false&&status==='ready'&&!cloudState?.goalsSaving;
  if(nutritionGoalDraft)return '<section class="card nutrition-editor"><h2>Optional personal references</h2><p class="small muted">Use your own previously established or professionally recommended values, if useful. These are optional display references, not limits or requirements.</p><form id="nutrition-goals-form"><fieldset '+(enabled?'':'disabled')+'><div class="nutrition-form-grid">'+NUTRIENT_FIELDS.map(([key,label,unit])=>nutrientInput(key,label,unit,nutritionGoalDraft[key],'nut-goal-')).join('')+'</div><div class="row nutrition-actions"><button class="button" type="submit">'+(cloudState?.goalsSaving?'Saving…':'Save references')+'</button><button type="button" class="button secondary" data-action="nut-cancel-goals">Cancel</button></div></fieldset></form></section>';
  return '<section class="card nutrition-editor"><div class="row between"><h2>Optional references</h2><button class="button secondary" data-action="nut-edit-goals" '+(enabled?'':'disabled')+'>Edit</button></div><p class="small muted">'+(Object.values(goals).some(v=>v!==null)?'Your saved references are shown beneath the daily totals.':'No personal nutrition references set. Tracking works without them.')+'</p></section>';
}
function loggedFoodCard(e,excluded=false,locked=false){
  const v=nutritionTotals([e]);
  return '<div class="nutrition-food'+(excluded?' nutrition-excluded':'')+'"><div class="row between"><div class="grow"><strong>'+esc(e.name)+'</strong><div class="small muted">'+esc([e.quantity,e.source==='plan'?'Plan snapshot':e.source==='total'?'Daily-total entry':'Manual entry'].filter(Boolean).join(' · '))+'</div></div><span class="pill">'+nutritionStat(v.values.calories,'cal')+'</span></div>'+
    '<div class="nutrition-mini">'+NUTRIENT_FIELDS.slice(1).map(([key,label,unit])=>'<span>'+label+' '+nutritionStat(v.values[key],unit)+'</span>').join('')+'</div>'+
    (e.notes?'<p class="small nutrition-notes">'+esc(e.notes)+'</p>':'')+
    (excluded?'<p class="small muted">Not included while a daily total is in use.</p>':'')+
    '<div class="row nutrition-entry-actions"><button class="text-button" data-action="nut-edit" data-value="'+esc(e.id)+'" '+(locked||excluded?'disabled':'')+'>Edit</button><button class="text-button" data-action="nut-delete" data-value="'+esc(e.id)+'" '+(locked?'disabled':'')+'>Delete</button></div></div>';
}
function nutritionPlannedView(locked,override){
  const meals=plannedMealsForDate(nutritionDate);
  if(!meals.length)return '<section class="card nutrition-editor"><h2>From meal plan</h2><p class="small muted">No shared meals are planned for this date. You can log food manually.</p></section>';
  return '<section class="card nutrition-editor"><h2>From meal plan</h2><p class="small muted">Choose the amount you actually ate. This does not change planned portions or shopping.</p>'+
    (override?'<p class="small muted">Remove the daily total to add individual planned foods.</p>':'')+
    meals.map(m=>{
      const r=recipe(m.id),existing=nutritionEntry(plannedEntryId(nutritionDate,m)),q=actualQuarters(m),v=recipeNutrition(r,q/4);
      return '<div class="nutrition-planned"><div class="row between"><div class="grow"><span class="small muted">'+esc(m.label)+'</span><strong>'+esc(r.name)+'</strong><span class="small muted">Planned for you: '+portionText(m.yours)+' portions</span></div>'+
      (existing?'<span class="pill">Logged</span>':'<span class="pill">'+format(v.calories)+' cal est.</span>')+'</div>'+
      (existing?'<p class="small muted">Saved as '+esc(existing.name)+' · '+esc(existing.quantity||'amount not entered')+'. Edit in your log above.</p>':
      '<div class="nutrition-log-controls"><label><span class="small muted">Actual portions</span><select class="field" aria-label="'+esc(m.label)+' actual portions" data-nut-portion="'+esc(m.key)+'" '+(locked||override?'disabled':'')+'>'+Array.from({length:16},(_,i)=>i+1).map(n=>'<option value="'+n+'" '+(n===q?'selected':'')+'>'+portionText(n/4)+'</option>').join('')+'</select></label><button class="button" data-action="nut-log-plan" data-value="'+esc(m.key)+'" '+(locked||override?'disabled':'')+'>Log meal</button></div>')+'</div>';
    }).join('')+'</section>';
}
function nutritionDailyView(){
  const rows=nutritionRows(),total=nutritionTotals(rows),day=nutritionDay(),locked=!nutritionCanEdit(),override=rows.find(e=>e.source==='total');
  const done=day.complete&&total.count>0,status=done?'Complete':total.count?'Partial log':'No entries';
  const goalValues=cloudState?.nutritionGoals;
  return '<div class="stack"><section class="card nutrition-editor"><div class="row between"><h2>Logged nutrition</h2><span class="pill">'+status+'</span></div>'+nutritionMetrics(total,goalValues)+
    '<p class="small muted">'+(done?'You marked this day complete. Editing or deleting a food reopens the day.':'Mark complete when you have finished logging this day. Incomplete days do not enter the weekly or monthly averages.')+'</p>'+
    '<div class="nutrition-actions"><button class="button secondary" data-action="nut-complete" data-value="'+(done?'false':'true')+'" '+(locked||!total.count?'disabled':'')+'>'+(done?'Reopen day':'Mark day complete')+'</button></div></section>'+
    '<section class="card nutrition-editor"><div class="row between"><h2>Food diary</h2><span class="small muted">'+rows.length+' saved</span></div>'+
    '<div class="row nutrition-actions"><button class="button" data-action="nut-add" '+(locked||override?'disabled':'')+'>Add food</button><button class="button secondary" data-action="nut-total" '+(locked?'disabled':'')+'>'+(override?'Edit daily total':'Enter daily total')+'</button></div>'+
    (override?'<p class="small muted">Daily-total mode: other entries are retained but excluded from totals. Delete the daily total to return to itemized tracking.</p>'+loggedFoodCard(override,false,locked):'')+
    (rows.length?NUT_CATEGORIES.map(([key,label])=>{
      const items=rows.filter(e=>e.source!=='total'&&e.category===key);
      return items.length?'<div class="row between nutrition-category"><h3>'+label+'</h3><span class="small muted">'+(override?'Excluded':nutritionStat(nutritionTotals(items).values.calories,'cal'))+'</span></div>'+items.map(e=>loggedFoodCard(e,!!override,locked)).join(''):'';
    }).join(''):'<p class="small muted">Nothing logged yet. Log a planned meal or add food below.</p>')+'</section>'+
    nutritionEditorView()+nutritionPlannedView(locked,!!override)+nutritionGoalsView()+'</div>';
}
function nutritionPeriodStats(start,end){
  const dates=[];
  for(let date=start;date<=end&&date<=ymd(new Date());date=shiftNutritionDate(date,1)){
    const totals=nutritionTotals(nutritionRows(date)),complete=nutritionDay(date).complete&&totals.count>0;
    dates.push({date,totals,complete});
  }
  const complete=dates.filter(x=>x.complete),logged=dates.filter(x=>x.totals.count>0),values={};
  for(const [key] of NUTRIENT_FIELDS){
    const usable=complete.filter(x=>x.totals.values[key].complete);
    values[key]={count:usable.length,value:usable.length?usable.reduce((sum,x)=>sum+x.totals.values[key].value,0)/usable.length:null};
  }
  return {dates,complete:complete.length,logged:logged.length,values};
}
function nutritionPeriodView(){
  const w=nutritionWindow(nutritionDate),weekly=nutritionTab==='week',start=weekly?w.weekStart:w.first,end=weekly?w.weekEnd:w.last;
  const s=nutritionPeriodStats(start,end);
  return '<div class="stack"><section class="card nutrition-editor"><h2>'+(weekly?'Weekly':'Monthly')+' review</h2><p class="small muted">'+esc(dateLabel(parseDate(start),{month:'short',day:'numeric'}))+' – '+esc(dateLabel(parseDate(end),{month:'short',day:'numeric',year:'numeric'}))+'</p>'+
    '<div class="row between"><div><strong>'+s.complete+'</strong><p class="small muted">Complete days</p></div><div><strong>'+s.logged+'</strong><p class="small muted">Days with entries</p></div></div>'+
    '<h3>Daily averages (complete logs)</h3><div class="nutrition-metrics">'+NUTRIENT_FIELDS.map(([key,label,unit])=>'<div class="nutrition-metric"><span class="small muted">'+label+'</span><strong>'+(s.values[key].value===null?'—':nutritionNumber(s.values[key].value)+' '+unit)+'</strong><span class="small muted">'+s.values[key].count+' day(s) with values</span></div>').join('')+'</div><p class="small muted">Partial days and missing nutrients are not treated as zero or included in these averages.</p></section>'+
    '<section class="card nutrition-editor"><h2>Day-by-day log</h2><div class="nutrition-history">'+s.dates.map(x=>'<button class="nutrition-history-row" data-action="nut-open-day" data-value="'+x.date+'"><span><strong>'+esc(dateLabel(parseDate(x.date),{weekday:'short',month:'short',day:'numeric'}))+'</strong><span class="small muted">'+(x.complete?'Complete':x.totals.count?'Partial':'No log')+'</span></span><span>'+nutritionStat(x.totals.values.calories,'cal')+'<span class="chev" aria-hidden="true">›</span></span></button>').join('')+'</div></section></div>';
}
function nutritionView(){
  if(!nutritionDate)nutritionDate=ymd(new Date());
  const busy=!!cloudState?.nutritionSaving, isOnline=cloudState?.online!==false,loaded=nutritionLoaded(),status=cloudState?.nutritionStatus;
  return heading('My nutrition','Private food diary · '+(cloudState?.personal?.displayName||cloudState?.user?.displayName||'Your account'))+
    '<div class="nutrition-date-nav"><button class="icon-button" data-action="nut-prev" aria-label="Previous nutrition day" '+(nutritionDate<='1900-01-01'||busy?'disabled':'')+'>'+svg('previous')+'</button><label><span class="small muted">Log date</span><input id="nutrition-date" type="date" class="field" min="1900-01-01" max="'+ymd(new Date())+'" value="'+nutritionDate+'" '+(busy?'disabled':'')+'></label><button class="icon-button" data-action="nut-next" aria-label="Next nutrition day" '+(nutritionDate>=ymd(new Date())||busy?'disabled':'')+'>'+svg('next')+'</button><button class="button secondary" data-action="nut-today" '+(busy?'disabled':'')+'>Today</button></div>'+
    '<div class="week-tabs nutrition-tabs">'+[['day','Day'],['week','Week'],['month','Month']].map(([key,label])=>'<button data-action="nut-tab" data-value="'+key+'" class="'+(nutritionTab===key?'active':'')+'" aria-pressed="'+(nutritionTab===key)+'">'+label+'</button>').join('')+'</div>'+
    (nutritionNotice?'<p class="notice" role="status">'+esc(nutritionNotice)+'</p>':'')+
    (status==='error'?'<section class="card nutrition-editor"><h2>Nutrition log unavailable</h2><p>'+esc(cloudState.nutritionError||'Could not load your private log.')+'</p><p class="small muted">Shared meals and profile settings still work.</p><button class="button secondary" data-action="nut-retry" '+(!isOnline?'disabled':'')+'>Retry</button></section>':
    !loaded?'<section class="card nutrition-editor"><h2>'+(!isOnline?'Connect to load your nutrition log':'Loading private nutrition log…')+'</h2><p class="small muted">Your diary requires server confirmation before showing this date range.</p><button class="button secondary" data-action="nut-retry" '+(!isOnline?'disabled':'')+'>Retry</button></section>':
    ((!isOnline||status==='cached')?'<p class="notice">Last confirmed nutrition data · reconnect to edit.</p>':'')+(busy?'<p class="notice" role="status">Saving nutrition change…</p>':'')+(nutritionTab==='day'?nutritionDailyView():nutritionPeriodView()));
}
async function nutritionMutation(promise,date=nutritionDate,after=null){
  const uid=cloudState?.user?.uid;
  try{
    await promise;
    if(cloudState?.user?.uid!==uid)return;
    if(after)after();
    if(active==='nutrition'&&date===nutritionDate){nutritionNotice='Saved.';render();}
    notify('Nutrition saved.');
  }catch(error){
    if(cloudState?.user?.uid!==uid)return;
    nutritionNotice=error?.message||'Nutrition change was not saved.';
    if(active==='nutrition')render();
    notify('Nutrition change not saved.');
  }
}

// Phase 4: private fitness journal. Store canonical kg, cm, km and L;
// forms use the signed-in person's unit preference, frozen while editing.
const FIT_STATUS=[['','Not recorded'],['gym','Gym session'],['cardio','Cardio'],['recovery','Active recovery'],['rest','Rest'],['other','Other']];
const FIT_TEMPLATE={
  'Upper A':['Machine chest press','Seated cable row','Chest-supported row','Dumbbell biceps curl','Rope triceps pushdown'],
  'Upper B':['Neutral-grip lat pulldown','Machine chest press','Machine low row','Hammer curl','Cable triceps extension'],
  'Lower A':['Leg press','Seated hamstring curl','Leg extension','Bodyweight reverse lunge','Seated calf raise','Reverse crunch'],
  'Lower B':['Bodyweight squat','Machine hip thrust','Hamstring curl','Low step-up','Hip abduction machine','Abdominal heel taps']
};
const FIT_FIELDS={
 activity:[
  ['planned','Planned session','text',80],['status','Actual activity','select',FIT_STATUS],
  ['gymMinutes','Gym time','number',1440,'min'],['cardioMinutes','Cardio time','number',1440,'min'],
  ['cardioType','Cardio type','text',80],['cardioDetails','Speed / incline / resistance','text',120],
  ['distanceKm','Distance','number',1000,'km'],['steps','Steps','int',200000,''],
  ['sleepHours','Sleep','number',24,'h'],['waterL','Water','number',30,'L'],['weightKg','Weight (optional)','positive',1000,'kg'],
  ['symptoms','Symptoms / modifications','area',300],['recovery','Energy / recovery','area',300],['notes','Notes','area',500]],
 strength:[
  ['workout','Workout','text',80],['exercise','Exercise','text',120],
  ['load1Kg','Set 1 load','number',2000,'kg'],['reps1','Set 1 reps','int',1000,''],
  ['load2Kg','Set 2 load','number',2000,'kg'],['reps2','Set 2 reps','int',1000,''],
  ['load3Kg','Set 3 load','number',2000,'kg'],['reps3','Set 3 reps','int',1000,''],
  ['notes','Notes / modifications','area',500]],
 measurement:[
  ['waistCm','Waist','positive',500,'cm'],['chestCm','Chest','positive',500,'cm'],
  ['leftArmCm','Left arm','positive',500,'cm'],['rightArmCm','Right arm','positive',500,'cm'],
  ['leftThighCm','Left thigh','positive',500,'cm'],['rightThighCm','Right thigh','positive',500,'cm'],
  ['photo','Photo saved separately?','select',[['','Not recorded'],['yes','Yes'],['no','No']]],['notes','Notes','area',500]],
 review:[['plannedGym','Planned gym sessions for this week','int',7,''],['wins','Strength / stamina wins','area',500],
  ['recovery','Recovery / symptoms','area',500],['adjustments','Next-week adjustments','area',500]]
};
const FIT_LABELS={activity:'Activity & recovery',strength:'Strength exercise',measurement:'Measurements',review:'Weekly check-in'};
let fitnessDate='',fitnessTab='day',fitnessEditor=null,fitnessDraft=null,fitnessNotice='',fitnessUiGeneration=0;
function resetFitnessUI(){fitnessDate='';fitnessTab='day';fitnessEditor=fitnessDraft=null;fitnessNotice='';fitnessUiGeneration++;}
function fitnessUnits(){return cloudState?.personal?.units==='metric'?'metric':'imperial'}
function fitnessUnit(unit,units=fitnessUnits()){
  if(units==='imperial')return ({kg:'lb',cm:'in',km:'mi'})[unit]||unit;
  return unit;
}
function fitnessFactor(unit,units=fitnessUnits()){return units==='imperial'?({kg:.45359237,cm:2.54,km:1.609344})[unit]||1:1}
function fitnessDisplay(value,unit,units=fitnessUnits()){
  return value===null||value===undefined?'':String(Number((value/fitnessFactor(unit,units)).toFixed(3)));
}
function fitnessValue(value,unit,units=fitnessUnits()){
  return value===null||value===undefined?'—':nutritionNumber(value/fitnessFactor(unit,units))+(unit?' '+fitnessUnit(unit,units):'');
}
function fitnessRows(start=fitnessDate,end=start){return (cloudState?.fitnessRows||[]).filter(e=>e.date>=start&&e.date<=end)}
function fitnessRecord(id){return (cloudState?.fitnessRows||[]).find(e=>e.id===id)||null}
function fitnessID(kind,date){return date+'_'+(kind==='strength'?'s_'+crypto.randomUUID():({activity:'a',measurement:'m',review:'r'}[kind]))}
function fitnessCanEdit(){return cloudState?.online!==false&&cloudState?.fitnessStatus==='ready'&&!cloudState?.fitnessSaving}
function watchFitnessDate(force=false){
  if(!fitnessDate)fitnessDate=ymd(new Date());
  const w=nutritionWindow(fitnessDate);
  cloud?.watchFitness(w.from,w.to,force);
}
function changeFitnessDate(date,tab=fitnessTab){
  if(!validDate(date)||date<'1900-01-01'||date>ymd(new Date())||cloudState?.fitnessSaving)return;
  if((date!==fitnessDate||tab!==fitnessTab)&&fitnessEditor&&!confirm('Discard the unfinished fitness record?')){render();return;}
  if(date!==fitnessDate||tab!==fitnessTab){fitnessEditor=fitnessDraft=null;fitnessNotice='';}
  fitnessDate=date;fitnessTab=tab;watchFitnessDate();render();
}
function openFitnessEditor(kind,record=null){
  if(!fitnessCanEdit()||!Object.hasOwn(FIT_FIELDS,kind))return;
  if(fitnessEditor&&!confirm('Discard the unfinished fitness record?'))return;
  const date=kind==='review'?nutritionWindow(fitnessDate).weekStart:fitnessDate;
  if(record&&(record.kind!==kind||record.date!==date))return;
  const id=record?.id||fitnessID(kind,date);
  const units=fitnessUnits(),base=record?{...record}:fitnessRecord(id);
  fitnessEditor={id,kind,date,base,units};
  fitnessDraft=Object.fromEntries(FIT_FIELDS[kind].map(([key,,type,,unit])=>[key,['number','positive','int'].includes(type)?fitnessDisplay(base?.[key],unit,units):base?.[key]??'']));
  if(kind==='strength'&&!base){fitnessDraft.workout=fitnessRows().find(e=>e.kind==='activity')?.planned||'';}
  fitnessNotice='';render();$('fitness-editor')?.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
function captureFitnessDraft(){
  if(!fitnessEditor||!$('fitness-form'))return;
  for(const [key] of FIT_FIELDS[fitnessEditor.kind])if($('fit-'+key))fitnessDraft[key]=$('fit-'+key).value;
}
function fitnessFormData(){
  const {kind,date,base,units}=fitnessEditor, data={kind,date};
  for(const [key,label,type,max,unit] of FIT_FIELDS[kind]){
    const raw=fitnessDraft[key].trim();
    if(['number','positive','int'].includes(type)){
      if(raw===''){data[key]=null;continue;}
      const v=Number(raw),factor=fitnessFactor(unit,units);
      const n=base?.[key]!=null&&raw===fitnessDisplay(base[key],unit,units)?base[key]:Number((v*factor).toFixed(6));
      if(!Number.isFinite(n)||n<0||n>max||(type==='positive'&&n===0)||(type==='int'&&!Number.isInteger(n)))throw new Error('Check '+label+'.');
      data[key]=n;
    }else data[key]=raw;
  }
  return data;
}
function fitnessField(field){
  const [key,label,type,max,unit]=field, v=fitnessDraft[key]??'', units=fitnessEditor.units;
  const numeric=['number','positive','int'].includes(type), required=key==='exercise'?' required':'';
  let input;
  if(type==='select')input='<select class="field" id="fit-'+key+'">'+max.map(([k,l])=>'<option value="'+esc(k)+'" '+(k===v?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';
  else if(type==='area')input='<textarea class="field" rows="3" maxlength="'+max+'" id="fit-'+key+'">'+esc(v)+'</textarea>';
  else if(numeric)input='<input class="field" id="fit-'+key+'" type="number" min="0" step="'+(type==='int'?'1':'any')+'" inputmode="'+(type==='int'?'numeric':'decimal')+'" placeholder="Blank" value="'+esc(v)+'">';
  else input='<input class="field" id="fit-'+key+'" maxlength="'+max+'" value="'+esc(v)+'"'+required+(cloudState?.personal?.templateId==='starter-v1'&&['planned','workout','exercise'].includes(key)?' list="fit-'+(key==='exercise'?'exercises':'workouts')+'"':'')+'>';
  return '<label class="'+(type==='area'?'fitness-wide':'')+'"><span class="setting-label">'+esc(label+(numeric&&unit?' ('+fitnessUnit(unit,units)+')':''))+'</span>'+input+'</label>';
}
function fitnessTemplateView(kind){
  if(cloudState?.personal?.templateId!=='starter-v1'||!['activity','strength'].includes(kind))return '';
  return '<div class="fitness-template"><p class="small muted">Optional starter template — choose or type your own session or exercise. Use only movements appropriate for you; upper-body movements require appropriate clearance if you have an injury. Record what you actually did.</p>'+
    '<label><span class="setting-label">Choose starter session (optional)</span><select class="field" id="fit-template-session"><option value="">Choose or type your own below</option>'+Object.keys(FIT_TEMPLATE).concat(['Cardio','Active recovery','Rest']).map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></label>'+
    '<datalist id="fit-workouts">'+Object.keys(FIT_TEMPLATE).concat(['Cardio','Active recovery','Rest']).map(v=>'<option value="'+esc(v)+'"></option>').join('')+'</datalist>'+
    (kind==='strength'?'<label><span class="setting-label">Choose template exercise (optional)</span><select class="field" id="fit-template-exercise"><option value="">Choose or type your own below</option>'+Object.entries(FIT_TEMPLATE).map(([group,items])=>'<optgroup label="'+esc(group)+'">'+items.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</optgroup>').join('')+'</select></label><datalist id="fit-exercises">'+[...new Set(Object.values(FIT_TEMPLATE).flat())].map(v=>'<option value="'+esc(v)+'"></option>').join('')+'</datalist><details><summary>Starter exercise list</summary>'+Object.entries(FIT_TEMPLATE).map(([k,a])=>'<p class="small"><strong>'+esc(k)+':</strong> '+a.map(esc).join(', ')+'</p>').join('')+'</details>':'')+'</div>';
}
function fitnessEditorView(){
  if(!fitnessEditor||!fitnessDraft)return '';
  const {kind,base,units}=fitnessEditor, locked=!fitnessCanEdit()?'disabled':'';
  const help=kind==='strength'?'Record up to three actual sets per entry. For additional sets, add another exercise entry. Leave unused sets blank; zero load can indicate bodyweight.':
    kind==='measurement'?'All measurements are optional. Only record whether a photo was saved elsewhere; photos are not uploaded.':
    kind==='review'?'Review your week and write optional notes for the next one.':'Enter actual activity and recovery. All fields are optional. Leave unrecorded numbers blank.';
  return '<section class="card nutrition-editor" id="fitness-editor"><h2>'+esc((base?'Edit ':'Log ')+FIT_LABELS[kind])+'</h2><p class="small muted">'+esc(help)+'</p>'+
    '<form id="fitness-form"><fieldset '+locked+'>'+fitnessTemplateView(kind)+'<div class="nutrition-form-grid fitness-fields">'+FIT_FIELDS[kind].map(fitnessField).join('')+'</div>'+
    (units!==fitnessUnits()?'<p class="small muted">This open form uses the units selected when you opened it.</p>':'')+
    '<div class="nutrition-actions"><button class="button" type="submit">'+(cloudState?.fitnessSaving?'Saving…':'Save record')+'</button><button class="button secondary" type="button" data-action="fit-cancel" '+(cloudState?.fitnessSaving?'disabled':'')+'>Cancel</button></div></fieldset></form></section>';
}
function fitnessActions(e){
  return '<div class="row nutrition-entry-actions"><button class="text-button" data-action="fit-edit" data-value="'+esc(e.id)+'" '+(!fitnessCanEdit()?'disabled':'')+'>Edit</button><button class="text-button" data-action="fit-delete" data-value="'+esc(e.id)+'" '+(!fitnessCanEdit()?'disabled':'')+'>Delete</button></div>';
}
function fitnessDetails(e){
  const fields=FIT_FIELDS[e.kind];
  return '<div class="fitness-details">'+fields.filter(([k])=>!(e.kind==='strength'&&k==='exercise')&&e[k]!==null&&e[k]!==''&&e[k]!==undefined).map(([k,label,type,options,unit])=>{
    const val=type==='select'?options.find(([v])=>v===e[k])?.[1]||e[k]:['number','int','positive'].includes(type)?fitnessValue(e[k],unit):e[k];
    return '<div><span class="small muted">'+esc(label)+'</span><span class="fitness-value">'+esc(val)+'</span></div>';
  }).join('')+'</div>';
}
function fitnessCard(kind,records){
  const add=kind==='strength'||!records.length;
  return '<section class="card nutrition-editor"><div class="row between fitness-heading"><h2>'+esc(kind==='strength'?'Strength log':FIT_LABELS[kind])+'</h2>'+
    (add?'<button class="button secondary" data-action="fit-add" data-value="'+kind+'" '+(!fitnessCanEdit()?'disabled':'')+'>'+(kind==='strength'?'Add exercise':'Log')+'</button>':'')+'</div>'+
    (!records.length?'<p class="small muted">No '+(kind==='strength'?'exercises':'record')+' logged yet.</p>':records.map(e=>'<div class="fitness-record">'+(e.kind==='strength'?'<h3>'+esc(e.exercise)+'</h3>':'')+fitnessDetails(e)+fitnessActions(e)+'</div>').join(''))+'</section>';
}
function fitnessDailyView(){
  const rows=fitnessRows();
  return '<div class="stack">'+fitnessEditorView()+fitnessCard('activity',rows.filter(e=>e.kind==='activity'))+fitnessCard('strength',rows.filter(e=>e.kind==='strength'))+fitnessCard('measurement',rows.filter(e=>e.kind==='measurement'))+'</div>';
}
function fitnessStats(start,end){
  const rows=fitnessRows(start,end),daily=rows.filter(e=>e.kind==='activity'),strength=rows.filter(e=>e.kind==='strength'),measurements=rows.filter(e=>e.kind==='measurement');
  const values=key=>daily.filter(e=>typeof e[key]==='number').sort((a,b)=>a.date.localeCompare(b.date)).map(e=>e[key]);
  const stat=(key,avg=false)=>{const v=values(key);return {count:v.length,value:v.length?v.reduce((a,b)=>a+b,0)/(avg?v.length:1):null};};
  const weights=values('weightKg');
  return {rows,daily,strength,measurements,gym:daily.filter(e=>e.status==='gym').length,cardio:stat('cardioMinutes'),gymTime:stat('gymMinutes'),steps:stat('steps',true),sleep:stat('sleepHours',true),weight:stat('weightKg',true),weightChange:weights.length>=2?weights.at(-1)-weights[0]:null};
}
function fitnessStrengthHistory(records){
  if(!records.length)return '';
  const groups=new Map();
  for(const e of records){const key=e.exercise.trim().toLowerCase();if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);}
  const sets=e=>[1,2,3].filter(i=>e["reps"+i]!=null||e["load"+i+"Kg"]!=null).map(i=>{
    const load=e["load"+i+"Kg"],reps=e["reps"+i];
    return (load===null?'Load not recorded':fitnessValue(load,"kg"))+' × '+(reps===null?'—':reps)+' reps';
  }).join(' · ');
  return '<section class="card nutrition-editor"><h2>Strength history</h2><p class="small muted">Compare actual sets for the same exercise and equipment; no estimated strength or automatic load increases.</p>'+[...groups.values()].sort((a,b)=>a[0].exercise.localeCompare(b[0].exercise)).map(list=>'<details class="fitness-history-group"><summary>'+esc(list[0].exercise)+' · '+list.length+' record(s)</summary>'+list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(e=>'<button class="nutrition-history-row fitness-history fitness-strength-history" data-action="fit-open-day" data-value="'+e.date+'"><span><strong>'+esc(dateLabel(parseDate(e.date),{month:"short",day:"numeric"}))+'</strong><span class="small muted">'+esc(sets(e))+'</span></span><span class="chev" aria-hidden="true">›</span></button>').join('')+'</details>').join('')+'</section>';
}
function fitnessMeasurementHistory(records){
  if(!records.length)return '';
  const sorted=records.slice().sort((a,b)=>b.date.localeCompare(a.date));
  return '<section class="card nutrition-editor"><h2>Measurement history</h2>'+sorted.map(e=>'<details class="fitness-history-group"><summary>'+esc(dateLabel(parseDate(e.date),{month:"short",day:"numeric",year:"numeric"}))+'</summary>'+fitnessDetails(e)+'<button class="text-button" data-action="fit-open-day" data-value="'+e.date+'">Open date</button></details>').join('')+'</section>';
}
function fitnessPeriodView(){
  const w=nutritionWindow(fitnessDate),weekly=fitnessTab==='week',start=weekly?w.weekStart:w.first,end=weekly?w.weekEnd:w.last,s=fitnessStats(start,end);
  const metric=(label,v,unit,detail='')=>'<div class="nutrition-metric"><span class="small muted">'+esc(label)+'</span><strong>'+esc(fitnessValue(v,unit))+'</strong><span class="small muted">'+esc(detail)+'</span></div>';
  const review=weekly?fitnessRecord(w.weekStart+'_r'):null;
  const days=[];for(let date=start;date<=end&&date<=ymd(new Date());date=shiftNutritionDate(date,1))days.push(date);
  return '<div class="stack">'+fitnessEditorView()+'<section class="card nutrition-editor"><h2>'+(weekly?'Weekly':'Monthly')+' fitness review</h2><p class="small muted">'+esc(dateLabel(parseDate(start),{month:'short',day:'numeric'}))+' – '+esc(dateLabel(parseDate(end),{month:'short',day:'numeric',year:'numeric'}))+'</p>'+
    '<div class="nutrition-metrics">'+metric('Gym session days',s.daily.some(e=>e.status)?s.gym:null,'',review?.plannedGym!=null?'Planned: '+review.plannedGym:'Actual status')+
    metric('Gym time',s.gymTime.value,'min',s.gymTime.count+' recorded day(s)')+metric('Cardio time',s.cardio.value,'min',s.cardio.count+' recorded day(s)')+
    metric('Avg steps',s.steps.value,'',s.steps.count+' recorded day(s)')+metric('Avg sleep',s.sleep.value,'h',s.sleep.count+' recorded day(s)')+
    metric('Avg weight',s.weight.value,'kg',s.weight.count+' weigh-in(s)')+metric('Weight change',s.weightChange,'kg','First to last weigh-in in range')+
    metric('Strength exercises',s.strength.length,'','Saved exercise records')+'</div><p class="small muted">Averages and totals use recorded values only. Missing data is not zero. Weight change alone is not a measure of muscle gain.</p></section>'+
    (weekly?fitnessCard('review',review?[review]:[]): '')+
    '<section class="card nutrition-editor"><h2>Activity history</h2><div class="nutrition-history">'+days.map(date=>{
      const records=s.rows.filter(e=>e.date===date),a=records.find(e=>e.kind==='activity'),n=records.filter(e=>e.kind==='strength').length,hasMeasure=records.some(e=>e.kind==='measurement');
      const summary=[a?((a.status?FIT_STATUS.find(([k])=>k===a.status)?.[1]:'Activity logged')||'Activity'):'',n?n+' exercise(s)':'',hasMeasure?'Measurements':''].filter(Boolean).join(' · ');
      return '<button class="nutrition-history-row fitness-history" data-action="fit-open-day" data-value="'+date+'"><span><strong>'+esc(dateLabel(parseDate(date),{weekday:'short',month:'short',day:'numeric'}))+'</strong><span class="small muted">'+esc(summary||'No activity log')+'</span></span><span>'+esc(a?.weightKg!=null?fitnessValue(a.weightKg,'kg'):'')+'<span class="chev" aria-hidden="true">›</span></span></button>';
    }).join('')+'</div></section>'+fitnessStrengthHistory(s.strength)+fitnessMeasurementHistory(s.measurements)+'</div>';
}
function fitnessView(){
  if(!fitnessDate)fitnessDate=ymd(new Date());
  const busy=cloudState?.fitnessSaving,online=cloudState?.online!==false,status=cloudState?.fitnessStatus;
  const w=nutritionWindow(fitnessDate),range=cloudState?.fitnessRange,loaded=['ready','cached'].includes(status)&&range?.from===w.from&&range?.to===w.to;
  return heading('My fitness','Private activity, strength and progress · '+(cloudState?.personal?.displayName||cloudState?.user?.displayName||'Your account'))+
    '<div class="nutrition-date-nav"><button class="icon-button" data-action="fit-prev" aria-label="Previous fitness day" '+(busy||fitnessDate<='1900-01-01'?'disabled':'')+'>'+svg('previous')+'</button><label><span class="small muted">Log date</span><input id="fitness-date" type="date" class="field" min="1900-01-01" max="'+ymd(new Date())+'" value="'+fitnessDate+'" '+(busy?'disabled':'')+'></label><button class="icon-button" data-action="fit-next" aria-label="Next fitness day" '+(busy||fitnessDate>=ymd(new Date())?'disabled':'')+'>'+svg('next')+'</button><button class="button secondary" data-action="fit-today" '+(busy?'disabled':'')+'>Today</button></div>'+
    '<div class="week-tabs nutrition-tabs">'+[['day','Day'],['week','Week'],['month','Month']].map(([key,label])=>'<button data-action="fit-tab" data-value="'+key+'" class="'+(fitnessTab===key?'active':'')+'" aria-pressed="'+(fitnessTab===key)+'" '+(busy?'disabled':'')+'>'+label+'</button>').join('')+'</div>'+
    (fitnessNotice?'<p class="notice" role="status">'+esc(fitnessNotice)+'</p>':'')+
    (status==='error'?'<section class="card nutrition-editor"><h2>Fitness log unavailable</h2><p>'+esc(cloudState.fitnessError||'Could not load your private log.')+'</p><p class="small muted">Your existing meals, nutrition and profile still work.</p><button class="button secondary" data-action="fit-retry" '+(!online?'disabled':'')+'>Retry</button></section>':
      !loaded?'<section class="card nutrition-editor"><h2>'+(!online?'Connect to load your fitness log':'Loading private fitness log…')+'</h2><p class="small muted">New date ranges require server confirmation, which may take a moment.</p><button class="button secondary" data-action="fit-retry" '+(!online?'disabled':'')+'>Retry</button></section>':
      ((!online||status==='cached')?'<p class="notice">Last confirmed fitness data · reconnect to edit.</p>':'')+(busy?'<p class="notice" role="status">Saving fitness record…</p>':'')+(fitnessTab==='day'?fitnessDailyView():fitnessPeriodView()));
}
async function fitnessMutation(promise,editor=null){
  const uid=cloudState?.user?.uid,g=fitnessUiGeneration;
  try{
    await promise;
    if(cloudState?.user?.uid!==uid||g!==fitnessUiGeneration)return;
    if(editor&&fitnessEditor===editor)fitnessEditor=fitnessDraft=null;
    fitnessNotice='Saved.';if(active==='fitness')render();notify('Fitness saved.');
  }catch(error){
    if(cloudState?.user?.uid!==uid||g!==fitnessUiGeneration)return;
    fitnessNotice=error?.message||'Fitness record was not saved.';if(active==='fitness')render();notify('Fitness record not saved.');
  }
}

// Phase 5: a read-only report over the existing owner-scoped live queries.
// No new documents, writes, or additional simultaneous listeners are needed.
const PROGRESS_TRENDS=[
  ['weightKg','Weight','fitness','kg','dot'],['waistCm','Waist','fitness','cm','dot'],
  ['calories','Calories','nutrition','cal','bar'],['protein','Protein','nutrition','g','bar'],
  ['carbs','Carbs','nutrition','g','bar'],['fat','Fat','nutrition','g','bar'],
  ['cardioMinutes','Cardio minutes','fitness','min','bar'],['gymMinutes','Gym minutes','fitness','min','bar'],
  ['steps','Steps','fitness','','bar'],['sleepHours','Sleep','fitness','h','bar'],
  ['waterL','Water','fitness','L','bar'],['strengthLoad','Heaviest recorded set load','fitness','kg','dot']
];
let progressDate='',progressPeriod='week',progressTrend='weightKg',progressExercise='';
function resetProgressUI(){progressDate='';progressPeriod='week';progressTrend='weightKg';progressExercise='';}
function progressBusy(){return !!(cloudState?.nutritionSaving||cloudState?.fitnessSaving||cloudState?.goalsSaving)}
function progressWindow(){
  const date=progressDate||ymd(new Date()),w=nutritionWindow(date),weekly=progressPeriod==='week';
  const start=weekly?w.weekStart:w.first,periodEnd=weekly?w.weekEnd:w.last,today=ymd(new Date());
  return {...w,start,periodEnd,end:periodEnd<today?periodEnd:today};
}
function progressRangeMatches(source,w){
  const range=cloudState?.[source+'Range'];return range?.from===w.from&&range?.to===w.to;
}
function progressSourceStatus(source,w){
  if(!progressRangeMatches(source,w))return 'loading';
  const status=cloudState?.[source+'Status'];
  if(status==='ready'&&cloudState?.online===false)return 'cached';
  return ['ready','cached','error'].includes(status)?status:'loading';
}
function progressLoaded(source,w){return ['ready','cached'].includes(progressSourceStatus(source,w))}
function watchProgressDate(retrySource=''){
  if(!progressDate)progressDate=ymd(new Date());
  if(progressBusy())return;
  const w=progressWindow();
  // Existing range listeners deduplicate when both views are on the same window.
  // Retry only the requested source, not the already confirmed source.
  if(retrySource==='nutrition'||!progressRangeMatches('nutrition',w))cloud?.watchNutrition(w.from,w.to,retrySource==='nutrition');
  if(retrySource==='fitness'||!progressRangeMatches('fitness',w))cloud?.watchFitness(w.from,w.to,retrySource==='fitness');
}
function changeProgressDate(date,period=progressPeriod){
  if(!validDate(date)||date<'1900-01-01'||date>ymd(new Date())||!['week','month'].includes(period)||progressBusy())return;
  progressDate=date;progressPeriod=period;watchProgressDate();render();
}
function shiftProgressPeriod(direction){
  const w=progressWindow();
  let date;
  if(progressPeriod==='week')date=shiftNutritionDate(w.weekStart,direction*7);
  else{const d=parseDate(w.first);d.setMonth(d.getMonth()+direction);date=ymd(d);}
  if(!validDate(date)||date<'1900-01-01'||date>ymd(new Date()))return;
  changeProgressDate(date);
}
function progressOpenLog(source,date,tab='day'){
  if(!validDate(date)||date<'1900-01-01'||date>ymd(new Date())||progressBusy())return;
  if(!['day','week','month'].includes(tab))return;
  if(source==='nutrition'){
    if(nutritionDate!==date&&nutritionEditing&&!confirm('Discard the unfinished food entry?'))return;
    if(nutritionDate!==date){nutritionDraft=nutritionEditing=null;nutritionPortions={};nutritionNotice='';}
    nutritionDate=date;nutritionTab=tab;switchTo('nutrition');
  }else if(source==='fitness'){
    if((fitnessDate!==date||fitnessTab!==tab)&&fitnessEditor&&!confirm('Discard the unfinished fitness record?'))return;
    if(fitnessDate!==date||fitnessTab!==tab){fitnessEditor=fitnessDraft=null;fitnessNotice='';}
    fitnessDate=date;fitnessTab=tab;switchTo('fitness');
  }
}
function progressDates(w){
  const dates=[];for(let date=w.start;date<=w.end;date=shiftNutritionDate(date,1))dates.push(date);return dates;
}
function progressDailyRows(w){
  const nut=progressLoaded('nutrition',w),fit=progressLoaded('fitness',w);
  return progressDates(w).map(date=>{
    const records=fit?fitnessRows(date):[];
    const totals=nut?nutritionTotals(nutritionRows(date)):null;
    return {date,nutrition:totals?{...totals,dayComplete:nutritionDay(date).complete&&totals.count>0}:null,
      activity:records.find(e=>e.kind==='activity')||null,measurement:records.find(e=>e.kind==='measurement')||null,
      strength:records.filter(e=>e.kind==='strength'),review:records.find(e=>e.kind==='review')||null};
  });
}
function progressSummary(w){
  const dates=progressDailyRows(w),nut=progressLoaded('nutrition',w),fit=progressLoaded('fitness',w);
  return {dates,nutrition:nut?nutritionPeriodStats(w.start,w.end):null,fitness:fit?fitnessStats(w.start,w.end):null};
}
function progressLatest(rows,key){
  const values=rows.filter(e=>typeof e[key]==='number'&&Number.isFinite(e[key])).sort((a,b)=>a.date.localeCompare(b.date));
  return {count:values.length,latest:values.at(-1)||null,first:values[0]||null,change:values.length>=2?values.at(-1)[key]-values[0][key]:null};
}
function progressSigned(n,unit){
  if(n===null||n===undefined)return '—';
  const normalized=Number((n/fitnessFactor(unit)).toFixed(1));
  return (normalized>0?'+':'')+nutritionNumber(normalized)+(unit?' '+fitnessUnit(unit):'');
}
function progressMetric(label,value,detail=''){
  return '<div class="progress-metric"><span class="small muted">'+esc(label)+'</span><strong>'+esc(value)+'</strong>'+(detail?'<span class="small muted">'+esc(detail)+'</span>':'')+'</div>';
}
function progressDateLabel(date){return dateLabel(parseDate(date),{month:'short',day:'numeric'});}
function progressPeriodLabel(w){
  return progressPeriod==='month'?dateLabel(parseDate(w.start),{month:'long',year:'numeric'}):
    progressDateLabel(w.start)+' – '+dateLabel(parseDate(w.periodEnd),{month:'short',day:'numeric',year:'numeric'});
}
function progressStatusBadge(source,w){
  const status=progressSourceStatus(source,w);
  const text={ready:'Confirmed',cached:'Last confirmed',loading:'Loading…',error:'Unavailable'}[status];
  return '<span class="pill progress-status">'+esc(text)+'</span>';
}
function progressUnavailable(source,w){
  const status=progressSourceStatus(source,w),label=source==='nutrition'?'nutrition diary':'fitness log',online=cloudState?.online!==false;
  if(status==='error')return '<p class="small muted">'+esc(cloudState?.[source+'Error']||'Your private '+label+' could not be loaded.')+'</p><button class="button secondary" data-action="progress-retry" data-value="'+source+'" '+(!online||progressBusy()?'disabled':'')+'>Retry '+source+'</button>';
  return '<p class="small muted">'+(!online?'Reconnect to confirm this period.':progressBusy()?'Waiting for the current save to finish.':'Waiting for server confirmation of your '+label+'. This may take a moment.')+'</p><button class="button secondary" data-action="progress-retry" data-value="'+source+'" '+(!online||progressBusy()?'disabled':'')+'>Retry '+source+'</button>';
}
function progressNutCard(s,w){
  const headingHtml='<div class="row between progress-head"><h2>Nutrition</h2>'+progressStatusBadge('nutrition',w)+'</div>';
  if(!s)return '<section class="card progress-card">'+headingHtml+progressUnavailable('nutrition',w)+'</section>';
  const goals=cloudState?.nutritionGoals,goalsStatus=cloudState?.nutritionGoalsStatus;
  const hasGoals=['ready','cached'].includes(goalsStatus)&&goals&&NUTRIENT_FIELDS.some(([key])=>goals[key]!=null);
  return '<section class="card progress-card">'+headingHtml+
    '<div class="progress-summary-row"><strong>'+s.complete+' / '+s.dates.length+' days complete</strong><span class="small muted">'+s.logged+' with food entries</span></div>'+
    '<div class="progress-metrics">'+NUTRIENT_FIELDS.map(([key,label,unit])=>progressMetric('Avg '+label.toLowerCase(),s.values[key].value===null?'—':nutritionNumber(s.values[key].value)+' '+unit,s.values[key].count+' complete day(s) with values')).join('')+'</div>'+
    '<p class="small muted">Only complete days with all values for each nutrient enter its average. Unknown nutrition is not counted as zero.</p>'+
    (hasGoals?'<div class="progress-reference"><h3>Current optional references</h3><p class="small muted">'+NUTRIENT_FIELDS.filter(([key])=>goals[key]!=null).map(([key,label,unit])=>esc(label+': '+nutritionNumber(goals[key])+' '+unit)).join(' · ')+'</p><p class="small muted">These are current personal references, not historical targets or limits.</p></div>':'')+
    '<button class="button secondary" data-action="progress-nutrition" data-value="'+progressDate+'" '+(progressBusy()?'disabled':'')+'>Open nutrition '+(progressPeriod==='week'?'week':'month')+'</button></section>';
}
function progressFitnessCard(s,w){
  const head='<div class="row between progress-head"><h2>Activity &amp; recovery</h2>'+progressStatusBadge('fitness',w)+'</div>';
  if(!s)return '<section class="card progress-card">'+head+progressUnavailable('fitness',w)+'</section>';
  const knownStatus=s.daily.filter(e=>e.status).length;
  const review=progressPeriod==='week'?s.rows.find(e=>e.kind==='review'&&e.date===w.weekStart):null;
  const focus=cloudState?.personal?.fitnessGoals?.trim();
  const water=s.daily.filter(e=>typeof e.waterL==='number'),avgWater=water.length?water.reduce((sum,e)=>sum+e.waterL,0)/water.length:null;
  return '<section class="card progress-card">'+head+
    '<div class="progress-summary-row"><strong>'+s.daily.length+' / '+progressDates(w).length+' activity days logged</strong><span class="small muted">'+new Set(s.strength.map(e=>e.date)).size+' strength day(s)</span></div>'+
    '<div class="progress-metrics">'+progressMetric('Gym session days',knownStatus?String(s.gym):'—',review?.plannedGym!=null?'Planned: '+review.plannedGym:knownStatus+' day(s) with status')+
    progressMetric('Gym time',fitnessValue(s.gymTime.value,'min'),s.gymTime.count+' recorded day(s)')+
    progressMetric('Cardio time',fitnessValue(s.cardio.value,'min'),s.cardio.count+' recorded day(s)')+
    progressMetric('Avg steps',fitnessValue(s.steps.value,''),s.steps.count+' recorded day(s)')+
    progressMetric('Avg sleep',fitnessValue(s.sleep.value,'h'),s.sleep.count+' recorded day(s)')+
    progressMetric('Avg water',fitnessValue(avgWater,'L'),water.length+' recorded day(s)')+'</div>'+
    (focus?'<div class="progress-reference"><h3>Current personal fitness goals</h3><p class="small nutrition-notes">'+esc(focus)+'</p></div>':'')+
    '<button class="button secondary" data-action="progress-fitness" data-value="'+progressDate+'" '+(progressBusy()?'disabled':'')+'>Open fitness '+(progressPeriod==='week'?'week':'month')+'</button></section>';
}
function progressBodyCard(s){
  if(!s)return '';
  const weight=progressLatest(s.daily,'weightKg'),waist=progressLatest(s.measurements,'waistCm');
  const measurements=FIT_FIELDS.measurement.filter(([key,,type])=>type==='positive').map(([key,label,,,unit])=>({key,label,unit,...progressLatest(s.measurements,key)}));
  return '<section class="card progress-card"><h2>Weight &amp; measurements</h2><div class="progress-metrics">'+
    progressMetric('Latest weight',fitnessValue(weight.latest?.weightKg,'kg'),weight.latest?progressDateLabel(weight.latest.date):'No weigh-in')+
    progressMetric('Avg weight',fitnessValue(s.weight.value,'kg'),s.weight.count+' weigh-in(s)')+
    progressMetric('Weight change',progressSigned(weight.change,'kg'),weight.count>=2?'First to last in period':'Needs two weigh-ins')+
    progressMetric('Waist change',progressSigned(waist.change,'cm'),waist.count>=2?'First to last in period':'Needs two measurements')+'</div>'+
    (measurements.some(m=>m.latest)?'<div class="progress-measurements">'+measurements.filter(m=>m.latest).map(m=>'<div class="progress-measurement"><span>'+esc(m.label)+' <span class="small muted">· '+esc(progressDateLabel(m.latest.date))+'</span></span><strong>'+esc(fitnessValue(m.latest[m.key],m.unit))+'</strong><span class="small muted">'+esc(m.count>=2?progressSigned(m.change,m.unit):'—')+'</span></div>').join('')+'</div>':'<p class="small muted">No circumference measurements in this period.</p>')+
    '<p class="small muted">Changes use recorded measurements only. Weight and circumference changes do not directly measure muscle gain or loss.</p></section>';
}
function progressExerciseOptions(rows){
  const names=new Map();
  for(const e of rows.flatMap(d=>d.strength||[])){const key=e.exercise.trim().toLowerCase();if(key&&!names.has(key))names.set(key,e.exercise.trim());}
  return [...names].sort((a,b)=>a[1].localeCompare(b[1]));
}
function progressTrendSpec(){return PROGRESS_TRENDS.find(([key])=>key===progressTrend)||PROGRESS_TRENDS[0]}
function progressChartData(rows,spec,exercise){
  const [key,,source,unit]=spec;
  return rows.map(d=>{
    let v=null;
    if(source==='nutrition'){
      const field=d.nutrition?.values?.[key];
      if(d.nutrition?.dayComplete&&field?.complete)v=field.value;
    }else if(key==='waistCm')v=d.measurement?.waistCm??null;
    else if(key==='strengthLoad'){
      const loads=d.strength.filter(e=>e.exercise.trim().toLowerCase()===exercise).flatMap(e=>[1,2,3].filter(i=>e['reps'+i]>0&&e['load'+i+'Kg']!==null).map(i=>e['load'+i+'Kg'])).filter(Number.isFinite);
      if(loads.length)v=Math.max(...loads);
    }else v=d.activity?.[key]??null;
    return {date:d.date,value:typeof v==='number'&&Number.isFinite(v)?v/fitnessFactor(unit):null};
  });
}
function progressScale(points,mode){
  const vals=points.filter(p=>p.value!==null).map(p=>p.value);
  if(!vals.length)return null;
  let lo=Math.min(...vals),hi=Math.max(...vals);
  if(mode==='bar'){lo=0;hi=hi>0?hi*1.08:1;}
  else{
    // A padded observed-value range makes small changes readable; explicitly label its axis.
    const pad=Math.max((hi-lo)*.15,Math.max(Math.abs(hi),1)*.015,.2);
    lo=Math.max(0,lo-pad);hi+=pad;
  }
  return {lo,hi};
}
function progressChart(points,label,unit,mode){
  const scale=progressScale(points,mode);
  if(!scale)return '<p class="progress-empty muted">No recorded '+esc(label.toLowerCase())+' values for this period.</p>';
  const {lo,hi}=scale,known=points.filter(p=>p.value!==null),unitText=unit?' '+unit:'';
  const valueText=n=>nutritionNumber(n)+unitText;
  const positions=points.map((p,i)=>{
    const h=p.value===null?null:Math.max(0,Math.min(100,100*(p.value-lo)/(hi-lo)));
    const title=p.date+': '+(p.value===null?'not recorded':valueText(p.value));
    const mark=h===null?'':mode==='bar'&&p.value>0?'<span class="progress-bar" style="height:'+h.toFixed(3)+'%"></span>':'<span class="progress-dot" style="bottom:'+h.toFixed(3)+'%"></span>';
    return '<div class="progress-plot-col" title="'+esc(title)+'">'+mark+'</div>';
  }).join('');
  const labels=points.map((p,i)=>'<span>'+((points.length<=7||i===0||i===points.length-1||(i%7===0&&i<points.length-3))?esc(String(parseDate(p.date).getDate())):'')+'</span>').join('');
  return '<figure class="progress-chart" aria-label="'+esc(label+' chart, '+known.length+' recorded days. Data values available below.')+'">'+
    '<div class="progress-axis-label small muted">'+esc(unit||label)+'</div><div class="progress-plot-layout"><div class="progress-y-axis small muted"><span>'+esc(nutritionNumber(hi))+'</span><span>'+esc(nutritionNumber((hi+lo)/2))+'</span><span>'+esc(nutritionNumber(lo))+'</span></div><div class="progress-plot" aria-hidden="true" style="--plot-cols:'+points.length+'">'+positions+'</div><div></div><div class="progress-x-axis small muted" style="--plot-cols:'+points.length+'">'+labels+'</div></div>'+
    '<figcaption class="small muted">'+known.length+' of '+points.length+' days with values. '+(mode==='dot'?'Dots show observed values; the vertical axis uses the observed range.':'Bars start at zero; dots on the baseline show recorded zeros.')+' Gaps mean no usable value.</figcaption>'+
    '<details class="progress-details"><summary>View chart values</summary><div class="progress-value-list">'+known.map(p=>'<div><span>'+esc(progressDateLabel(p.date))+'</span><strong>'+esc(valueText(p.value))+'</strong></div>').join('')+'</div></details></figure>';
}
function progressTrends(summary,w){
  const spec=progressTrendSpec(),[key,label,source,unit,mode]=spec,options=progressExerciseOptions(summary.dates);
  const chosen=options.some(([k])=>k===progressExercise)?progressExercise:options[0]?.[0]||'';
  const available=progressLoaded(source,w);
  return '<section class="card progress-card"><div class="row between progress-head"><h2>Trends</h2>'+progressStatusBadge(source,w)+'</div>'+
    '<label><span class="setting-label small">Metric</span><select class="field" id="progress-trend">'+PROGRESS_TRENDS.map(([k,l])=>'<option value="'+k+'" '+(k===key?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>'+
    (key==='strengthLoad'?'<label><span class="setting-label small">Exercise</span><select class="field" id="progress-exercise" '+(!options.length?'disabled':'')+'>'+(!options.length?'<option value="">No exercises recorded</option>':options.map(([k,l])=>'<option value="'+esc(k)+'" '+(k===chosen?'selected':'')+'>'+esc(l)+'</option>').join(''))+'</select></label>':'')+
    (available?progressChart(progressChartData(summary.dates,spec,chosen),label,fitnessUnit(unit),mode):progressUnavailable(source,w))+
    (source==='nutrition'?'<p class="small muted">Nutrition charts use completed diaries with all values for the selected nutrient.</p>':key==='strengthLoad'?'<p class="small muted">Highest actual load among completed sets each day, not an estimate of strength. Compare like exercises, equipment and rep ranges.</p>':'')+'</section>';
}
function progressCheckIns(s,w){
  if(!s)return '';
  const reviews=s.rows.filter(e=>e.kind==='review').sort((a,b)=>b.date.localeCompare(a.date));
  return '<section class="card progress-card"><h2>Weekly check-ins</h2>'+(!reviews.length?'<p class="small muted">No saved weekly check-ins in this period.</p>':reviews.map(e=>'<details class="fitness-history-group" '+(progressPeriod==='week'?'open':'')+'><summary>Week of '+esc(progressDateLabel(e.date))+'</summary>'+fitnessDetails(e)+'<button class="text-button" data-action="progress-checkin" data-value="'+e.date+'">Open check-in</button></details>').join(''))+
    (progressPeriod==='week'?'<button class="button secondary" data-action="progress-checkin" data-value="'+w.weekStart+'" '+(progressBusy()?'disabled':'')+'>'+(reviews.length?'Review week':'Open weekly check-in')+'</button>':'')+'</section>';
}
function progressDailyHistory(summary,w){
  const nReady=!!summary.nutrition,fReady=!!summary.fitness;
  if(!nReady&&!fReady)return '';
  return '<section class="card progress-card"><h2>Daily history</h2><p class="small muted">Open either log for any date. Unconfirmed sources are not treated as empty.</p><div class="progress-history">'+summary.dates.slice().reverse().map(d=>{
    const n=d.nutrition,a=d.activity;
    const nutStatus=!nReady?'Not confirmed':n?.dayComplete?'Complete':n?.count?'Partial':'No entries';
    const nutValues=nReady&&n?.count?nutritionStat(n.values.calories,'cal')+' · '+nutritionStat(n.values.protein,'g'):'';
    const fStatus=!fReady?'Not confirmed':[a?(a.status?FIT_STATUS.find(([k])=>k===a.status)?.[1]:'Activity logged'):'',d.strength.length?d.strength.length+' exercise(s)':'',d.measurement?'Measurements':''].filter(Boolean).join(' · ')||'No activity log';
    const fValues=fReady?[a?.cardioMinutes!=null?fitnessValue(a.cardioMinutes,'min')+' cardio':'',a?.weightKg!=null?fitnessValue(a.weightKg,'kg'):''].filter(Boolean).join(' · '):'';
    return '<div class="progress-history-day"><h3>'+esc(dateLabel(parseDate(d.date),{weekday:'short',month:'short',day:'numeric'}))+'</h3><div class="progress-history-links"><button class="progress-log-link" data-action="progress-open-nut" data-value="'+d.date+'" aria-label="Open nutrition for '+d.date+'" '+(progressBusy()?'disabled':'')+'><strong>Nutrition <span class="chev">›</span></strong><span class="small muted">'+esc(nutStatus)+'</span>'+(nutValues?'<span class="small">'+esc(nutValues)+'</span>':'')+'</button><button class="progress-log-link" data-action="progress-open-fit" data-value="'+d.date+'" aria-label="Open fitness for '+d.date+'" '+(progressBusy()?'disabled':'')+'><strong>Fitness <span class="chev">›</span></strong><span class="small muted">'+esc(fStatus)+'</span>'+(fValues?'<span class="small">'+esc(fValues)+'</span>':'')+'</button></div></div>';
  }).join('')+'</div><p class="small muted">* Nutrition subtotal with unknown values.</p></section>';
}
function progressCanExport(w){
  return !!(sharedReady&&cloudState?.user?.uid&&cloudState.online!==false&&!progressBusy()&&progressSourceStatus('nutrition',w)==='ready'&&progressSourceStatus('fitness',w)==='ready');
}
function progressCsv(rows){
  const units=fitnessUnits(),u=unit=>fitnessUnit(unit,units);
  const header=['date','nutrition_status','calories','calories_complete','protein_g','protein_complete','carbs_g','carbs_complete','fat_g','fat_complete','activity_status','gym_min','cardio_min','steps','sleep_h','water_L','weight_'+u('kg'),'waist_'+u('cm'),'strength_records','measurement_record'];
  const num=(n,unit='')=>typeof n==='number'&&Number.isFinite(n)?Number((n/fitnessFactor(unit,units)).toFixed(3)):'';
  return [header,...rows.map(d=>{
    const n=d.nutrition,a=d.activity,m=d.measurement;
    return [d.date,n?.dayComplete?'complete':n?.count?'partial':'no_log',...NUTRIENT_FIELDS.flatMap(([k])=>[num(n?.values[k]?.value),n?.count?String(!!n.values[k].complete):'']),
      a?.status||'',num(a?.gymMinutes),num(a?.cardioMinutes),num(a?.steps),num(a?.sleepHours),num(a?.waterL),num(a?.weightKg,'kg'),num(m?.waistCm,'cm'),d.strength.length,m?'yes':'no'];
  })].map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n';
}
function progressExport(format){
  const w=progressWindow();
  if(!progressCanExport(w)){notify('Wait for both private logs to synchronize before exporting.');return;}
  if(!confirm('Download a private '+(format==='csv'?'daily summary CSV':'record JSON')+' for this period? The downloaded file contains your personal health data.'))return;
  // Recheck after confirmation; never export a changed account or unconfirmed window.
  if(!progressCanExport(w))return;
  const filename='meal-planner-private-'+w.start+'-to-'+w.end;
  if(format==='csv'){
    const blob=new Blob([progressCsv(progressDailyRows(w))],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }else if(format==='json'){
    const inside=e=>e.date>=w.start&&e.date<=w.end;
    download(filename+'.json',{exportVersion:1,type:'personal-period-report',start:w.start,end:w.end,fitnessStorageUnits:{weight:'kg',length:'cm',distance:'km',water:'L'},
      nutritionEntries:(cloudState.nutritionEntries||[]).filter(inside),nutritionDays:Object.values(cloudState.nutritionDays||{}).filter(inside),
      fitnessRecords:(cloudState.fitnessRows||[]).filter(inside)});
  }else return;
  notify('Private period exported.');
}
function progressView(){
  if(!progressDate)progressDate=ymd(new Date());
  const w=progressWindow(),busy=progressBusy(),today=ymd(new Date()),summary=progressSummary(w),exportReady=progressCanExport(w);
  const disabled=busy?'disabled':'';
  return heading('My progress','Private review · '+(cloudState?.personal?.displayName||cloudState?.user?.displayName||'Your account'))+
    '<div class="progress-toolbar"><div class="week-tabs progress-tabs">'+[['week','Week'],['month','Month']].map(([key,label])=>'<button data-action="progress-period" data-value="'+key+'" class="'+(progressPeriod===key?'active':'')+'" aria-pressed="'+(progressPeriod===key)+'" '+disabled+'>'+label+'</button>').join('')+'</div>'+
    '<div class="progress-period-nav"><button class="icon-button" aria-label="Previous '+progressPeriod+'" data-action="progress-prev" '+(busy||w.start<='1900-01-01'?'disabled':'')+'>'+svg('previous')+'</button><div class="progress-period-title"><strong>'+esc(progressPeriodLabel(w))+'</strong>'+(w.end<w.periodEnd?'<span class="small muted">Through '+esc(progressDateLabel(w.end))+'</span>':'')+'</div><button class="icon-button" aria-label="Next '+progressPeriod+'" data-action="progress-next" '+(busy||w.periodEnd>=today?'disabled':'')+'>'+svg('next')+'</button></div>'+
    '<div class="progress-date-row"><label><span class="small muted">Choose date</span><input id="progress-date" type="date" class="field" min="1900-01-01" max="'+today+'" value="'+progressDate+'" '+disabled+'></label><button class="button secondary" data-action="progress-today" '+disabled+'>Current '+progressPeriod+'</button></div></div>'+
    (busy?'<p class="notice" role="status">Saving a private log. Progress updates when the save is confirmed.</p>':'')+
    ((progressSourceStatus('fitness',w)==='cached'||progressSourceStatus('nutrition',w)==='cached')?'<p class="notice">Last confirmed personal data. Reconnect for an updated report.</p>':'')+
    '<div class="stack"><div class="progress-overview">'+progressNutCard(summary.nutrition,w)+progressFitnessCard(summary.fitness,w)+'</div>'+
    progressTrends(summary,w)+progressBodyCard(summary.fitness)+progressCheckIns(summary.fitness,w)+progressDailyHistory(summary,w)+
    '<section class="card progress-card"><h2>Private period export</h2><p class="small muted">Download only your selected period. CSV contains daily summaries (including partial-status indicators); JSON contains your saved nutrition and fitness records and notes. These are separate from shared plan backups and are not import files.</p><div class="nutrition-actions"><button class="button secondary" data-action="progress-export" data-value="csv" '+(!exportReady?'disabled':'')+'>Export CSV</button><button class="button secondary" data-action="progress-export" data-value="json" '+(!exportReady?'disabled':'')+'>Export JSON</button></div>'+(exportReady?'':'<p class="small muted">Both private ranges must be confirmed online before downloading.</p>')+'</section></div>';
}

function readProfileForm(){
  return {displayName:$('profile-name').value,units:$('profile-units').value,
    dietaryPreferences:$('profile-food').value,fitnessGoals:$('profile-goals').value,
    templateId:$('profile-template').value};
}
function resetProfileForm(){profileDraft=profileBase=null;profileNotice='';}
function profileView(){
  const account=cloudState?.user, saved=cloudState?.personal, status=cloudState?.personalStatus;
  const online=cloudState?.online!==false, busy=cloudState?.personalSaving===true;
  const accountCard='<section class="card profile-account"><div class="profile-avatar" aria-hidden="true">'+esc((account?.displayName||account?.email||'?').charAt(0).toUpperCase())+'</div><div class="grow"><h2>'+esc(saved?.displayName||account?.displayName||'Your Google account')+'</h2><p class="small muted account-email">'+esc(account?.email||'')+'</p><p class="small muted">Private to your signed-in account</p></div></section>';
  const head=heading('My profile','Personal settings')+'<div class="stack">'+accountCard;
  if(status==='error')return head+'<section class="card setting-group"><h2>Profile unavailable</h2><p class="small muted" role="alert">'+esc(cloudState.personalError)+'</p><p class="small muted">Your shared meal plan and checklists still work.</p><button class="button secondary" data-action="retry-profile" '+(!online?'disabled':'')+'>Retry profile</button></section></div>';
  if(!saved||status!=='ready')return head+'<section class="card setting-group"><h2>'+(!online?'Connect to load your profile':'Loading your profile…')+'</h2><p class="small muted">Your private profile needs server confirmation the first time you open this session.</p>'+ (online?'<button class="button secondary" data-action="retry-profile">Retry profile</button>':'')+'</section></div>';
  const values=profileDraft||saved, locked=(!online||busy)?'disabled':'';
  const changedElsewhere=profileBase&&JSON.stringify(profileBase)!==JSON.stringify(saved);
  const option=(v,l,selected)=>'<option value="'+v+'" '+(v===selected?'selected':'')+'>'+l+'</option>';
  const lockMessage=!online?'Offline — reconnect to edit your profile.':busy?'Saving your profile…':profileDraft?'You have unsaved changes.':cloudState.personalExists?'Your profile is saved.':'Set up your profile independently of your household.';
  return head+'<section class="card setting-group"><div class="row between"><h2>Personal details</h2><span class="pill" id="personal-profile-pill">'+(profileDraft?'Unsaved':cloudState.personalExists?'Saved':'Not set up')+'</span></div><p class="small muted" id="personal-profile-status" role="status">'+esc(lockMessage)+'</p>'+
  '<form id="personal-profile-form" class="profile-form"><fieldset '+locked+'>'+
  '<label><span class="setting-label">Preferred name</span><input class="field" id="profile-name" name="displayName" type="text" maxlength="80" autocomplete="given-name" value="'+esc(values.displayName)+'"></label>'+
  '<label><span class="setting-label">Measurement units</span><select class="field" id="profile-units" name="units">'+option('imperial','US (lb, in, mi)',values.units)+option('metric','Metric (kg, cm, km)',values.units)+'</select></label>'+
  '<label><span class="setting-label">Dietary preferences</span><textarea class="field" id="profile-food" name="dietaryPreferences" rows="3" maxlength="300" placeholder="Optional">'+esc(values.dietaryPreferences)+'</textarea></label>'+
  '<label><span class="setting-label">Personal fitness goals</span><textarea class="field" id="profile-goals" name="fitnessGoals" rows="3" maxlength="500" placeholder="Optional">'+esc(values.fitnessGoals)+'</textarea></label>'+
  '<label><span class="setting-label">Workout plan starting point</span><select class="field" id="profile-template" name="templateId">'+option('none','Build my own plan',values.templateId)+option('starter-v1','Start from the fitness plan template',values.templateId)+'</select></label>'+
  '<p class="small muted">The Fitness tab offers optional exercise suggestions from your selected template. No personal targets, dates, results or injury information are copied from the template.</p>'+
  (changedElsewhere?'<p class="small warning" role="alert">Your profile changed on another device. Reset to the saved profile before editing again.</p>':'')+
  (profileNotice?'<p class="small warning" role="alert">'+esc(profileNotice)+'</p>':'')+
  '<button class="button" type="submit" '+(changedElsewhere?'disabled':'')+'>'+(busy?'Saving…':'Save profile')+'</button>'+
  '<button class="button secondary" type="button" data-action="reset-profile">Reset to saved profile</button></fieldset></form></section>'+
  '<section class="card setting-group"><h2>Shared meals</h2><p class="small muted">Your household plan, shopping, recipe scaling and cooking are shared as before. Your profile settings do not change the shared recipes or grocery quantities.</p><button class="button secondary" data-action="nav" data-value="settings">Meal planner settings</button></section></div>';
}
// Phase 6 recovery UI. Pending files and previews are memory-only and cleared
// on sign-out; private backup data never enters shared imports or localStorage.
const PRIVATE_BACKUP_TYPE="meal-planner-private-backup",SHARED_BACKUP_TYPE="meal-planner-shared-backup";
const PRIVATE_BACKUP_GROUPS=[['preferences','Private preferences'],['profile','Personal profile'],['nutritionGoals','Nutrition references'],['nutritionHistory','Nutrition history'],['fitnessHistory','Fitness history']];
let backupDraft=null,backupSelection=null,backupNotice='',backupResult=null,backupUiBusy=false,backupUiGeneration=0;
function resetBackupUI(){backupDraft=backupSelection=backupResult=null;backupNotice='';backupUiBusy=false;backupUiGeneration++;}
function backupLocked(){return !!(backupUiBusy||cloudState?.backupBusy);}
function backupAvailable(){return sharedReady&&!!cloudState?.user?.uid&&cloudState.online!==false&&!cloudState.pending&&!cloudState.setupBusy&&!backupLocked();}
function backupContext(){return {uid:cloudState?.user?.uid,g:backupUiGeneration};}
function backupCurrent(ctx){return ctx.uid===cloudState?.user?.uid&&ctx.g===backupUiGeneration;}
function backupBegin(){if(!backupAvailable())throw new Error('Connect and wait for changes to synchronize first.');backupUiBusy=true;backupNotice='';backupResult=null;render();return backupContext();}
function backupEnd(ctx){if(backupCurrent(ctx)){backupUiBusy=false;if(active==='settings')render();}}
function backupSetNotice(message,result=null){backupNotice=message;backupResult=result;if(active==='settings'&&sharedReady)render();else notify(message);}
function backupCountsText(c){
  return (c.added||0)+' added · '+(c.unchanged||0)+' already present · '+(c.conflicts||0)+' kept current'+(c.reopened?' · '+c.reopened+' day(s) reopened':'');
}
function backupResultView(){
  if(!backupResult)return '';
  if(backupResult.groups)return '<div class="backup-result" role="status">'+Object.entries(backupResult.groups).map(([key,c])=>'<div><strong>'+esc(PRIVATE_BACKUP_GROUPS.find(([k])=>k===key)?.[1]||key)+'</strong><span class="small muted">'+esc(backupCountsText(c))+'</span></div>').join('')+'</div>';
  if(backupResult.counts)return '<div class="backup-result" role="status"><div><strong>Your planned portions</strong><span class="small muted">'+esc(backupCountsText(backupResult.counts))+'</span></div>'+(backupResult.otherPortions?'<p class="small muted">'+backupResult.otherPortions+' saved portion(s) belong to the other account. They can restore their own using the same file.</p>':'')+'</div>';
  return '';
}
function backupGroupCount(key,d,s){
  const inside=e=>(!s.from||e.date>=s.from)&&(!s.to||e.date<=s.to);
  if(key==='nutritionHistory')return d.nutritionEntries.filter(inside).length+d.nutritionDays.filter(inside).length;
  if(key==='fitnessHistory')return d.fitnessRecords.filter(inside).length;
  return d[key]===null?0:1;
}
function backupPreviewView(){
  if(!backupDraft||!backupSelection)return '';
  const d=backupDraft,s=backupSelection,locked=backupLocked()?'disabled':'',valid=(!s.from||validDate(s.from))&&(!s.to||validDate(s.to))&&(!s.from||!s.to||s.from<=s.to);
  const selected=s.groups.reduce((sum,key)=>sum+backupGroupCount(key,d,s),0);
  return '<div class="backup-preview"><h3>Review private restore</h3><p class="small muted">Owner matches your signed-in account. Exported '+esc(new Date(d.exportedAt).toLocaleString('en-US'))+'. Select groups below. Only missing records are added; current records and conflicts are kept.</p>'+
    '<div class="backup-group-list">'+PRIVATE_BACKUP_GROUPS.map(([key,label])=>'<label class="backup-choice"><input type="checkbox" data-backup-group="'+key+'" '+(s.groups.includes(key)?'checked':'')+' '+locked+'><span class="grow"><strong>'+esc(label)+'</strong><span class="small muted">'+backupGroupCount(key,d,s)+' saved record(s) in selection</span></span></label>').join('')+'</div>'+
    '<div class="nutrition-form-grid"><label><span class="setting-label small">From date (optional)</span><input id="backup-from" class="field" type="date" value="'+esc(s.from)+'" '+locked+'></label><label><span class="setting-label small">Through date (optional)</span><input id="backup-to" class="field" type="date" value="'+esc(s.to)+'" '+locked+'></label></div><p class="small muted">Date filters apply to nutrition and fitness history only. Added foods reopen an existing day for review.</p>'+
    (!valid?'<p class="small warning">Check the selected date range.</p>':'')+'<div class="nutrition-actions"><button class="button" data-action="backup-private-restore" '+(!backupAvailable()||!valid||!selected?'disabled':'')+'>Restore '+selected+' selected record(s)</button><button class="button secondary" data-action="backup-private-cancel" '+locked+'>Close preview</button></div></div>';
}
function recoverySettingsView(){
  const lock=!backupAvailable()?'disabled':'',busy=backupLocked();
  return '<section class="card setting-group" id="backup-section"><h2>Backup &amp; recovery</h2>'+
    (busy?'<p class="notice" role="status">'+esc(cloudState?.backupMessage||'Preparing backup operation…')+'</p>':!backupAvailable()?'<p class="small muted">Connect and wait for pending changes to synchronize to use recovery.</p>':'')+
    (backupNotice?'<p class="notice" role="status">'+esc(backupNotice)+'</p>':'')+backupResultView()+
    '<div class="backup-subsection"><h3>Shared meal plan</h3><p class="small muted">The new shared backup includes your plan, start date, shopping and cooking checks, and both members’ planned portions. It never includes private profile, nutrition or fitness data.</p>'+
    '<button class="button secondary" data-action="export-plan" '+(busy?'disabled':'')+'>Export meal plan JSON</button><button class="button secondary" data-action="export-backup" '+lock+'>Export shared backup</button>'+
    (!busy&&!backupAvailable()?'<button class="button secondary" data-action="export-cached-backup">Export cached plan &amp; checks (legacy)</button><p class="small muted">Cached backup may be stale and does not include planned portions.</p>':'')+
    '<button class="button secondary" data-action="import" '+lock+'>Import meal plan or shared backup</button><input id="import-input" type="file" accept=".json,application/json" hidden>'+
    '<button class="button secondary" data-action="backup-portions-file" '+lock+'>Restore my portions only</button><input id="backup-portions-input" type="file" accept=".json,application/json" hidden>'+
    '<p class="small muted">Importing a shared backup creates a new rotation, restoring the signed-in member’s portions. The other member signs in and uses Restore my portions only with the same file; existing portions are kept. Older plan and backup files still work.</p>'+
    '</div><div class="backup-subsection"><h3>My private backup</h3><p class="small muted">Export your entire saved profile, preferences, nutrition references, nutrition diary and fitness history. Download only to a trusted device; the JSON contains unencrypted personal data. Restores are limited to the original Google account.</p>'+
    '<button class="button secondary" data-action="backup-private-export" '+lock+'>Export full private backup</button>'+
    '<button class="button secondary" data-action="backup-private-file" '+lock+'>Choose private backup to restore</button><input id="backup-private-input" type="file" accept=".json,application/json" hidden>'+
    backupPreviewView()+'</div>'+
    '<button class="button danger" data-action="restore-default" '+lock+'>Restore original four-week plan</button>'+
    (legacyAvailable?'<div class="legacy-note"><h3>Previous local version</h3><p class="small muted">Your previous local data is preserved. Export it any time; it will not overwrite shared data unless you import it deliberately.</p><button class="button secondary" data-action="export-legacy" '+(busy?'disabled':'')+'>Export previous device backup</button></div>':'')+'</section>';
}
async function downloadBackup(kind){
  if(!backupAvailable())return notify('Connect and wait for changes to synchronize first.');
  if(kind==='private'&&!confirm('Download your full private history as an unencrypted JSON file? Save it only on a trusted device. This may take a moment.'))return;
  const ctx=backupBegin();
  try{
    const data=kind==='private'?await cloud.exportPrivateBackup():await cloud.exportSharedBackup();
    if(!backupCurrent(ctx))return;
    if(kind==='private'&&data.ownerUid!==ctx.uid)throw new Error('Your account changed. No file was downloaded.');
    if(kind==='shared')validatePlan(data.plan);
    const file='meal-planner-'+(kind==='private'?'private':'shared')+'-backup-'+ymd(new Date())+'.json';
    download(file,data);backupSetNotice(kind==='private'?'Full private backup downloaded. Keep the file private.':'Shared backup downloaded, including both members’ saved planned portions.');
  }catch(e){if(backupCurrent(ctx))backupSetNotice('Backup failed: '+(e?.message||'Could not read confirmed data. Reconnect and retry.'));}
  finally{backupEnd(ctx);}
}
async function openPrivateBackup(file){
  if(!file||!backupAvailable())return;
  const ctx=backupBegin();backupDraft=backupSelection=null;
  try{
    if(file.size>50*1024*1024)throw new Error('Private backup is larger than 50 MB.');
    const raw=JSON.parse(await file.text());if(!backupCurrent(ctx))return;
    const checked=cloud.inspectPrivateBackup(raw);
    if(!backupCurrent(ctx)||checked.ownerUid!==ctx.uid)return;
    backupDraft=checked;backupSelection={groups:PRIVATE_BACKUP_GROUPS.map(([key])=>key),from:'',to:''};
    backupSetNotice('Backup validated. No records have been changed.');
  }catch(e){if(backupCurrent(ctx))backupSetNotice('Private backup not opened: '+(e?.message||'Invalid backup file.'));}
  finally{backupEnd(ctx);const i=$('backup-private-input');if(i)i.value='';}
}
async function restorePrivateSelection(){
  if(!backupAvailable()||!backupDraft||!backupSelection)return;
  if(!backupSelection.groups.length||!backupSelection.groups.some(key=>backupGroupCount(key,backupDraft,backupSelection)))return;
  if(!confirm('Restore missing records from the selected private backup? Existing records will not be overwritten or deleted. Restored food entries can reopen existing completed days.'))return;
  const ctx=backupBegin(),data=backupDraft,selection={...backupSelection,groups:[...backupSelection.groups]};
  try{
    const result=await cloud.restorePrivateBackup(data,selection);
    if(!backupCurrent(ctx))return;
    backupSetNotice(result.interrupted?'Restore stopped: '+result.message+' Committed changes remain safe; retry the same file to continue.':'Private restore complete. Existing records and conflicting values were kept.',result);
    if(!result.interrupted)backupDraft=backupSelection=null;
  }catch(e){if(backupCurrent(ctx))backupSetNotice('Restore failed: '+(e?.message||'Could not restore records.'));}
  finally{backupEnd(ctx);}
}
function sharedBackupV3(raw){
  if(!raw||raw.type!==SHARED_BACKUP_TYPE||raw.backupVersion!==3||!raw.state||!validDate(raw.state.startDate)||!Array.isArray(raw.portions))throw new Error('Choose a Version 2.7 shared backup with saved portions.');
  const next=validatePlan(raw.plan);
  const keys=new Set(next.days.flatMap((d,i)=>mealEntries(d,i).map(m=>m.key))),seen=new Set(),members=new Set();
  if(raw.portions.length>1260)throw new Error('Too many portion records.');
  for(const p of raw.portions){
    if(!p||Object.keys(p).length!==3||typeof p.uid!=='string'||!p.uid||p.uid.length>128||p.uid.includes('/')||!keys.has(p.mealKey)||!Number.isInteger(p.quarters)||p.quarters<0||p.quarters>16)throw new Error('Invalid planned portion in backup.');
    const id=p.uid+'_'+p.mealKey;if(seen.has(id))throw new Error('Duplicate planned portion in backup.');
    seen.add(id);members.add(p.uid);
    if(members.size>2)throw new Error('More than two members in backup.');
  }
  return {next,nextState:cleanState(raw.state),rows:raw.portions};
}
async function restoreSharedFile(file,mode='shared'){
  if(!file||!backupAvailable())return;
  const ctx=backupBegin();let fullAttempted=false;
  try{
    if(file.size>3000000)throw new Error('Shared JSON file is larger than 3 MB.');
    const raw=JSON.parse(await file.text());if(!backupCurrent(ctx))return;
    if(raw?.type===PRIVATE_BACKUP_TYPE||raw?.type==='personal-period-report')throw new Error('Private backups and period reports cannot be imported as shared meal plans.');
    const isV3=raw?.type===SHARED_BACKUP_TYPE||raw?.backupVersion===3;
    if(mode==='portions'||isV3){
      const {next,nextState,rows}=sharedBackupV3(raw),own=rows.filter(p=>p.uid===ctx.uid).length;
      if(mode==='portions'){
        if(!confirm('Restore '+own+' saved portions for your account only? Existing portion selections, shared plan and checkmarks will be kept.'))return;
        const result=await cloud.restoreMyPortions(next,nextState.startDate,rows);
        if(!backupCurrent(ctx))return;
        backupSetNotice(result.interrupted?'Portion restore stopped: '+result.message+' Retry the same file.':'Your portions were checked and missing selections restored. Existing selections were kept.',result);
      }else{
        if(!confirm('Replace the shared plan for both users, restore its start date and checkmarks, and seed '+own+' saved portions for your account? The other member must restore their own portions separately. Current rotation progress will be replaced.'))return;
        fullAttempted=true;const result=await cloud.restoreSharedBackup(next,nextState.startDate,seedWeeks(next,nextState),rows);
        if(!backupCurrent(ctx))return;
        backupSetNotice(result.interrupted?'Shared plan restored, but portion restore stopped: '+result.message+' Use Restore my portions only with the same file.':'Shared plan and your planned portions restored. The other member can restore their own with the same file.',result);
      }
    }else{
      const isBackup=raw?.backupVersion===1||raw?.backupVersion===2;
      const next=validatePlan(isBackup?raw.plan:raw);
      const nextState=isBackup?cleanState(raw.state):{...state,checks:{},cooked:{}};
      if(!confirm('Replace the shared plan for both users? '+(isBackup?'The backup restores its start date and shared checkmarks; planned portions reset.':'Current shopping, cooking progress and planned portions will be cleared.')))return;
      // Older imports retain the existing behavior and storage format.
      await cloud.replace(next,nextState.startDate,isBackup?seedWeeks(next,nextState):{});
      if(backupCurrent(ctx))backupSetNotice('Shared plan updated. Both devices will receive it.');
    }
  }catch(e){if(backupCurrent(ctx))backupSetNotice('Import failed: '+(e?.message||'Invalid shared backup.')+(fullAttempted?' Check the active rotation before retrying. If the plan was restored, use Restore my portions only.':''));}
  finally{backupEnd(ctx);for(const id of ['import-input','backup-portions-input']){const input=$(id);if(input)input.value='';}}
}
function settingsView(){
  const u=cloudState?.user;
  const online=cloudState?.online!==false;
  const busy=cloudState?.setupBusy||backupLocked();
  const lock=(!online||busy)?'disabled':'';
  return heading('Settings','Shared meal plan and your preferences')+
    '<div class="stack"><section class="card setting-group"><div class="row between"><div class="grow"><h2>Google account</h2><p class="small muted account-email">'+esc(u?.email||'')+'</p></div><span class="pill" id="settings-sync">'+esc(cloudState?.status||'Connecting')+'</span></div><p class="small muted">Both authorized accounts share shopping, cooking and plan data. Only you can read or change your personal preferences.</p><button class="button secondary" data-action="nav" data-value="profile">My profile</button><button class="button secondary" data-action="sign-out">Sign out</button></section>'+
    '<section class="card setting-group"><h2>Meal rotation</h2><label><span class="setting-label">Shared start date</span><input id="start-date" type="date" class="field" value="'+esc(state.startDate)+'" '+lock+'></label><p class="small muted">Choose a Sunday to align the original cooking days. Changing the date starts a new rotation for both users and clears progress. Plan changes require internet access.</p><button class="button" data-action="save-date" '+lock+'>Save shared start date</button></section>'+
    '<section class="card setting-group"><h2>Your preferences</h2><label><span class="setting-label">Your daily calorie target</span><select class="field" id="target-select" '+(busy?'disabled':'')+'>'+[1900,1950,2000,2050,2100].map(n=>'<option value="'+n+'" '+(n===state.dailyTarget?'selected':'')+'>'+format(n)+' calories</option>').join('')+'</select></label><p class="small muted">Your selected target is a display preference. It does not change portion sizes or grocery quantities.</p>'+plan.preferences.map(x=>'<p>✓ '+esc(x)+'</p>').join('')+'<p class="small muted">Check labels on packaged foods.</p></section>'+
    recoverySettingsView()+
    '<section class="card setting-group"><h2>Install & offline</h2><p>Open the published site in Safari, tap Share → Add to Home Screen, then Add. Sign in and let the shared plan load completely while online on each device.</p><p class="small muted">Grocery and cooking checkmarks and your preferences queue while offline. They sync after reconnecting. Plan changes and first-time sign-in need internet. The browser keeps a local cache for offline use, including saved profile, nutrition and fitness documents. Use only a trusted personal device. Profile, nutrition and fitness edits require internet. Sign out and clear website data for this site when retiring a device.</p><p id="offline-status" class="small muted">'+(online?'Online':'Offline')+' · '+esc(cloudState?.status||'Connecting')+'</p></section></div>';
}
function render(){if(!sharedReady||!plan){renderGate();return;} $('nav').hidden=false;$('settings-btn').hidden=false;nav();CONTENT.innerHTML=({today:todayView,plan:planView,shop:shopView,cook:cookView,recipes:recipesView,nutrition:nutritionView,fitness:fitnessView,progress:progressView,profile:profileView,settings:settingsView}[active])();document.title='Meal Planner · '+({today:'Today',plan:'Plan',shop:'Shopping',cook:'Cooking',recipes:'Recipes',nutrition:'My nutrition',fitness:'My fitness',progress:'My progress',profile:'My profile',settings:'Settings'}[active]);}
function switchTo(tab){if(backupLocked()&&tab!=='settings'){notify('Wait for backup or recovery to finish.');return;}if(tab==='progress'&&progressBusy()){notify('Wait for your private log to finish saving.');return;}active=tab;if(tab==='today'){selectedDay=clamp(dayIndexToday(),0,plan.days.length-1);week=Math.floor(selectedDay/7)}if(tab==='nutrition')watchNutritionDate();if(tab==='fitness')watchFitnessDate();if(tab==='progress')watchProgressDate();render();statusDraw();window.scrollTo(0,0)}
function showRecipe(id,batchKey=''){
  openRecipe=id;openBatchKey=batchKey;
  scaledServings=batchKey?portionPlan().jobs.get(batchKey).servings:recipe(id).servings;
  renderDialog();if(!DIALOG.open)DIALOG.showModal();
}
function renderDialog(){const r=recipe(openRecipe),factor=scaledServings/r.servings,per=recipeNutrition(r),scaled=recipeNutrition(r,scaledServings);
  $('dialog-content').innerHTML='<div class="dialog-inner"><div class="dialog-top"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><div class="small muted">'+esc(r.tag)+'</div><h2 id="dialog-title">'+esc(r.name)+'</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close recipe">'+svg('close')+'</button></div><div class="recipe-meta"><span class="pill">'+r.minutes+' min (estimated)</span><span class="pill">'+format(r.calories)+' cal / portion</span></div><h3>Per original portion</h3>'+macroPills(per)+'<div class="servings-control"><div><strong>Portions: '+portionText(scaledServings)+'</strong><div class="small muted">'+(openBatchKey?'Planned batch: '+portionText(portionPlan().jobs.get(openBatchKey).servings):'Original recipe: '+r.servings)+'</div></div><div class="row"><button aria-label="Decrease portions" data-action="scale" data-value="-1" '+(scaledServings<=(openBatchKey?0:1)?'disabled':'')+'>−</button><button aria-label="Increase portions" data-action="scale" data-value="1" '+(scaledServings>=Math.max(16,openBatchKey?portionPlan().jobs.get(openBatchKey).servings:0)?'disabled':'')+'>+</button></div></div><p class="notice">Temporary scaling is for this recipe view only. Use the scaled ingredient list; instructions and times are for the original batch. Change planned portions on Today to update shopping and cooking.</p><h3>Scaled recipe total · '+format(scaled.calories)+' cal</h3>'+macroPills(scaled)+'<h2>Ingredients</h2><ul class="ingredients">'+r.ingredients.map(i=>'<li><span>'+esc(plan.items[i.item].name)+'</span><span>'+esc(prettyQty(i.quantity*factor,plan.items[i.item].unit))+'</span></li>').join('')+'</ul><h2>Instructions</h2><ol class="steps">'+r.steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ol></div>';
}
function download(name,obj){const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function cleanState(s){
  const out={...DEFAULTS,startDate:defaultStart(),checks:{},cooked:{}};
  if(!s||typeof s!=='object')return out;
  if(validDate(s.startDate))out.startDate=s.startDate;
  out.hideChecked=s.hideChecked===true;
  if([1900,1950,2000,2050,2100].includes(s.dailyTarget))out.dailyTarget=s.dailyTarget;
  for(const field of ['checks','cooked']){
    if(!s[field]||typeof s[field]!=='object')continue;
    for(const [k,v] of Object.entries(s[field]).slice(0,300)){
      if(!/^\d{4}-\d{2}-\d{2}\|\d{1,2}$/.test(k)||!v||typeof v!=='object')continue;
      out[field][k]={};
      for(const [id,c] of Object.entries(v).slice(0,500)){
        if(typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id)&&!['__proto__','prototype','constructor'].includes(id)&&c===true)out[field][k][id]=true;
      }
    }
  }
  return out;
}
async function loadDefault(){const response=await fetch('./meal-plan.json');if(!response.ok)throw new Error('Could not load the bundled meal plan.');return validatePlan(await response.json())}
function seedWeeks(p,st){
  const seed={};
  for(let w=0;w<Math.ceil(p.days.length/7);w++){
    const key=st.startDate+'|'+w;
    const checks=Object.fromEntries(Object.entries(st.checks[key]||{}).filter(([id,v])=>idok(id)&&Object.hasOwn(p.items,id)&&v));
    const validJobs=new Set(p.days.slice(w*7,w*7+7).flatMap((d,i)=>d.cook.map((id,index)=>cookKey(w*7+i,id,index))));
    const cooked=Object.fromEntries(Object.entries(st.cooked[key]||{}).filter(([id,v])=>validJobs.has(id)&&v));
    seed[w]={checks,cooked};
  }
  return seed;
}
function sharedBackup(){return {backupVersion:2,plan,state:{startDate:state.startDate,checks:state.checks,cooked:state.cooked}}}
function exportLegacy(){
  if(!legacy){notify('No previous local data was found.');return;}
  download('meal-planner-v1-backup.json',{backupVersion:1,plan:legacy.plan,state:legacy.state});
  notify('Previous device backup exported.');
}
async function importFile(file){return restoreSharedFile(file,'shared');}
async function copyList(remainingOnly=false){const checked=state.checks[state.startDate+'|'+week]||{},items=quantitiesForWeek().filter(x=>!remainingOnly||!checked[x.id]);if(!items.length){notify('No remaining groceries.');return;}let text='Week '+(week+1)+' shopping list'+(remainingOnly?' (remaining)':'')+'\n'+items.map(x=>(remainingOnly?'':checked[x.id]?'[x] ':'[ ] ')+x.name+' — '+prettyQty(x.qty,x.unit)).join('\n');try{await navigator.clipboard.writeText(text);notify('Shopping list copied.')}catch(e){const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();try{if(!document.execCommand('copy'))throw new Error('copy failed');notify('Shopping list copied.')}catch(e){notify('Copy unavailable. Use the shopping list on screen.')}t.remove()}}
function statusDraw(){
  const p=$('sync-status'),s=cloudState?.status||'Connecting';
  p.textContent=sharedReady?s:'';
  p.className='sync-status '+(s==='Synced'?'synced':s==='Sync issue'?'sync-error':s.startsWith('Offline')?'offline':'');
  p.hidden=!sharedReady;
  const profilePill=$('settings-sync');if(profilePill)profilePill.textContent=s;
  const off=$('offline-status');if(off)off.textContent=(cloudState?.online?'Online':'Offline')+' · '+s;
}
function renderGate(){
  $('nav').hidden=true;$('settings-btn').hidden=true;$('sync-status').hidden=true;
  $('plan-title').textContent='Shared household';
  const phase=cloudState?.phase||'loading',u=cloudState?.user;
  let body='';
  const signOut=u?'<button class="button secondary" data-action="sign-out">Sign out / switch account</button>':'';
  if(phase==='signedOut'){
    body='<div class="auth-badge" aria-hidden="true">🍽️</div><h1>Meals, in sync.</h1><p class="muted">Sign in with an authorized Google account to open your household’s shared meal plan.</p><label class="trust-device"><input id="trust-device" type="checkbox"><span>This is my personal, trusted device. Keep an offline copy here.</span></label><button class="google-button" id="google-login" data-action="sign-in" disabled><span class="google-g" aria-hidden="true">G</span> Continue with Google</button><p class="small muted">Your account stays signed in. First sign-in requires internet.</p>';
  }else if(phase==='setup'){
    body='<div class="auth-badge" aria-hidden="true">🏡</div><h1>Set up your household</h1><p class="muted">Signed in as '+esc(u?.email||'')+'. Only one of you needs to initialize the shared plan.</p>'+
      (legacyAvailable?'<div class="migration-card"><h3>Previous plan found on this device</h3><p class="small muted">'+esc(legacy.plan.title)+' · starts '+esc(legacy.state.startDate)+'</p><button class="button" data-action="seed-legacy" '+(cloudState.setupBusy?'disabled':'')+'>Use my previous plan and checkmarks</button><button class="text-button" data-action="export-legacy">Save a backup first</button></div>':'<p class="small muted">No previous local plan was found here. To migrate checkmarks, open the app on the device and browser context where you used version 1.</p>')+
      '<button class="button '+(legacyAvailable?'secondary':'')+'" data-action="seed-default" '+(cloudState.setupBusy?'disabled':'')+'>Start with the original plan</button>'+signOut;
  }else if(phase==='denied'||phase==='error'||phase==='invalid'){
    body='<div class="auth-badge" aria-hidden="true">🔒</div><h1>'+ (phase==='denied'?'Access restricted':'Unable to load sharing')+'</h1><p class="muted">'+esc(cloudState?.message||'Reconnect and try again.')+'</p>'+(u?'<p class="small muted account-email">'+esc(u.email)+'</p>':'')+'<button class="button" data-action="retry-cloud">Retry</button>'+signOut;
  }else{
    body='<div class="auth-badge" aria-hidden="true">🍽️</div><h1>Connecting to your household</h1><p class="muted">'+esc(cloudState?.message||'Opening your saved account and shared plan…')+'</p><div class="auth-spinner" aria-hidden="true"></div><button class="button secondary" data-action="reload">Reload</button>'+signOut;
  }
  if(uiError)body+='<p class="auth-error" role="alert">'+esc(uiError)+'</p>';
  CONTENT.innerHTML='<section class="card auth-card">'+body+'</section>';
}
function receiveCloud(next){
  const previous=cloudState;cloudState=next;
  if(previous?.user?.uid!==next.user?.uid||next.phase!=='ready')resetProfileForm();
  if(previous?.user?.uid!==next.user?.uid||['signedOut','denied','error','invalid'].includes(next.phase))resetNutritionUI();
  if(previous?.user?.uid!==next.user?.uid||['signedOut','denied','error','invalid'].includes(next.phase))resetFitnessUI();
  if(previous?.user?.uid!==next.user?.uid||['signedOut','denied','error','invalid'].includes(next.phase))resetProgressUI();
  if(previous?.user?.uid!==next.user?.uid||['signedOut','denied','error','invalid'].includes(next.phase))resetBackupUI();
  if(next.phase!=='ready'){
    if(DIALOG.open)DIALOG.close();
    sharedReady=false;plan=null;recipes=new Map();rotationId='';portionMemo=null;portionFingerprint='';dataFingerprint='';prefsFingerprint='';signedInUid='';state={...DEFAULTS,checks:{},cooked:{}};
    // Avoid re-rendering the trust checkbox due to status-only changes.
    if(!previous||previous.phase!==next.phase||previous.setupBusy!==next.setupBusy||previous.message!==next.message||previous.user?.uid!==next.user?.uid)renderGate();
    return;
  }
  const isNew=!sharedReady||rotationId!==next.meta.rotationId||signedInUid!==next.user?.uid;
  try{
    if(isNew){
      const p=validatePlan(JSON.parse(next.meta.planJson));
      if(!validDate(next.meta.startDate)||Math.ceil(p.days.length/7)!==next.meta.weekCount)throw new Error('Shared start date or week count is invalid.');
      if(DIALOG.open)DIALOG.close();
      setPlan(p);rotationId=next.meta.rotationId;signedInUid=next.user?.uid||'';
      state={...DEFAULTS,startDate:next.meta.startDate,checks:{},cooked:{}};
      selectedDay=clamp(dayIndexToday(),0,plan.days.length-1);week=Math.floor(selectedDay/7);
      active=(['profile','nutrition','fitness','progress'].includes(active)||(active==='settings'&&backupLocked()))&&signedInUid===previous?.user?.uid?active:'today';sharedReady=true;uiError='';
    }
    const data=JSON.stringify(next.weeks),pref=JSON.stringify(next.prefs),portion=JSON.stringify(next.portions||[]);
    let changed=isNew;
    if(isNew||portion!==portionFingerprint||previous?.portionStatus!==next.portionStatus||previous?.portionError!==next.portionError){
      portionMemo=null;portionFingerprint=portion;
      if(['today','plan','shop','cook','nutrition'].includes(active))changed=true;
      if(DIALOG.open&&openBatchKey&&portionPlan().jobs.has(openBatchKey)){
        // Keep the currently displayed batch in sync with planned portions.
        scaledServings=portionPlan().jobs.get(openBatchKey).servings;renderDialog();
      }
    }
    if(isNew||data!==dataFingerprint){
      state.checks={};state.cooked={};
      for(const [w,v] of Object.entries(next.weeks)){
        const k=state.startDate+'|'+w;
        state.checks[k]=v.checks;state.cooked[k]=v.cooked;
      }
      dataFingerprint=data; if(['shop','cook','today'].includes(active))changed=true;
    }
    if(isNew||pref!==prefsFingerprint){
      const raw=next.prefs.dailyTarget;
      state.dailyTarget=[1900,1950,2000,2050,2100].includes(raw)?raw:2000;
      state.hideChecked=next.prefs.hideChecked;prefsFingerprint=pref;
      if(['shop','today','settings'].includes(active))changed=true;
    }
    if(previous?.online!==next.online||previous?.setupBusy!==next.setupBusy||previous?.pending!==next.pending||previous?.backupBusy!==next.backupBusy||previous?.backupMessage!==next.backupMessage){
      if(active==='settings')changed=true;
    }
    if(active==='profile'&&(previous?.online!==next.online||
      previous?.personalStatus!==next.personalStatus||previous?.personalSaving!==next.personalSaving||
      previous?.personalExists!==next.personalExists||previous?.personalError!==next.personalError||
      JSON.stringify(previous?.personal)!==JSON.stringify(next.personal)))changed=true;
    if(active==='nutrition'&&(previous?.online!==next.online||previous?.nutritionStatus!==next.nutritionStatus||
      previous?.nutritionError!==next.nutritionError||previous?.nutritionSaving!==next.nutritionSaving||
      previous?.nutritionGoalsStatus!==next.nutritionGoalsStatus||previous?.nutritionGoalsError!==next.nutritionGoalsError||
      previous?.goalsSaving!==next.goalsSaving||JSON.stringify(previous?.nutritionEntries)!==JSON.stringify(next.nutritionEntries)||
      JSON.stringify(previous?.nutritionDays)!==JSON.stringify(next.nutritionDays)||JSON.stringify(previous?.nutritionGoals)!==JSON.stringify(next.nutritionGoals)))changed=true;
    if(active==='fitness'&&(previous?.online!==next.online||previous?.fitnessStatus!==next.fitnessStatus||
      previous?.fitnessError!==next.fitnessError||previous?.fitnessSaving!==next.fitnessSaving||
      JSON.stringify(previous?.fitnessRange)!==JSON.stringify(next.fitnessRange)||
      JSON.stringify(previous?.fitnessRows)!==JSON.stringify(next.fitnessRows)||
      JSON.stringify(previous?.personal)!==JSON.stringify(next.personal)))changed=true;
    if(active==='progress'){
      const keys=['online','nutritionStatus','nutritionError','nutritionSaving','nutritionRange','nutritionEntries','nutritionDays','nutritionGoalsStatus','nutritionGoals','goalsSaving','fitnessStatus','fitnessError','fitnessSaving','fitnessRange','fitnessRows','personal'];
      if(keys.some(k=>JSON.stringify(previous?.[k])!==JSON.stringify(next[k])))changed=true;
    }
    if(changed)render();
    statusDraw();
  }catch(e){
    sharedReady=false;plan=null;recipes=new Map();rotationId='';cloudState={...next,phase:'invalid',message:e.message};renderGate();
  }
}
function actionError(e){uiError=e?.message||String(e);if(!sharedReady)renderGate();notify(uiError)}
function queued(promise){if(promise?.catch)promise.catch(()=>{});}
async function seed(useLegacy){
  const p=useLegacy?legacy.plan:bundled,st=useLegacy?legacy.state:cleanState(null);
  if(!confirm(useLegacy?'Initialize the shared household with this device’s previous plan and checkmarks?':'Initialize the shared household with the original four-week plan?'))return;
  try{await cloud.initialize(p,st.startDate,useLegacy?seedWeeks(p,st):{});notify('Household created. The other user can now sign in.');}
  catch(e){actionError(e)}
}
document.addEventListener('click',async(e)=>{
  const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,v=el.dataset.value;
  try{
    if(backupLocked()&&!['reload'].includes(a)){notify('Wait for backup or recovery to finish.');return;}
    switch(a){
      case 'sign-in':uiError='';el.disabled=true;el.textContent='Opening Google…';await cloud?.signIn();if(cloudState?.phase==='signedOut')renderGate();return;
      case 'sign-out':uiError='';await cloud?.signOut();return;
      case 'retry-cloud':uiError='';if(cloud)cloud.retry();else location.reload();return;
      case 'reload':location.reload();return;
      case 'seed-legacy':if(legacyAvailable)await seed(true);return;
      case 'seed-default':await seed(false);return;
      case 'export-legacy':exportLegacy();return;
    }
    if(!sharedReady)return;
    switch(a){
      case 'nav':switchTo(v);break;
      case 'nut-from-today':{const date=ymd(dateOf(selectedDay));if(date<=ymd(new Date())){active='nutrition';nutritionTab='day';changeNutritionDate(date);window.scrollTo(0,0);}break;}
      case 'progress-period':if(['week','month'].includes(v))changeProgressDate(progressDate,v);break;
      case 'progress-prev':shiftProgressPeriod(-1);break;
      case 'progress-next':shiftProgressPeriod(1);break;
      case 'progress-today':changeProgressDate(ymd(new Date()));break;
      case 'progress-retry':if(['nutrition','fitness'].includes(v)){watchProgressDate(v);render();}break;
      case 'progress-nutrition':progressOpenLog('nutrition',v,progressPeriod);break;
      case 'progress-fitness':progressOpenLog('fitness',v,progressPeriod);break;
      case 'progress-open-nut':progressOpenLog('nutrition',v);break;
      case 'progress-open-fit':progressOpenLog('fitness',v);break;
      case 'progress-checkin':progressOpenLog('fitness',v,'week');break;
      case 'progress-export':progressExport(v);break;
      case 'fit-prev':changeFitnessDate(shiftNutritionDate(fitnessDate,-1));break;
      case 'fit-next':changeFitnessDate(shiftNutritionDate(fitnessDate,1));break;
      case 'fit-today':changeFitnessDate(ymd(new Date()));break;
      case 'fit-tab':if(['day','week','month'].includes(v))changeFitnessDate(fitnessDate,v);break;
      case 'fit-open-day':changeFitnessDate(v,'day');break;
      case 'fit-retry':watchFitnessDate(true);render();break;
      case 'fit-add':openFitnessEditor(v);break;
      case 'fit-edit':{const e=fitnessRecord(v);if(e)openFitnessEditor(e.kind,e);break;}
      case 'fit-delete':{
        const e=fitnessRecord(v);
        if(e&&fitnessCanEdit()&&confirm('Delete this private fitness record?')){
          const editor=fitnessEditor?.id===e.id?fitnessEditor:null;
          await fitnessMutation(cloud.mutateFitness(e.id,null,e),editor);
        }break;
      }
      case 'fit-cancel':if(!cloudState?.fitnessSaving){fitnessEditor=fitnessDraft=null;fitnessNotice='';render();}break;
      case 'nut-prev':changeNutritionDate(shiftNutritionDate(nutritionDate,-1));break;
      case 'nut-next':changeNutritionDate(shiftNutritionDate(nutritionDate,1));break;
      case 'nut-today':changeNutritionDate(ymd(new Date()));break;
      case 'nut-tab':if(['day','week','month'].includes(v)){nutritionTab=v;render();}break;
      case 'nut-open-day':nutritionTab='day';changeNutritionDate(v);break;
      case 'nut-retry':watchNutritionDate(true);render();break;
      case 'nut-add':if(!nutritionRows().some(e=>e.source==='total'))openNutritionEditor('manual');break;
      case 'nut-total':openNutritionEditor('total',nutritionRows().find(e=>e.source==='total')||null);break;
      case 'nut-edit':{const e=nutritionEntry(v);if(e)openNutritionEditor(e.source,e);break;}
      case 'nut-delete':{
        const entry=nutritionEntry(v);
        if(entry&&entry.date===nutritionDate&&nutritionCanEdit()&&confirm('Delete this private nutrition entry?')){
          const date=nutritionDate;await nutritionMutation(cloud.mutateNutritionEntry(date,entry.id,null,entry),date,()=>{if(nutritionEditing?.id===entry.id)nutritionEditing=nutritionDraft=null;});
        }break;
      }
      case 'nut-cancel-edit':nutritionEditing=nutritionDraft=null;nutritionNotice='';render();break;
      case 'nut-log-plan':{
        const m=plannedMealsForDate(nutritionDate).find(m=>m.key===v);
        if(!m||!nutritionCanEdit()||nutritionRows().some(e=>e.source==='total'))break;
        const date=nutritionDate,id=plannedEntryId(date,m);
        if(nutritionEntry(id)){notify('Already logged. Edit the existing food entry.');break;}
        await nutritionMutation(cloud.mutateNutritionEntry(date,id,plannedEntry(date,m,actualQuarters(m)),null),date);
        break;
      }
      case 'nut-complete':{
        if(!nutritionCanEdit())break;
        const date=nutritionDate;await nutritionMutation(cloud.setNutritionComplete(date,v==='true',nutritionDay(date).revision),date);break;
      }
      case 'nut-edit-goals':{
        if(cloudState?.nutritionGoalsStatus==='ready'&&cloudState.nutritionGoals){
          nutritionGoalBase={...cloudState.nutritionGoals};nutritionGoalDraft={...nutritionGoalBase};nutritionNotice='';render();
        }break;
      }
      case 'nut-cancel-goals':nutritionGoalDraft=nutritionGoalBase=null;nutritionNotice='';render();break;

      case 'retry-profile':resetProfileForm();cloud.retryPersonal();break;
      case 'reset-profile':resetProfileForm();render();break;
      case 'day':selectedDay=Number(v);active='today';render();window.scrollTo(0,0);break;
      case 'week':week=Number(v);render();break;
      case 'prev':case 'next':selectedDay=clamp(selectedDay+(a==='next'?1:-1),0,plan.days.length-1);week=Math.floor(selectedDay/7);render();break;
      case 'jump-today':switchTo('today');break;
      case 'recipe':showRecipe(v);break;
      case 'batch-recipe':{const j=portionPlan().jobs.get(v);if(j)showRecipe(j.id,v);break;}
      case 'retry-portions':cloud.retryPortions();break;
      case 'close-dialog':DIALOG.close();break;
      case 'scale':scaledServings=clamp(scaledServings+Number(v),openBatchKey?0:1,Math.max(16,openBatchKey?portionPlan().jobs.get(openBatchKey).servings:0));renderDialog();break;
      case 'filter':recipeFilter=v;render();break;
      case 'hide-checked':queued(cloud.setPreference({hideChecked:!state.hideChecked}));break;
      case 'reset-checks':if(confirm('Clear this week’s shared grocery checkmarks for both users?'))queued(cloud.resetWeek(week,quantitiesForWeek().map(x=>x.id)));break;
      case 'copy-list':await copyList();break;
      case 'copy-remaining':await copyList(true);break;
      case 'save-date':{
        const date=$('start-date').value;
        if(!validDate(date)){notify('Choose a valid date.');break;}
        if(date===state.startDate){notify('Start date is unchanged.');break;}
        if(confirm('Start a new shared rotation and clear current grocery, cooking and planned portion selections for both users?')){
          await cloud.replace(plan,date,{});notify('Shared start date updated.');
        }break;
      }
      case 'export-plan':download('meal-plan.json',plan);notify('Meal plan exported.');break;
      case 'export-backup':await downloadBackup('shared');break;
      case 'export-cached-backup':if(confirm('Download the currently displayed cached plan and checks? This legacy backup may be stale and does not include planned portions.')){download('meal-planner-cached-backup.json',sharedBackup());notify('Cached plan and checks exported.');}break;
      case 'backup-private-export':await downloadBackup('private');break;
      case 'backup-private-file':$('backup-private-input').click();break;
      case 'backup-portions-file':$('backup-portions-input').click();break;
      case 'backup-private-restore':await restorePrivateSelection();break;
      case 'backup-private-cancel':backupDraft=backupSelection=null;backupNotice='';backupResult=null;render();break;
      case 'import':$('import-input').click();break;
      case 'restore-default':if(confirm('Restore the original four-week plan and clear shared checkmarks and planned portions for both users?')){await cloud.replace(bundled,state.startDate,{});notify('Original shared plan restored.');}break;
    }
  }catch(e){actionError(e)}
});
document.addEventListener('change',e=>{
  if(e.target.id==='trust-device'){const b=$('google-login');if(b)b.disabled=!e.target.checked;return;}
  if(!sharedReady)return;
  try{
    if(backupLocked())return;
    if(e.target.id==='backup-private-input'){openPrivateBackup(e.target.files[0]);}
    else if(e.target.id==='backup-portions-input'){restoreSharedFile(e.target.files[0],'portions');}
    else if(e.target.id==='backup-from'||e.target.id==='backup-to'){if(backupSelection){backupSelection[e.target.id==='backup-from'?'from':'to']=e.target.value;render();}}
    else if(e.target.matches?.('[data-backup-group]')){if(backupSelection){const key=e.target.dataset.backupGroup;if(PRIVATE_BACKUP_GROUPS.some(([k])=>k===key)){backupSelection.groups=backupSelection.groups.filter(k=>k!==key);if(e.target.checked)backupSelection.groups.push(key);render();}}}
    else if(e.target.id==='progress-date')changeProgressDate(e.target.value);
    else if(e.target.id==='progress-trend'){if(PROGRESS_TRENDS.some(([key])=>key===e.target.value)){progressTrend=e.target.value;render();}}
    else if(e.target.id==='progress-exercise'){progressExercise=e.target.value;render();}
    else if(e.target.id==='fitness-date')changeFitnessDate(e.target.value);
    else if(e.target.id==='fit-template-session'||e.target.id==='fit-template-exercise'){
      if(fitnessEditor&&fitnessCanEdit()&&e.target.value){captureFitnessDraft();const key=e.target.id==='fit-template-exercise'?'exercise':fitnessEditor.kind==='strength'?'workout':'planned';fitnessDraft[key]=e.target.value;render();}
    }
    else if(e.target.id==='nutrition-date'){changeNutritionDate(e.target.value);}
    else if(e.target.matches('[data-nut-portion]')){nutritionPortions[e.target.dataset.nutPortion]=Number(e.target.value);render();}
    else if(e.target.matches('[data-portion]')){
      queued(cloud.setPortion(e.target.dataset.portion,Number(e.target.value)));
    }else if(e.target.matches('[data-shop]')){
      const id=e.target.dataset.shop,w=week;
      queued(cloud.setCheck(w,id,e.target.checked));
    }else if(e.target.matches('[data-cooked]')){
      queued(cloud.setCooked(week,e.target.dataset.cooked,e.target.checked));
    }else if(e.target.id==='target-select'){
      queued(cloud.setPreference({dailyTarget:Number(e.target.value)}));
    }else if(e.target.id==='import-input')importFile(e.target.files[0]);
    else if(e.target.closest?.('#fitness-form'))captureFitnessDraft();
    else if(e.target.closest?.('#nutrition-entry-form'))captureNutritionDraft();
    else if(e.target.closest?.('#nutrition-goals-form'))captureNutritionGoals();
    else if(e.target.closest?.('#personal-profile-form'))captureProfileDraft();
  }catch(err){actionError(err);render();}
});
function captureProfileDraft(){
  if(!sharedReady||active!=='profile'||!cloudState?.personal||!$('personal-profile-form'))return;
  if(!profileBase)profileBase={...cloudState.personal};
  profileDraft=readProfileForm();profileNotice='';
  if($('personal-profile-pill'))$('personal-profile-pill').textContent='Unsaved';
  if($('personal-profile-status'))$('personal-profile-status').textContent='You have unsaved changes.';
}
document.addEventListener('input',e=>{
  if(sharedReady&&e.target.id==='recipe-search'){search=e.target.value;$('recipe-results').innerHTML=recipeTiles()}
  else if(e.target.closest?.('#fitness-form'))captureFitnessDraft();
    else if(e.target.closest?.('#nutrition-entry-form'))captureNutritionDraft();
  else if(e.target.closest?.('#nutrition-goals-form'))captureNutritionGoals();
  else if(e.target.closest?.('#personal-profile-form'))captureProfileDraft();
});
document.addEventListener('submit',async e=>{
  if(e.target.id==='fitness-form'){
    e.preventDefault();
    if(!sharedReady||active!=='fitness'||!fitnessCanEdit()||!fitnessEditor)return;
    try{
      captureFitnessDraft();const editor=fitnessEditor,data=fitnessFormData();
      await fitnessMutation(cloud.mutateFitness(editor.id,data,editor.base),editor);
    }catch(error){fitnessNotice=error.message;render();}
    return;
  }
  if(e.target.id==='nutrition-entry-form'){
    e.preventDefault();
    if(!sharedReady||active!=='nutrition'||!nutritionCanEdit()||!nutritionEditing)return;
    try{
      captureNutritionDraft();
      const editor=nutritionEditing,draft=nutritionDraft,date=editor.date;
      const data={date,source:editor.source,slot:editor.slot,name:draft.name,category:draft.category,quantity:draft.quantity,
        ...Object.fromEntries(NUTRIENT_FIELDS.map(([key])=>[key,nutritionValue('nut-'+key)])),notes:draft.notes};
      await nutritionMutation(cloud.mutateNutritionEntry(date,editor.id,data,editor.base),date,()=>{if(nutritionEditing===editor)nutritionEditing=nutritionDraft=null;});
    }catch(error){nutritionNotice=error.message;render();}
    return;
  }
  if(e.target.id==='nutrition-goals-form'){
    e.preventDefault();
    if(!sharedReady||active!=='nutrition'||!nutritionGoalDraft||!nutritionGoalBase||cloudState?.goalsSaving)return;
    try{
      captureNutritionGoals();
      const data=Object.fromEntries(NUTRIENT_FIELDS.map(([key])=>[key,nutritionValue('nut-goal-'+key)]));
      await nutritionMutation(cloud.saveNutritionGoals(data,nutritionGoalBase),nutritionDate,()=>{nutritionGoalDraft=nutritionGoalBase=null;});
    }catch(error){nutritionNotice=error.message;render();}
    return;
  }
  if(e.target.id!=='personal-profile-form')return;
  e.preventDefault();
  if(!sharedReady||active!=='profile'||!cloudState?.personal||cloudState.personalSaving)return;
  captureProfileDraft();
  if(!profileDraft||!profileBase)return;
  const uid=cloudState.user.uid;
  try{
    await cloud.savePersonal(profileDraft,profileBase);
    if(!sharedReady||cloudState.user?.uid!==uid)return;
    resetProfileForm();if(active==='profile')render();notify('Profile saved.');
  }catch(error){
    if(!sharedReady||cloudState.user?.uid!==uid)return;
    profileNotice=error?.message||'Your profile was not saved.';
    if(active==='profile')render();notify('Profile not saved.');
  }
});
$('settings-btn').addEventListener('click',()=>{if(sharedReady)switchTo('settings')});
DIALOG.addEventListener('click',e=>{if(e.target===DIALOG){const rect=DIALOG.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)DIALOG.close()}});
async function primeWorker(){
  if(!('serviceWorker'in navigator))return;
  try{
    const registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
    // Ensure the new worker claims the page before fetching Firebase modules,
    // including when an installed v1 service worker is still controlling it.
    function correctVersion(){
      const worker=navigator.serviceWorker.controller;
      if(!worker)return Promise.resolve(false);
      return new Promise(resolve=>{
        const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(false)},250);
        channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data==='meal-planner-v2.7.0')};
        try{worker.postMessage('GET_VERSION',[channel.port2])}catch{clearTimeout(timer);resolve(false)}
      });
    }
    if(!await correctVersion()){
      if(navigator.onLine)registration.update().catch(()=>{});
      await new Promise(resolve=>{
        const timer=setTimeout(done,6500);
        function done(){clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',done);resolve()}
        navigator.serviceWorker.addEventListener('controllerchange',done);
        correctVersion().then(ok=>{if(ok)done()});
      });
    }
    navigator.serviceWorker.controller?.postMessage('WARM_SDK');
  }catch{/* The online app can still operate if the shell cannot be cached. */}
}
(async()=>{
  renderGate();
  try{
    await primeWorker();
    bundled=await loadDefault();
    const oldState=read(KEY),oldPlan=read(customKey);
    legacyAvailable=Boolean(oldState||oldPlan);
    let localPlan=bundled;
    if(oldPlan){try{localPlan=validatePlan(oldPlan)}catch{notify('The previous imported plan was invalid. The original is available.');}}
    if(legacyAvailable)legacy={plan:localPlan,state:cleanState(oldState)};
    const {makeCloud}=await import('./firebase-sync.js?v=2.7.0');
    cloud=await makeCloud({onChange:receiveCloud,onError:msg=>{uiError=msg;notify(msg);if(!sharedReady)renderGate();}});
  }catch(e){
    cloudState={phase:'error',message:'Could not load Firebase or the app files. Check your connection and reload. '+e.message};renderGate();
  }
})();
