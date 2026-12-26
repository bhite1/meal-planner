'use strict';
const $=(id)=>document.getElementById(id);
const CONTENT=$('content'), DIALOG=$('recipe-dialog');
const KEY='meal-planner.state.v1', customKey='meal-planner.plan.v1';
const DEFAULTS={startDate:'',checks:{},cooked:{},hideChecked:false,dailyTarget:2000};
let state={...DEFAULTS},plan,recipes=new Map(),active='today',selectedDay=0,week=0,recipeFilter='main',search='',openRecipe='',scaledServings=1,toastTimer;
let cloud=null,cloudState=null,sharedReady=false,rotationId='',dataFingerprint='',prefsFingerprint='',legacy=null,legacyAvailable=false,bundled=null,uiError='',signedInUid='';
let profileDraft=null,profileBase=null,profileNotice='';
const icons={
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
function nav(){const tabs=[['today','Today'],['plan','Plan'],['shop','Shop'],['cook','Cook'],['recipes','Recipes'],['profile','Profile']];$('nav').innerHTML=tabs.map(([id,label])=>'<button class="nav-btn '+(active===id?'active':'')+'" data-action="nav" data-value="'+id+'" '+(active===id?'aria-current="page"':'')+'>'+svg(id)+'<span>'+label+'</span></button>').join('')}
function heading(title,sub,action=''){return '<div class="page-heading"><div><h1>'+esc(title)+'</h1>'+(sub?'<p class="muted small">'+esc(sub)+'</p>':'')+'</div>'+action+'</div>'}
function dateNav(){let t=dayIndexToday();return '<div class="day-nav"><button class="icon-button" data-action="prev" aria-label="Previous day" '+(selectedDay===0?'disabled':'')+'>'+svg('previous')+'</button><div class="date">'+esc(dateLabel(dateOf(selectedDay),{weekday:'long',month:'short',day:'numeric'}))+'<br><span class="small muted">Week '+(Math.floor(selectedDay/7)+1)+' · Day '+(selectedDay+1)+(selectedDay===t?' · Today':'')+'</span></div><button class="icon-button" data-action="next" aria-label="Next day" '+(selectedDay===plan.days.length-1?'disabled':'')+'>'+svg('next')+'</button></div>'}
function mealRow(id,label){let r=recipe(id);return '<button class="meal-row" data-action="recipe" data-value="'+esc(id)+'"><div class="emoji" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><span class="label">'+esc(label)+'</span><strong>'+esc(r.name)+'</strong></div><div class="cals">'+format(r.calories)+'<br><span class="small muted">cal</span></div><span class="chev" aria-hidden="true">›</span></button>'}
function todayView(){let d=plan.days[selectedDay],cal=dailyCal(d),ok=cal>=1900&&cal<=2100,t=dayIndexToday();
  const action=t>=0&&t<plan.days.length&&t!==selectedDay?'<button class="button secondary" data-action="jump-today">Today</button>':'';
  return heading('Daily meals','Your plan for two · calories per person',action)+dateNav()+
    (t<0?'<p class="notice">Your plan starts '+esc(dateLabel(dateOf(0),{weekday:'long',month:'long',day:'numeric'}))+'. You can browse it now or change the start date in Settings.</p>':t>=plan.days.length?'<p class="notice">This rotation has ended. Change the start date or import a new plan in Settings.</p>':'')+
    '<div class="two-col"><div class="stack"><section class="hero"><div class="hero-top"><div><div class="small">Daily calorie budget</div><div class="stat">'+format(cal)+' <span class="small">cal</span></div></div><span class="pill">'+(ok?'In target range':'Outside target')+'</span></div><div class="progress"><span style="width:'+Math.min(cal/2100*100,100)+'%"></span></div><div class="row between small"><span>Your target '+format(state.dailyTarget)+' · plan 1,900–2,100</span><span>'+format(cal*2)+' for two</span></div></section>'+
    (d.cook.length?'<div class="callout"><div class="symbol" aria-hidden="true">🍳</div><div class="grow"><h3>'+(d.cook.every((id,i)=>state.cooked[state.startDate+'|'+Math.floor(selectedDay/7)]?.[cookKey(selectedDay,id,i)])?'Cooking complete':'Cooking day')+'</h3><p class="small">'+esc(d.cook.map(id=>recipe(id).name).join(' · '))+' · '+d.cook.reduce((a,id)=>a+recipe(id).servings,0)+' portions</p></div><button class="button soft" data-action="recipe" data-value="'+esc(d.cook[0])+'">Cook ›</button></div>':'<div class="callout"><div class="symbol" aria-hidden="true">🥡</div><div class="grow"><h3>Leftovers day</h3><p class="small">Reheat your prepared meals; no batch cooking.</p></div></div>')+
    '<p class="notice">Calorie estimates are planning values, not exact label calculations. Check your product labels and adjust portions to your needs.</p></div>'+
    '<section class="card meal-list">'+mealRow(d.breakfast,'Breakfast')+mealRow(d.lunch,'Lunch')+mealRow(d.dinner,'Dinner')+d.snacks.map((id,i)=>mealRow(id,d.snacks.length>1?'Snack '+(i+1):'Snack')).join('')+'</section></div>';
}
function planView(){const ds=weekDays(),avg=Math.round(ds.reduce((a,d)=>a+dailyCal(d),0)/ds.length),sessions=ds.reduce((a,d)=>a+d.cook.length,0);
  return heading('Meal plan',plan.title+' · '+weekRange())+weekTabs()+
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
  return heading('Shopping list','Shared household · '+weekRange())+weekTabs()+
  '<section class="card shopping-summary"><div class="grow"><div class="small muted">Groceries checked</div><strong id="shop-count">'+done+' / '+list.length+'</strong><div class="progress" style="margin:6px 0;background:var(--soft)"><span id="shop-progress" style="width:'+100*done/list.length+'%;background:var(--accent)"></span></div></div><button class="button secondary" data-action="reset-checks">Reset</button></section>'+
  '<div class="shop-tools"><button class="text-button" data-action="hide-checked">'+(state.hideChecked?'Show all items':'Hide checked items')+'</button><div class="shop-copy-tools"><button class="text-button" data-action="copy-remaining" '+(done===list.length?'disabled':'')+'>Copy remaining</button><button class="text-button" data-action="copy-list">Copy all</button></div></div>'+
  '<p class="small muted safeway-intro">Tap Safeway to find an ingredient, then check it off here once you have added it to your cart. Review package sizes and dairy-free labels before ordering.</p>'+
  categories.map(c=>{const rows=list.filter(x=>x.category===c&&(!state.hideChecked||!checked[x.id])).sort((a,b)=>a.name.localeCompare(b.name));if(!rows.length)return '';return '<div class="section-head"><h2>'+esc(c)+'</h2></div><section class="card check-list">'+rows.map(x=>shopRow(x,Boolean(checked[x.id]))).join('')+'</section>'}).join('')+
  (state.hideChecked&&done===list.length?'<p class="card empty">Everything is checked off.</p>':'')+
  '<p class="notice">Quantities are exact recipe amounts before package rounding. Buy whole packages as needed and check your existing pantry. This list follows the planned batch sizes, not temporary recipe scaling.</p>';
}
function cookView(){const jobs=weekDays().flatMap((d,i)=>d.cook.map((id,index)=>({id,day:week*7+i,key:cookKey(week*7+i,id,index)})));return heading('Cooking guide',weekRange()+' · '+jobs.length+' cooking sessions')+weekTabs()+
  '<div class="card row between"><div><div class="small muted">Batch portions</div><h2>'+jobs.reduce((a,j)=>a+recipe(j.id).servings,0)+'</h2></div><div><div class="small muted">Estimated cooking</div><h2>'+jobs.reduce((a,j)=>a+recipe(j.id).minutes,0)+' min</h2></div></div>'+
  '<div class="section-head"><h2>Weekly schedule</h2></div><div class="stack">'+jobs.map(j=>{const r=recipe(j.id);return '<section class="card cook-entry"><button class="cooking-card" data-action="recipe" data-value="'+esc(j.id)+'"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><div class="small muted">'+esc(dateLabel(dateOf(j.day),{weekday:'long',month:'short',day:'numeric'}))+'</div><strong>'+esc(r.name)+'</strong><div class="small muted">'+r.minutes+' min · '+r.servings+' portions · '+r.calories+' cal each</div></div><span class="chev" aria-hidden="true">›</span></button><label class="shop-item cooked-check"><input type="checkbox" data-cooked="'+esc(j.key)+'" '+(state.cooked[state.startDate+'|'+week]?.[j.key]?'checked':'')+'><span class="grow">Batch cooked</span><span class="small muted">Shared</span></label></section>'}).join('')+'</div>'+
  '<div class="section-head"><h2>Prep and storage</h2></div><div class="card stack"><p>Thaw protein before cooking. Use a large pot or two pans and cook rice or pasta alongside the main dish. Times are estimates and may be longer in a small kitchen.</p><p>Portion evenly into shallow containers. Refrigerate within 2 hours (1 hour above 90°F), use within 3–4 days, and reheat to 165°F. Keep fresh toppings separate.</p><p>Check labels for dairy, including bread, pesto, sausage, sauces, cereal and protein powder. Coconut yogurt and milk beverages vary widely in calories.</p><p class="small">Use a thermometer: chicken and turkey 165°F; ground beef and pork sausage 160°F; beef steak 145°F with a 3-minute rest; salmon 145°F; shrimp opaque throughout. Poultry sausage: 165°F. <a href="https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures" target="_blank" rel="noopener">FoodSafety.gov</a> · <a href="https://ask.fsis.usda.gov/article/How-do-I-handle-leftovers-safely" target="_blank" rel="noopener">USDA leftovers guidance</a></p></div>';
}
function recipeTiles(){const filtered=plan.recipes.filter(r=>(recipeFilter==='all'||r.kind===recipeFilter)&&[r.name,r.tag,...r.ingredients.map(i=>plan.items[i.item].name)].join(' ').toLowerCase().includes(search.toLowerCase()));return filtered.length?'<div class="grid-2">'+filtered.map(r=>'<button class="card recipe-tile" data-action="recipe" data-value="'+esc(r.id)+'"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><span class="small muted">'+esc(r.tag)+'</span><strong>'+esc(r.name)+'</strong><div class="small muted">'+r.minutes+' min · '+r.calories+' cal</div></button>').join('')+'</div>':'<div class="card empty">No recipes match your search.</div>'}
function recipesView(){return heading('Recipes',plan.recipes.filter(r=>r.kind==='main').length+' batch meals, plus breakfast and snacks')+'<input class="search" id="recipe-search" type="search" placeholder="Search recipes or ingredients" aria-label="Search recipes" value="'+esc(search)+'"><div class="filter-row" aria-label="Recipe categories">'+[['main','Batch meals'],['breakfast','Breakfast'],['snack','Snacks'],['all','All']].map(([v,l])=>'<button data-action="filter" data-value="'+v+'" class="'+(recipeFilter===v?'active':'')+'" aria-pressed="'+(recipeFilter===v)+'">'+l+'</button>').join('')+'</div><div id="recipe-results">'+recipeTiles()+'</div>'}
function cookKey(day,id,index){return 'd'+day+'-'+index+'-'+id}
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
  '<p class="small muted">This saves your choice for a future workout view. No personal targets, dates, results or injury information are copied from the template.</p>'+
  (changedElsewhere?'<p class="small warning" role="alert">Your profile changed on another device. Reset to the saved profile before editing again.</p>':'')+
  (profileNotice?'<p class="small warning" role="alert">'+esc(profileNotice)+'</p>':'')+
  '<button class="button" type="submit" '+(changedElsewhere?'disabled':'')+'>'+(busy?'Saving…':'Save profile')+'</button>'+
  '<button class="button secondary" type="button" data-action="reset-profile">Reset to saved profile</button></fieldset></form></section>'+
  '<section class="card setting-group"><h2>Shared meals</h2><p class="small muted">Your household plan, shopping, recipe scaling and cooking are shared as before. Your profile settings do not change the shared recipes or grocery quantities.</p><button class="button secondary" data-action="nav" data-value="settings">Meal planner settings</button></section></div>';
}
function settingsView(){
  const u=cloudState?.user;
  const online=cloudState?.online!==false;
  const busy=cloudState?.setupBusy;
  const lock=(!online||busy)?'disabled':'';
  return heading('Settings','Shared meal plan and your preferences')+
    '<div class="stack"><section class="card setting-group"><div class="row between"><div class="grow"><h2>Google account</h2><p class="small muted account-email">'+esc(u?.email||'')+'</p></div><span class="pill" id="settings-sync">'+esc(cloudState?.status||'Connecting')+'</span></div><p class="small muted">Both authorized accounts share shopping, cooking and plan data. Only you can read or change your personal preferences.</p><button class="button secondary" data-action="nav" data-value="profile">My profile</button><button class="button secondary" data-action="sign-out">Sign out</button></section>'+
    '<section class="card setting-group"><h2>Meal rotation</h2><label><span class="setting-label">Shared start date</span><input id="start-date" type="date" class="field" value="'+esc(state.startDate)+'" '+lock+'></label><p class="small muted">Choose a Sunday to align the original cooking days. Changing the date starts a new rotation for both users and clears progress. Plan changes require internet access.</p><button class="button" data-action="save-date" '+lock+'>Save shared start date</button></section>'+
    '<section class="card setting-group"><h2>Your preferences</h2><label><span class="setting-label">Your daily calorie target</span><select class="field" id="target-select">'+[1900,1950,2000,2050,2100].map(n=>'<option value="'+n+'" '+(n===state.dailyTarget?'selected':'')+'>'+format(n)+' calories</option>').join('')+'</select></label><p class="small muted">The household meal plan remains 1,900–2,100 estimated calories per person. Your selected target is a display preference and does not change grocery quantities.</p>'+plan.preferences.map(x=>'<p>✓ '+esc(x)+'</p>').join('')+'<p class="small muted">Check labels on packaged foods.</p></section>'+
    '<section class="card setting-group"><h2>Import and backup</h2><p class="small muted">Importing or restoring a plan replaces it for both users. Export a backup before changing the plan.</p><button class="button secondary" data-action="export-plan">Export meal plan JSON</button><button class="button secondary" data-action="export-backup">Export shared backup</button><button class="button secondary" data-action="import" '+lock+'>Import meal plan or backup</button><input id="import-input" type="file" accept=".json,application/json" hidden><button class="button danger" data-action="restore-default" '+lock+'>Restore original four-week plan</button>'+
    (legacyAvailable?'<div class="legacy-note"><h3>Previous local version</h3><p class="small muted">The old device data has been preserved. Export it any time; it will not overwrite shared data unless you import it deliberately.</p><button class="button secondary" data-action="export-legacy">Export previous device backup</button></div>':'')+'</section>'+
    '<section class="card setting-group"><h2>Install & offline</h2><p>Open the published site in Safari, tap Share → Add to Home Screen, then Add. Sign in and let the shared plan load completely while online on each device.</p><p class="small muted">Grocery and cooking checkmarks and your preferences queue while offline. They sync after reconnecting. Plan changes and first-time sign-in need internet. The browser keeps a local cache for offline use, including saved profile documents. Use only a trusted personal device. Profile edits require internet. Sign out and clear website data for this site when retiring a device.</p><p id="offline-status" class="small muted">'+(online?'Online':'Offline')+' · '+esc(cloudState?.status||'Connecting')+'</p></section></div>';
}
function render(){if(!sharedReady||!plan){renderGate();return;} $('nav').hidden=false;$('settings-btn').hidden=false;nav();CONTENT.innerHTML=({today:todayView,plan:planView,shop:shopView,cook:cookView,recipes:recipesView,profile:profileView,settings:settingsView}[active])();document.title='Meal Planner · '+({today:'Today',plan:'Plan',shop:'Shopping',cook:'Cooking',recipes:'Recipes',profile:'My profile',settings:'Settings'}[active]);}
function switchTo(tab){active=tab;if(tab==='today'){selectedDay=clamp(dayIndexToday(),0,plan.days.length-1);week=Math.floor(selectedDay/7)}render();statusDraw();window.scrollTo(0,0)}
function showRecipe(id){openRecipe=id;scaledServings=recipe(id).servings;renderDialog();if(!DIALOG.open)DIALOG.showModal()}
function renderDialog(){let r=recipe(openRecipe),factor=scaledServings/r.servings;
  $('dialog-content').innerHTML='<div class="dialog-inner"><div class="dialog-top"><div class="food-icon" aria-hidden="true">'+esc(r.emoji)+'</div><div class="grow"><div class="small muted">'+esc(r.tag)+'</div><h2 id="dialog-title">'+esc(r.name)+'</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Close recipe">'+svg('close')+'</button></div><div class="recipe-meta"><span class="pill">'+r.minutes+' min (estimated)</span><span class="pill">'+format(r.calories)+' cal / portion</span></div><div class="servings-control"><div><strong>Portions: '+scaledServings+'</strong><div class="small muted">Original recipe: '+r.servings+'</div></div><div class="row"><button aria-label="Decrease portions" data-action="scale" data-value="-1" '+(scaledServings<=1?'disabled':'')+'>−</button><button aria-label="Increase portions" data-action="scale" data-value="1" '+(scaledServings>=16?'disabled':'')+'>+</button></div></div><p class="notice">Scaling updates ingredient quantities only; the guide and shopping list use the original batch. Larger batches can take longer.</p><h2>Ingredients</h2><ul class="ingredients">'+r.ingredients.map(i=>'<li><span>'+esc(plan.items[i.item].name)+'</span><span>'+esc(prettyQty(i.quantity*factor,plan.items[i.item].unit))+'</span></li>').join('')+'</ul><h2>Instructions</h2><ol class="steps">'+r.steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol></div>';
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
async function importFile(file){
  if(!file||!sharedReady)return;
  try{
    if(file.size>3000000)throw new Error('JSON file is larger than 3 MB.');
    const raw=JSON.parse(await file.text()),isBackup=raw?.backupVersion===1||raw?.backupVersion===2;
    const next=validatePlan(isBackup?raw.plan:raw);
    const nextState=isBackup?cleanState(raw.state):{...state,checks:{},cooked:{}};
    if(!confirm('Replace the shared plan for both users? '+(isBackup?'The backup restores its start date and shared progress.':'Current shopping and cooking progress will be cleared.')))return;
    await cloud.replace(next,nextState.startDate,isBackup?seedWeeks(next,nextState):{});
    notify('Shared plan updated. Both devices will receive it.');
  }catch(e){notify('Import failed: '+e.message)}finally{const i=$('import-input');if(i)i.value=''}
}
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
  if(next.phase!=='ready'){
    if(DIALOG.open)DIALOG.close();
    sharedReady=false;plan=null;recipes=new Map();rotationId='';dataFingerprint='';prefsFingerprint='';signedInUid='';state={...DEFAULTS,checks:{},cooked:{}};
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
      active=active==='profile'&&signedInUid===previous?.user?.uid?'profile':'today';sharedReady=true;uiError='';
    }
    const data=JSON.stringify(next.weeks),pref=JSON.stringify(next.prefs);
    let changed=isNew;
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
    if(previous?.online!==next.online||previous?.setupBusy!==next.setupBusy){
      if(active==='settings')changed=true;
    }
    if(active==='profile'&&(previous?.online!==next.online||
      previous?.personalStatus!==next.personalStatus||previous?.personalSaving!==next.personalSaving||
      previous?.personalExists!==next.personalExists||previous?.personalError!==next.personalError||
      JSON.stringify(previous?.personal)!==JSON.stringify(next.personal)))changed=true;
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
      case 'retry-profile':resetProfileForm();cloud.retryPersonal();break;
      case 'reset-profile':resetProfileForm();render();break;
      case 'day':selectedDay=Number(v);active='today';render();window.scrollTo(0,0);break;
      case 'week':week=Number(v);render();break;
      case 'prev':case 'next':selectedDay=clamp(selectedDay+(a==='next'?1:-1),0,plan.days.length-1);week=Math.floor(selectedDay/7);render();break;
      case 'jump-today':switchTo('today');break;
      case 'recipe':showRecipe(v);break;
      case 'close-dialog':DIALOG.close();break;
      case 'scale':scaledServings=clamp(scaledServings+Number(v),1,16);renderDialog();break;
      case 'filter':recipeFilter=v;render();break;
      case 'hide-checked':queued(cloud.setPreference({hideChecked:!state.hideChecked}));break;
      case 'reset-checks':if(confirm('Clear this week’s shared grocery checkmarks for both users?'))queued(cloud.resetWeek(week,quantitiesForWeek().map(x=>x.id)));break;
      case 'copy-list':await copyList();break;
      case 'copy-remaining':await copyList(true);break;
      case 'save-date':{
        const date=$('start-date').value;
        if(!validDate(date)){notify('Choose a valid date.');break;}
        if(date===state.startDate){notify('Start date is unchanged.');break;}
        if(confirm('Start a new shared rotation and clear current grocery and cooking progress for both users?')){
          await cloud.replace(plan,date,{});notify('Shared start date updated.');
        }break;
      }
      case 'export-plan':download('meal-plan.json',plan);notify('Meal plan exported.');break;
      case 'export-backup':download('meal-planner-backup.json',sharedBackup());notify('Shared backup exported.');break;
      case 'import':$('import-input').click();break;
      case 'restore-default':if(confirm('Restore the original four-week plan and clear shared progress for both users?')){await cloud.replace(bundled,state.startDate,{});notify('Original shared plan restored.');}break;
    }
  }catch(e){actionError(e)}
});
document.addEventListener('change',e=>{
  if(e.target.id==='trust-device'){const b=$('google-login');if(b)b.disabled=!e.target.checked;return;}
  if(!sharedReady)return;
  try{
    if(e.target.matches('[data-shop]')){
      const id=e.target.dataset.shop,w=week;
      queued(cloud.setCheck(w,id,e.target.checked));
    }else if(e.target.matches('[data-cooked]')){
      queued(cloud.setCooked(week,e.target.dataset.cooked,e.target.checked));
    }else if(e.target.id==='target-select'){
      queued(cloud.setPreference({dailyTarget:Number(e.target.value)}));
    }else if(e.target.id==='import-input')importFile(e.target.files[0]);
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
  else if(e.target.closest?.('#personal-profile-form'))captureProfileDraft();
});
document.addEventListener('submit',async e=>{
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
        channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data==='meal-planner-v2.2.0')};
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
    const {makeCloud}=await import('./firebase-sync.js?v=2.2.0');
    cloud=await makeCloud({onChange:receiveCloud,onError:msg=>{uiError=msg;notify(msg);if(!sharedReady)renderGate();}});
  }catch(e){
    cloudState={phase:'error',message:'Could not load Firebase or the app files. Check your connection and reload. '+e.message};renderGate();
  }
})();
