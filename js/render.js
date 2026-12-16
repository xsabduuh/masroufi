// ---- أدوات الوقت والمواعيد (v7) ----
function parseMins(v){ var m=/^(\d{1,2}):(\d{2})$/.exec(String(v||"").trim()); if(!m) return null; var h=+m[1], mi=+m[2]; if(h>23||mi>59) return null; return h*60+mi; }
function spanMins(a,b){ if(a==null||b==null) return null; var d=b-a; if(d<=0) d+=1440; return d; }
function fmtDur(mins){
  if(mins==null) return "—";
  var h=Math.floor(mins/60), m=mins%60, s="";
  if(h===1) s="ساعة واحدة"; else if(h===2) s="ساعتان"; else if(h>=3&&h<=10) s=h+" ساعات"; else s=h+" ساعة";
  if(m>0) s+=" و"+m+" دقيقة";
  return s;
}
var MONTHS_MA=["يناير","فبراير","مارس","أبريل","ماي","يونيو","يوليوز","غشت","شتنبر","أكتوبر","نونبر","دجنبر"];
function fmtShortDate(iso){ if(!iso) return ""; var p=String(iso).split("-"); if(p.length<3) return esc(iso); var d=new Date(+p[0],+p[1]-1,+p[2]); if(isNaN(d.getTime())) return esc(iso); return d.getDate()+" "+MONTHS_MA[d.getMonth()]; }
var PAYOPEN=-1; // أي بطاقة دين مفتوح فيها صندوق «تسجيل دفعة»
function nextDateForDay(day){
  var t=new Date(); var y=t.getFullYear(), m=t.getMonth();
  var start=new Date(y,m,t.getDate());
  var dim=new Date(y,m+1,0).getDate();
  var dt=new Date(y,m,Math.min(day,dim));
  if(dt.getTime()<start.getTime()){
    var nm=m+1, ny=y; if(nm>11){ nm=0; ny++; }
    var dim2=new Date(ny,nm+1,0).getDate();
    dt=new Date(ny,nm,Math.min(day,dim2));
  }
  return dt;
}
function weekDates(){ var now=new Date(); var off=(now.getDay()+6)%7; var mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-off); return DAYS.map(function(_,i){ return new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i); }); }

