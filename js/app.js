var App={
  addIndrive:function(){
    var amt=parseNum($("indAmount").value);
    if(!amt||amt<=0){ alert("اكتب مبلغاً أكبر من صفر."); return; }
    var today=todayISO();
    S.indrive.push({amount:amt,label:$("indLabel").value.trim(),date:today,ts:Date.now()});
    $("indAmount").value=""; $("indLabel").value=""; render();
  },
  delIndrive:function(i){ if(confirm("حذف هذا الدخل؟")){ S.indrive.splice(i,1); render(); } },
  addNeed:function(){
    var name=$("needName").value.trim(), amt=parseNum($("needAmt").value);
    if(!name||!amt||amt<=0){ alert("اكتب اسم المصروف ومبلغاً أكبر من صفر."); return; }
    S.needs.push({name:name,amount:amt,kind:$("needKind").value,paid:false,rec:$("needRec").value==="once"?false:true,note:$("needNote").value.trim()});
    $("needName").value=""; $("needAmt").value=""; $("needNote").value=""; render();
  },
  toggleAvanceGot:function(){ if(!(parseNum(S.avance)>0)){ toast("حدّد مبلغ التسبيق أولاً"); return; } var ci=cycleInfo(); if(!ci){ toast("حدّد يوم الراتب أولاً"); return; } if(ci&&ci.avanceReceived){ S.avanceGot=false; S.avanceGotDate=""; S.avanceGotTs=0; render(); toast("تم التراجع عن التسبيق"); } else { S.avanceGot=true; S.avanceGotDate=todayISO(); S.avanceGotTs=Date.now(); render(); toast("أخذت التسبيق ✓"); } },
  quickAdd:function(){
    var amt=parseNum($("quickAmt").value);
    if(!amt||amt<=0){ alert("اكتب مبلغ المصروف."); return; }
    var name=$("quickName").value.trim()||"مصروف يومي";
    S.needs.push({name:name,amount:amt,kind:$("quickKind").value,paid:true,rec:false,note:"",paidDate:todayISO(),paidTs:Date.now()});
    $("quickAmt").value=""; $("quickName").value=""; render();
    App.closeSheet();
    toast("تم حفظ المصروف ✓ "+dh(amt));
  },
  openSheet:function(){ var s=$("sheet"), o=$("sheetOverlay"), w=$("wrap"); if(s){ s.style.transform=""; s.classList.add("open"); } if(o) o.classList.add("open"); if(w) w.classList.add("sheet-open"); var q=$("quickAmt"); if(q) setTimeout(function(){ q.focus(); },380); },
  closeSheet:function(){ var s=$("sheet"), o=$("sheetOverlay"), w=$("wrap"); if(s){ s.style.transform=""; s.classList.remove("open"); } if(o) o.classList.remove("open"); if(w) w.classList.remove("sheet-open"); },
  setSeg:function(btn,id,val){ var seg=btn.parentNode; var btns=seg.querySelectorAll(".seg-btn"); for(var i=0;i<btns.length;i++) btns[i].classList.remove("active"); btn.classList.add("active"); var h=$(id); if(h) h.value=val; },
  askPay:function(i){ PAYOPEN=(PAYOPEN===i)?-1:i; render(); },
  payDebt:function(i){
    var d=S.debtsOut[i]; if(!d) return;
    var inp=$("payAmt-"+i); var amt=inp?parseNum(inp.value):0;
    var rem=Math.max(0,(+d.total||0)-(+d.paid||0));
    if(!amt||amt<=0){ alert("اكتب مبلغ الدفعة."); return; }
    if(amt>rem){ amt=rem; }
    d.paid=(+d.paid||0)+amt;
    if(!Array.isArray(d.payments)) d.payments=[];
    d.payments.push({amount:amt,date:todayISO(),ts:Date.now()});
    PAYOPEN=-1; render();
  },
  resDeposit:function(){
    var amt=parseNum($("resMoveAmt").value); if(!amt||amt<=0){ alert("اكتب مبلغ الإيداع."); return; }
    S.resSaved=(+S.resSaved||0)+amt;
    if(!Array.isArray(S.resMoves)) S.resMoves=[];
    S.resMoves.push({type:"in",amount:amt,reason:$("resMoveReason").value.trim(),date:todayISO(),ts:Date.now()});
    $("resMoveAmt").value=""; $("resMoveReason").value=""; render();
  },
  resWithdraw:function(){
    var amt=parseNum($("resMoveAmt").value); var reason=$("resMoveReason").value.trim();
    if(!amt||amt<=0){ alert("اكتب مبلغ السحب."); return; }
    if(!reason){ alert("اكتب سبب السحب — الاحتياطي لا يُسحب بلا سبب."); return; }
    var bal=+S.resSaved||0;
    if(amt>bal){ alert("المبلغ أكبر من الاحتياطي ("+dh(bal)+")."); return; }
    if(!confirm("سحب "+dh(amt)+" من الاحتياطي؟\nالسبب: "+reason+"\nسيصبح الاحتياطي: "+dh(bal-amt))) return;
    S.resSaved=bal-amt;
    if(!Array.isArray(S.resMoves)) S.resMoves=[];
    S.resMoves.push({type:"out",amount:amt,reason:reason,date:todayISO(),ts:Date.now()});
    $("resMoveAmt").value=""; $("resMoveReason").value=""; render();
  },
  toggleSalaryGot:function(){ var ci=cycleInfo(); if(!ci){ toast("حدّد يوم الراتب أولاً"); return; } if(ci&&ci.received){ S.salaryGot=false; S.salaryGotDate=""; S.salaryGotTs=0; render(); toast("تم التراجع عن الاستلام"); } else { S.salaryGot=true; S.salaryGotDate=todayISO(); S.salaryGotTs=Date.now(); render(); toast("استلمت الراتب ✓"); } },
  newMonth:function(){
    var once=S.needs.filter(function(n){ return n.rec===false; }).length;
    if(!confirm("شهر جديد؟\n• الشهرية تصبح غير مدفوعة\n• «مرة واحدة» ("+once+") تُحذف\n• inDrive يُمسح\nالخطة والديون والاحتياطي تبقى.")) return;
    S.needs=S.needs.filter(function(n){ return n.rec!==false; });
    S.needs.forEach(function(n){ n.paid=false; n.paidDate=null; n.paidTs=0; });
    S.indrive=[]; render();
  },
  toggleNeed:function(i){ var n=S.needs[i]; n.paid=!n.paid; if(n.paid&&!n.paidDate){ n.paidDate=todayISO(); n.paidTs=Date.now(); } if(!n.paid){ n.paidDate=null; n.paidTs=0; } render(); },
  delNeed:function(i){ if(confirm("حذف هذا المصروف؟")){ S.needs.splice(i,1); render(); } },
  quickNeed:function(name){ $("needName").value=name; $("needAmt").focus(); },
  addDebtOut:function(){
    var name=$("debtName").value.trim(), total=parseNum($("debtTotal").value), monthly=parseNum($("debtMonthly").value);
    if(!name||!total||total<=0){ alert("اكتب لمن الدين ومجموعاً أكبر من صفر."); return; }
    var due=parseNum($("debtDue").value);
    S.debtsOut.push({name:name,total:total,paid:0,monthly:Math.max(0,monthly||0),dueDay:(due>=1&&due<=31)?due:null,payments:[]});
    $("debtName").value=""; $("debtTotal").value=""; $("debtMonthly").value=""; $("debtDue").value=""; render();
  },
  delDebtOut:function(i){ if(confirm("حذف هذا الدين؟")){ S.debtsOut.splice(i,1); render(); } },
  addDebtIn:function(){
    var name=$("dinName").value.trim(), amt=parseNum($("dinAmt").value);
    if(!name||!amt||amt<=0){ alert("اكتب من المدين ومبلغاً أكبر من صفر."); return; }
    S.debtsIn.push({name:name,amount:amt,date:$("dinDate").value.trim()});
    $("dinName").value=""; $("dinAmt").value=""; $("dinDate").value=""; render();
  },
  delDebtIn:function(i){ if(confirm("حذف هذا الدين؟")){ S.debtsIn.splice(i,1); render(); } },
  toggleDay:function(day,key){ S.days[day][key]=!S.days[day][key]; render(); },
  editTx:function(key){ TXEDIT=key; render(); },
  cancelTx:function(){ TXEDIT=null; render(); },
  saveTx:function(){
    if(!TXEDIT) return;
    var parts=TXEDIT.split(":"), kind=parts[0];
    var amt=parseNum($("txAmt").value);
    var note=$("txNote")?$("txNote").value.trim():"";
    var date=$("txDate")?$("txDate").value.trim():"";
    if(kind==="indrive"){
      var x=S.indrive[+parts[1]]; if(!x) return;
      if(!amt||amt<=0){ alert("اكتب مبلغاً صحيحاً."); return; }
      x.amount=amt; x.label=note; var nd=normDateInput(date,x.date); if(nd) x.date=nd;
    }else if(kind==="need"){
      var n=S.needs[+parts[1]]; if(!n) return;
      if(!amt||amt<=0){ alert("اكتب مبلغاً صحيحاً."); return; }
      n.amount=amt; n.note=note; var nd2=normDateInput(date,n.paidDate); if(nd2) n.paidDate=nd2;
    }else if(kind==="debtPay"){
      var d=S.debtsOut[+parts[1]]; if(!d||!d.payments) return;
      var p=d.payments[+parts[2]]; if(!p) return;
      if(!amt||amt<=0){ alert("اكتب مبلغاً صحيحاً."); return; }
      var newPaid=(+d.paid||0)+(amt-(+p.amount||0));
      if(newPaid<0){ alert("المبلغ أكبر من المسدَّد."); return; }
      d.paid=newPaid; p.amount=amt; var nd3=normDateInput(date,p.date); if(nd3) p.date=nd3;
    }else if(kind==="res"){
      var m=(S.resMoves||[])[+parts[1]]; if(!m) return;
      if(!amt||amt<=0){ alert("اكتب مبلغاً صحيحاً."); return; }
      var signed=function(v){ return m.type==="out"?-v:v; };
      var newBal=(+S.resSaved||0)-signed(+m.amount||0)+signed(amt);
      if(newBal<0){ alert("التعديل يجعل الاحتياطي سالباً."); return; }
      S.resSaved=newBal; m.amount=amt; m.reason=note; var nd4=normDateInput(date,m.date); if(nd4) m.date=nd4;
    }else if(kind==="salary"||kind==="avance"){
      var nd5=normDateInput(date, kind==="salary"?S.salaryGotDate:S.avanceGotDate);
      if(kind==="salary") S.salaryGotDate=nd5||S.salaryGotDate; else S.avanceGotDate=nd5||S.avanceGotDate;
    }
    TXEDIT=null; render();
  },
  delTx:function(key){
    var parts=key.split(":"), kind=parts[0];
    if(kind==="indrive"){
      if(!confirm("حذف دخل inDrive هذا؟")) return;
      S.indrive.splice(+parts[1],1);
    }else if(kind==="need"){
      var n=S.needs[+parts[1]]; if(!n) return;
      if(!confirm("حذف هذه الحركة؟ سيعود المصروف «"+n.name+"» إلى «غير مدفوع» ويبقى في خطتك.")) return;
      n.paid=false; n.paidDate=null; n.paidTs=0;
    }else if(kind==="debtPay"){
      var d=S.debtsOut[+parts[1]]; if(!d||!d.payments) return;
      var p=d.payments[+parts[2]]; if(!p) return;
      if(!confirm("حذف دفعة "+dh(p.amount)+" من دين «"+d.name+"»؟")) return;
      d.paid=Math.max(0,(+d.paid||0)-(+p.amount||0));
      d.payments.splice(+parts[2],1);
    }else if(kind==="res"){
      var m=(S.resMoves||[])[+parts[1]]; if(!m) return;
      var signed=m.type==="out"?-(+m.amount||0):(+m.amount||0);
      var newBal=(+S.resSaved||0)-signed;
      if(newBal<0){ alert("لا يمكن حذف هذه الحركة — الرصيد الحالي أقل منها."); return; }
      if(!confirm("حذف هذه الحركة من الاحتياطي؟")) return;
      S.resSaved=newBal; S.resMoves.splice(+parts[1],1);
    }else if(kind==="salary"){
      if(!confirm("حذف حركة استلام الراتب؟ سيعود إلى «لم أستلم الراتب بعد».")) return;
      S.salaryGot=false; S.salaryGotDate=""; S.salaryGotTs=0;
    }else if(kind==="avance"){
      if(!confirm("حذف حركة أخذ التسبيق؟ سيعود إلى «لم آخذ التسبيق بعد».")) return;
      S.avanceGot=false; S.avanceGotDate=""; S.avanceGotTs=0;
    }
    render();
  },
  go:function(name){ showTab(name); },
  goBack:function(){ App.go(PREV_TAB||'home'); },
  exportData:function(){
    var blob=new Blob([exportJSON()],{type:"application/json"});
    var name="masroufi-backup-"+todayISO()+".json";
    var done=function(){ S.lastBackup=todayISO(); save(); render(); toast("حُفظت النسخة الاحتياطية ✓"); };
    try{
      var file=new File([blob],name,{type:"application/json"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){ navigator.share({files:[file],title:"نسخة مصروفي الاحتياطية"}).then(done).catch(function(){}); return; }
    }catch(e){}
    var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); a.remove(); done();
  },
  importData:function(){ var f=$("importFile"); if(f) f.click(); },
  onImportFile:function(input){
    var file=input.files&&input.files[0]; input.value="";
    if(!file) return;
    var r=new FileReader();
    r.onload=function(){
      if(!confirm("استيراد هذه النسخة؟ ستُستبدل بياناتك الحالية بها.")) return;
      if(importJSON(String(r.result||""))){ render(); toast("استُوردت النسخة ✓"); }
      else alert("الملف غير صالح — اختر نسخة مصروفي الاحتياطية.");
    };
    r.readAsText(file);
  },
  resetAll:function(){ if(confirm("مسح كل شيء والبدء من صفر؟ ستفقد كل البيانات.")){ localStorage.removeItem(KEY); location.reload(); } }
};
["salary","payday","avance","avanceDay","deductions","parents","resTarget","resMonthly"].forEach(function(id){
  $(id).addEventListener("input",function(e){ S[id]=e.target.value===""?"":parseNum(e.target.value); render(); });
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
try{ $("todayDate").textContent=new Intl.DateTimeFormat("ar-MA-u-nu-latn",{weekday:"long",day:"numeric",month:"long"}).format(new Date()); }catch(e){}
if("serviceWorker" in navigator){ try{ navigator.serviceWorker.register("sw.js").catch(function(){}); }catch(e){} }
// ---- تبويبات التطبيق: كل قسم شاشة مستقلة ----
var TABS=["home","plan","income","needs","debts","schedule","history","summary"];
var TXEDIT=null; // مفتاح الحركة المفتوح فيها نموذج التعديل داخل السجل
function toast(msg){ var el=$("toast"); if(!el) return; el.textContent=msg; el.classList.add("show"); clearTimeout(window._toastT); window._toastT=setTimeout(function(){ el.classList.remove("show"); },2500); }
function normDateInput(v,fallback){ var s=String(v||"").trim(); var m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if(m){ var d=new Date(+m[1],+m[2]-1,+m[3]); if(!isNaN(d.getTime())) return isoLocal(d); } var m2=s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/); if(m2){ var d2=new Date(+m2[3],+m2[2]-1,+m2[1]); if(!isNaN(d2.getTime())) return isoLocal(d2); } return fallback; }
function tabFromHash(){ var h=(location.hash||"").replace("#",""); return TABS.indexOf(h)>=0?h:"home"; }
var TAB_TITLES={home:"مصروفي",plan:"خطتي",income:"الدخل",needs:"المصاريف",debts:"الديون",schedule:"المواعيد",history:"السجل",summary:"الخلاصة"};
var CURRENT_TAB="home";
var PREV_TAB="home"; // الصفحة التي جئنا منها إلى صفحة فرعية (لزر الرجوع داخل التطبيق)
function showTab(name){
  if(TABS.indexOf(name)<0) name="home";
  var isSub=(name==="summary"||name==="history");
  if(isSub&&CURRENT_TAB!==name&&CURRENT_TAB!=="summary"&&CURRENT_TAB!=="history") PREV_TAB=CURRENT_TAB;
  TABS.forEach(function(t){
    var p=document.getElementById("page-"+t);
    if(p) p.classList.toggle("active",t===name);
    var b=document.querySelector('[data-tab="'+t+'"]');
    if(b) b.classList.toggle("active",t===name);
  });
  CURRENT_TAB=name;
  var nt=$("navTitle"); if(nt) nt.textContent=TAB_TITLES[name]||"مصروفي";
  var nb=$("navBack");
  if(nb){
    nb.style.display=isSub?"":"none";
    var nl=$("navBackLabel"); if(nl) nl.textContent=TAB_TITLES[PREV_TAB]||"رجوع";
  }
  if(location.hash!=="#"+name){ try{ history.replaceState(null,"","#"+name); }catch(e){} }
  window.scrollTo(0,0);
  updateNav();
}
// انهيار العنوان الكبير في شريط التنقّل عند التمرير (أسلوب iOS)
function updateNav(){
  var nav=$("navbar"); if(!nav) return;
  var page=document.getElementById("page-"+CURRENT_TAB);
  var lt=page?page.querySelector(".large-title"):null;
  var collapsed=lt?lt.getBoundingClientRect().bottom<64:window.scrollY>44;
  nav.classList.toggle("scrolled",collapsed);
}
window.addEventListener("scroll",updateNav,{passive:true});
// سحب ورقة المصروف السريع للأسفل للإغلاق
(function(){
  var sheet=$("sheet"), grip=$("sheetGrip"); if(!sheet||!grip) return;
  var startY=null, dy=0;
  function onStart(e){ startY=e.touches[0].clientY; dy=0; sheet.style.transition="none"; }
  function onMove(e){ if(startY===null) return; dy=Math.max(0,e.touches[0].clientY-startY); sheet.style.transform="translateY("+dy+"px)"; }
  function onEnd(){ sheet.style.transition=""; if(dy>80) App.closeSheet(); else sheet.style.transform=""; startY=null; dy=0; }
  [grip,document.querySelector(".sheet-head")].forEach(function(el){
    if(!el) return;
    el.addEventListener("touchstart",onStart,{passive:true});
    el.addEventListener("touchmove",onMove,{passive:true});
    el.addEventListener("touchend",onEnd,{passive:true});
  });
})();
// سحب من حافة الشاشة للرجوع في الصفحات الفرعية (أسلوب iOS)
(function(){
  var sx=null;
  document.addEventListener("touchstart",function(e){
    if(CURRENT_TAB!=="summary"&&CURRENT_TAB!=="history"){ sx=null; return; }
    var x=e.touches[0].clientX;
    sx=(x>window.innerWidth-28)?x:null;
  },{passive:true});
  document.addEventListener("touchend",function(e){
    if(sx===null) return;
    var dx=e.changedTouches[0].clientX-sx;
    sx=null;
    if(dx<-70) App.goBack();
  },{passive:true});
})();
window.addEventListener("hashchange",function(){ showTab(tabFromHash()); });
showTab(tabFromHash());
render();
