import{$ as e,Dt as t,I as n,L as r,Mt as i,N as a,O as o,P as s,U as c,jt as l,k as u,z as d}from"./index-B2ahQOf8.js";var f=`homes Ana, Ben
child Maya born 2019-03-14
from 2027-01-04 until 2030-01-04
exchange at 18:00
`,p=`${f}usually Ana

`,m=(e,t,n,r,i=p,a=``)=>({id:e,title:t,text:n,code:r,source:`${i}${r}
${a}`}),h=[m(`shape`,`The shape of a plan`,["One statement per line. Lines under `rule` and `dates` belong to it; the indent is for the reader. `#` starts a comment.",'Names can have several words and any script. Put a name in quotes if it contains a word of the language: `"Then and Now"`. Capitals do not matter, spelling does.',`The order of the lines never decides anything. Move them as you like.`],`plan "Maya's two homes"      # optional title

homes Ana, Ben
child Maya born 2019-03-14
from 2027-01-04 until Maya is 18
exchange at 18:00
usually Ana`,``),m(`homes`,`homes, child, from`,[`Two to six homes on one line. Each child gets a line; the birth date is optional, but birthdays and “is 18” need it.`,"`from` and `until` set the period. The plan starts at 00:00 on the first day and stops at 00:00 on the last one, so the last date is not included."],`homes Rosa, Luis, Grandma Jo
child Sofia born 2021-02-11
child Leo born 2023-06-30
from 2027-02-01 until Leo is 18`,``,`exchange at 17:30
usually Rosa
`),m(`exchange`,`exchange, usually`,["`exchange at` is the handover time for every stay that does not give its own. `usually` names the home that applies when no rule does.","Times use the 24 hour clock. `noon` works. “Midnight” is refused because it can mean either end of a day; write `00:00` or `24:00`."],`exchange at 18:00
usually Ana`,`homes Ana, Ben
child Maya born 2019-03-14
from 2027-01-04 until 2030-01-04
`),m(`with`,`rule and with`,["A rule has a name, a `with` line and one line that says when. `with` can name one home, take turns by year, split the stay in half with `then`, or say `the other home`, which means the home that does not have the child at that moment.","Even and odd go by the year of the named day in the `from` line. For “from New Year’s Day - 1 day”, that is the year of New Year’s Day."],`rule Winter break
  with Ana then Ben in even years, Ben then Ana in odd years
  every year from Dec 20 to Jan 3`),m(`weekly`,`every week, every 2 weeks`,["Name the first and the last day. More than one week needs `counting from`, because “every other weekend” does not say which ones.",`“Even weeks” is refused. Years with 53 weeks break the pattern: 2032, 2037, 2043 and 2048 do.`],`rule Weekends
  with Ben
  every 2 weeks from Friday to Monday 08:00
  counting from 2027-01-08`),m(`monthly`,`every month`,["Count by a day of the week: `1st`, `2nd`, `3rd`, `4th`, `5th` or `last`. “First weekend” is refused, since a month can begin on a Saturday."],`rule Weekends
  with Ben
  every month from 1st, 3rd, 5th Friday to Sunday`),m(`yearly`,`every year`,[`Days of the year can be fixed dates, named days, counted weekdays, a weekday before or after another day, or any of these plus or minus days or weeks.`,"A birthday is a named day too: `Maya’s birthday`."],`rule Thanksgiving
  with Ben
  every year from Wednesday before Thanksgiving to Friday after Thanksgiving

rule Spring
  with Ben
  every year from Easter - 1 week to Easter + 1 day

rule Long weekend
  with Ben
  every year from 1st Friday of October 15:00 to 1st Friday of October + 3 days`),m(`lists`,`dates and once`,[`School breaks and moon holidays do not follow a formula you can trust, so list them. The compiler warns when the list ends before the plan does.`,"`once` is for a single stay."],`dates Spring break
  2027-04-05 to 2027-04-11
  2028-04-03 to 2028-04-09
  2029-04-02 to 2029-04-08

rule Spring break
  with Ben
  every Spring break

rule Wedding
  with Ben
  once from 2027-08-13 to 2027-08-15`),m(`rotate`,`rotate`,["Turns in nights, repeated for the whole plan. It starts on the `counting from` date and also runs backwards from it, so there is no hole at the start."],`rule 2-2-3
  rotate Ana 2, Ben 2, Ana 3, Ben 2, Ana 2, Ben 3
  counting from 2027-01-04`,f),m(`narrow`,`season, during, outside, for`,["A `season` returns every year. `during` and `outside` keep a rule inside or outside a season or a list. `for` limits it to some of the children."],`season Summer from Jun 20 to Aug 25

rule Summer weeks
  rotate Ben 14, Ana 14
  counting from 2027-06-20
  during Summer

rule Football
  with Ben
  every week from Tuesday 16:00 to Wednesday 08:00
  outside Summer
  for Maya`),m(`day`,`day`,[`Gives a day of the year a name of your own. It can then be used in any rule.`],`day Grandma’s day is 2nd Sunday of September

rule Grandma’s lunch
  with Ben
  every year from Grandma’s day 11:00 to Grandma’s day 17:00`),m(`beats`,`beats and group`,["When two rules want different homes at the same moment, the plan must say which wins. There is no default. `A beats B beats C` also means A beats C. A circle is an error.","A `group` names several rules so one line can order them all.",`Rules that agree with each other never clash, whatever their order.`],`rule Weekends
  with Ben
  every week from Friday to Sunday

rule Mother's Day
  with Ana
  every year from Mother's Day 09:00 to Mother's Day

rule Easter
  with Ana
  every year from Easter - 2 days to Easter + 1 day

group Holidays is Mother's Day, Easter
Holidays beat Weekends`),m(`expect`,`expect`,[`A promise, checked against every night. A broken one is an error that shows the first place it fails.`,"Other forms: `Ana has at least 40% of nights each year`, `Ana has Christmas Day in even years`, `Maya is with Ben on 2027-08-14`, `handovers between 07:30 and 19:00`, `at most 3 handovers each week`, `children together`."],`rule Alternating weeks
  rotate Ana 7, Ben 7
  counting from 2027-01-04

expect at most 7 nights in a row away from Ana
expect Ben has at least 45% of nights each year`,f),m(`note`,`note`,[`Something written on one day, like on a kitchen calendar. It has no effect on where the child is. It is printed on that day and goes into the calendar file.`],`note 2027-03-04 Dentist at 15:30
note 2027-03-12 Bring the violin`),m(`because`,`because`,[`A reason, kept with the rule and printed in the plain-words version. It also turns the compiler’s warnings about that rule into notes. It never silences an error.`],`rule Night shifts
  with Ben
  every week from Tuesday to Wednesday 06:00
  because Ana works nights on Tuesdays`)],g=`plan        = { line newline } ;
line        = [ statement | clause | entry | order ] [ "#" comment ] ;

statement   = "plan" text
            | "homes" name { ( "," | "and" ) name }
            | "child" name [ "born" date ]
            | "from" date "until" ( date | name "is" number )
            | "exchange" "at" time
            | "usually" home
            | "day" name "is" yearday
            | "season" name "from" yearday [ time ] "to" yearday [ time ]
            | "dates" name                      (* entries follow *)
            | "rule" name                       (* clauses follow *)
            | "group" name "is" rule { ( "," | "and" ) rule }
            | "expect" promise
            | "note" date text ;
order       = rules ( "beats" | "beat" ) rules { ( "beats" | "beat" ) rules } ;
rules       = rule { ( "," | "and" ) rule } ;
entry       = date [ time ] "to" date [ time ] ;

clause      = "with" ( turn [ "," turn ] | "the" "other" "home" )
            | "every" ( weekly | monthly | yearly | list )
            | "once" "from" date [ time ] "to" date [ time ]
            | "rotate" home number { "," home number }
            | "counting" "from" date
            | ( "during" | "outside" ) ( season | list )
            | "for" child { ( "," | "and" ) child }
            | "because" text ;
turn        = home [ "then" home ] [ "in" ( "even" | "odd" ) "years" ] ;
weekly      = ( "week" | "other" "week" | number "weeks" )
              "from" weekday [ time ] "to" weekday [ time ] ;
monthly     = "month" "from" ordinal { "," ordinal } weekday [ time ]
              "to" weekday [ time ] ;
yearly      = "year" "from" yearday [ time ] "to" yearday [ time ] ;

yearday     = base [ ( "+" | "-" ) number ( "days" | "weeks" ) ] ;
base        = month number
            | ordinal weekday "of" month
            | weekday ( "before" | "after" ) yearday
            | name ;                            (* a holiday, a birthday, a "day" *)
promise     = home "has" ( "at least" | "at most" ) number [ "%" ] [ "of" ] "nights each year"
            | home "has" yearday [ time ] ( "every year" | "in" ( "even" | "odd" ) "years" )
            | yearday [ time ] "alternates"
            | child "is with" home "on" date [ time ]
            | "at most" number ( "nights in a row away from" home | "handovers each week" )
            | "handovers between" time "and" time
            | "children together" ;

date        = YYYY-MM-DD ;     time = [ "at" ] ( HH:MM | "noon" ) ;
ordinal     = "1st" | "2nd" | "3rd" | "4th" | "5th" | "last" | "first" | ... ;`,_=[`Every rule becomes a list of stays: a start minute, an end minute and a home. The start minute is included and the end minute is not.`,"At any minute, look at the stays that are running. Drop each one that is beaten by another running rule. If the rest agree, that is the home. If they disagree, it is an error. If nothing is running, it is the `usually` home.","`the other home` is worked out last, from what the plan would say without that rule. It needs exactly two homes.",`A night belongs to the home where the child is at 23:59.`,`Times are wall-clock times. There are no time zones; a stay across a clock change is still “Friday 18:00 to Sunday 18:00”.`],v=`Reference`,y=e=>d(e).replace(/`([^`]+)`/g,`<code>$1</code>`);function b(f,p){let m=[],v=[[`meaning`,`What a plan means`],[`days`,`Named days`],[`grammar`,`Grammar`],[`messages`,`Messages`],[`cli`,`Command line`]];f.innerHTML=`<div class="book"><h1>Reference</h1><nav class="toc" aria-label="Contents">${[...h.map(e=>[e.id,e.title]),...v].map(([e,t])=>`<button data-to="${e}">${d(t)}</button>`).join(``)}</nav><div>
    ${h.map(t=>`<section class="entry" id="r-${t.id}"><h2>${d(t.title)}</h2><div>${t.text.map(e=>`<p>${y(e)}</p>`).join(``)}</div><div class="try" data-m="${t.id}"><pre class="code" tabindex="0" aria-label="Example">${r(t.code,e(t.source).model.homes)}</pre><div class="cloth"></div><a href="#/plan">Try it in the editor</a></div></section>`).join(``)}
    <section class="entry" id="r-meaning"><h2>What a plan means</h2><ol style="grid-column:1/-1;max-width:46rem">${_.map(e=>`<li>${y(e)}</li>`).join(``)}</ol></section>
    <section class="entry" id="r-days"><h2>Named days</h2><p>${Object.keys(l).map(d).join(`, `)}.</p><p>These are never guessed, because they depend on sighting the moon or on a local calendar. List them with <code>dates</code>: ${i.join(`, `)}.</p></section>
    <section class="entry" id="r-grammar"><h2>Grammar</h2><pre class="grammar" tabindex="0" aria-label="Grammar">${d(g)}</pre></section>
    <section class="entry" id="r-messages"><h2>Messages</h2><table class="codes">${Object.entries(t).map(([e,[t,n]])=>`<tr id="r-${e}"><td><code>${e}</code></td><td>${d(t)}</td><td>${d(n)}</td></tr>`).join(``)}</table></section>
    <section class="entry" id="r-cli"><h2>Command line</h2><p>The same compiler runs in a terminal with Node 20 or later and has no dependencies. It exits with 0 when the plan is fine, 1 when it has errors and 2 when the command was wrong.</p><pre class="code try" tabindex="0" aria-label="Commands">node bin/whosenight.js check plan.night
