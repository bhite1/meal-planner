'use strict';
const $=(id)=>document.getElementById(id);
const CONTENT=$('content'), DIALOG=$('recipe-dialog');
const KEY='meal-planner.state.v1', customKey='meal-planner.plan.v1';
const DEFAULTS={startDate:'',checks:{},hideChecked:false};
let state={...DEFAULTS},plan,recipes=new Map(),active='today',selectedDay=0,week=0,recipeFilter='main',search='',openRecipe='',scaledServings=1,toastTimer;
const icons={
  today:'<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  plan:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2m4 0h2M8 17h2"/>',
  shop:'<path d="M3 4h2l3 12h11l2-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  cook:'<path d="M7 14c-2.6 0-4-1.7-4-4a4 4 0 0 1 5.5-3.7 4 4 0 0 1 7 0A4 4 0 1 1 17 14v6H7zM7 17h10"/>',
  recipes:'<path d="M5 3h13a1 1 0 0 1 1 1v17H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3m-3 15a3 3 0 0 1 3-3h13M8 7h6m-6 4h6"/>',
  previous:'<path d="m14 18-6-6 6-6"/>',
  next:'<path d="m10 6 6 6-6 6"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>'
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
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){notify('Device storage is unavailable. Export a backup to keep changes.');return false}}
function read(key){try{return JSON.parse(localStorage.getItem(key)||'null')}catch(e){return null}}
function idok(x){return typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','prototype','constructor'].includes(x)}
function validDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(parseDate(x).getTime())&&ymd(parseDate(x))===x}
function validatePlan(p){
  const fail=(s)=>{throw new Error(s)};
  if(!p||p.schemaVersion!==1||typeof p.title!=='string'||!p.title.trim()||p.title.length>160||p.household!==2)fail('Use a version 1 plan for a household of two.');
  if(!p.items||typeof p.items!=='object'||Array.isArray(p.items))fail('Missing ingredient catalog.');
  const entries=Object.entries(p.items);if(!entries.length||entries.length>500)fail('Ingredient catalog must contain 1–500 entries.');
  for(const [id,i] of entries){if(!idok(id)||!i||!['name','unit','category'].every(k=>typeof i[k]==='string'&&i[k].trim()&&i[k].length<=150)||!Number.isFinite(i.kcalPerUnit)||i.kcalPerUnit<0)fail('Invalid ingredient: '+id)}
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
function setPlan(p){plan=validatePlan(p);recipes=new Map(plan.recipes.map(r=>[r.id,r]));$('plan-title').textContent=plan.title;week=clamp(week,0,Math.ceil(plan.days.length/7)-1);selectedDay=clamp(selectedDay,0,plan.days.length-1)}
function recipe(id){return recipes.get(id)}
function dailyCal(d){return [d.breakfast,d.lunch,d.dinner,...d.snacks].reduce((a,id)=>a+recipe(id).calories,0)}
function weekDays(){return plan.days.slice(week*7,week*7+7)}
function weekRange(){return dateLabel(dateOf(week*7),{month:'short',day:'numeric'})+' – '+dateLabel(dateOf(Math.min(week*7+6,plan.days.length-1)),{month:'short',day:'numeric'})}
function weekTabs(){return '<div class="week-tabs" style="grid-template-columns:repeat('+Math.ceil(plan.days.length/7)+',minmax(0,1fr))" aria-label="Choose week">'+Array.from({length:Math.ceil(plan.days.length/7)},(_,i)=>'<button data-action="week" data-value="'+i+'" class="'+(week===i?'active':'')+'" aria-pressed="'+(week===i)+'">Week '+(i+1)+'</button>').join('')+'</div>'}
function nav(){const tabs=[['today','Today'],['plan','Plan'],['shop','Shop'],['cook','Cook'],['recipes','Recipes']];$('nav').innerHTML=tabs.map(([id,label])=>'<button class="nav-btn '+(active===id?'active':'')+'" data-action="nav" data-value="'+id+'" '+(active===id?'aria-current="page"':'')+'>'+svg(id)+'<span>'+label+'</span></button>').join('')}
function heading(title,sub,action=''){return '<div class="page-heading"><div><h1>'+esc(title)+'</h1>'+(sub?'<p class="muted small">'+esc(sub)+'</p>':'')+'</div>'+action+'</div>'}
function dateNav(){let t=dayIndexToday();return '<div class="day-nav"><button class="icon-button" data-action="prev" aria-label="Previous day" '+(selectedDay===0?'disabled':'')+'>'+svg('previous')+'</button><div class="date">'+esc(dateLabel(dateOf(selectedDay),{weekday:'long',month:'short',day:'numeric'}))+'<br><span class="small muted">Week '+(Math.floor(selectedDay/7)+1)+' · Day '+(selectedDay+1)+(selectedDay===t?' · Today':'')+'</span></div><button class="icon-button" data-action="next" aria-label="Next day" '+(selectedDay===plan.days.length-1?'disabled':'')+'>'+svg('next')+'</button></div>'}
function mealRow(id,label){let r=recipe(id);return '<button class="meal-row" data-action="recipe" data-value="'+esc(id)+'"><div class="emoji" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><span class="label">'+esc(label)+'</span><strong>'+esc(r.name)+'</strong></div><div class="cals">'+format(r.calories)+'<br><span class="small muted">cal</span></div><span class="chev" aria-hidden="true">›</span></button>'}
function todayView(){let d=plan.days[selectedDay],cal=dailyCal(d),ok=cal>=1900&&cal<=2100,t=dayIndexToday();
  const action=t>=0&&t<plan.days.length&&t!==selectedDay?'<button class="button secondary" data-action="jump-today">Today</button>':'';
  return heading('Daily meals','Your plan for two · calories per person',action)+dateNav()+
    (t<0?'<p class="notice">Your plan starts '+esc(dateLabel(dateOf(0),{weekday:'long',month:'long',day:'numeric'}))+'. You can browse it now or change the start date in Settings.</p>':t>=plan.days.length?'<p class="notice">This rotation has ended. Change the start date or import a new plan in Settings.</p>':'')+
    '<div class="two-col"><div class="stack"><section class="hero"><div class="hero-top"><div><div class="small">Daily calorie budget</div><div class="stat">'+format(cal)+' <span class="small">cal</span></div></div><span class="pill">'+(ok?'In target range':'Outside target')+'</span></div><div class="progress"><span style="width:'+Math.min(cal/2100*100,100)+'%"></span></div><div class="row between small"><span>Target 1,900–2,100</span><span>'+format(cal*2)+' for two</span></div></section>'+
    (d.cook.length?'<div class="callout"><div class="symbol" aria-hidden="true">🍳</div><div class="grow"><h3>Cooking day</h3><p class="small">'+esc(d.cook.map(id=>recipe(id).name).join(' · '))+' · '+d.cook.reduce((a,id)=>a+recipe(id).servings,0)+' portions</p></div><button class="button soft" data-action="recipe" data-value="'+esc(d.cook[0])+'">Cook ›</button></div>':'<div class="callout"><div class="symbol" aria-hidden="true">🥡</div><div class="grow"><h3>Leftovers day</h3><p class="small">Reheat your prepared meals; no batch cooking.</p></div></div>')+
    '<p class="notice">Calorie estimates are planning values, not exact label calculations. Check your product labels and adjust portions to your needs.</p></div>'+
    '<section class="card meal-list">'+mealRow(d.breakfast,'Breakfast')+mealRow(d.lunch,'Lunch')+mealRow(d.dinner,'Dinner')+d.snacks.map((id,i)=>mealRow(id,d.snacks.length>1?'Snack '+(i+1):'Snack')).join('')+'</section></div>';
}
function planView(){const ds=weekDays(),avg=Math.round(ds.reduce((a,d)=>a+dailyCal(d),0)/ds.length),sessions=ds.reduce((a,d)=>a+d.cook.length,0);
  return heading('Meal plan','Four-week rotation · '+weekRange())+weekTabs()+
  '<div class="card row between"><div><div class="small muted">Daily average / person</div><h2>'+format(avg)+' cal</h2></div><div><div class="small muted">Cooking sessions</div><h2>'+sessions+' this week</h2></div></div>'+
  '<div class="section-head"><h2>Week '+(week+1)+'</h2><span class="small muted">Tap a day for details</span></div><div class="days-grid">'+ds.map((d,i)=>{const n=week*7+i,dt=dateOf(n);return '<button class="day-card '+(n===dayIndexToday()?'active':'')+'" data-action="day" data-value="'+n+'"><div class="day-date"><span>'+esc(dateLabel(dt,{weekday:'short'}))+'</span><strong>'+dt.getDate()+'</strong></div><div><div class="day-main">'+esc(recipe(d.dinner).name)+'</div><div class="day-meta">'+(d.cook.length?'Cooking · '+d.cook.map(id=>recipe(id).minutes+' min').join(' + '):'Leftovers')+' · '+esc(recipe(d.breakfast).name)+'</div></div><div class="day-cal">'+format(dailyCal(d))+' cal</div></button>'}).join('')+'</div>';
}
function quantitiesForWeek(){
  const totals=new Map();
  function add(id,count){let r=recipe(id);for(const ing of r.ingredients){const q=ing.quantity*count/r.servings;totals.set(ing.item,(totals.get(ing.item)||0)+q)}}
  for(const day of weekDays()){for(const id of day.cook)add(id,recipe(id).servings);add(day.breakfast,plan.household);for(const id of day.snacks)add(id,plan.household)}
  return Array.from(totals,([id,qty])=>({id,qty,...plan.items[id]}));
}
function prettyQty(q,unit){q=Math.round(q*1000)/1000;let whole=Math.floor(q),frac=q-whole;const glyphs=[[.125,'⅛'],[.25,'¼'],[1/3,'⅓'],[.375,'⅜'],[.5,'½'],[.625,'⅝'],[2/3,'⅔'],[.75,'¾'],[.875,'⅞']];let matched=glyphs.find(([v])=>Math.abs(v-frac)<.006);let num=matched?(whole?whole+' ':'')+matched[1]:Number(q.toFixed(2)).toString();
  if(unit==='each')return num;
  let label=unit;if(q>1&&['can','cup','slice','clove','scoop','pint','head'].includes(unit))label+='s';
  return num+' '+label;
}
function shopView(){const list=quantitiesForWeek(),key=state.startDate+'|'+week,checked=state.checks[key]||{},done=list.filter(x=>checked[x.id]).length;
  const categories=['Meat & seafood','Produce','Grains & bread','Canned & jarred','Refrigerated & alternatives','Pantry & snacks','Seasonings'];
  for(const x of list)if(!categories.includes(x.category))categories.push(x.category);
  return heading('Shopping list','For two people · '+weekRange())+weekTabs()+
  '<section class="card shopping-summary"><div class="grow"><div class="small muted">Groceries checked</div><strong id="shop-count">'+done+' / '+list.length+'</strong><div class="progress" style="margin:6px 0;background:var(--soft)"><span id="shop-progress" style="width:'+100*done/list.length+'%;background:var(--accent)"></span></div></div><button class="button secondary" data-action="reset-checks">Reset</button></section>'+
  '<div class="row between" style="margin:10px 0"><button class="text-button" data-action="hide-checked">'+(state.hideChecked?'Show all items':'Hide checked items')+'</button><button class="text-button" data-action="copy-list">Copy list</button></div>'+
  categories.map(c=>{const rows=list.filter(x=>x.category===c&&(!state.hideChecked||!checked[x.id])).sort((a,b)=>a.name.localeCompare(b.name));if(!rows.length)return '';return '<div class="section-head"><h2>'+esc(c)+'</h2></div><section class="card check-list">'+rows.map(x=>'<label class="shop-item '+(checked[x.id]?'checked':'')+'"><input type="checkbox" data-shop="'+esc(x.id)+'" '+(checked[x.id]?'checked':'')+'><span class="grow">'+esc(x.name)+'</span><span class="shop-qty">'+esc(prettyQty(x.qty,x.unit))+'</span></label>').join('')+'</section>'}).join('')+
  (state.hideChecked&&done===list.length?'<p class="card empty">Everything is checked off.</p>':'')+
  '<p class="notice">Quantities are exact recipe amounts before package rounding. Buy whole packages as needed and check your existing pantry. This list follows the planned batch sizes, not temporary recipe scaling.</p>';
}
function cookView(){const jobs=weekDays().flatMap((d,i)=>d.cook.map(id=>({id,day:week*7+i})));return heading('Cooking guide',weekRange()+' · '+jobs.length+' cooking sessions')+weekTabs()+
  '<div class="card row between"><div><div class="small muted">Batch portions</div><h2>'+jobs.reduce((a,j)=>a+recipe(j.id).servings,0)+'</h2></div><div><div class="small muted">Estimated cooking</div><h2>'+jobs.reduce((a,j)=>a+recipe(j.id).minutes,0)+' min</h2></div></div>'+
  '<div class="section-head"><h2>Weekly schedule</h2></div><div class="stack">'+jobs.map(j=>{const r=recipe(j.id);return '<button class="card cooking-card" data-action="recipe" data-value="'+esc(j.id)+'"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><div class="small muted">'+esc(dateLabel(dateOf(j.day),{weekday:'long',month:'short',day:'numeric'}))+'</div><strong>'+esc(r.name)+'</strong><div class="small muted">'+r.minutes+' min · '+r.servings+' portions · '+r.calories+' cal each</div></div><span class="chev" aria-hidden="true">›</span></button>'}).join('')+'</div>'+
  '<div class="section-head"><h2>Prep and storage</h2></div><div class="card stack"><p>Thaw protein before cooking. Use a large pot or two pans and cook rice or pasta alongside the main dish. Times are estimates and may be longer in a small kitchen.</p><p>Portion evenly into shallow containers. Refrigerate within 2 hours (1 hour above 90°F), use within 3–4 days, and reheat to 165°F. Keep fresh toppings separate.</p><p>Check labels for dairy, including bread, pesto, sausage, sauces, cereal and protein powder. Coconut yogurt and milk beverages vary widely in calories.</p><p class="small">Use a thermometer: chicken and turkey 165°F; ground beef and pork sausage 160°F; beef steak 145°F with a 3-minute rest; salmon 145°F; shrimp opaque throughout. Poultry sausage: 165°F. <a href="https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" target="_blank" rel="noopener">FoodSafety.gov</a> · <a href="https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely" target="_blank" rel="noopener">USDA leftovers guidance</a></p></div>';
}
function recipeTiles(){const filtered=plan.recipes.filter(r=>(recipeFilter==='all'||r.kind===recipeFilter)&&[r.name,r.tag,...r.ingredients.map(i=>plan.items[i.item].name)].join(' ').toLowerCase().includes(search.toLowerCase()));return filtered.length?'<div class="grid-2">'+filtered.map(r=>'<button class="card recipe-tile" data-action="recipe" data-value="'+esc(r.id)+'"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><span class="small muted">'+esc(r.tag)+'</span><strong>'+esc(r.name)+'</strong><div class="small muted">'+r.minutes+' min · '+r.calories+' cal</div></button>').join('')+'</div>':'<div class="card empty">No recipes match your search.</div>'}
function recipesView(){return heading('Recipes',plan.recipes.filter(r=>r.kind==='main').length+' batch meals, plus breakfast and snacks')+'<input class="search" id="recipe-search" type="search" placeholder="Search recipes or ingredients" aria-label="Search recipes" value="'+esc(search)+'"><div class="filter-row" aria-label="Recipe categories">'+[['main','Batch meals'],['breakfast','Breakfast'],['snack','Snacks'],['all','All']].map(([v,l])=>'<button data-action="filter" data-value="'+v+'" class="'+(recipeFilter===v?'active':'')+'" aria-pressed="'+(recipeFilter===v)+'">'+l+'</button>').join('')+'</div><div id="recipe-results">'+recipeTiles()+'</div>'}
function settingsView(){return heading('Settings','Plan, preferences and backups')+'<div class="stack"><section class="card setting-group"><h2>Meal rotation</h2><label><span class="setting-label">Start date</span><input id="start-date" type="date" class="field" value="'+esc(state.startDate)+'"></label><p class="small muted">Choose a Sunday to align the original cooking days. Changing the date starts a new grocery checklist rotation.</p><div class="row between"><div><div class="small muted">Household</div><strong>2 people</strong></div><div><div class="small muted">Calorie goal</div><strong>1,900–2,100 / person</strong></div></div><button class="button" data-action="save-date">Save start date</button></section><section class="card setting-group"><h2>Dietary preferences</h2>'+plan.preferences.map(x=>'<p>✓ '+esc(x)+'</p>').join('')+'<p class="small muted">These are notes, not automatic allergen detection. Check labels on packaged foods.</p></section><section class="card setting-group"><h2>Import and backup</h2><p class="small muted">Import a new version 1 meal plan JSON. Export a backup to keep the current plan, start date and shopping progress.</p><button class="button secondary" data-action="export-plan">Export meal plan JSON</button><button class="button secondary" data-action="export-backup">Export complete backup</button><button class="button secondary" data-action="import">Import meal plan or backup</button><input id="import-input" type="file" accept=".json,application/json" hidden><button class="button danger" data-action="restore-default">Restore original four-week plan</button></section><section class="card setting-group"><h2>Install & offline</h2><p>On iPhone or iPad: open the published site in Safari, tap Share → Add to Home Screen, then Add. Once loaded online, the app caches its files for offline use.</p><p class="small muted">Settings and checklists are saved locally on this device. They do not automatically sync to other phones. Export backups periodically, especially before clearing website data.</p><p id="offline-status" class="small muted">'+(navigator.onLine?'Online':'Offline')+' · '+('serviceWorker'in navigator?'Offline caching supported on HTTPS':'Offline caching unavailable here')+'</p></section></div>'}
function render(){nav();CONTENT.innerHTML=({today:todayView,plan:planView,shop:shopView,cook:cookView,recipes:recipesView,settings:settingsView}[active])();document.title='Meal Planner · '+({today:'Today',plan:'Plan',shop:'Shopping',cook:'Cooking',recipes:'Recipes',settings:'Settings'}[active]);}
function switchTo(tab){active=tab;if(tab==='today'){selectedDay=clamp(dayIndexToday(),0,plan.days.length-1);week=Math.floor(selectedDay/7)}render();window.scrollTo(0,0)}
function showRecipe(id){openRecipe=id;scaledServings=recipe(id).servings;renderDialog();if(!DIALOG.open)DIALOG.showModal()}
function renderDialog(){let r=recipe(openRecipe),factor=scaledServings/r.servings;
  $('dialog-content').innerHTML='<div class="dialog-inner"><div class="dialog-top"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><div class="small muted">'+esc(r.tag)+'</div><h2 id="dialog-title">'+esc(r.name)+'</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close recipe">'+svg('close')+'</button></div><div class="recipe-meta"><span class="pill">'+r.minutes+' min (estimated)</span><span class="pill">'+format(r.calories)+' cal / portion</span></div><div class="servings-control"><div><strong>Portions: '+scaledServings+'</strong><div class="small muted">Original recipe: '+r.servings+'</div></div><div class="row"><button aria-label="Decrease portions" data-action="scale" data-value="-1" '+(scaledServings<=1?'disabled':'')+'>−</button><button aria-label="Increase portions" data-action="scale" data-value="1" '+(scaledServings>=16?'disabled':'')+'>+</button></div></div><p class="notice">Scaling updates ingredient quantities only; the guide and shopping list use the original batch. Larger batches can take longer.</p><h2>Ingredients</h2><ul class="ingredients">'+r.ingredients.map(i=>'<li><span>'+esc(plan.items[i.item].name)+'</span><span>'+esc(prettyQty(i.quantity*factor,plan.items[i.item].unit))+'</span></li>').join('')+'</ul><h2>Instructions</h2><ol class="steps">'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></div>';
}
function download(name,obj){const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'}));let a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000)}
function cleanState(s){const out={...DEFAULTS,startDate:defaultStart(),checks:{}};if(!s||typeof s!=='object')return out;if(validDate(s.startDate))out.startDate=s.startDate;out.hideChecked=s.hideChecked===true;if(s.checks&&typeof s.checks==='object'){for(const [k,v] of Object.entries(s.checks).slice(0,300)){if(!/^\d{4}-\d{2}-\d{2}\|\d{1,2}$/.test(k)||!v||typeof v!=='object')continue;out.checks[k]={};for(const [id,c] of Object.entries(v).slice(0,500))if(idok(id)&&c===true)out.checks[k][id]=true}}return out}
async function loadDefault(){const response=await fetch('./meal-plan.json');if(!response.ok)throw new Error('Could not load the bundled meal plan.');return validatePlan(await response.json())}
async function importFile(file){if(!file)return;try{if(file.size>3000000)throw new Error('JSON file is larger than 3 MB.');const raw=JSON.parse(await file.text()),isBackup=raw?.backupVersion===1;const next=validatePlan(isBackup?raw.plan:raw);if(!confirm('Replace the current meal plan? '+(isBackup?'The backup also replaces your local settings and shopping progress.':'Your existing shopping checklists will be cleared.')))return;
  const nextState=isBackup?cleanState(raw.state):{...state,checks:{}};
  try{localStorage.setItem(customKey,JSON.stringify(next));localStorage.setItem(KEY,JSON.stringify(nextState))}catch(e){throw new Error('Could not save imported plan on this device.')}
  state=nextState;setPlan(next);switchTo('today');notify('Meal plan imported.');
}catch(e){notify('Import failed: '+e.message)}finally{const i=$('import-input');if(i)i.value=''}}
async function copyList(){let text='Week '+(week+1)+' shopping list\n'+quantitiesForWeek().map(x=>((state.checks[state.startDate+'|'+week]||{})[x.id]?'[x] ':'[ ] ')+x.name+' — '+prettyQty(x.qty,x.unit)).join('\n');try{await navigator.clipboard.writeText(text);notify('Shopping list copied.')}catch(e){const t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();try{if(!document.execCommand('copy'))throw new Error('copy failed');notify('Shopping list copied.')}catch(e){notify('Copy unavailable. Use the shopping list on screen.')}t.remove()}}
document.addEventListener('click',async(e)=>{
  const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,v=el.dataset.value;
  switch(a){
    case 'nav':switchTo(v);break;
    case 'day':selectedDay=Number(v);active='today';render();window.scrollTo(0,0);break;
    case 'week':week=Number(v);render();break;
    case 'prev':case 'next':selectedDay=clamp(selectedDay+(a==='next'?1:-1),0,plan.days.length-1);week=Math.floor(selectedDay/7);render();break;
    case 'jump-today':switchTo('today');break;
    case 'recipe':showRecipe(v);break;
    case 'close-dialog':DIALOG.close();break;
    case 'scale':scaledServings=clamp(scaledServings+Number(v),1,16);renderDialog();break;
    case 'filter':recipeFilter=v;render();break;
    case 'hide-checked':state.hideChecked=!state.hideChecked;save();render();break;
    case 'reset-checks':if(confirm('Clear shopping checkmarks for this week?')){delete state.checks[state.startDate+'|'+week];save();render()}break;
    case 'copy-list':await copyList();break;
    case 'save-date':if(validDate($('start-date').value)){state.startDate=$('start-date').value;save();switchTo('today');notify('Start date saved.')}else{notify('Choose a valid date.')}break;
    case 'export-plan':download('meal-plan.json',plan);notify('Meal plan exported.');break;
    case 'export-backup':download('meal-planner-backup.json',{backupVersion:1,plan,state});notify('Backup exported.');break;
    case 'import':$('import-input').click();break;
    case 'restore-default':if(confirm('Restore the original four-week plan and clear local checklists?')){try{const p=await loadDefault();localStorage.removeItem(customKey);state.checks={};save();setPlan(p);switchTo('today');notify('Original plan restored.')}catch(e){notify('Could not restore: '+e.message)}}break;
  }
});
document.addEventListener('change',e=>{
  if(e.target.matches('[data-shop]')){const id=e.target.dataset.shop,key=state.startDate+'|'+week,checks=state.checks[key]||(state.checks[key]={});if(e.target.checked)checks[id]=true;else delete checks[id];save();
    if(state.hideChecked){render();return;}
    e.target.closest('.shop-item').classList.toggle('checked',e.target.checked);
    const list=quantitiesForWeek(),done=list.filter(x=>checks[x.id]).length;$('shop-count').textContent=done+' / '+list.length;$('shop-progress').style.width=100*done/list.length+'%';
  }else if(e.target.id==='import-input')importFile(e.target.files[0]);
});
document.addEventListener('input',e=>{if(e.target.id==='recipe-search'){search=e.target.value;$('recipe-results').innerHTML=recipeTiles()}});
$('settings-btn').addEventListener('click',()=>{if(plan)switchTo('settings')});
DIALOG.addEventListener('click',e=>{if(e.target===DIALOG){const rect=DIALOG.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)DIALOG.close()}});
window.addEventListener('online',()=>{if(active==='settings'&&plan)render()});
window.addEventListener('offline',()=>{if(active==='settings'&&plan)render()});
(async()=>{
  try{state=cleanState(read(KEY));save();const custom=read(customKey);
    if(custom){try{setPlan(custom)}catch{setPlan(await loadDefault());notify('Saved plan was invalid; loaded the original.')}}
    else setPlan(await loadDefault());
    selectedDay=clamp(dayIndexToday(),0,plan.days.length-1);week=Math.floor(selectedDay/7);render();
    if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
  }catch(e){CONTENT.innerHTML='<div class="card"><h2>Unable to load the plan</h2><p class="notice">'+esc(e.message)+'</p><button class="button" id="retry-load">Reload</button></div>';$('retry-load').addEventListener('click',()=>location.reload())}
})();
