var KEY="masroufi_v3";
var DAYS=["الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"];
var QUICK=["بنزين","تدخين","خرجات مع حبيبتي","مصروف الجيب","ملابس","أكل"];
function blankDays(){ var o={}; DAYS.forEach(function(d){ o[d]={off:false,home:false,love:false,indrive:false}; }); return o; }
var DEF={
  salary:"", payday:"", avance:"", avanceDay:15, deductions:"", salaryGot:false, avanceGot:false, resMoves:[],
  indrive:[],
  needs:[],
  debtsOut:[], debtsIn:[],
  parents:"",
  resTarget:"", resMonthly:"", resSaved:"",
  sleepFrom:"", sleepTo:"", workFrom:"", workTo:"",
  lateDay:"", lateFrom:"15:00", lateTo:"23:00",
  days:blankDays()
};
function deepCopy(o){ return JSON.parse(JSON.stringify(o)); }
var S=deepCopy(DEF);
try{
  var saved=JSON.parse(localStorage.getItem(KEY)||"null");
  if(saved){
    Object.keys(saved).forEach(function(k){
      if(k==="days"&&saved.days){ Object.keys(saved.days).forEach(function(d){ if(S.days[d]) Object.assign(S.days[d],saved.days[d]); }); }
      else if(saved[k]&&typeof saved[k]==="object"&&!Array.isArray(saved[k])){ Object.assign(S[k],saved[k]); }
      else { S[k]=saved[k]; }
    });
  }
}catch(e){ S=deepCopy(DEF); }
function $(id){ return document.getElementById(id); }
function dh(n){ n=Math.round((+n||0)*100)/100; return n.toLocaleString("en-US")+" درهم"; }
function num(n){ return Math.round(+n||0).toLocaleString("en-US"); }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function daysLeft(){
  if(!S.payday) return null;
  var now=new Date(), y=now.getFullYear(), m=now.getMonth();
  function targetFor(yy,mm){
    var dim=new Date(yy,mm+1,0).getDate();
    return new Date(yy,mm,Math.min(+S.payday,dim));
  }
  var target=targetFor(y,m);
  if(target<=now){ target=targetFor(y,m+1); }
  return Math.ceil((target-now)/86400000);
}
function sum(a,f){ return a.reduce(function(t,x){ return t+(f(x)||0); },0); }
