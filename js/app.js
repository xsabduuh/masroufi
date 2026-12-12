var App={
  addIndrive:function(){
    var amt=+$("indAmount").value;
    if(!amt){ alert("اكتب مبلغ دخل inDrive."); return; }
    var today=new Date().toISOString().slice(0,10);
    S.indrive.push({amount:amt,label:$("indLabel").value.trim(),date:today});
    $("indAmount").value=""; $("indLabel").value=""; render();
  },
  delIndrive:function(i){ if(confirm("حذف هذا الدخل؟")){ S.indrive.splice(i,1); render(); } },
  addNeed:function(){
    var name=$("needName").value.trim(), amt=+$("needAmt").value;
    if(!name||!amt){ alert("اكتب اسم المصروف ومبلغه."); return; }
    S.needs.push({name:name,amount:amt,kind:$("needKind").value,paid:false,rec:$("needRec").value==="once"?false:true,note:$("needNote").value.trim()});
    $("needName").value=""; $("needAmt").value=""; $("needNote").value=""; render();
  },
  toggleAvanceGot:function(){ S.avanceGot=!S.avanceGot; render(); },
  askPay:function(i){ PAYOPEN=(PAYOPEN===i)?-1:i; render(); },
  payDebt:function(i){
    var d=S.debtsOut[i]; if(!d) return;
    var inp=$("payAmt-"+i); var amt=inp?+inp.value:0;
    var rem=Math.max(0,(+d.total||0)-(+d.paid||0));
    if(!amt||amt<=0){ alert("اكتب مبلغ الدفعة."); return; }
    if(amt>rem){ amt=rem; }
    d.paid=(+d.paid||0)+amt;
    if(!Array.isArray(d.payments)) d.payments=[];
    d.payments.push({amount:amt,date:new Date().toISOString().slice(0,10)});
    PAYOPEN=-1; render();
  },
  resDeposit:function(){
    var amt=+$("resMoveAmt").value; if(!amt||amt<=0){ alert("اكتب مبلغ الإيداع."); return; }
    S.resSaved=(+S.resSaved||0)+amt;
    if(!Array.isArray(S.resMoves)) S.resMoves=[];
    S.resMoves.push({type:"in",amount:amt,reason:$("resMoveReason").value.trim(),date:new Date().toISOString().slice(0,10)});
    $("resMoveAmt").value=""; $("resMoveReason").value=""; render();
  },
  resWithdraw:function(){
    var amt=+$("resMoveAmt").value; var reason=$("resMoveReason").value.trim();
    if(!amt||amt<=0){ alert("اكتب مبلغ السحب."); return; }
    if(!reason){ alert("اكتب سبب السحب — الاحتياطي لا يُسحب بلا سبب."); return; }
    var bal=+S.resSaved||0;
    if(amt>bal){ alert("المبلغ أكبر من الاحتياطي ("+dh(bal)+")."); return; }
    if(!confirm("سحب "+dh(amt)+" من الاحتياطي؟\nالسبب: "+reason+"\nسيصبح الاحتياطي: "+dh(bal-amt))) return;
    S.resSaved=bal-amt;
    if(!Array.isArray(S.resMoves)) S.resMoves=[];
    S.resMoves.push({type:"out",amount:amt,reason:reason,date:new Date().toISOString().slice(0,10)});
    $("resMoveAmt").value=""; $("resMoveReason").value=""; render();
  },
  toggleSalaryGot:function(){ S.salaryGot=!S.salaryGot; render(); },
  newMonth:function(){
    var once=S.needs.filter(function(n){ return n.rec===false; }).length;
    if(!confirm("بدء شهر جديد؟\n• المصاريف الشهرية تصبح غير مدفوعة\n• مصاريف «مرة واحدة» ("+once+") تُحذف\n• دخل inDrive يُمسح\n• استلام الراتب يُلغى\nالديون والاحتياطي والخطة تبقى كما هي.")) return;
    S.needs=S.needs.filter(function(n){ return n.rec!==false; });
    S.needs.forEach(function(n){ n.paid=false; });
    S.indrive=[]; S.salaryGot=false; render();
  },
  toggleNeed:function(i){ S.needs[i].paid=!S.needs[i].paid; render(); },
  delNeed:function(i){ if(confirm("حذف هذا المصروف؟")){ S.needs.splice(i,1); render(); } },
  quickNeed:function(name){ $("needName").value=name; $("needAmt").focus(); },
  addDebtOut:function(){
    var name=$("debtName").value.trim(), total=+$("debtTotal").value, monthly=+$("debtMonthly").value;
    if(!name||!total){ alert("اكتب لمن الدين ومجموعه."); return; }
    S.debtsOut.push({name:name,total:total,paid:0,monthly:monthly||0});
    $("debtName").value=""; $("debtTotal").value=""; $("debtMonthly").value=""; render();
  },
  delDebtOut:function(i){ if(confirm("حذف هذا الدين؟")){ S.debtsOut.splice(i,1); render(); } },
  addDebtIn:function(){
    var name=$("dinName").value.trim(), amt=+$("dinAmt").value;
    if(!name||!amt){ alert("اكتب من المدين والمبلغ."); return; }
    S.debtsIn.push({name:name,amount:amt,date:$("dinDate").value.trim()});
    $("dinName").value=""; $("dinAmt").value=""; $("dinDate").value=""; render();
  },
  delDebtIn:function(i){ if(confirm("حذف هذا الدين؟")){ S.debtsIn.splice(i,1); render(); } },
  toggleDay:function(day,key){ S.days[day][key]=!S.days[day][key]; render(); },
  go:function(name){ showTab(name); },
  resetAll:function(){ if(confirm("مسح كل شيء والبدء من صفر؟ ستفقد كل البيانات.")){ localStorage.removeItem(KEY); location.reload(); } }
};
["salary","payday","avance","avanceDay","deductions","parents","resTarget","resMonthly"].forEach(function(id){
  $(id).addEventListener("input",function(e){ S[id]=e.target.value===""?"":+e.target.value; render(); });
});
function normTime(v){
  var d=String(v||"").replace(/\D/g,"");
  if(!d) return "";
  if(d.length===1) d="0"+d+"00";
  else if(d.length===2) d=d+"00";
  else if(d.length===3) d="0"+d;
  d=d.slice(0,4);
  var h=+d.slice(0,2), m=+d.slice(2,4);
  if(h>23) h=23; if(m>59) m=59;
  return ("0"+h).slice(-2)+":"+("0"+m).slice(-2);
}
["sleepFrom","sleepTo","workFrom","workTo","lateFrom","lateTo"].forEach(function(id){
  $(id).addEventListener("input",function(e){
    e.target.value=e.target.value.replace(/[^0-9:]/g,"").slice(0,5);
    S[id]=e.target.value; render();
  });
  $(id).addEventListener("change",function(e){
    var nv=normTime(e.target.value);
    e.target.value=nv; S[id]=nv; render();
  });
});
$("lateDay").addEventListener("change",function(e){ S.lateDay=e.target.value; render(); });
$("needQuick").innerHTML=QUICK.map(function(q){ return '<button onclick="App.quickNeed(\''+q+'\')">'+q+'</button>'; }).join("");
try{ $("todayDate").textContent=new Intl.DateTimeFormat("ar",{weekday:"long",day:"numeric",month:"long"}).format(new Date()); }catch(e){}
if("serviceWorker" in navigator){ try{ navigator.serviceWorker.register("sw.js").catch(function(){}); }catch(e){} }
// ---- تبويبات التطبيق: كل قسم شاشة مستقلة ----
var TABS=["home","plan","income","needs","debts","schedule"];
function tabFromHash(){ var h=(location.hash||"").replace("#",""); return TABS.indexOf(h)>=0?h:"home"; }
function showTab(name){
  if(TABS.indexOf(name)<0) name="home";
  TABS.forEach(function(t){
    var p=document.getElementById("page-"+t);
    if(p) p.classList.toggle("active",t===name);
    var b=document.querySelector('[data-tab="'+t+'"]');
    if(b) b.classList.toggle("active",t===name);
  });
  if(location.hash!=="#"+name){ try{ history.replaceState(null,"","#"+name); }catch(e){} }
  window.scrollTo(0,0);
}
window.addEventListener("hashchange",function(){ showTab(tabFromHash()); });
showTab(tabFromHash());
render();
