# Whosenight

Tagline: A wall calendar for a child with two homes. The small language behind it finds every night the plan gets wrong, before anyone signs.

## Inspiration

"Christmas with Mom in even years, New Year with Mom in odd years." It sounds like sharing. It isn't: the New Year after Christmas 2028 falls in 2029, so Mom gets both, and the next winter she gets neither.

Nobody spots that by reading. Parenting plans are full of sentences like it, and they run for ten years or more. They have a default, repeating rules, and exceptions to the exceptions. That is a program, written in prose, with nobody to compile it. The bug turns up on a doorstep, with a child standing there.

In April 2018, 21.9 million children in the United States had a parent living somewhere else, according to the Census Bureau. That's more than one child in four.

## What it does

It opens as a calendar on a wall. December 2028, two houses in the snow, and both have their lights on. The plan promised Saturday 23 to both of them.

You make your own by answering four questions, and the month fills in while you do. Then you put stickers on the big days and say who has each one. Whosenight goes through every minute until your child is grown and brings you the nights that don't work, one at a time: "Both homes, from 6 pm. Which one counts?" In our sample plan one answer settles all 77 of them, and the sun comes up over a calendar where every night has one home.

After that it's a calendar you live with. Write on a day. Look up Christmas 2031. Turn a hand around a tree trunk, one ring for each year of the childhood, and see who has any day in every year. Ask for a swap with a card you send as a link, offer some nights back, and get the answer as a link too. Print twelve pictures for the wall, four weeks for the fridge, or every handover in a year with the time, the direction and the rule that causes it. The agreement has room to sign and ends with a table of nights in each home for every year. Or put it on your phone with a reminder before each handover.

Turn the calendar over and there's the language that makes it work:

```
rule Weekends
  with Ben
  every 2 weeks from Friday to Sunday
  counting from 2027-01-08

Holidays beat Weekends
```

If two rules disagree, the compiler names both, gives the first date and offers the line that would settle it. It never picks a winner for you. It refuses phrases that people read in two ways, like "first weekend", "even weeks" or "midnight". You can write promises, such as `expect at most 7 nights in a row away from Ana`, and it checks them against every night. The back has an editor, ten lessons with checked answers, a reference and a comparison of two versions.

## How we built it

The compiler is about 1,370 lines of JavaScript with no dependencies. The terminal and the browser run the same files.

Nothing on the calendar has its own idea of the schedule. A sticker, a swap or a note is an edit to the text of the plan, which is then compiled again. So the wall, the phone file, the agreement and the card can't drift apart, and undo is just the text from before.

The parser is written by hand and works line by line, so one bad line gives one error and the rest still gets checked. Each rule becomes a list of stays with a start minute and an end minute. A sweep over all of them finds the stretches where the strongest rules want different homes. `beats` makes a graph, and a circle in it is an error.

There are five outputs. The JavaScript one is the most fun: once a plan has no errors, the "who beats whom" graph can be flattened into one list where the first rule that applies wins, and rules that can never win are thrown out.

The pictures are drawn in code on a canvas: one valley, cut like a lino print and inked again for each month, with light in the windows of the home the child is in. The editor is CodeMirror 6, and Vite does the build. No server. A shared link carries the plan after the `#`, which browsers don't send to the site.

## Challenges we ran into

The first version put the code in front. We think most parents would have closed the tab. Turning it round took a second kind of tool: functions that change a plan the way a careful person would, add a rule in the right place, keep the comments, choose a name that isn't taken, and say which rule wins.

"Even years" was the hard one. Whose year is a stay that starts on December 31? We decided it goes by the day named in the rule, so New Year's Eve 2028 counts as 2029 if you wrote "New Year's Day - 1 day". The winter check depends on that.

We needed a way to know the compiler was right, so there is a second one. A separate function answers a single moment without the timeline, and for plans without errors the generated JavaScript is a third answer. A fuzzer writes random plans and compares them. It found bugs we would not have thought of, like a yearly stay so long that it runs into itself the next year.

Leaving things out was hard too. There are no variables and no conditions. That means a make-up weekend rule, which one court form has, can't be written. In exchange, the whole plan can be checked by walking through it.

## Accomplishments that we're proud of

We wrote three published schedules in Whosenight. A Nebraska district form puts holidays above weekends but never ranks holidays against each other. With our example weekends and school dates filled in, 77 of the 365 possible birthdays for the mother put the child in two homes at once in some year. Mississippi's guidelines call the first weekend "the 1st Fri, Sat & Sun in the month", and in 34 of the 120 months from 2027 to 2036 those days aren't next to each other. Texas spells out what replaces what, and its order compiles clean.

The last three fuzz runs checked 28,552 random plans at 7.1 million moments and the answers always agreed. There are 90 unit tests and 36 browser tests as well. One of them sends a swap from one browser to another and checks that both homes end up with the same calendar.

It also caught us. Several of our own example plans had a missing order or a broken promise the first time we compiled them.

## What we learned

An error message is most of the language. "Conflict" helps nobody. "Weekends says Ben, Mother's Day says Ana, first on 9 May 2027" is something two people can sit down and settle. On the calendar it became two houses with their lights on, and the sentence hardly needed to be read.

Refusing to guess turned out to be the most useful feature. A default winner would have been easy, and it would have hidden the very thing people need to talk about.

## What's next

Show it to family mediators and parents and watch where they get stuck. Nobody outside the project has used it yet, so that comes before any new feature. Then Spanish keywords and messages, a way to write make-up time, and time zones for homes that are far apart.

## Built with

javascript, node.js, codemirror, vite, web-workers, canvas, html5, css3, playwright

## Impact and feasibility

The people who write these plans are often doing it alone, with a template and a calendar. Whosenight is free, needs no account and keeps the plan on the user's device. It is a static site, so it costs nothing much to host.

It is a drafting tool and does not give legal advice. A court order always comes first, and it isn't made for families where contact is unsafe. Checked schedules already exist as data formats for programmers (see References). We didn't find one that parents can write themselves, or one that checks repeating rules against each other for the whole childhood.

## References

- US Census Bureau, Custodial Mothers and Fathers and Their Child Support: 2017, P60-269, May 2020
- Nebraska District 3, Appendix Form 3, https://nebraskajudicial.gov/sites/default/files/rules/trial-courts/d3/d3-appendix-form3.pdf
- Mississippi Department of Human Services, suggested visitation guidelines, https://www.mdhs.ms.gov/wp-content/uploads/2022/06/3-Suggested-Guidelines-for-SOV-6-1-22-with-Holidays-for-Clients.pdf
- Texas Family Code 153.312 and 153.314, county copy with changes through 2009, https://www.tomgreencountytx.gov/upload/page/0086/docs/StandardPossessionOrder.pdf
- Earlier work: family-schedulekit (YAML and JSON), custody-schedule-spec by parallelparent (JSON), and the law languages Catala and L4
