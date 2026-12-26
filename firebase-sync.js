import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut,
  setPersistence, browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, collection, query, where, onSnapshot, setDoc, runTransaction, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// Only verified Google accounts allowed by Firestore security rules may read
// or edit the household. No email allowlist is included in public code.
const HOUSEHOLD = "meal-planner";
const TRUST_KEY = "meal-planner.v2.last-authorized-uid";
const MEAL_KEY = /^d([0-9]|[12][0-9]|3[0-4])-(b|l|d|s([0-9]|1[0-4]))$/;
const PLAN_LIMIT = 700000; // bytes, below Firestore's 1 MiB document limit
const keyOK = (x) => typeof x === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(x) &&
  !["__proto__","prototype","constructor"].includes(x);

function readTrust() { try { return localStorage.getItem(TRUST_KEY); } catch { return null; } }
function writeTrust(uid) { try { if (uid) localStorage.setItem(TRUST_KEY, uid); else localStorage.removeItem(TRUST_KEY); } catch {} }
function keyMap(input) {
  const result = {};
  if (input && typeof input === "object" && !Array.isArray(input)) {
    for (const [k,v] of Object.entries(input).slice(0,500)) {
      if (keyOK(k) && typeof v === "boolean") result[k] = v;
    }
  }
  return result;
}
function profileFrom(input) {
  return {
    dailyTarget: Number.isInteger(input?.dailyTarget) && input.dailyTarget >= 1900 && input.dailyTarget <= 2100 ? input.dailyTarget : 2000,
    hideChecked: input?.hideChecked === true
  };
}
const PERSONAL_FIELDS = ["displayName","units","dietaryPreferences","fitnessGoals","templateId"];
function personalFrom(input, user) {
  const bounded=(value,max,fallback="") => typeof value==="string" && value.length<=max ? value : fallback;
  return {
    displayName:bounded(input?.displayName,80,String(user?.displayName||"").slice(0,80)),
    units:input?.units==="metric"?"metric":"imperial",
    dietaryPreferences:bounded(input?.dietaryPreferences,300),
    fitnessGoals:bounded(input?.fitnessGoals,500),
    templateId:input?.templateId==="starter-v1"?"starter-v1":"none"
  };
}
function validatePersonal(input) {
  if (!input || typeof input!=="object" || Object.keys(input).length!==PERSONAL_FIELDS.length ||
      !PERSONAL_FIELDS.every(key=>Object.hasOwn(input,key)) ||
      typeof input.displayName!=="string" || input.displayName.length>80 ||
      !["imperial","metric"].includes(input.units) ||
      typeof input.dietaryPreferences!=="string" || input.dietaryPreferences.length>300 ||
      typeof input.fitnessGoals!=="string" || input.fitnessGoals.length>500 ||
      !["none","starter-v1"].includes(input.templateId))
    throw new Error("Check the profile fields and try again.");
  return Object.fromEntries(PERSONAL_FIELDS.map(key=>[key,input[key]]));
}
const NUTRIENTS=["calories","protein","carbs","fat"];
const LOG_FIELDS=["date","source","slot","name","category","quantity",...NUTRIENTS,"notes"];
const LOG_CATEGORIES=["breakfast","lunch","dinner","snack","other","total"];
const LOG_SLOT=/^(b|l|d|s([0-9]|1[0-4]))$/;
function logDate(date){
  if(typeof date!=="string"||!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(date))return false;
  const parsed=new Date(date+"T12:00:00Z");
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===date;
}
function nutrientOK(k,v){return v===null||(typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=(k==="calories"?100000:10000));}
function validLogId(id,d){
  if(typeof id!=="string"||!logDate(d.date))return false;
  if(d.source==="plan")return typeof d.slot==="string"&&LOG_SLOT.test(d.slot)&&id===d.date+"_p_"+d.slot&&d.category!=="total";
  if(d.source==="manual")return d.slot===""&&d.category!=="total"&&new RegExp("^"+d.date+"_m_[a-f0-9-]{36}$").test(id);
  return d.source==="total"&&d.slot===""&&d.category==="total"&&id===d.date+"_total";
}
function validateLog(id,d){
  if(!d||typeof d!=="object"||!LOG_FIELDS.every(k=>Object.hasOwn(d,k))||
      !validLogId(id,d)||!LOG_CATEGORIES.includes(d.category)||
      typeof d.name!=="string"||!d.name.trim()||d.name.length>150||
      typeof d.quantity!=="string"||d.quantity.length>80||
      typeof d.notes!=="string"||d.notes.length>500||
      !NUTRIENTS.every(k=>nutrientOK(k,d[k])))
    throw new Error("Check the nutrition entry fields and try again.");
  return Object.fromEntries(LOG_FIELDS.map(k=>[k,d[k]]));
}
function dayFrom(snap,date){
  if(!snap.exists())return {date,complete:false,revision:0};
  const d=snap.data();
  if(d.date!==date||typeof d.complete!=="boolean"||!Number.isInteger(d.revision)||d.revision<1||d.revision>1000000000)
    throw new Error("Invalid saved nutrition day.");
  return {date,complete:d.complete,revision:d.revision};
}
function goalsFrom(input){
  if(!input)return Object.fromEntries(NUTRIENTS.map(k=>[k,null]));
  if(!NUTRIENTS.every(k=>nutrientOK(k,input[k])&&(input[k]===null||input[k]>0)))throw new Error("Enter positive reference values or leave them blank.");
  return Object.fromEntries(NUTRIENTS.map(k=>[k,input[k]]));
}
// Phase 4: a date-bounded private fitness collection, independent of rotations.
const FITNESS_SCHEMA={
  activity:{text:{planned:80,cardioType:80,cardioDetails:120,symptoms:300,recovery:300,notes:500},
    number:{gymMinutes:1440,cardioMinutes:1440,distanceKm:1000,steps:200000,sleepHours:24,waterL:30,weightKg:1000},
    integer:["steps"],enum:{status:["","gym","cardio","recovery","rest","other"]}},
  strength:{text:{workout:80,exercise:120,notes:500},number:{load1Kg:2000,reps1:1000,load2Kg:2000,reps2:1000,load3Kg:2000,reps3:1000},
    integer:["reps1","reps2","reps3"],enum:{}},
  measurement:{text:{notes:500},number:{waistCm:500,chestCm:500,leftArmCm:500,rightArmCm:500,leftThighCm:500,rightThighCm:500},
    integer:[],enum:{photo:["","yes","no"]}},
  review:{text:{wins:500,recovery:500,adjustments:500},number:{plannedGym:7},integer:["plannedGym"],enum:{}}
};
function validFitnessId(id,d){
  if(!logDate(d?.date)||typeof id!=="string"||!Object.hasOwn(FITNESS_SCHEMA,d.kind))return false;
  if(d.kind==="strength")return new RegExp("^"+d.date+"_s_[a-f0-9-]{36}$").test(id);
  return id===d.date+"_"+({activity:"a",measurement:"m",review:"r"}[d.kind]);
}
function validateFitness(id,d){
  if(!validFitnessId(id,d))throw new Error("Invalid fitness record.");
  const spec=FITNESS_SCHEMA[d.kind],clean={date:d.date,kind:d.kind};
  for(const [key,max] of Object.entries(spec.text)){
    if(typeof d[key]!=="string"||d[key].length>max)throw new Error("Check the fitness text fields.");
    clean[key]=d[key];
  }
  for(const [key,max] of Object.entries(spec.number)){
    const v=d[key];
    if(v!==null&&(typeof v!=="number"||!Number.isFinite(v)||v<0||v>max||
        (spec.integer.includes(key)&&!Number.isInteger(v))||
        ((key==="weightKg"||key.endsWith("Cm"))&&v===0)))
      throw new Error("Check the fitness numbers and units.");
    clean[key]=v;
  }
  for(const [key,values] of Object.entries(spec.enum)){
    if(!values.includes(d[key]))throw new Error("Check the fitness record selections.");
    clean[key]=d[key];
  }
  if(d.kind==="strength"&&(!d.exercise.trim()||![d.reps1,d.reps2,d.reps3].some(v=>v!==null&&v>0)))
    throw new Error("Enter an exercise and at least one completed set of repetitions.");
  return clean;
}
function metaFrom(snap) {
  const d = snap.data();
  if (d.schemaVersion !== 2 || !/^[a-f0-9-]{36}$/.test(d.rotationId) ||
      typeof d.startDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d.startDate) ||
      typeof d.planJson !== "string" || new TextEncoder().encode(d.planJson).length > PLAN_LIMIT ||
      !Number.isInteger(d.weekCount) || d.weekCount < 1 || d.weekCount > 5)
    throw new Error("The shared plan has an unsupported format. Restore it from a valid backup in Firestore.");
  return d;
}
function authMessage(error) {
  switch (error?.code) {
    case "auth/popup-blocked": return "Google sign-in was blocked. Open the site directly in Safari, allow the pop-up temporarily, then try again.";
    case "auth/popup-closed-by-user": return "Google sign-in was cancelled. Try again when ready.";
    case "auth/unauthorized-domain": return "Add bhite1.github.io to Firebase Authentication → Settings → Authorized domains, then try again.";
    case "auth/operation-not-allowed": return "Enable the Google sign-in provider in Firebase Authentication.";
    case "auth/network-request-failed": return "Could not reach Google. Reconnect and try again.";
    case "auth/cancelled-popup-request": return "A Google sign-in window is already open.";
    case "permission-denied": return "Access denied. Sign in with one of the two authorized Google accounts and check that the private Firestore rules have been published.";
    case "unavailable": return "Firebase is temporarily unreachable. Reconnect and try again.";
    default: return error?.message || "Something went wrong. Please try again.";
  }
}

