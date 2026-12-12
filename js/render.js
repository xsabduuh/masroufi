function render(){
  var salary=+S.salary||0, av=+S.avance||0, ded=+S.deductions||0;
  var dl=daysLeft();
  var indTotal=sum(S.indrive,function(x){ return +x.amount||0; });
  var totalIncome=salary+indTotal;
  var netPay=Math.max(0,salary-av-ded);
  var needsEss=sum(S.needs.filter(function(n){ return !n.paid&&n.kind==="ضروري"; }),function(n){ return +n.amount||0; });
  var needsSec=sum(S.needs.filter(function(n){ return !n.paid&&n.kind==="ثانوي"; }),function(n){ return +n.amount||0; });
  var needsLeft=needsEss+needsSec;
  var debtsOutRemain=sum(S.debtsOut,function(d){ return Math.max(0,(+d.total||0)-(+d.paid||0)); });
  var debtsMonthly=sum(S.debtsOut,function(d){ return +d.monthly||0; });
  var debtsInTotal=sum(S.debtsIn,function(d){ return +d.amount||0; });
  var parents=+S.parents||0;
  var resMonthly=+S.resMonthly||0, resTarget=+S.resTarget||0, resSaved=+S.resSaved||0;
  var left=totalIncome-needsLeft-debtsMonthly-parents-resMonthly;
  var daily=(dl&&dl>0)?Math.max(0,left/dl):null;

  // inputs
  $("salary").value=S.salary===""?"":S.salary;
  $("payday").value=S.payday===""?"":S.payday;
  $("avance").value=S.avance===""?"":S.avance;
  $("avanceDay").value=S.avanceDay===""?"":S.avanceDay;
  $("deductions").value=S.deductions===""?"":S.deductions;
  $("parents").value=S.parents===""?"":S.parents;
  $("resTarget").value=S.resTarget===""?"":S.resTarget;
  $("resMonthly").value=S.resMonthly===""?"":S.resMonthly;
  $("resSaved").value=S.resSaved===""?"":S.resSaved;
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
  $("daysLeft").textContent=dl==null?"—":dl+" يوم";
  $("heroSub").textContent=dl==null?"أدخل راتبك ويوم استلامه في الأسفل":"حتى يوم استلام الراتب — "+dl+" يوم متبقية";
  if(av>0) $("heroSub").textContent+=" · تسبيق "+dh(av)+" يوم "+(S.avanceDay||"—")+" — راتبك الصافي "+dh(netPay);

  // hero + stats + bottom bar
  $("daily").textContent=daily==null?"—":num(daily);
  $("dailyBar").textContent=daily==null?"—":num(daily);
  $("sLeft").textContent=dh(left);
  $("sLeft").style.color=left<0?"var(--red)":"var(--sky2)";
  $("sLeftHero").textContent=dh(left);
  $("sLeftBar").textContent=dh(left);
  $("debtsHero").textContent=dh(debtsOutRemain);
  $("sIncome").innerHTML=num(totalIncome)+" <small>درهم</small>";
  $("sReserveStat").innerHTML=num(resSaved)+" <small>درهم</small>";
  $("needsLeftStat").innerHTML=num(needsLeft)+" <small>درهم</small>";
  var pct=totalIncome?Math.min(100,Math.max(0,((totalIncome-left)/totalIncome)*100)):0;
  $("spentPct").textContent=Math.round(pct)+"%";
  var deg=(pct*3.6).toFixed(1);
  $("ringBox").style.background="conic-gradient(#38bdf8 0deg,#2dd4bf "+deg+"deg,rgba(148,190,230,.38) "+deg+"deg 360deg)";

  // الخطوة التالية: شيء واحد واضح، بلا تشتيت (نية التنفيذ)
  var ns=$("nextStep");
  if(ns){
    var firstDebt=S.debtsOut.filter(function(d){ return Math.max(0,(+d.total||0)-(+d.paid||0))>0; })[0];
    if(!totalIncome){
      ns.textContent="أدخل راتبك أولاً في تبويب الدخل، وسأخبرك بالخطوة التالية.";
    }else if(firstDebt){
      var frem=Math.max(0,(+firstDebt.total||0)-(+firstDebt.paid||0));
      var fmon=+firstDebt.monthly||0;
      if(fmon>0){
        var fmonths=Math.ceil(frem/fmon);
        ns.textContent="سدّد قسط «"+firstDebt.name+"» ("+dh(fmon)+") — يبقى عليك "+dh(frem)+"، وتنتهي منه خلال "+fmonths+(fmonths===1?" شهر":" أشهر")+".";
      }else{
        ns.textContent="حدّد قسطاً شهرياً لدين «"+firstDebt.name+"» — يبقى عليك "+dh(frem)+".";
      }
    }else if(needsEss>0){
      ns.textContent="ادفع الضروري المتبقي ("+dh(needsEss)+") قبل أي شيء ثانوي — الضروري أولاً.";
    }else if(resTarget>0&&resSaved<resTarget){
      ns.textContent="ادّخر "+dh(resMonthly||0)+" هذا الشهر — باقي لك "+dh(resTarget-resSaved)+" لتكمل هدف الاحتياطي.";
    }else if(av>0){
      ns.textContent="لا تأخذ التسبيق هذا الشهر — احتياطيّك يغنيك عنه.";
    }else{
      ns.textContent="كل شيء منظم — حافظ على هذا الإيقاع، وراجع مصاريفك مرة في الأسبوع.";
    }
  }

  // inDrive list
  $("indriveList").innerHTML=S.indrive.map(function(x,i){
    return '<div class="item"><div class="nm">'+dh(x.amount)+'<small>'+esc(x.label||"دخل inDrive")+' · '+esc(x.date||"")+'</small></div><button class="del" onclick="App.delIndrive('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لم تسجّل أي دخل من inDrive بعد.</div>';
  $("indriveTotal").textContent=dh(indTotal);

  // needs list
  $("needsList").innerHTML=S.needs.map(function(n,i){
    return '<div class="item '+(n.paid?"paid":"")+'"><button class="check '+(n.paid?"on":"")+'" onclick="App.toggleNeed('+i+')" aria-label="مدفوع">✓</button><div class="nm">'+esc(n.name)+'<span class="chip '+(n.kind==="ضروري"?"ess":"sec")+'">'+esc(n.kind)+'</span><small>'+(n.paid?"مدفوع":"غير مدفوع")+'</small></div><span class="amt">'+dh(n.amount)+'</span><button class="del" onclick="App.delNeed('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا مصاريف بعد — أضف أول مصروف.</div>';
  $("needsEss").textContent=dh(needsEss);
  $("needsSec").textContent=dh(needsSec);
  $("needsLeft").textContent=dh(needsLeft);
  var paidN=S.needs.filter(function(n){ return n.paid; });
  var paidAmt=sum(paidN,function(n){ return +n.amount||0; });
  var allAmt=sum(S.needs,function(n){ return +n.amount||0; });
  var nn=$("needsNote");
  if(nn){
    nn.textContent=S.needs.length?("دفعت "+paidN.length+" من "+S.needs.length+" مصروف ("+dh(paidAmt)+" من أصل "+dh(allAmt)+") — كل علامة ✓ هي انتصار صغير."):"أضف مصاريفك من الأزرار السريعة بالأسفل — ابدأ بالضروري.";
  }

  // debts lists
  $("debtsOutList").innerHTML=S.debtsOut.map(function(d,i){
    var rem=Math.max(0,(+d.total||0)-(+d.paid||0));
    var p=d.total?Math.min(100,Math.round(((+d.paid||0)/(+d.total||0))*100)):0;
    var done=rem<=0;
    return '<div class="item debt-card '+(done?"done":"")+'"><div class="nm">'+esc(d.name)+'<small>سدّدت '+dh(d.paid)+' من أصل '+dh(d.total)+' · القسط '+dh(d.monthly)+' / شهر · '+(done?"تم التسديد ✓":"باقي "+p+"%")+'</small><div class="bar" style="margin:8px 0 0"><i style="width:'+p+'%"></i></div></div><span class="debt-amt">'+(done?"✓ 0 درهم":dh(rem))+'<small>'+(done?"انتهى الدين":"متبقٍّ")+'</small></span><button class="del" onclick="App.delDebtOut('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا ديون عليك — ممتاز، حافظ على ذلك.</div>';
  $("debtsInList").innerHTML=S.debtsIn.map(function(d,i){
    return '<div class="item"><div class="nm">'+esc(d.name)+'<small>'+(d.date?("يُرجعها: "+esc(d.date)):"بدون تاريخ")+'</small></div><span class="amt">'+dh(d.amount)+'</span><button class="del" onclick="App.delDebtIn('+i+')" aria-label="حذف">×</button></div>';
  }).join("")||'<div class="empty">لا ديون لك عند أحد.</div>';
  $("debtsOutTotal").textContent=dh(debtsOutRemain);
  $("debtsMonthly").textContent=dh(debtsMonthly);
  $("debtsInTotal").textContent=dh(debtsInTotal);

  // reserve progress
  var rp=resTarget?Math.min(100,Math.round((resSaved/resTarget)*100)):0;
  $("resBar").style.width=rp+"%";
  $("resPct").textContent=resTarget>0?(rp+"% — باقي "+dh(Math.max(0,resTarget-resSaved))+" لهدفك"):"حدّد هدفاً للاحتياطي لترى تقدّمك هنا.";

  // plan phases
  var p1=$("phase1"), p2=$("phase2");
  if(debtsOutRemain>0){
    var months=debtsMonthly>0?Math.ceil(debtsOutRemain/debtsMonthly):null;
    $("phase1Text").textContent="باقي عليك "+dh(debtsOutRemain)+" ديون، تدفع منها "+dh(debtsMonthly)+" كل شهر"+(months?" — تنتهي خلال "+months+(months===1?" شهر":" أشهر"):" — حدّد قسطاً شهرياً لكل دين لتعرف متى تنتهي.");
    p1.className="phase now"; p2.className="phase";
    $("phase2Text").textContent="بعد تسديد الديون، يتحرر "+dh(debtsMonthly)+" شهرياً — يذهب للاحتياطي، فلا تعود تحتاج التسبيق.";
  }else{
    $("phase1Text").textContent="لا ديون عليك — الأزمة منتهية. انتقل مباشرة للمرحلة 2.";
    p1.className="phase done"; p2.className="phase now";
    var surplus=left+resMonthly;
    $("phase2Text").textContent="أنت في مرحلة الاكتفاء: المتبقي بعد كل شيء هو "+dh(left)+"، ومنه تدّخر "+dh(resMonthly)+" للاحتياطي. "+(av>0?"هدفك الآن: التوقف عن أخذ التسبيق.":"لا تأخذ أي تسبيق — احتياطيّك يغنيك عنه.");
  }

  // week grid
  $("weekGrid").innerHTML=DAYS.map(function(d){
    var s=S.days[d]||{off:false,home:false,love:false,indrive:false};
    function tg(key,label,onCls){ return '<button class="'+(s[key]?onCls:"")+'" onclick="App.toggleDay(\''+d+'\',\''+key+'\')">'+label+'</button>'; }
    var lateMark=(S.lateDay===d)?' <span class="chip warn">متأخر</span>':"";
    return '<div class="dayrow"><div class="dn">'+d+lateMark+'</div><div class="tg">'+tg("off","عطلة","off-on")+tg("home","منزل","on")+tg("love","حبيبتي","on")+tg("indrive","inDrive","on")+'</div></div>';
  }).join("");
  var homeDays=DAYS.filter(function(d){ return S.days[d]&&S.days[d].home; });
  var loveDays=DAYS.filter(function(d){ return S.days[d]&&S.days[d].love; });
  var indDays=DAYS.filter(function(d){ return S.days[d]&&S.days[d].indrive; });
  $("weekSummary").textContent="أيام المنزل: "+(homeDays.length?homeDays.join("، "):"—")+" · أيام حبيبتك: "+(loveDays.length?loveDays.join("، "):"—")+" · أيام inDrive: "+(indDays.length?indDays.join("، "):"—");

  // summary
  $("sTotalIncome").textContent=dh(totalIncome);
  $("sNeeds").textContent="− "+dh(needsLeft);
  $("sDebts").textContent="− "+dh(debtsMonthly);
  $("sParents").textContent="− "+dh(parents);
  $("sReserve").textContent="− "+dh(resMonthly);
  var v=$("verdict");
  if(left<0) v.innerHTML='<div class="verdict bad"><span class="dot"></span><span>أنت متجاوز دخلك بـ '+dh(-left)+' — أجّل شيئاً ثانوياً قبل أي شيء آخر.</span></div>';
  else if(debtsOutRemain>0) v.innerHTML='<div class="verdict warn"><span class="dot"></span><span>أنت في مرحلة الخروج من الأزمة: باقي عليك '+dh(debtsOutRemain)+' ديون. المتبقي لك هذا الشهر '+dh(left)+'.</span></div>';
  else if(daily!==null&&daily<30) v.innerHTML='<div class="verdict warn"><span class="dot"></span><span>مصروفك اليومي ضيق ('+num(daily)+' درهم) — انتبه للمصاريف الثانوية.</span></div>';
  else v.innerHTML='<div class="verdict ok"><span class="dot"></span><span>ماشي مزيان — بلا ديون، ومصروفك اليومي '+(daily==null?"—":num(daily))+' درهم، واحتياطيّك محفوظ.</span></div>';
  save();
}