node bin/whosenight.js ask plan.night 2031-12-24
node bin/whosenight.js build plan.night --to ics -o plan.ics
node bin/whosenight.js format plan.night --write
node bin/whosenight.js diff old.night new.night
node bin/whosenight.js repair plan.night
node bin/whosenight.js totals plan.night
node bin/whosenight.js explain N301</pre></section></div></div>`;for(let t of s(`[data-m]`,f)){let n=h.find(e=>e.id===t.dataset.m),r=e(n.source),i=u(a(`.cloth`,t),{labels:!1,years:3,gap:2});i.set(o(r),!1),m.push(i),c(n.source).then(e=>{a(`a`,t).href=`#/plan?z=${e}`})}let b=(e,t)=>{let r=a(`#r-${CSS.escape(e)}`,f);if(r&&(r.scrollIntoView({behavior:n()?`auto`:`smooth`}),t)){let e=a(`h2`,r)??r;e.tabIndex=-1,e.focus({preventScroll:!0})}};for(let e of s(`[data-to]`,f))e.onclick=()=>b(e.dataset.to,!0);p.get(`at`)&&setTimeout(()=>b(p.get(`at`)),60);let x=new IntersectionObserver(e=>{for(let t of e)if(t.isIntersecting)for(let e of s(`[data-to]`,f))t.target.id===`r-${e.dataset.to}`?e.setAttribute(`aria-current`,`true`):e.removeAttribute(`aria-current`)},{rootMargin:`-10% 0px -80% 0px`});return s(`.entry`,f).forEach(e=>x.observe(e)),()=>{x.disconnect(),m.forEach(e=>e.stop())}}export{b as render,v as title};