export async function makeCloud({ onChange, onError }) {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  // Explicitly opt in to persistence on trusted personal devices.
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
  // Persistence is local to the Safari/browser or installed web-app storage context.
  // Firebase Auth can fall back to its default persistence if browser storage is restricted.
  await setPersistence(auth, browserLocalPersistence).catch(() => {});
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt: "select_account"});
  const homeRef = doc(db,"households",HOUSEHOLD);
  const weeksRef = rotation => collection(db,"households",HOUSEHOLD,"rotations",rotation,"weeks");
  const weekRef = (rotation,week) => doc(db,"households",HOUSEHOLD,"rotations",rotation,"weeks",String(week));
  const memberRef = uid => doc(db,"households",HOUSEHOLD,"members",uid);
  const portionsRef = rotation => collection(db,"households",HOUSEHOLD,"rotations",rotation,"portions");
  const portionRef = (rotation,uid,key) => doc(db,"households",HOUSEHOLD,"rotations",rotation,"portions",uid+"_"+key);
  let portionUnsub, portionGeneration=0, portions=[], portionStatus="loading", portionError="", portionPending=false;
  let user = null, epoch = 0, verified = false, meta = null, weekRows = {}, prefs = profileFrom(null);
  const personalRef = uid => doc(db,"households",HOUSEHOLD,"members",uid,"personal","profile");
  let personalUnsub, personalGeneration=0, personal=null, personalStatus="loading",
    personalError="", personalSaving=false, personalExists=false;
  const nutritionEntriesRef=uid=>collection(db,"households",HOUSEHOLD,"members",uid,"nutritionEntries");
  const nutritionDaysRef=uid=>collection(db,"households",HOUSEHOLD,"members",uid,"nutritionDays");
  const nutritionEntryRef=(uid,id)=>doc(db,"households",HOUSEHOLD,"members",uid,"nutritionEntries",id);
  const nutritionDayRef=(uid,date)=>doc(db,"households",HOUSEHOLD,"members",uid,"nutritionDays",date);
  const nutritionGoalsRef=uid=>doc(db,"households",HOUSEHOLD,"members",uid,"personal","nutritionGoals");
  let nutritionEntryUnsub,nutritionDayUnsub,nutritionGoalsUnsub,nutritionGeneration=0,goalsGeneration=0;
  let nutritionEntries=[],nutritionDays={},nutritionRange=null,nutritionStatus="idle",nutritionError="",nutritionSaving=false;
  let entryConfirmed=false,dayConfirmed=false,entryServer=false,dayServer=false;
  let nutritionGoals=null,nutritionGoalsStatus="idle",nutritionGoalsError="",goalsSaving=false;
  const fitnessRef=uid=>collection(db,"households",HOUSEHOLD,"members",uid,"fitnessRecords");
  const fitnessDoc=(uid,id)=>doc(db,"households",HOUSEHOLD,"members",uid,"fitnessRecords",id);
  let fitnessUnsub,fitnessGeneration=0,fitnessRows=[],fitnessRange=null,fitnessStatus="idle",fitnessError="",fitnessSaving=false,fitnessConfirmed=false;
  let homeUnsub, weeksUnsub, prefsUnsub, activeRotation = "", phase = "loading", message = "";
  let homeServer = false, weeksServer = false, prefsServer = false, weeksLoaded = false;
  let homePending = false, weeksPending = false, prefsPending = false, inflight = 0;
  let mutationIssue = "", setupBusy = false;
  const still = n => n === epoch;
  function pending(){return homePending || weeksPending || prefsPending || personalSaving || portionPending || nutritionSaving || goalsSaving || fitnessSaving || inflight>0;}
  function emit(){
    let status = "Connecting";
    if (mutationIssue) status = "Sync issue";
    else if (pending()) status = navigator.onLine ? "Syncing changes…" : "Offline · changes queued";
    else if (!navigator.onLine) status = "Offline · cached";
    else if (homeServer && weeksServer && prefsServer) status = "Synced";
    else if (phase === "ready") status = "Connecting · cached";
    onChange({phase,message,user:user?{uid:user.uid,email:user.email,displayName:user.displayName}:null,
      meta:phase==="ready"?meta:null,weeks:phase==="ready"?weekRows:{},prefs,status,pending:pending(),
      setupBusy,online:navigator.onLine,mutationIssue,prefsLoaded:prefsServer||verified,
      personal:verified&&personalStatus==="ready"?personal:null,
      personalStatus,personalError,personalSaving,personalExists,
      portions:phase==="ready"?portions:[],portionStatus,portionError,
      nutritionEntries:verified&&phase==="ready"&&entryConfirmed&&dayConfirmed&&nutritionStatus!=="error"?nutritionEntries:[],
      nutritionDays:verified&&phase==="ready"&&entryConfirmed&&dayConfirmed&&nutritionStatus!=="error"?nutritionDays:{},nutritionRange,nutritionStatus,nutritionError,nutritionSaving,
      nutritionGoals:verified&&phase==="ready"?nutritionGoals:null,nutritionGoalsStatus,nutritionGoalsError,goalsSaving,
      fitnessRows:verified&&phase==="ready"&&fitnessConfirmed&&["ready","cached"].includes(fitnessStatus)?fitnessRows:[],fitnessRange,fitnessStatus,fitnessError,fitnessSaving});
  }
  function stopPersonal(){
    personalUnsub?.(); personalUnsub=undefined; personalGeneration++;
    personal=null; personalStatus="loading"; personalError="";
    personalExists=false; personalSaving=false;
  }
  function stopPortions(){
    portionUnsub?.();portionUnsub=undefined;portionGeneration++;
    portions=[];portionStatus="loading";portionError="";portionPending=false;
  }
  function listenPortions(n,rotation){
    stopPortions();
    const g=portionGeneration;
    const current=()=>still(n)&&g===portionGeneration&&verified&&activeRotation===rotation;
    portionUnsub=onSnapshot(portionsRef(rotation),{includeMetadataChanges:true},snap=>{
      if(!current())return;
      const rows=[];
      for(const ds of snap.docs){
        const p=ds.data();
        if(typeof p.uid!=="string"||!p.uid||typeof p.mealKey!=="string"||!MEAL_KEY.test(p.mealKey)||
          ds.id!==p.uid+"_"+p.mealKey||!Number.isInteger(p.quarters)||p.quarters<0||p.quarters>16)continue;
        rows.push({uid:p.uid,mealKey:p.mealKey,quarters:p.quarters});
      }
      // Sort so metadata-only snapshots never spuriously rerender the UI.
      portions=rows.sort((a,b)=>(a.uid+"_"+a.mealKey).localeCompare(b.uid+"_"+b.mealKey));
      portionStatus=snap.metadata.fromCache?"cached":"ready";
      portionError="";portionPending=snap.metadata.hasPendingWrites;emit();
    },error=>{
      if(!current())return;
      portions=[];portionStatus="error";portionPending=false;
      portionError=error?.code==="permission-denied"?"Publish the Phase 2 Firestore rules to enable portion editing.":"Could not load shared portions. Reconnect and retry.";
      emit();
    });
  }
  function stopNutritionWindow(){
    nutritionEntryUnsub?.();nutritionDayUnsub?.();nutritionEntryUnsub=nutritionDayUnsub=undefined;nutritionGeneration++;
    nutritionEntries=[];nutritionDays={};nutritionRange=null;nutritionStatus="idle";nutritionError="";
    entryConfirmed=dayConfirmed=entryServer=dayServer=false;
  }
  function stopGoals(){
    nutritionGoalsUnsub?.();nutritionGoalsUnsub=undefined;goalsGeneration++;
    nutritionGoals=null;nutritionGoalsStatus="idle";nutritionGoalsError="";
  }
  function stopFitness(){
    fitnessUnsub?.();fitnessUnsub=undefined;fitnessGeneration++;
    fitnessRows=[];fitnessRange=null;fitnessStatus="idle";fitnessError="";fitnessConfirmed=false;
  }
  function stop(){
    stopFitness();fitnessSaving=false;
    stopNutritionWindow();stopGoals();nutritionSaving=goalsSaving=false;
    stopPortions();
    stopPersonal();
    homeUnsub?.(); weeksUnsub?.(); prefsUnsub?.();
    homeUnsub=weeksUnsub=prefsUnsub=undefined;
  }
  function stopWeeks(){
    stopPortions(); weeksUnsub?.(); weeksUnsub=undefined; activeRotation=""; weekRows={};
    weeksLoaded=weeksServer=weeksPending=false;
  }
  function denied(error) {
    stop(); epoch++; inflight=0; homePending=weeksPending=prefsPending=setupBusy=false;
    verified=false; writeTrust(null); meta=null; weekRows={}; prefs=profileFrom(null);
    phase=error?.code==="permission-denied"?"denied":"error"; message=authMessage(error); emit();
  }
  function listenerError(error,n) {
    if(!still(n))return;
    denied(error);
  }
  function updatePhase(){
    if(verified && meta && weeksLoaded) {phase="ready";message="";}
    emit();
  }
  function listenWeeks(n,rotation,count) {
    stopWeeks(); activeRotation=rotation;
    listenPortions(n,rotation);
    weeksUnsub=onSnapshot(weeksRef(rotation),{includeMetadataChanges:true},snap=>{
      if(!still(n)||activeRotation!==rotation)return;
      const next={};
      for(const ds of snap.docs){
        if(!/^[0-4]$/.test(ds.id)||Number(ds.id)>=count)continue;
        const data=ds.data();
        next[ds.id]={checks:keyMap(data.checks),cooked:keyMap(data.cooked)};
      }
      // Init/replace seeds all week documents atomically. Do not mistake an
      // empty unprimed offline cache for authoritative empty checklists.
      if (!snap.metadata.fromCache || (verified && Object.keys(next).length===count)) {
        weekRows=next; weeksLoaded=true;
      }
      weeksServer=!snap.metadata.fromCache;
      weeksPending=snap.metadata.hasPendingWrites;
      updatePhase();
    },error=>listenerError(error,n));
  }
  function listenPrefs(n,uid) {
    prefsUnsub=onSnapshot(memberRef(uid),{includeMetadataChanges:true},snap=>{
      if(!still(n)||!verified)return;
      if(snap.exists())prefs=profileFrom(snap.data());
      else if(!snap.metadata.fromCache)prefs=profileFrom(null);
      prefsServer=!snap.metadata.fromCache;
      prefsPending=snap.metadata.hasPendingWrites;
      emit();
    },error=>listenerError(error,n));
  }
  function listenPersonal(n,uid) {
    // Unlike shared meal planning, a personal profile is not shown from an
    // unverified offline cache on a newly opened auth session. No profile
    // errors can deny the existing household or its legacy preferences.
    stopPersonal();
    const generation=personalGeneration;
    const current=()=>still(n)&&verified&&user?.uid===uid&&generation===personalGeneration;
    personalUnsub=onSnapshot(personalRef(uid),{includeMetadataChanges:true},snap=>{
      if(!current() || snap.metadata.fromCache || snap.metadata.hasPendingWrites)return;
      personalExists=snap.exists();
      personal=personalFrom(personalExists?snap.data():null,user);
      personalStatus="ready"; personalError=""; emit();
    },error=>{
      if(!current())return;
      personal=null; personalExists=false; personalStatus="error";
      personalError=error?.code==="permission-denied"
        ?"Personal profiles are unavailable. Publish the Phase 1 Firestore rules, then retry."
        :"Could not load your personal profile. Reconnect and retry.";
      emit();
    });
    emit();
  }
  async function savePersonal(input,expected){
    assertReady();
    if(!navigator.onLine||personalStatus!=="ready"||!personal)
      throw new Error("Connect to the internet and load your profile before saving.");
    if(personalSaving)throw new Error("Your profile is already saving.");
    const clean=validatePersonal(input),base=validatePersonal(expected);
    for(const key of ["displayName","dietaryPreferences","fitnessGoals"])clean[key]=clean[key].trim();
    const n=epoch,uid=user.uid,account=user,ref=personalRef(uid);
    personalSaving=true; emit();
    try{
      // Use an online transaction. Reject concurrent edits rather than
      // silently overwriting them or queuing a sensitive stale update.
      await runTransaction(db,async tx=>{
        if(!still(n)||user?.uid!==uid)throw new Error("Your account changed.");
        const snap=await tx.get(ref), remote=personalFrom(snap.exists()?snap.data():null,account);
        if(PERSONAL_FIELDS.some(key=>remote[key]!==base[key]))
          throw new Error("Your profile changed on another device. Reset the form to the latest saved profile and try again.");
        tx.set(ref,{schemaVersion:1,...clean,updatedAt:serverTimestamp()});
      });
      if(still(n)&&user?.uid===uid){
        personal=clean; personalExists=true; personalStatus="ready";
      }
    }finally{
      if(still(n)){personalSaving=false;emit();}
    }
  }
  function listenNutritionGoals(force=false){
    assertReady();
    if(!force&&nutritionGoalsStatus!=="idle")return;
    stopGoals();nutritionGoalsStatus="loading";
    const n=epoch,uid=user.uid,g=goalsGeneration;
    const current=()=>still(n)&&g===goalsGeneration&&verified&&user?.uid===uid;
    nutritionGoalsUnsub=onSnapshot(nutritionGoalsRef(uid),{includeMetadataChanges:true},snap=>{
      if(!current())return;
      if(snap.metadata.fromCache||snap.metadata.hasPendingWrites){
        if(nutritionGoals){nutritionGoalsStatus="cached";emit();}
        return;
      }
      try{nutritionGoals=goalsFrom(snap.exists()?snap.data():null);nutritionGoalsStatus="ready";nutritionGoalsError="";}
      catch(error){nutritionGoals=null;nutritionGoalsStatus="error";nutritionGoalsError=error.message;}
      emit();
    },error=>{
      if(!current())return;
      nutritionGoals=null;nutritionGoalsStatus="error";nutritionGoalsError=error?.code==="permission-denied"?"Publish the Phase 3 rules to enable private nutrition references.":"Could not load your nutrition references.";emit();
    });
  }
  function watchNutrition(from,to,force=false){
    assertReady();
    if(!logDate(from)||!logDate(to)||from>to||(new Date(to+"T12:00:00Z")-new Date(from+"T12:00:00Z"))>45*86400000)
      throw new Error("Invalid nutrition date range.");
    if(!force&&nutritionRange?.from===from&&nutritionRange?.to===to)return;
    stopNutritionWindow();nutritionRange={from,to};nutritionStatus="loading";
    const n=epoch,uid=user.uid,g=nutritionGeneration;
    const current=()=>still(n)&&g===nutritionGeneration&&verified&&user?.uid===uid;
    const validRange=()=>current()&&nutritionStatus!=="error";
    function updateNutritionStatus(){
      nutritionStatus=entryConfirmed&&dayConfirmed?(entryServer&&dayServer?"ready":"cached"):"loading";
      emit();
    }
    function fail(error){
      if(!validRange())return;
      nutritionEntries=[];nutritionDays={};nutritionStatus="error";
      nutritionError=error?.code==="permission-denied"?"Publish the Phase 3 Firestore rules to enable your private nutrition log.":"Could not load your nutrition log. Reconnect and retry.";
      emit();
    }
    // Even for previously trusted accounts, do not release cached nutrition
    // data for a new window until server confirmation of both private queries.
    const windowQuery=ref=>query(ref,where("date",">=",from),where("date","<=",to));
    nutritionEntryUnsub=onSnapshot(windowQuery(nutritionEntriesRef(uid)),{includeMetadataChanges:true},snap=>{
      if(!validRange())return;
      if(snap.metadata.hasPendingWrites)return;
      entryServer=!snap.metadata.fromCache;
      if(entryServer){
        const next=[];
        try{
          for(const ds of snap.docs){const d=validateLog(ds.id,ds.data());if(d.date>=from&&d.date<=to)next.push({id:ds.id,...d});}
        }catch(error){fail(error);return;}
        nutritionEntries=next.sort((a,b)=>a.id.localeCompare(b.id));entryConfirmed=true;
      }
      updateNutritionStatus();
    },fail);
    nutritionDayUnsub=onSnapshot(windowQuery(nutritionDaysRef(uid)),{includeMetadataChanges:true},snap=>{
      if(!validRange())return;
      if(snap.metadata.hasPendingWrites)return;
      dayServer=!snap.metadata.fromCache;
      if(dayServer){
        const next={};
        try{for(const ds of snap.docs){if(logDate(ds.id)&&ds.id>=from&&ds.id<=to)next[ds.id]=dayFrom(ds,ds.id);}}
        catch(error){fail(error);return;}
        nutritionDays=next;dayConfirmed=true;
      }
      updateNutritionStatus();
    },fail);
    listenNutritionGoals(force);emit();
  }
  function assertNutritionDate(date){
    assertReady();
    if(!navigator.onLine||nutritionStatus!=="ready"||!nutritionRange)throw new Error("Connect and load your private nutrition log before editing.");
    if(!logDate(date)||date<nutritionRange.from||date>nutritionRange.to)throw new Error("Open this date in your nutrition log before editing.");
    if(nutritionSaving)throw new Error("A nutrition change is already saving.");
  }
  function nextDay(date,remote,complete){
    if(remote.revision>=1000000000)throw new Error("Nutrition day revision limit reached.");
    return {date,complete,revision:remote.revision+1,updatedAt:serverTimestamp()};
  }
  async function mutateNutritionEntry(date,id,input,expected){
    assertNutritionDate(date);
    const value=input===null?null:validateLog(id,input);
    const base=expected===null?null:validateLog(id,expected);
    if((value&&value.date!==date)||(base&&base.date!==date)||(!value&&!base))throw new Error("Invalid nutrition entry date.");
    if(value&&base&&(value.source!==base.source||value.slot!==base.slot))throw new Error("The original log source cannot be changed.");
    if(value){value.name=value.name.trim();value.quantity=value.quantity.trim();value.notes=value.notes.trim();}
    const n=epoch,uid=user.uid,ref=nutritionEntryRef(uid,id),dayRef=nutritionDayRef(uid,date);
    nutritionSaving=true;emit();
    try{
      await runTransaction(db,async tx=>{
        if(!still(n)||user?.uid!==uid)throw new Error("Your account changed.");
        const snap=await tx.get(ref),daySnap=await tx.get(dayRef);
        const remote=snap.exists()?validateLog(id,snap.data()):null;
        if(JSON.stringify(remote)!==JSON.stringify(base))throw new Error("This entry changed on another device or is already logged. Refresh the log before trying again.");
        const day=dayFrom(daySnap,date);
        if(value)tx.set(ref,{...value,updatedAt:serverTimestamp()});else tx.delete(ref);
        // Every food edit reopens the day for review. Concurrent edits to
        // different foods merge, rather than replacing a whole day's data.
        tx.set(dayRef,nextDay(date,day,false));
      });
    }finally{if(still(n)){nutritionSaving=false;emit();}}
  }
  async function setNutritionComplete(date,complete,revision){
    assertNutritionDate(date);
    if(typeof complete!=="boolean"||!Number.isInteger(revision)||revision<0)throw new Error("Invalid completion status.");
    if(complete&&!nutritionEntries.some(e=>e.date===date))throw new Error("Log a food or daily total before marking the day complete.");
    const n=epoch,uid=user.uid,ref=nutritionDayRef(uid,date);
    nutritionSaving=true;emit();
    try{
      await runTransaction(db,async tx=>{
        if(!still(n)||user?.uid!==uid)throw new Error("Your account changed.");
        const remote=dayFrom(await tx.get(ref),date);
        if(remote.revision!==revision)throw new Error("This day changed on another device. Review the latest entries before marking it complete.");
        tx.set(ref,nextDay(date,remote,complete));
      });
    }finally{if(still(n)){nutritionSaving=false;emit();}}
  }
  async function saveNutritionGoals(input,expected){
    assertReady();
    if(!navigator.onLine||nutritionGoalsStatus!=="ready"||!nutritionGoals||goalsSaving)throw new Error("Connect and load your nutrition references before saving.");
    const clean=goalsFrom(input),base=goalsFrom(expected);
    const n=epoch,uid=user.uid,ref=nutritionGoalsRef(uid);
    goalsSaving=true;emit();
    try{
      await runTransaction(db,async tx=>{
        if(!still(n)||user?.uid!==uid)throw new Error("Your account changed.");
        const snap=await tx.get(ref),remote=goalsFrom(snap.exists()?snap.data():null);
        if(JSON.stringify(remote)!==JSON.stringify(base))throw new Error("Your references changed on another device. Cancel and reopen the form.");
        tx.set(ref,{...clean,updatedAt:serverTimestamp()});
      });
    }finally{if(still(n)){goalsSaving=false;emit();}}
  }
  function watchFitness(from,to,force=false){
    assertReady();
    if(!logDate(from)||!logDate(to)||from>to||(new Date(to+"T12:00:00Z")-new Date(from+"T12:00:00Z"))>45*86400000)
      throw new Error("Invalid fitness date range.");
    if(fitnessSaving||(!force&&fitnessRange?.from===from&&fitnessRange?.to===to))return;
    stopFitness();fitnessRange={from,to};fitnessStatus="loading";
    const n=epoch,uid=user.uid,g=fitnessGeneration;
    const current=()=>still(n)&&g===fitnessGeneration&&verified&&user?.uid===uid&&fitnessStatus!=="error";
    function fail(error){
      if(!current())return;
      fitnessRows=[];fitnessConfirmed=false;fitnessStatus="error";
      fitnessError=error?.code==="permission-denied"?"Publish the Phase 4 Firestore rules to enable your private fitness log.":"Could not load your fitness log. Reconnect and retry.";
      emit();
    }
    try{
      fitnessUnsub=onSnapshot(query(fitnessRef(uid),where("date",">=",from),where("date","<=",to)),{includeMetadataChanges:true},snap=>{
        if(!current()||snap.metadata.hasPendingWrites)return;
        if(snap.metadata.fromCache){if(fitnessConfirmed){fitnessStatus="cached";emit();}return;}
        try{
          fitnessRows=snap.docs.map(ds=>({id:ds.id,...validateFitness(ds.id,ds.data())}))
            .filter(d=>d.date>=from&&d.date<=to).sort((a,b)=>a.id.localeCompare(b.id));
          fitnessConfirmed=true;fitnessStatus="ready";fitnessError="";emit();
        }catch(error){fail(error);}
      },fail);
    }catch(error){fail(error);}
    emit();
  }
  async function mutateFitness(id,input,expected){
    assertReady();
    if(!navigator.onLine||fitnessStatus!=="ready"||!fitnessRange||fitnessSaving)
      throw new Error("Connect and load your private fitness log before editing.");
    const value=input===null?null:validateFitness(id,input),base=expected===null?null:validateFitness(id,expected);
    const date=(value||base)?.date;
    if(!date||date<fitnessRange.from||date>fitnessRange.to||(value&&base&&(value.date!==base.date||value.kind!==base.kind)))
      throw new Error("Open the record's date before editing.");
    const n=epoch,uid=user.uid,ref=fitnessDoc(uid,id);
    fitnessSaving=true;emit();
    try{
      await runTransaction(db,async tx=>{
        if(!still(n)||user?.uid!==uid)throw new Error("Your account changed.");
        const snap=await tx.get(ref),remote=snap.exists()?validateFitness(id,snap.data()):null;
        if(JSON.stringify(remote)!==JSON.stringify(base))
          throw new Error("This fitness record changed on another device. Cancel and reopen the latest record.");
        if(!still(n)||user?.uid!==uid)throw new Error("Your account changed.");
        if(value)tx.set(ref,{...value,updatedAt:serverTimestamp()});else tx.delete(ref);
      });
    }finally{if(still(n)){fitnessSaving=false;emit();}}
  }
  function begin(nextUser){
    stop(); epoch++; const n=epoch;
    user=nextUser; verified=false; meta=null; weekRows={}; prefs=profileFrom(null); activeRotation="";
    homeServer=weeksServer=prefsServer=weeksLoaded=false;
    homePending=weeksPending=prefsPending=false;
    inflight=0; setupBusy=false; mutationIssue=""; message="";
    if(!user){phase="signedOut";emit();return;}
    if(!user.emailVerified || !user.providerData.some(x=>x.providerId==="google.com")){
      phase="denied";message="Use a verified Google account to continue.";emit();return;
    }
    // A UID that was authorized by the server on this device may use the
    // offline cache. New/different accounts never see cached household data.
    verified=readTrust()===user.uid;
    phase="checking";emit();
    if(verified) {listenPrefs(n,user.uid);listenPersonal(n,user.uid);}
    homeUnsub=onSnapshot(homeRef,{includeMetadataChanges:true},snap=>{
      if(!still(n))return;
      homeServer=!snap.metadata.fromCache;
      homePending=snap.metadata.hasPendingWrites;
      if(!snap.metadata.fromCache){
        if(!verified){verified=true;writeTrust(user.uid);listenPrefs(n,user.uid);listenPersonal(n,user.uid);}
        else writeTrust(user.uid);
      }
      if(!verified){emit();return;}
      if(!snap.exists()){
        if(!snap.metadata.fromCache){
          meta=null;stopWeeks();phase="setup";message="No shared plan exists yet. Initialize it from one device.";
        }
        emit();return;
      }
      let next;
      try {next=metaFrom(snap);} catch(error){denied(error);return;}
      const changed=activeRotation!==next.rotationId;
      meta=next;
      if(changed){
        phase="checking";message="Loading the shared rotation…";
        listenWeeks(n,next.rotationId,next.weekCount);
      }
      updatePhase();
    },error=>listenerError(error,n));
  }
  onAuthStateChanged(auth,begin,error=>denied(error));
  window.addEventListener("online",emit);
  window.addEventListener("offline",emit);
  
  function assertReady(){
    if(phase!=="ready"||!user||!verified||!meta)throw new Error("The shared plan is not ready.");
  }
  function ensureSetup(){
    if(!user||!verified||phase!=="setup")throw new Error("Wait until Firebase confirms that setup is needed.");
  }
  function queueWrite(ref,data,isolated=false) {
    const n=epoch; inflight++; mutationIssue="";
    // setDoc with merge=true merges individual nested map entries; even
    // different grocery checks in the same week cannot overwrite each other.
    const promise=setDoc(ref,data,{merge:true});
    emit();
    promise.then(()=>{
      if(!still(n))return;
      inflight=Math.max(0,inflight-1);emit();
    }).catch(error=>{
      if(!still(n))return;
      inflight=Math.max(0,inflight-1);
      mutationIssue=authMessage(error);
      onError("Change wasn't saved: "+mutationIssue);
      if(error.code==="permission-denied"&&!isolated)denied(error);else emit();
    });
    return promise;
  }
  function updateWeek(w,field,patch){
    assertReady();
    if(!Number.isInteger(w)||w<0||w>=meta.weekCount||!["checks","cooked"].includes(field))throw new Error("Invalid checklist.");
    const clean=keyMap(patch);
    if(!Object.keys(clean).length)return Promise.resolve();
    return queueWrite(weekRef(meta.rotationId,w),{[field]:clean});
  }
  // Online-only atomic compare-and-swap protects initialization and shared
  // plan replacements from concurrent changes. New rotations have new IDs.
  async function writeRotation(plan,startDate,seed,expected){
    if(expected===null)ensureSetup();else assertReady();
    if(!navigator.onLine)throw new Error("Reconnect before initializing or replacing the shared plan.");
    if(setupBusy)throw new Error("A plan update is already in progress.");
    const planJson=JSON.stringify(plan);
    if(new TextEncoder().encode(planJson).length>PLAN_LIMIT)throw new Error("Plan is too large for shared storage (700 KB limit).");
    const weekCount=Math.ceil(plan.days.length/7),rotationId=crypto.randomUUID();
    const uid=user.uid,n=epoch;
    setupBusy=true;emit();
    try{
      await runTransaction(db,async transaction=>{
        const current=await transaction.get(homeRef);
        if(expected===null && current.exists())throw new Error("The other user has already initialized the household. Their plan will load automatically.");
        if(expected!==null && (!current.exists()||current.data().rotationId!==expected))throw new Error("The household plan changed on another device. Review it before trying again.");
        transaction.set(homeRef,{schemaVersion:2,rotationId,startDate,weekCount,planJson,updatedAt:serverTimestamp(),updatedBy:uid});
        for(let w=0;w<weekCount;w++){
          const source=seed?.[w]||{};
          transaction.set(weekRef(rotationId,w),{checks:keyMap(source.checks),cooked:keyMap(source.cooked)});
        }
      });
      return rotationId;
    }finally{
      if(still(n)){setupBusy=false;emit();}
    }
  }
  return {
    signIn: () => signInWithPopup(auth,provider).catch(error=>{onError(authMessage(error));}),
    signOut: async () => {
      if(pending()||setupBusy)throw new Error("Wait for pending changes to synchronize before signing out.");
      writeTrust(null); await signOut(auth);
    },
    retry: () => begin(auth.currentUser),
    retryPersonal: () => {assertReady(); if(!personalSaving)listenPersonal(epoch,user.uid);},
    savePersonal,
    watchFitness,
    mutateFitness,
    watchNutrition,
    mutateNutritionEntry,
    setNutritionComplete,
    saveNutritionGoals,
    retryPortions: () => {assertReady();listenPortions(epoch,meta.rotationId);},
    setPortion: (mealKey,quarters) => {
      assertReady();
      if(portionStatus!=="ready"&&portionStatus!=="cached")throw new Error("Wait for shared portions to load.");
      if(typeof mealKey!=="string"||!MEAL_KEY.test(mealKey)||!Number.isInteger(quarters)||quarters<0||quarters>16)throw new Error("Invalid portion.");
      // A syntactically valid key must also exist in the active plan.
      const m=MEAL_KEY.exec(mealKey),day=JSON.parse(meta.planJson).days[Number(m[1])];
      if(!day||(m[2].startsWith("s")&&Number(m[3])>=day.snacks.length))throw new Error("This meal is not in the current plan.");
      return queueWrite(portionRef(meta.rotationId,user.uid,mealKey),{uid:user.uid,mealKey,quarters},true);
    },
    initialize: (plan,date,seed) => writeRotation(plan,date,seed,null),
    replace: (plan,date,seed) => writeRotation(plan,date,seed,meta?.rotationId),
    setCheck: (w,id,value) => updateWeek(w,"checks",{[id]:value}),
    setCooked: (w,id,value) => updateWeek(w,"cooked",{[id]:value}),
    resetWeek: (w,ids) => updateWeek(w,"checks",Object.fromEntries(ids.map(id=>[id,false]))),
    setPreference: patch => {
      assertReady();
      const out={};
      if(Object.hasOwn(patch,"dailyTarget"))out.dailyTarget=profileFrom(patch).dailyTarget;
      if(Object.hasOwn(patch,"hideChecked"))out.hideChecked=patch.hideChecked===true;
      if(!Object.keys(out).length)return Promise.resolve();
      return queueWrite(memberRef(user.uid),out);
    },
  };
}