function render(){
  var salary=+S.salary||0, av=+S.avance||0, ded=+S.deductions||0;
  var ci=cycleInfo();
  var dl=daysLeft();
  // استلام الدورة الحالية (يُتتبَّع بالتاريخ، فلا يبقى تأكيد دورة سابقة سارياً في دورة جديدة)
  var salRecv=ci?ci.received:false;
  var avRecv=(ci&&av>0)?ci.avanceReceived:false;
  var indTotal=sum(S.indrive,function(x){ return +x.amount||0; });
  // الدخل الشهري الصافي = الراتب بعد الخصومات + inDrive (التسبيق جزء من الراتب، ليس دخلاً إضافياً)
  var incomeNet=Math.max(0,salary-ded);
  var totalIncome=incomeNet+indTotal;
  // ما يُستلم يوم الراتب = الراتب − الخصومات − التسبيق (إن أُخذ في هذه الدورة)
  var netPay=Math.max(0,salary-ded-(avRecv?av:0));
  var allNeeds=sum(S.needs,function(n){ return +n.amount||0; });
  var paidNeeds=sum(S.needs.filter(function(n){ return n.paid; }),function(n){ return +n.amount||0; });
  var needsEss=sum(S.needs.filter(function(n){ return !n.paid&&n.kind==="ضروري"; }),function(n){ return +n.amount||0; });
  var needsSec=sum(S.needs.filter(function(n){ return !n.paid&&n.kind==="ثانوي"; }),function(n){ return +n.amount||0; });
  var needsLeft=needsEss+needsSec;
  var debtPaid=sum(S.debtsOut,function(d){ return +d.paid||0; });
  var debtsOutRemain=sum(S.debtsOut,function(d){ return Math.max(0,(+d.total||0)-(+d.paid||0)); });
  var debtsMonthly=sum(S.debtsOut,function(d){ return +d.monthly||0; });
  var debtsInTotal=sum(S.debtsIn,function(d){ return +d.amount||0; });
  var parents=+S.parents||0;
  var resMonthly=+S.resMonthly||0, resTarget=+S.resTarget||0, resSaved=+S.resSaved||0;
  // التقدير الشهري: كل الالتزامات تُخصم سواء دُفعت أم لا — دفع مصروف لا يزيد المتبقي
  var left=totalIncome-allNeeds-debtsMonthly-parents-resMonthly;
  // المصروف اليومي يقسم على أيام الدورة المتبقية (حتى الراتب التالي)، فيبقى معرّفاً حتى في يوم الراتب نفسه
  var daily=(ci&&ci.cycleDays>0)?Math.max(0,left/ci.cycleDays):null;
  // المتاح فعلياً الآن: ما استلمته فعلاً في هذه الدورة − ما دفعته فعلاً
  var received=(salRecv?netPay:0)+(avRecv?av:0)+indTotal;
  var availNow=received-paidNeeds-debtPaid;
  // دفعات الأقساط هذا الشهر (مفتاح الشهر الحالي YYYY-MM)
  var nowD=new Date();
  var mkey=nowD.getFullYear()+"-"+("0"+(nowD.getMonth()+1)).slice(-2);
  var payThisMonth=sum(S.debtsOut,function(d){ return sum((d.payments||[]).filter(function(p){ return p.date&&p.date.slice(0,7)===mkey; }),function(p){ return +p.amount||0; }); });

  // inputs
  $("salary").value=S.salary===""?"":S.salary;
  $("payday").value=S.payday===""?"":S.payday;
  $("avance").value=S.avance===""?"":S.avance;
  $("avanceDay").value=S.avanceDay===""?"":S.avanceDay;
  $("deductions").value=S.deductions===""?"":S.deductions;
  $("parents").value=S.parents===""?"":S.parents;
  $("resTarget").value=S.resTarget===""?"":S.resTarget;
  $("resMonthly").value=S.resMonthly===""?"":S.resMonthly;
  var rsn=$("resSavedNow"); if(rsn) rsn.textContent=dh(resSaved);
  var lb=$("lastBackup"); if(lb) lb.textContent=S.lastBackup?("آخر نسخة احتياطية: "+fmtShortDate(S.lastBackup)):"لا نسخة احتياطية بعد — صدّر واحدة الآن.";
  var ag=$("avanceGotBtn");
  if(ag){ ag.textContent=avRecv?"أخذت التسبيق ✓ — تراجع":"أخذت التسبيق"; ag.classList.toggle("got",!!avRecv); ag.disabled=!(av>0); }
  $("sleepFrom").value=S.sleepFrom||"";
  $("sleepTo").value=S.sleepTo||"";
  $("workFrom").value=S.workFrom||"";
  $("workTo").value=S.workTo||"";
  $("lateFrom").value=S.lateFrom||"15:00";
  $("lateTo").value=S.lateTo||"23:00";
  var ld=$("lateDay");
  if(ld.options.length<=1){ DAYS.forEach(function(d){ var o=document.createElement("option"); o.value=d; o.textContent=d; ld.appendChild(o); }); }
  ld.value=S.lateDay||"";
  $("netPay").textContent=dh(netPay);
  var sg=$("salaryGotBtn");
  if(sg){ sg.textContent=salRecv?"استلمت الراتب ✓ — تراجع":"استلمت الراتب"; sg.classList.toggle("got",!!salRecv); sg.disabled=!ci; }
  $("daysLeft").textContent=dl==null?"—":dl+" يوم";
  if(!ci) $("heroSub").textContent="";
  else if(salRecv) $("heroSub").textContent="حتى الراتب التالي: "+ci.cycleDays+" يوماً";
  else if(ci.daysSinceStart===0) $("heroSub").textContent="اليوم يوم الراتب";
  else $("heroSub").textContent="الراتب متأخر منذ "+ci.daysSinceStart+(ci.daysSinceStart===1?" يوم":" أيام");
  if(av>0) $("heroSub").textContent+=" · تسبيق "+dh(av)+" يوم "+(S.avanceDay||"—")+(avRecv?" ✓":"")+" · صافي الاستلام "+dh(netPay);
  var ah=$("availHero"); if(ah){ ah.textContent=dh(availNow); ah.style.color=availNow<0?"var(--red)":"var(--green)"; }

  // ---- صفحة الدخل: بطاقة حالة الدورة + سجل الدخل الحي ----
  var css_=$("cycleSalStatus");
  if(css_){
    if(!ci) css_.textContent="حدّد يوم الراتب أولاً.";
    else if(salRecv) css_.textContent="مستلم ✓"+(S.salaryGotDate?" في "+fmtShortDate(S.salaryGotDate):"")+" · التالي: "+fmtShortDate(isoLocal(ci.next))+" ("+ci.cycleDays+" يوماً)";
    else if(ci.daysSinceStart===0) css_.textContent="الراتب مستحق اليوم — أكّد الاستلام.";
    else css_.textContent="الراتب متأخر "+ci.daysSinceStart+(ci.daysSinceStart===1?" يوم":" أيام")+" — أكّد الاستلام.";
  }
  var cas=$("cycleAvStatus");
  if(cas){
    if(av<=0) cas.textContent="لا تسبيق محدد.";
    else if(avRecv) cas.textContent="مأخوذ ✓ · يصلك عند الراتب "+dh(netPay);
    else{
      var avdC=ci?avanceDateInCycle(ci):null;
      if(avdC){
        var stC=new Date(); stC.setHours(0,0,0,0);
        var dtaC=Math.round((avdC.getTime()-stC.getTime())/86400000);
        cas.textContent=dtaC>0?"موعد التسبيق: "+fmtShortDate(isoLocal(avdC))+" ("+dtaC+" يوماً)"
          :(dtaC===0?"اليوم موعد التسبيق.":"فات موعد التسبيق ("+fmtShortDate(isoLocal(avdC))+").");
      }else cas.textContent="حدّد يوم التسبيق.";
    }
  }
  var crg=$("cycleRange");
  if(crg){ crg.textContent=ci?("الدورة: "+fmtShortDate(isoLocal(ci.start))+" ← "+fmtShortDate(isoLocal(ci.next))):""; crg.style.display=ci?"":"none"; }
  var cal=$("cycleAvLine"); if(cal) cal.style.display=av>0?"":"none";
  var cpw=$("cycleProgWrap"); if(cpw) cpw.style.display=ci?"":"none";
  var cpr=$("cycleProgRow"); if(cpr) cpr.style.display=ci?"":"none";
  var sgb=$("salaryGotBtn"); if(sgb){ var srow=sgb.closest(".cycle-row"); if(srow) srow.style.borderBottom=(!ci&&av<=0)?"none":""; }
  var cb=$("cycleBar"); if(cb) cb.style.width=(ci&&ci.cycleLength>0?Math.min(100,Math.round(ci.daysSinceStart/ci.cycleLength*100)):0)+"%";
  var cdt=$("cycleDaysText");
  if(cdt) cdt.textContent=ci?("انقضى "+ci.daysSinceStart+" من "+ci.cycleLength+" · المتبقي "+ci.cycleDays):"";
  var dm=$("dailyMath");
  if(dm){ var showDm=!!(ci&&daily!=null&&salary>0); dm.style.display=showDm?"":"none"; dm.textContent=showDm?("اليومي = المتبقي "+dh(left)+" ÷ "+ci.cycleDays+" يوماً = "+num(daily)+" درهم"):""; }
  var ls=$("ledSalary"); if(ls) ls.textContent=dh(salary);
  var ld2=$("ledDed"); if(ld2) ld2.textContent="− "+dh(ded);
  var ln=$("ledNet"); if(ln) ln.textContent=dh(incomeNet);
  var lnp=$("ledNetPayNote"); if(lnp) lnp.textContent=av<=0?"":(avRecv?"(بعد خصم التسبيق)":"(التسبيق لم يُؤخذ بعد)");
  var li=$("ledIndrive"); if(li) li.textContent=dh(indTotal);
  var lt=$("ledTotal"); if(lt) lt.textContent=dh(totalIncome);

  // hero + stats + bottom bar
  $("daily").textContent=daily==null?"—":num(daily);
  $("dailyBar").textContent=daily==null?"—":num(daily);
  $("sLeft").textContent=dh(left);
  $("sLeft").style.color=left<0?"var(--red)":"var(--tint2)";
  $("sLeftHero").textContent=dh(left);
  // شريط الحالة يعرض نفس رقم بطاقة البطل: المتاح الآن قبل الاستلام، وتقدير الدورة بعده
  var headlineVal=(salary>0&&salRecv)?left:availNow;
  $("sLeftBar").textContent=dh(headlineVal);
  $("sLeftBar").style.color=headlineVal<0?"var(--red)":"";
  $("debtsHero").textContent=dh(debtsOutRemain);
  // ---- بطاقات ملخص الرئيسية: المتبقي / مصروف اليوم / أقرب التزام ----
  var todayStr=todayISO();
  var todaySpend=sum(S.needs.filter(function(n){ return n.paid&&n.paidDate===todayStr; }),function(n){ return +n.amount||0; })
    +sum(S.debtsOut,function(d){ return sum((d.payments||[]).filter(function(p){ return p.date===todayStr; }),function(p){ return +p.amount||0; }); })
    +sum((S.resMoves||[]).filter(function(m){ return m.type==="out"&&m.date===todayStr; }),function(m){ return +m.amount||0; });
  // بطاقة «المتبقي لك»: قبل الاستلام تُظهر واقعك النقدي (المتاح الآن)، وبعد الاستلام تقدير الدورة
  var sl=$("sumLeft"), sst=$("sumStatus"), sls=$("sumLeftSub"), sgb=$("sumGotBtn");
  if(sl&&sst&&sls){
    if(salary>0&&!salRecv){
      // الراتب لم يُستلم بعد: الرقم الكبير هو المتاح فعلياً — سالب بالأحمر إن صرفت قبل الاستلام
      sl.textContent=dh(availNow);
      sl.style.color=availNow<0?"#b3261e":"#2a1f08";
      sst.textContent=!ci?"حدّد يوم الراتب في الدخل"
        :(ci.daysSinceStart===0?"الراتب مستحق اليوم":"الراتب متأخر "+ci.daysSinceStart+(ci.daysSinceStart===1?" يوم":" أيام"));
      sst.style.color="#7a4d00";
      sls.textContent="بعد الاستلام: "+dh(left)+" · اليومي: "+(daily==null?"—":num(daily)+" درهم");
      if(sgb){ sgb.style.display=ci?"":"none"; sgb.textContent="استلمت الراتب"; }
    }else if(salary>0&&salRecv){
      sl.textContent=dh(left);
      sl.style.color=left<0?"#b3261e":"#2a1f08";
      sst.textContent="مستلم ✓"+(S.salaryGotDate?" "+fmtShortDate(S.salaryGotDate):"")+" · المتاح الآن: "+dh(availNow);
      sst.style.color=availNow<0?"#b3261e":"#14532d";
      sls.textContent="اليومي: "+(daily==null?"—":num(daily)+" درهم")+" · حتى الراتب: "+(dl==null?"—":dl+" يوم");
      if(sgb){ sgb.style.display=""; sgb.textContent="استلمت الراتب ✓ — تراجع"; }
    }else{
      sl.textContent=dh(availNow);
      sl.style.color=availNow<0?"#b3261e":"#2a1f08";
      sst.textContent="أدخل راتبك في الدخل.";
      sst.style.color="#14532d";
      sls.textContent="";
      if(sgb) sgb.style.display="none";
    }
  }
  var sh=$("sumHint"); if(sh) sh.style.display=salary>0?"":"none";
  var rc=$("ringCap"); if(rc) rc.style.display=totalIncome>0?"":"none";
  var st=$("sumToday"); if(st) st.textContent=dh(todaySpend);
  var sts=$("sumTodaySub"); if(sts) sts.textContent="المخطط اليوم: "+(daily==null?"—":num(daily)+" درهم");
  var sn=$("sumNext"), sns=$("sumNextSub");
  if(sn&&sns){
    var cands=[];
    var startToday=new Date(); startToday.setHours(0,0,0,0);
    S.debtsOut.forEach(function(d){
      var rem=Math.max(0,(+d.total||0)-(+d.paid||0));
      if(d.dueDay&&rem>0) cands.push({label:"قسط "+d.name,amount:(+d.monthly||0)>0?Math.min(+d.monthly,rem):rem,date:nextDateForDay(+d.dueDay),kind:"pay"});
    });
    if(ci){
      cands.push({label:"راتبك",amount:netPay,date:salRecv?ci.next:ci.start,kind:"get"});
      if(av>0&&!avRecv&&S.avanceDay){ var avd=avanceDateInCycle(ci); if(avd) cands.push({label:"التسبيق",amount:av,date:avd,kind:"get"}); }
    }
    cands.sort(function(a,b){ if(a.date.getTime()!==b.date.getTime()) return a.date-b.date; return a.kind==="pay"?-1:1; });
    var nc=cands[0];
    if(nc){
      var daysN=Math.round((nc.date.getTime()-startToday.getTime())/86400000);
      sn.textContent=nc.label+" "+dh(nc.amount);
      sns.textContent=fmtShortDate(isoLocal(nc.date))+" · "+(daysN<0?"مستحق الآن":daysN===0?"اليوم":daysN===1?"غداً":"بعد "+daysN+" أيام")+(nc.kind==="get"?" · يُستلم":" · يُدفع");
    }else{
      sn.textContent="لا التزامات قادمة";
      sns.textContent="حدّد يوم راتبك ومواعيد ديونك.";
    }
  }
  var pct=totalIncome?Math.min(100,Math.max(0,((totalIncome-left)/totalIncome)*100)):0;
  $("spentPct").textContent=Math.round(pct)+"٪";
  var deg=(pct*3.6).toFixed(1);
  $("ringBox").style.background="conic-gradient(#3a2c12 0deg,#6b4d12 "+deg+"deg,rgba(58,44,18,.2) "+deg+"deg 360deg)";

  // الخطوة التالية: شيء واحد واضح، بلا تشتيت (نية التنفيذ)
  var ns=$("nextStep");
  if(ns){
    var firstDebt=S.debtsOut.filter(function(d){ return Math.max(0,(+d.total||0)-(+d.paid||0))>0; })[0];
    if(!totalIncome){
      ns.textContent="أدخل راتبك في الدخل أولاً.";
    }else if(firstDebt){
      var frem=Math.max(0,(+firstDebt.total||0)-(+firstDebt.paid||0));
      var fmon=+firstDebt.monthly||0;
      if(fmon>0){
        var fmonths=Math.ceil(frem/fmon);
        ns.textContent="سدّد قسط «"+firstDebt.name+"» ("+dh(fmon)+") — يبقى "+dh(frem)+"، ينتهي خلال "+fmonths+(fmonths===1?" شهر":" أشهر")+".";
      }else{
        ns.textContent="حدّد قسط «"+firstDebt.name+"» الشهري — يبقى "+dh(frem)+".";
      }
    }else if(needsEss>0){
      ns.textContent="ادفع الضروري المتبقي ("+dh(needsEss)+") أولاً.";
    }else if(resTarget>0&&resSaved<resTarget){
      ns.textContent="ادّخر "+dh(resMonthly||0)+" هذا الشهر — باقي "+dh(resTarget-resSaved)+" للهدف.";
    }else if(av>0){
      ns.textContent="لا تأخذ التسبيق هذا الشهر.";
    }else{
      ns.textContent="كل شيء منظم ✓ — راجع مصاريفك أسبوعياً.";
    }
  }

  // inDrive list
  $("indriveList").innerHTML=S.indrive.map(function(x,i){
    return '<div class="item"><div class="nm">'+dh(x.amount)+'<small>'+esc(x.label||"دخل inDrive")+' · '+fmtShortDate(x.date)+'</small></div><button class="del" onclick="App.delIndrive('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا دخل inDrive بعد.</div>';
  $("indriveTotal").textContent=dh(indTotal);

  // needs list
  $("needsList").innerHTML=S.needs.map(function(n,i){
    return '<div class="item '+(n.paid?"paid":"")+'"><button class="check '+(n.paid?"on":"")+'" onclick="App.toggleNeed('+i+')" aria-label="مدفوع"><svg class="ic"><use href="#i-check"/></svg></button><div class="nm">'+esc(n.name)+'<span class="chip '+(n.kind==="ضروري"?"ess":"sec")+'">'+esc(n.kind)+'</span>'+(n.rec===false?'<span class="chip once">مرة واحدة</span>':"")+'<small>'+(n.note?esc(n.note)+" · ":"")+(n.paid?"مدفوع":"غير مدفوع")+'</small></div><span class="amt">'+dh(n.amount)+'</span><button class="del" onclick="App.delNeed('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا مصاريف بعد.</div>';
  $("needsEss").textContent=dh(needsEss);
  $("needsSec").textContent=dh(needsSec);
  $("needsLeft").textContent=dh(needsLeft);
  var paidN=S.needs.filter(function(n){ return n.paid; });
  var paidAmt=sum(paidN,function(n){ return +n.amount||0; });
  var allAmt=sum(S.needs,function(n){ return +n.amount||0; });
  var nn=$("needsNote");
  if(nn){
    nn.textContent=S.needs.length?("دفعت "+paidN.length+"/"+S.needs.length+" · "+dh(paidAmt)+" من "+dh(allAmt)):"أضف مصاريفك من الأزرار بالأسفل.";
  }

  // debts lists
  $("debtsOutList").innerHTML=S.debtsOut.map(function(d,i){
    var rem=Math.max(0,(+d.total||0)-(+d.paid||0));
    var p=d.total?Math.min(100,Math.round(((+d.paid||0)/(+d.total||0))*100)):0;
    var done=rem<=0;
    var pays=Array.isArray(d.payments)?d.payments:[];
    var thisMonth=sum(pays.filter(function(pp){ return pp.date&&pp.date.slice(0,7)===mkey; }),function(pp){ return +pp.amount||0; });
    var lastPay=pays.length?pays[pays.length-1]:null;
    var paybox=(PAYOPEN===i&&!done)?'<div class="paybox"><input id="payAmt-'+i+'" type="number" min="0" inputmode="decimal" value="'+(Math.min(+d.monthly||0,rem)||"")+'" placeholder="مبلغ الدفعة"><button class="btn small" onclick="App.payDebt('+i+')">تأكيد الدفعة</button><button class="btn ghost small" onclick="App.askPay('+i+')">إلغاء</button></div>':"";
    return '<div class="item debt-card '+(done?"done":"")+'"><div class="nm">'+esc(d.name)+'<small>سدّدت '+dh(d.paid)+'/'+dh(d.total)+' · قسط '+dh(d.monthly)+'/شهر'+(d.dueDay?" · يستحق يوم "+d.dueDay:"")+' · '+(done?"تم ✓":"باقي "+p+"٪")+'</small><small>هذا الشهر: '+dh(thisMonth)+'/'+dh(d.monthly)+(lastPay?' · آخر دفعة: '+dh(lastPay.amount)+' ('+fmtShortDate(lastPay.date)+')':"")+'</small><div class="bar" style="margin:8px 0 0"><i style="width:'+p+'%"></i></div>'+paybox+'</div><span class="debt-amt">'+(done?"✓ 0 درهم":dh(rem))+'<small>'+(done?"انتهى":"متبقٍّ")+'</small></span>'+(done?"":'<button class="btn small pay-btn" onclick="App.askPay('+i+')">+ دفعة</button>')+'<button class="del" onclick="App.delDebtOut('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا ديون عليك ✓</div>';
  $("debtsInList").innerHTML=S.debtsIn.map(function(d,i){
    return '<div class="item"><div class="nm">'+esc(d.name)+'<small>'+(d.date?("يُرجعها: "+esc(d.date)):"بدون تاريخ")+'</small></div><span class="amt">'+dh(d.amount)+'</span><button class="del" onclick="App.delDebtIn('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا ديون لك.</div>';
  $("debtsOutTotal").textContent=dh(debtsOutRemain);
  $("debtsMonthly").textContent=dh(debtsMonthly);
  $("debtsInTotal").textContent=dh(debtsInTotal);

  // reserve progress
  var rp=resTarget?Math.min(100,Math.round((resSaved/resTarget)*100)):0;
  $("resBar").style.width=rp+"%";
  $("resPct").textContent=resTarget>0?(rp+"٪ · باقي "+dh(Math.max(0,resTarget-resSaved))+" للهدف"):"حدّد هدفاً للاحتياطي.";
  var rm=$("resMoves");
  if(rm){
    var moves=Array.isArray(S.resMoves)?S.resMoves.slice(-3).reverse():[];
    rm.innerHTML=moves.length?moves.map(function(m){
      var sign=m.type==="out"?"−":"+", cls=m.type==="out"?"out":"in";
      return '<div class="res-move"><div><span class="'+cls+'">'+sign+' '+dh(m.amount)+'</span><small>'+(m.reason?esc(m.reason)+" · ":"")+fmtShortDate(m.date)+'</small></div><span>'+(m.type==="out"?"سحب":"إيداع")+'</span></div>';
    }).join(""):'<div class="empty">لا حركات بعد.</div>';
  }

  // plan phases
  var p1=$("phase1"), p2=$("phase2");
  if(debtsOutRemain>0){
    var months=debtsMonthly>0?Math.ceil(debtsOutRemain/debtsMonthly):null;
    $("phase1Text").textContent="عليك "+dh(debtsOutRemain)+" · قسط "+dh(debtsMonthly)+"/شهر"+(months?" · ينتهي خلال "+months+(months===1?" شهر":" أشهر"):" · حدّد قسطاً لكل دين");
    p1.className="phase now"; p2.className="phase";
    $("phase2Text").textContent="بعد الديون يتحرر "+dh(debtsMonthly)+"/شهر للاحتياطي.";
  }else{
    $("phase1Text").textContent="لا ديون عليك ✓";
    p1.className="phase done"; p2.className="phase now";
    var surplus=left+resMonthly;
    $("phase2Text").textContent="المتبقي "+dh(left)+" · ادخار "+dh(resMonthly)+"/شهر"+(av>0?" · الهدف: بلا تسبيق":" · بلا تسبيق");
  }

  // week grid — v7: تواريخ حقيقية، اليوم مميّز، أزرار بأيقونات
  var wdates=weekDates();
  var todayIdx=(new Date().getDay()+6)%7;
  var wNormal=spanMins(parseMins(S.workFrom),parseMins(S.workTo));
  var wLate=spanMins(parseMins(S.lateFrom),parseMins(S.lateTo));
  var sDur=spanMins(parseMins(S.sleepFrom),parseMins(S.sleepTo));
  var sd=$("sleepDur"); if(sd) sd.textContent=sDur==null?"أدخل وقتَي النوم":"المدة: "+fmtDur(sDur);
  var wd=$("workDur"); if(wd) wd.textContent=wNormal==null?"أدخل وقتَي العمل":"المدة: "+fmtDur(wNormal);
  var ld2=$("lateDur"); if(ld2) ld2.textContent=wLate==null?"—":"المدة: "+fmtDur(wLate);
  // بطاقة اليوم
  var tc=$("todayCard");
  if(tc){
    var tn=DAYS[todayIdx], td=wdates[todayIdx];
    var ts=S.days[tn]||{off:false,home:false,love:false,indrive:false};
    var dateStr=new Intl.DateTimeFormat("ar-MA-u-nu-latn",{weekday:"long",day:"numeric",month:"long"}).format(td);
    var status;
    if(ts.off) status="يوم عطلة.";
    else if(S.lateDay===tn&&wLate!=null) status="متأخر: "+(S.lateFrom||"—")+"–"+(S.lateTo||"—")+" ("+fmtDur(wLate)+").";
    else if(wNormal!=null) status="عمل: "+(S.workFrom||"—")+"–"+(S.workTo||"—")+" ("+fmtDur(wNormal)+").";
    else status="حدّد أوقات عملك بالأسفل.";
    var chips=[];
    if(ts.off) chips.push('<span class="today-chip"><svg class="ic"><use href="#i-moon"/></svg>عطلة</span>');
    if(ts.home) chips.push('<span class="today-chip"><svg class="ic"><use href="#i-home"/></svg>منزل</span>');
    if(ts.love) chips.push('<span class="today-chip"><svg class="ic"><use href="#i-heart"/></svg>حبيبتي</span>');
    if(ts.indrive) chips.push('<span class="today-chip"><svg class="ic"><use href="#i-zap"/></svg>inDrive</span>');
    tc.innerHTML='<div class="today-kicker">اليوم</div><div class="today-title">'+esc(dateStr)+'</div><div class="today-status">'+esc(status)+'</div>'+(chips.length?'<div class="today-chips">'+chips.join("")+'</div>':"")+(sDur!=null?'<div class="today-sleep">نوم الليلة: من '+esc(S.sleepFrom||"—")+' إلى '+esc(S.sleepTo||"—")+' ('+fmtDur(sDur)+')</div>':"");
  }
  $("weekGrid").innerHTML=DAYS.map(function(d,i){
    var s=S.days[d]||{off:false,home:false,love:false,indrive:false};
    function tg(key,label,icon,onCls){ return '<button class="'+(s[key]?onCls:"")+'" onclick="App.toggleDay(\''+d+'\',\''+key+'\')"><svg class="ic"><use href="#'+icon+'"/></svg>'+label+'</button>'; }
    var dt=wdates[i];
    var isToday=i===todayIdx;
    var lateMark=(S.lateDay===d)?' <span class="chip warn">متأخر</span>':"";
    return '<div class="dayrow'+(isToday?" today":"")+'"><div class="dinfo"><div class="dn">'+d+lateMark+'</div><div class="dd">'+dt.getDate()+' '+MONTHS_MA[dt.getMonth()]+'</div></div><div class="tg">'+tg("off","عطلة","i-moon","off-on")+tg("home","منزل","i-home","on")+tg("love","حبيبتي","i-heart","on")+tg("indrive","inDrive","i-zap","on")+'</div>'+(isToday?'<span class="today-badge">اليوم</span>':"")+'</div>';
  }).join("");
  var workDays=DAYS.filter(function(d){ return !(S.days[d]&&S.days[d].off); });
  var offDays=DAYS.length-workDays.length;
  var totalWorkMins=workDays.reduce(function(t,d){ var m=(S.lateDay===d)?wLate:wNormal; return t+(m||0); },0);
  var homeDays=DAYS.filter(function(d){ return S.days[d]&&S.days[d].home; });
  var loveDays=DAYS.filter(function(d){ return S.days[d]&&S.days[d].love; });
  var indDays=DAYS.filter(function(d){ return S.days[d]&&S.days[d].indrive; });
  $("weekSummary").innerHTML="أيام العمل: <b>"+workDays.length+"</b> · ساعات العمل: <b>"+(wNormal==null?"—":fmtDur(totalWorkMins))+"</b> · أيام العطلة: <b>"+offDays+"</b><br>أيام المنزل: <b>"+(homeDays.length?homeDays.join("، "):"—")+"</b> · أيام حبيبتك: <b>"+(loveDays.length?loveDays.join("، "):"—")+"</b> · أيام inDrive: <b>"+(indDays.length?indDays.join("، "):"—")+"</b>";

  // ---- بطاقة «متابعة اليوم» في الرئيسية: ما عليك اليوم من الخطة ----
  var tf=$("todayFollow");
  if(tf){
    var tn2=DAYS[todayIdx];
    var ts2=S.days[tn2]||{off:false,home:false,love:false,indrive:false};
    var unpaidEss=S.needs.filter(function(n){ return !n.paid&&n.kind==="ضروري"; });
    var rows=unpaidEss.slice(0,5).map(function(n){
      var i=S.needs.indexOf(n);
      return '<div class="item"><button class="check" onclick="App.toggleNeed('+i+')" aria-label="مدفوع"><svg class="ic"><use href="#i-check"/></svg></button><div class="nm">'+esc(n.name)+'<small>ضروري · لم يُدفع بعد</small></div><span class="amt">'+dh(n.amount)+'</span></div>';
    }).join("");
    var chipsToday=[];
    if(ts2.off) chipsToday.push("عطلة");
    if(ts2.home) chipsToday.push("منزل");
    if(ts2.love) chipsToday.push("حبيبتي");
    if(ts2.indrive) chipsToday.push("inDrive");
    var extra=unpaidEss.length>5?'<div class="follow-line">و'+(unpaidEss.length-5)+' مصروف ضروري آخر.</div>':"";
    // مهام اليوم العملية: العمل/المتأخر + تذكيرات الأيام
    var workLine;
    if(ts2.off) workLine="اليوم عطلة.";
    else if(S.lateDay===tn2&&wLate!=null) workLine="متأخر: "+(S.lateFrom||"—")+"–"+(S.lateTo||"—")+" ("+fmtDur(wLate)+").";
    else if(wNormal!=null) workLine="عمل: "+(S.workFrom||"—")+"–"+(S.workTo||"—")+" ("+fmtDur(wNormal)+").";
    else workLine="حدّد أوقات عملك في المواعيد.";
    var reminders=[];
    if(ts2.home) reminders.push("اليوم زيارة الوالدين.");
    if(ts2.love) reminders.push("اليوم لقاء حبيبتك — خصص ميزانية الخرجة.");
    if(ts2.indrive) reminders.push("اليوم inDrive — سجّل الدخل بعد العمل.");
    tf.innerHTML=(rows||'<div class="empty">كل الضروري مدفوع ✓</div>')+extra
      +'<div class="follow-line">'+esc(workLine)+'</div>'
      +(reminders.length?'<div class="follow-line">'+reminders.map(esc).join("<br>")+'</div>':"")
      +'<div class="follow-line">أقساط هذا الشهر: <b>'+dh(payThisMonth)+'/'+dh(debtsMonthly)+'</b> · متبقي الديون: <b>'+dh(debtsOutRemain)+'</b></div>'
      +'<div class="follow-line">اليوم ('+tn2+'): <b>'+(chipsToday.length?chipsToday.join(" · "):(S.lateDay===tn2?"يوم متأخر":"يوم عمل عادي"))+'</b> · الاحتياطي: <b>'+dh(resSaved)+'/'+dh(resTarget)+'</b></div>';
  }

  // ---- تبويب «خطتي»: المخطط الكامل للشهر في شاشة واحدة ----
  var pb=$("planBody");
  if(pb){
    var planNeeds=S.needs.filter(function(n){ return n.rec!==false; });
    var planNeedsTotal=sum(planNeeds,function(n){ return +n.amount||0; });
    var planOnce=S.needs.filter(function(n){ return n.rec===false; });
    var planOnceTotal=sum(planOnce,function(n){ return +n.amount||0; });
    var paidCount=S.needs.filter(function(n){ return n.paid; }).length;
    pb.innerHTML=
      '<div class="plan-sec"><h3>الدخل <button class="edit" onclick="App.go(\'income\')">تعديل</button></h3><div class="plan-line">صافي شهري: <b>'+dh(incomeNet)+'</b> (راتب '+num(salary)+' − خصومات '+num(ded)+')</div><div class="plan-line">تسبيق: <b>'+dh(av)+'</b> · يوم '+(S.avanceDay||"—")+' · '+(avRecv?"أخذته ✓":"لم يُؤخذ")+'</div><div class="plan-line">الراتب: '+(salRecv?"مستلم ✓":"لم يُستلم")+'</div></div>'
      +'<div class="plan-sec"><h3>المصاريف الثابتة <button class="edit" onclick="App.go(\'needs\')">تعديل</button></h3><div class="plan-line">'+(planNeeds.length?planNeeds.map(function(n){ return esc(n.name)+" "+dh(n.amount); }).join(" · "):"لا مصاريف ثابتة بعد.")+'</div><div class="plan-line">المجموع: <b>'+dh(planNeedsTotal)+'</b> · دفعت '+paidCount+'/'+S.needs.length+'</div></div>'
      +(planOnce.length?'<div class="plan-sec"><h3>مصاريف لمرة واحدة</h3><div class="plan-line">'+planOnce.map(function(n){ return esc(n.name)+" "+dh(n.amount); }).join(" · ")+' · المجموع: <b>'+dh(planOnceTotal)+'</b></div></div>':"")
      +'<div class="plan-sec"><h3>الديون <button class="edit" onclick="App.go(\'debts\')">تعديل</button></h3><div class="plan-line">عليك: <b>'+dh(debtsOutRemain)+'</b> · قسط شهري: <b>'+dh(debtsMonthly)+'</b> · لك: <b>'+dh(debtsInTotal)+'</b></div></div>'
      +'<div class="plan-sec"><h3>الوالدين <button class="edit" onclick="App.go(\'debts\')">تعديل</button></h3><div class="plan-line"><b>'+dh(parents)+'</b> شهرياً</div></div>'
      +'<div class="plan-sec"><h3>الاحتياطي <button class="edit" onclick="App.go(\'income\')">تعديل</button></h3><div class="plan-line">هدف: <b>'+dh(resTarget)+'</b> · شهري: <b>'+dh(resMonthly)+'</b> · مدّخر: <b>'+dh(resSaved)+'</b></div></div>'
      +'<div class="plan-sec"><h3>أسبوع العمل <button class="edit" onclick="App.go(\'schedule\')">تعديل</button></h3><div class="plan-line">عمل: <b>'+workDays.length+' أيام</b> · <b>'+(wNormal==null?"—":fmtDur(totalWorkMins))+'</b> · عطلة: <b>'+offDays+'</b> · منزل: <b>'+(homeDays.length?homeDays.join("، "):"—")+'</b></div></div>';
  }

  // ---- شريط توزيع الدخل: أين يذهب دخلك الكلي؟ ----
  var allocBar=$("allocBar"), allocLegend=$("allocLegend");
  if(allocBar&&allocLegend){
    var allocTotal=totalIncome+ded; // الدخل قبل الخصومات ليظهر أثرها في الشريط
    var segs=[
      {label:"الاحتياجات",val:allNeeds,color:"#0a84ff"},
      {label:"أقساط الديون",val:debtsMonthly,color:"#ff453a"},
      {label:"الوالدين",val:parents,color:"#bf5af2"},
      {label:"الاحتياطي",val:resMonthly,color:"#30d158"},
      {label:"الخصومات",val:ded,color:"#8e8e93"},
      {label:"حرّ لك",val:Math.max(0,left),color:"#e9b44c"}
    ].filter(function(s){ return s.val>0; });
    if(!allocTotal||!segs.length){
      allocBar.innerHTML="";
      allocLegend.innerHTML='<span class="lg">أدخل دخلك لترى توزيعه.</span>';
    }else{
      allocBar.innerHTML=segs.map(function(s){
        var w=Math.max(1.5,(s.val/allocTotal)*100);
        return '<i style="width:'+w.toFixed(1)+'%;background:'+s.color+'" title="'+esc(s.label)+': '+dh(s.val)+'"></i>';
      }).join("");
      allocLegend.innerHTML=segs.map(function(s){
        return '<span class="lg"><span class="sw" style="background:'+s.color+'"></span>'+esc(s.label)+' '+dh(s.val)+'</span>';
      }).join("")+(left<0?'<span class="lg" style="color:var(--neg)">تجاوز: '+dh(-left)+'</span>':"");
    }
  }

  // ---- تنبيهات بصرية: أقساط، راتب، تسبيق، تجاوز ----
  var ab=$("alertsBox");
  if(ab){
    var alerts=[];
    var todayN=new Date();
    if(left<0) alerts.push({c:"bad",t:"تجاوزت ميزانيتك بـ "+dh(-left)+" — أجّل شيئاً ثانوياً."});
    if(availNow<0) alerts.push({c:"bad",t:"المتاح الآن سالب ("+dh(availNow)+") — دفعت أكثر مما استلمت."});
    if(ci){
      if(!salRecv){
        if(ci.daysSinceStart===0) alerts.push({c:"ok",t:"اليوم يوم الراتب — أكّد الاستلام."});
        else alerts.push({c:"warn",t:"الراتب متأخر "+ci.daysSinceStart+(ci.daysSinceStart===1?" يوم":" أيام")+" — هل وصلك؟"});
      }else if(ci.cycleDays<=2) alerts.push({c:"warn",t:"الراتب التالي بعد "+ci.cycleDays+(ci.cycleDays===1?" يوم":" أيام")+"."});
    }
    if(av>0&&ci&&!avRecv&&S.avanceDay){
      var avdA=avanceDateInCycle(ci);
      if(avdA){
        var startT=new Date(); startT.setHours(0,0,0,0);
        var dta=Math.round((avdA.getTime()-startT.getTime())/86400000);
        if(dta>0){
          if(daily>0&&availNow<daily*dta) alerts.push({c:"warn",t:"المتاح ("+dh(availNow)+") لا يكفي حتى التسبيق ("+dta+(dta===1?" يوم":" أيام")+") بيوميتك "+num(daily)+"."});
          else if(dta<=2) alerts.push({c:"warn",t:"التسبيق ("+dh(av)+") بعد "+dta+(dta===1?" يوم":" أيام")+"."});
        }
      }
    }
    // تنبيهات مواعيد استحقاق الديون (لكل دين يومه الخاص)
    var startToday=new Date(); startToday.setHours(0,0,0,0);
    S.debtsOut.forEach(function(d){
      if(!d.dueDay) return;
      var remD=Math.max(0,(+d.total||0)-(+d.paid||0));
      if(remD<=0) return;
      var thisMonthD=sum((d.payments||[]).filter(function(p){ return p.date&&p.date.slice(0,7)===mkey; }),function(p){ return +p.amount||0; });
      var dueThisMonthD=(+d.monthly||0)-thisMonthD;
      if(dueThisMonthD<=0) return;
      var duePassed=todayN.getDate()>+d.dueDay;
      if(duePassed) alerts.push({c:"bad",t:"فات قسط «"+d.name+"» (يوم "+d.dueDay+") — باقي "+dh(dueThisMonthD)+"."});
      else{
        var ddt=nextDateForDay(+d.dueDay);
        var daysD=Math.round((ddt.getTime()-startToday.getTime())/86400000);
        if(daysD===0) alerts.push({c:"warn",t:"اليوم قسط «"+d.name+"» — باقي "+dh(dueThisMonthD)+"."});
        else if(daysD<=3) alerts.push({c:"warn",t:"قسط «"+d.name+"» يوم "+d.dueDay+" (بعد "+daysD+(daysD===1?" يوم":" أيام")+") — باقي "+dh(dueThisMonthD)+"."});
      }
    });
    var anyNoDue=S.debtsOut.some(function(d){ return !d.dueDay&&Math.max(0,(+d.total||0)-(+d.paid||0))>0; });
    if(anyNoDue&&debtsMonthly>0&&payThisMonth<debtsMonthly&&dl!=null&&dl<=5) alerts.push({c:"warn",t:"باقي على أقساط الشهر "+dh(debtsMonthly-payThisMonth)+"."});
    ab.innerHTML=alerts.map(function(a){ return '<div class="alert '+a.c+'"><span class="dot"></span><span>'+a.t+'</span></div>'; }).join("");
  }

  // summary — التقدير الشهري الكامل: الدخل الكلي − كل الالتزامات (مدفوعة أو لا)
  $("sTotalIncome").textContent=dh(salary+indTotal);
  var sded=$("sDed"); if(sded) sded.textContent="− "+dh(ded);
  $("sNeeds").textContent="− "+dh(allNeeds);
  $("sDebts").textContent="− "+dh(debtsMonthly);
  $("sParents").textContent="− "+dh(parents);
  $("sReserve").textContent="− "+dh(resMonthly);
  var v=$("verdict");
  if(left<0) v.innerHTML='<div class="verdict bad"><span class="dot"></span><span>متجاوز دخلك بـ '+dh(-left)+' — أجّل شيئاً ثانوياً.</span></div>';
  else if(debtsOutRemain>0) v.innerHTML='<div class="verdict warn"><span class="dot"></span><span>مرحلة الخروج من الأزمة — عليك '+dh(debtsOutRemain)+' · متبقيك '+dh(left)+'.</span></div>';
  else if(daily!==null&&daily<30) v.innerHTML='<div class="verdict warn"><span class="dot"></span><span>يوميتك ضيقة ('+num(daily)+' درهم) — انتبه للثانوي.</span></div>';
  else v.innerHTML='<div class="verdict ok"><span class="dot"></span><span>ماشي مزيان ✓ · يوميتك '+(daily==null?"—":num(daily))+' درهم · بلا ديون.</span></div>';

  // ---- سجل المعاملات: كل الحركات المالية من الأحدث إلى الأقدم ----
  var txEl=$("txList");
  if(txEl){
    var list=[], seq=0;
    S.indrive.forEach(function(x,i){ list.push({key:"indrive:"+i,type:"income",label:x.label||"دخل inDrive",amount:+x.amount||0,date:x.date||null,note:"",editable:true,ts:+x.ts||0,seq:seq++}); });
    if(S.salaryGot) list.push({key:"salary",type:"income",label:"راتب شهري",amount:netPay,date:S.salaryGotDate||null,note:"راتبك الصافي",editable:"date",ts:+S.salaryGotTs||0,seq:seq++});
    if(S.avanceGot) list.push({key:"avance",type:"income",label:"تسبيق وسط الشهر",amount:av,date:S.avanceGotDate||null,note:"",editable:"date",ts:+S.avanceGotTs||0,seq:seq++});
    S.needs.forEach(function(n,i){ if(n.paid) list.push({key:"need:"+i,type:"expense",label:n.name,amount:+n.amount||0,date:n.paidDate||null,note:n.note||"",kind:n.kind,editable:true,ts:+n.paidTs||0,seq:seq++}); });
    S.debtsOut.forEach(function(d,di){ (d.payments||[]).forEach(function(p,pi){ list.push({key:"debtPay:"+di+":"+pi,type:"debtPay",label:"دفعة دين: "+d.name,amount:+p.amount||0,date:p.date||null,note:"",editable:true,ts:+p.ts||0,seq:seq++}); }); });
    (S.resMoves||[]).forEach(function(m,i){ list.push({key:"res:"+i,type:m.type==="out"?"reserve-out":"reserve-in",label:m.type==="out"?"سحب من الاحتياطي":"إيداع في الاحتياطي",amount:+m.amount||0,date:m.date||null,note:m.reason||"",editable:true,ts:+m.ts||0,seq:seq++}); });
    list.sort(function(a,b){ if(!a.date&&!b.date) return (b.ts-a.ts)||(b.seq-a.seq); if(!a.date) return 1; if(!b.date) return -1; if(a.date<b.date) return 1; if(a.date>b.date) return -1; return (b.ts-a.ts)||(b.seq-a.seq); });
    if(!list.length){ txEl.innerHTML='<div class="empty">لا حركات بعد.</div>'; }
    else{
      var icons={income:"i-wallet",expense:"i-receipt",debtPay:"i-trend","reserve-in":"i-shield","reserve-out":"i-shield"};
      var signs={income:"+",expense:"−",debtPay:"−","reserve-in":"+","reserve-out":"−"};
      var cls={income:"in",expense:"out",debtPay:"out","reserve-in":"in","reserve-out":"out"};
      txEl.innerHTML=list.map(function(tx){
        var meta=(tx.kind?tx.kind+" · ":"")+(tx.date?fmtShortDate(tx.date):"بلا تاريخ")+(tx.note?" · "+esc(tx.note):"");
        if(typeof TXEDIT!=="undefined"&&TXEDIT&&TXEDIT===tx.key){
          var amtOnly=tx.editable==="date";
          return '<div class="tx-item editing"><div class="tx-edit">'
            +'<input id="txAmt" type="number" min="0" inputmode="decimal" value="'+tx.amount+'"'+(amtOnly?' disabled':'')+'>'
            +(tx.editable===true?'<input id="txNote" placeholder="ملاحظة" value="'+esc(tx.note)+'">':"")
            +'<input id="txDate" placeholder="مثال: 2026-12-12" value="'+(tx.date||"")+'">'
            +'<button class="btn small" onclick="App.saveTx()">حفظ</button>'
            +'<button class="btn ghost small" onclick="App.cancelTx()">إلغاء</button></div></div>';
        }
        return '<div class="tx-item"><span class="tx-ic '+cls[tx.type]+'"><svg class="ic"><use href="#'+icons[tx.type]+'"/></svg></span>'
          +'<div class="nm">'+esc(tx.label)+'<small>'+meta+'</small></div>'
          +'<span class="tx-amt '+cls[tx.type]+'">'+signs[tx.type]+" "+dh(tx.amount)+'</span>'
          +'<button class="btn ghost small" onclick="App.editTx(\''+tx.key+'\')">تعديل</button>'
          +'<button class="del" onclick="App.delTx(\''+tx.key+'\')" aria-label="حذف الحركة">×</button></div>';
      }).join("");
    }
  }
  save();
}
