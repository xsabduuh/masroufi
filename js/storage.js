var KEY="masroufi_v3";
var DAYS=["الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت","الأحد"];
var QUICK=["بنزين","تدخين","خرجات مع حبيبتي","مصروف الجيب","ملابس","أكل"];
function blankDays(){ var o={}; DAYS.forEach(function(d){ o[d]={off:false,home:false,love:false,indrive:false}; }); return o; }
var DEF={
  salary:"", payday:"", avance:"", avanceDay:15, deductions:"", salaryGot:false, avanceGot:false, salaryGotDate:"", avanceGotDate:"", salaryGotTs:0, avanceGotTs:0, resMoves:[],
  indrive:[],
  needs:[],
  debtsOut:[], debtsIn:[],
  parents:"",
  resTarget:"", resMonthly:"", resSaved:"",
  sleepFrom:"", sleepTo:"", workFrom:"", workTo:"",
  lateDay:"", lateFrom:"15:00", lateTo:"23:00", lastBackup:"",
  days:blankDays()
};
function deepCopy(o){ return JSON.parse(JSON.stringify(o)); }
var S=deepCopy(DEF);
try{
  var saved=JSON.parse(localStorage.getItem(KEY)||"null");
  if(saved){
    Object.keys(saved).forEach(function(k){
      if(k==="days"&&saved.days){ Object.keys(saved.days).forEach(function(d){ if(S.days[d]) Object.assign(S.days[d],saved.days[d]); }); }
      else if(saved[k]&&typeof saved[k]==="object"&&!Array.isArray(saved[k])&&S[k]&&typeof S[k]==="object"){ Object.assign(S[k],saved[k]); }
      else { S[k]=saved[k]; }
    });
  }
}catch(e){ S=deepCopy(DEF); }
function $(id){ return document.getElementById(id); }
function dh(n){ n=Math.round((+n||0)*100)/100; return n.toLocaleString("en-US")+" درهم"; }
function num(n){ return Math.round(+n||0).toLocaleString("en-US"); }
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){ if(!window._saveWarned){ window._saveWarned=true; try{ toast("تعذّر الحفظ — تحقق من مساحة التخزين."); }catch(_){} } } }
// تاريخ محلي بصيغة YYYY-MM-DD (لا toISOString لأنه بتوقيت UTC وقد يرجّع يوماً سابقاً بعد منتصف الليل)
function isoLocal(d){ var p=function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()); }
function todayISO(){ return isoLocal(new Date()); }
// قراءة مبلغ يقبل الأرقام الهندية/المشرقية والفاصلة العربية (11,75 أو ١١٫٧٥ ← 11.75)
function parseNum(v){ var s=String(v==null?"":v).replace(/[٠-٩]/g,function(c){ return "٠١٢٣٤٥٦٧٨٩".indexOf(c); }).replace(/[۰-۹]/g,function(c){ return "۰۱۲۳۴۵۶۷۸۹".indexOf(c); }).replace(/[،٫,]/g,".").replace(/[^\d.\-]/g,""); var n=parseFloat(s); return isNaN(n)?0:n; }
function paydayTarget(yy,mm){
  var dim=new Date(yy,mm+1,0).getDate();
  return new Date(yy,mm,Math.min(+S.payday,dim));
}
// دورة الراتب: من يوم راتب إلى اليوم الذي يليه. الاستلام يُتتبَّع بتاريخه، فتنتقل الدورة تلقائياً.
function cycleInfo(){
  if(!S.payday) return null;
  var now=new Date(); now.setHours(0,0,0,0);
  var y=now.getFullYear(), m=now.getMonth();
  var thisM=paydayTarget(y,m);
  var start, next;
  if(thisM.getTime()<=now.getTime()){ start=thisM; next=paydayTarget(y,m+1); }
  else { start=paydayTarget(y,m-1); next=thisM; }
  var startISO=isoLocal(start);
  var received=!!(S.salaryGot&&(!S.salaryGotDate||S.salaryGotDate>=startISO));
  var avanceReceived=!!(S.avanceGot&&(!S.avanceGotDate||S.avanceGotDate>=startISO));
  return {
    start:start, next:next, startISO:startISO,
    cycleDays:Math.round((next-now)/86400000),
    daysSinceStart:Math.round((now-start)/86400000),
    cycleLength:Math.round((next-start)/86400000),
    received:received, avanceReceived:avanceReceived
  };
}
// الأيام حتى وصول الراتب: 0 إذا كان مستحقاً الآن ولم يُؤكَّد استلامه
function daysLeft(){
  var ci=cycleInfo();
  if(!ci) return null;
  return ci.received?ci.cycleDays:0;
}
// موعد التسبيق داخل الدورة الحالية
function avanceDateInCycle(ci){
  if(!ci||!S.avanceDay) return null;
  var dim=new Date(ci.start.getFullYear(),ci.start.getMonth()+1,0).getDate();
  var cand=new Date(ci.start.getFullYear(),ci.start.getMonth(),Math.min(+S.avanceDay,dim));
  if(cand.getTime()<ci.start.getTime()){
    var dim2=new Date(ci.next.getFullYear(),ci.next.getMonth()+1,0).getDate();
    cand=new Date(ci.next.getFullYear(),ci.next.getMonth(),Math.min(+S.avanceDay,dim2));
  }
  return cand;
}
function sum(a,f){ return a.reduce(function(t,x){ return t+(f(x)||0); },0); }

// نسخة احتياطية: تصدير/استيراد JSON مع تحقق من الشكل
function exportJSON(){
  return JSON.stringify({app:"masroufi",version:1,exportedAt:todayISO(),data:S},null,2);
}
function importJSON(text){
  var obj;
  try{ obj=JSON.parse(text); }catch(e){ return false; }
  var d=(obj&&obj.app==="masroufi"&&obj.data)?obj.data:obj;
  if(!d||typeof d!=="object"||Array.isArray(d)) return false;
  var arrKeys=["indrive","needs","debtsOut","debtsIn","resMoves"];
  for(var i=0;i<arrKeys.length;i++){ if(d[arrKeys[i]]!==undefined&&!Array.isArray(d[arrKeys[i]])) return false; }
  var fresh=deepCopy(DEF);
  Object.keys(d).forEach(function(k){
    if(!(k in DEF)) return;
    if(k==="days"&&d.days){ Object.keys(d.days).forEach(function(dd){ if(fresh.days[dd]&&d.days[dd]&&typeof d.days[dd]==="object") Object.assign(fresh.days[dd],d.days[dd]); }); }
    else fresh[k]=d[k];
  });
  S=fresh; save(); return true;
}
try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
