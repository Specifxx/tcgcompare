// 1798251296
import { chromium } from "playwright"; import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import { execSync } from "node:child_process";
mkdirSync("out",{recursive:true});
execSync("npx playwright install --with-deps chromium",{stdio:"ignore"});
const b=await chromium.launch(); const L=[];
for(const l of readFileSync(process.env.GITHUB_WORKSPACE+"/peak-ask/list.txt","utf8").split("\n").filter(Boolean)){const [n,u]=l.split(" ");
 for(const [k,w,h] of [["d",1440,900],["p",390,844]]){const c=await b.newContext({viewport:{width:w,height:h},timezoneId:"America/New_York"});const p=await c.newPage();
 await p.route(/google-analytics|googletagmanager|_vercel\/insights|\/api\/(click|view|track|event)/,r=>r.abort());
 try{const r=await p.goto(u,{waitUntil:"domcontentloaded",timeout:45000});await p.waitForTimeout(3500);await p.screenshot({path:`out/${n}-${k}1.jpg`,type:"jpeg",quality:70});
 const info=await p.evaluate(()=>{const e=document.querySelector(".bxl");return e?[e.getBoundingClientRect().top,document.documentElement.scrollWidth,innerWidth,e.dataset.r,[...document.querySelectorAll(".bxl-art img")].filter(i=>!i.naturalWidth).length]:"NO .bxl"});
 await p.evaluate(()=>document.getElementById("prices")?.scrollIntoView());await p.waitForTimeout(900);await p.screenshot({path:`out/${n}-${k}2.jpg`,type:"jpeg",quality:70});L.push(`${n} ${k} ${r.status()} ${JSON.stringify(info)}`)}catch(e){L.push(`${n} ${k} ERR ${e.message.slice(0,120)}`)}await c.close()}}
writeFileSync("out/info.txt",L.join("\n"));await b.close();
// 1798251716
// 1798251881
// 1798252030
