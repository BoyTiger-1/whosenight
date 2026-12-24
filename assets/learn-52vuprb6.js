import{$ as e,At as t,I as n,M as r,N as i,O as a,P as o,St as s,Ut as c,k as l,z as u}from"./index-B2ahQOf8.js";import{t as d}from"./editor-C430KO1N.js";var f=`homes Ana, Ben
child Maya born 2019-03-14
from 2027-01-04 until 2030-01-01
exchange at 18:00
`,p=(e,n)=>{let r=c(n);return e.children?e.model.homes[s(e.model,0,r.day*t+(r.min??1439)).home]:null},m=(e,t)=>e.model.rules.some(e=>e.ok&&t(e)),h=(e,t)=>e.diagnostics.some(e=>e.code===t),g=[{title:`Someone is always home`,text:[`A plan starts with the homes and the dates. The thin dark lines on the right are nights when no line says where Maya sleeps.`,`The word <code>usually</code> names the home that applies when nothing else does.`],goal:`Add a line so that Maya is usually with Ana.`,start:f,answer:`${f}usually Ana
`,done:e=>e.ok&&p(e,`2027-05-05`)===`Ana`,hint:`Write "usually Ana" on a new line.`},{title:`Your first rule`,text:[`A rule has a name and two lines under it: who, and when. Weekends begin on the day you name. There is no word “weekend”, because people disagree about when it starts.`],goal:`Give Ben every weekend, from Friday to Sunday.`,start:`${f}usually Ana

rule Weekends
  with Ben
`,answer:`${f}usually Ana

rule Weekends
  with Ben
  every week from Friday to Sunday
`,done:e=>e.ok&&p(e,`2027-01-08`)===`Ben`&&p(e,`2027-01-15`)===`Ben`&&p(e,`2027-01-12`)===`Ana`,hint:`Add "  every week from Friday to Sunday" under "with Ben".`},{title:`Every other week, but which?`,text:[`“Every other weekend” leaves out half of the answer. Two parents can each be sure that this is their weekend.`,`The compiler asks for a first date. After that, every weekend until the end is settled.`],goal:`Say which Friday the count begins with.`,start:`${f}usually Ana

rule Weekends
  with Ben
  every 2 weeks from Friday to Sunday
`,answer:`${f}usually Ana

rule Weekends
  with Ben
  every 2 weeks from Friday to Sunday
  counting from 2027-01-08
`,done:e=>e.ok&&!h(e,`N406`)&&m(e,e=>e.weeks===2),hint:`Try "  counting from 2027-01-08", or press one of the suggestions.`},{title:`Taking turns by year`,text:[`Holidays often swap: one home in even years, the other in odd years.`,`Dates can lean on a named day. <code>Wednesday before Thanksgiving</code> is always right, in any year.`],goal:`Ana has Thanksgiving in even years and Ben in odd years.`,start:`${f}usually Ana

rule Thanksgiving
  with Ben
  every year from Wednesday before Thanksgiving to Friday after Thanksgiving
`,answer:`${f}usually Ana

rule Thanksgiving
  with Ana in even years, Ben in odd years
  every year from Wednesday before Thanksgiving to Friday after Thanksgiving
`,done:e=>e.ok&&p(e,`2027-11-25`)===`Ben`&&p(e,`2028-11-23`)===`Ana`&&m(e,e=>e.parity),hint:`Change the "with" line to "with Ana in even years, Ben in odd years".`},{title:`Two homes at once`,text:[`Weekends say Ben. Mother’s Day says Ana. On some Sundays both are true, and a plan on paper would not tell you until that Sunday came.`,`The compiler does not pick a side. You do, with <code>beats</code>.`],goal:`Let Mother’s Day win over Weekends.`,start:`${f}usually Ana

rule Weekends
  with Ben
  every week from Friday to Sunday

rule Mother's Day
  with Ana
  every year from Mother's Day 09:00 to Mother's Day
`,answer:`${f}usually Ana

rule Weekends
  with Ben
  every week from Friday to Sunday

rule Mother's Day
  with Ana
  every year from Mother's Day 09:00 to Mother's Day

Mother's Day beats Weekends
`,done:e=>e.ok&&p(e,`2027-05-09T12:00`)===`Ana`&&p(e,`2027-05-08`)===`Ben`,hint:`Add "Mother's Day beats Weekends" at the end.`},{title:`The winter trap`,text:[`Christmas goes to Ana in even years, New Year to Ana in odd years. It sounds like sharing.`,`But the New Year after Christmas 2028 is in 2029. Ana gets both, and the next winter she gets neither. The compiler sees it because it knows which day each year belongs to.`],goal:`Change one rule so that each winter is shared.`,start:`${f}usually Ana

rule Christmas
  with Ana in even years, Ben in odd years
  every year from Dec 23 to Dec 26

rule New Year
  with Ana in odd years, Ben in even years
  every year from New Year's Day - 1 day to New Year's Day + 1 day
`,answer:`${f}usually Ana

rule Christmas
  with Ana in even years, Ben in odd years
  every year from Dec 23 to Dec 26

rule New Year
  with Ana in even years, Ben in odd years
  every year from New Year's Day - 1 day to New Year's Day + 1 day
`,done:e=>e.ok&&!h(e,`N401`)&&p(e,`2028-12-24`)!==p(e,`2029-01-01T10:00`)&&p(e,`2027-12-24`)!==p(e,`2028-01-01T10:00`),hint:`Swap "odd" and "even" in the New Year rule.`},{title:`A pattern that repeats`,text:[`<code>rotate</code> lists turns in nights and starts again at the end. 2-2-3 is a common one: nobody waits more than three nights.`,`A rotation covers every night, so this plan has no “usually”.`],goal:`Write 2-2-3: Ana 2, Ben 2, Ana 3, then Ben 2, Ana 2, Ben 3.`,start:`${f}
rule 2-2-3
  rotate Ana 7, Ben 7
  counting from 2027-01-04
`,answer:`${f}
rule 2-2-3
  rotate Ana 2, Ben 2, Ana 3, Ben 2, Ana 2, Ben 3
  counting from 2027-01-04
`,done:e=>e.ok&&[...e.children?.[0].nights.slice(0,14)??[]].join(``)===`00110001100111`,hint:`Change the turns to "rotate Ana 2, Ben 2, Ana 3, Ben 2, Ana 2, Ben 3".`},{title:`Cut a holiday in half`,text:[`<code>Ana then Ben</code> splits a stay in two at the middle handover. The compiler tells you when the nights do not divide evenly.`],goal:`In July, Ana has the first half and Ben the second.`,start:`${f}usually Ana

rule July
  with Ben
  every year from Jul 1 to Jul 31
`,answer:`${f}usually Ana

rule July
  with Ana then Ben
  every year from Jul 1 to Jul 31
`,done:e=>e.ok&&p(e,`2027-07-05`)===`Ana`&&p(e,`2027-07-25`)===`Ben`&&p(e,`2028-07-25`)===`Ben`,hint:`Change the "with" line to "with Ana then Ben".`},{title:`Make a promise`,text:[`Rules say what happens. <code>expect</code> says what must stay true. If a later edit breaks a promise, the compiler shows the first night it fails.`,`Alternating weeks keep Maya away from each home for seven nights at a time.`],goal:`Promise at most 7 nights in a row away from Ana.`,start:`${f}
rule Alternating weeks
  rotate Ana 7, Ben 7
  counting from 2027-01-04
`,answer:`${f}
rule Alternating weeks
  rotate Ana 7, Ben 7
  counting from 2027-01-04

expect at most 7 nights in a row away from Ana
`,done:e=>e.ok&&e.model.expects.some(e=>e.type===`away`&&e.max<=7),hint:`Add "expect at most 7 nights in a row away from Ana".`},{title:`Mend a broken plan`,text:[`This plan promises that Christmas Day alternates. It does not. Read the message, then mend the plan. There is more than one good answer, as long as the promise stays.`],goal:`Keep the promise and make it true.`,start:`${f}usually Ana

rule Weekends
  with Ben
  every 2 weeks from Friday to Sunday
  counting from 2027-01-08

rule Christmas
  with Ben
  every year from Dec 24 to Dec 26

Christmas beats Weekends

expect Christmas Day alternates
`,answer:`${f}usually Ana

rule Weekends
  with Ben
  every 2 weeks from Friday to Sunday
  counting from 2027-01-08

rule Christmas
  with Ben in even years, Ana in odd years
  every year from Dec 24 to Dec 26

Christmas beats Weekends

expect Christmas Day alternates
`,done:e=>e.ok&&e.model.expects.some(e=>e.type===`alternates`),hint:`Give Christmas to one home in even years and to the other in odd years.`}],_=`Lessons`;function v(t,s){let c=Math.min(g.length-1,Math.max(0,(parseInt(s.get(`n`),10)||g.findIndex((e,t)=>!r.lessons.includes(t))+1||1)-1)),f=()=>{},p=s=>{f();let m=g[c],h=null,_=!1;t.innerHTML=`<div class="lesson"><section class="ltext"><h1 tabindex="-1">${m.title}</h1>${m.text.map(e=>`<p>${e}</p>`).join(``)}<p class="goal">${u(m.goal)}</p><p class="hintline" hidden>${u(m.hint)}</p><div class="lnav"><button class="btn" id="next" ${r.lessons.includes(c)?``:`disabled`}>${c===g.length-1?`Open the editor`:`Next lesson`}</button><button class="plain" id="hint">Give me a hint</button><button class="plain" id="reset">Start over</button></div><nav class="pips" aria-label="Lessons">${g.map((e,t)=>`<button data-i="${t}" class="${r.lessons.includes(t)?`done`:``}" ${t===c?`aria-current="step"`:``} title="${r.lessons.includes(t)?`Done`:``}">${u(e.title)}</button>`).join(``)}</nav></section>
      <section class="lwork" aria-label="Exercise"><div id="ed"></div><div class="lsay" role="status"></div><div class="cloth"></div></section></div>`;let v=l(i(`.cloth`,t),{tall:!0}),y=d(i(`#ed`,t),{doc:m.start,small:!0,plan:()=>h,label:`Exercise`,onChange:e=>b(e)});function b(n){h=e(n),y.show(h),h.children&&v.set(a(h));let o=i(`.lsay`,t),s=h.diagnostics.find(e=>e.severity!==`note`),l=m.done(h);l&&!_&&(_=!0,r.passed(c),i(`#next`,t).disabled=!1,i(`[data-i="${c}"]`,t).classList.add(`done`)),i(`.lwork`,t).classList.toggle(`won`,l),o.innerHTML=l?`<b>That's it.</b>${c===g.length-1?`You have finished all ten. You can read and write a whole plan now.`:`Every night has one home.`}`:s?`<b>${u(s.message)}</b>${u(s.notes[0]??``)}`:`<b>Not there yet.</b>The plan has no mistakes, but it does not do what the goal says.`}b(m.start),f=()=>{v.stop(),y.stop()},i(`#next`,t).onclick=()=>{c===g.length-1?location.hash=`#/plan`:(c++,p(!0))},i(`#hint`,t).onclick=()=>{i(`.hintline`,t).hidden=!1},i(`#reset`,t).onclick=()=>{y.set(m.start),b(m.start)};for(let e of o(`.pips button`,t))e.onclick=()=>{c=+e.dataset.i,p(!0)};s&&(scrollTo({top:0,behavior:n()?`auto`:`smooth`}),i(`h1`,t).focus())};return p(!1),()=>f()}export{v as render,_ as title};