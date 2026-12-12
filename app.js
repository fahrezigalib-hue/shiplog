"use strict";
const L = window.ShipLogLogic, $ = id => document.getElementById(id);
let sessions = JSON.parse(localStorage.getItem("shiplog-sessions") || "[]");
let iterations = JSON.parse(localStorage.getItem("shiplog-iters") || "[]");
const DEMO = [
  ["Rina",true,74,4,""],["Budi",false,142,2,"could not find pay button"],
  ["Sari",true,88,4,""],["Andi",false,160,2,"could not find pay button"],
  ["Dewi",true,69,5,""],["Rina",true,61,5,""],
  ["Budi",true,83,4,""],["Sari",true,77,4,""]
].map(([tester,success,seconds,rating,note])=>({tester,task:"Order and pay for one meal",success,seconds,rating,note}));
function project(){return{name:$("pName").value,user:$("pUser").value,problem:$("pProblem").value,hypothesis:$("pHyp").value}}
function save(){localStorage.setItem("shiplog-sessions",JSON.stringify(sessions));localStorage.setItem("shiplog-iters",JSON.stringify(iterations))}
function render(){
  const m=L.summarize(sessions), v=L.verdict(sessions);
  $("stTotal").textContent=m.total; $("stRate").textContent=m.successRate+"%";
  $("stTime").textContent=m.avgSeconds+"s"; $("stRating").textContent=m.avgRating;
  $("stScore").textContent=v.score; $("scoreBar").style.width=v.score+"%";
  $("verdict").innerHTML="<b>"+v.label+"</b> — "+v.action;
  const f=L.topFailures(sessions);
  $("failures").innerHTML=f.length?f.map(x=>"<li>"+x.note+" (×"+x.count+")</li>").join(""):"<li>None recorded</li>";
  $("rows").innerHTML=sessions.map(s=>"<tr><td>"+s.tester+"</td><td>"+s.task+"</td><td class='"+(s.success?"ok":"fail")+"'>"+(s.success?"✓ success":"✗ failed")+"</td><td>"+s.seconds+"s</td><td>"+s.rating+"</td><td>"+(s.note||"—")+"</td></tr>").join("");
  $("iters").innerHTML=iterations.map(it=>"<li><b>"+it.change+"</b> → "+it.result+"</li>").join("");
  $("preview").textContent=L.toMarkdown(project(),sessions,iterations);
  save();
}
$("addSession").onclick=()=>{sessions.push({tester:$("sTester").value||"Anonymous",task:$("sTask").value,success:$("sSuccess").checked,seconds:+$("sSeconds").value||0,rating:+$("sRating").value||0,note:$("sNote").value});render()};
$("loadDemo").onclick=()=>{sessions=DEMO.slice();iterations=[{change:"Moved pay button above the fold after 2 failures",result:"Success 50% → 100% in retest, avg time 108s → 73s"}];render()};
$("clearAll").onclick=()=>{sessions=[];iterations=[];render()};
$("addIter").onclick=()=>{if($("iChange").value){iterations.push({change:$("iChange").value,result:$("iResult").value});render()}};
$("exportBtn").onclick=()=>{const blob=new Blob([L.toMarkdown(project(),sessions,iterations)],{type:"text/markdown"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="shiplog-evidence.md";a.click()};
["pName","pUser","pProblem","pHyp"].forEach(id=>$(id).oninput=render);
if(new URLSearchParams(location.search).has("demo")){sessions=DEMO.slice();iterations=[{change:"Moved pay button above the fold after 2 failures",result:"Success 50% → 100% in retest, avg time 108s → 73s"}]}
render();
