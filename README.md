# Whosenight

A wall calendar for a child with two homes. You say how the weeks and the big days go. Whosenight checks every night until your child is grown, and shows you the ones where the plan puts them in two homes or in none, before anyone signs it.

![December 2028 on the calendar. Both houses are lit because the plan promises Saturday 23 to both homes.](docs/01-month.png)

Behind the calendar is a small language made for these plans. Every page writes into it, and a compiler checks it. Turn the calendar over to read it. A parent never has to.

```
homes Ana, Ben
child Maya born 2019-03-14
from 2027-01-04 until Maya is 18
exchange at 18:00
usually Ana

rule Weekends
  with Ben
  every 2 weeks from Friday to Sunday
  counting from 2027-01-08

rule Mother's Day
  with Ana
  every year from Mother's Day 09:00 to Mother's Day

Mother's Day beats Weekends
```

Take out the last line and the compiler will not guess:

```
error N301: Two homes at once: Weekends says Ben, Mother's Day says Ana
```

It gives the first date, says how often it happens and offers the lines that would settle it. On the calendar the same message is a night with both houses lit and a button for each answer.

## What you can do with it

- **Make our calendar.** Four questions. The month fills in while you answer.
- **Sort out.** The nights that do not work, one at a time, with the two rules by name. Where one answer settles many days, it says how many.
- **Big days.** A sheet of stickers. Pick one, say who has it, change it or peel it off.
- **Years.** The whole childhood as the rings of a tree. Turn the hand to a day and see who has it every year. Nights, handovers and the longest time apart are below.
- **Swap.** Ask for nights with a card you send as a link, and offer some back. The other home answers with a link, and both end up with the same calendar.
- **Print.** A picture calendar for the wall, four weeks for the fridge, a list of every handover in a year with the rule behind each one (also as a spreadsheet), a phone file with handover reminders, and an agreement with room to sign. The agreement ends with a table of nights in each home, year by year.
- **Find a night.** "Christmas 2031", "24 Dec 2031" or "Easter 2029".

Everything saves as you go, and Undo takes back any change. Who it is for and why: [docs/PRODUCT.md](docs/PRODUCT.md).

## Try it

The command line needs Node 20 or newer and nothing else.

```
node bin/whosenight.js check examples/start-here.night     # broken on purpose
node bin/whosenight.js repair examples/start-here.night    # finds the missing line
node bin/whosenight.js ask examples/rivera.night 2031-12-24
node bin/whosenight.js build examples/rivera.night --to ics -o maya.ics
node bin/whosenight.js build examples/rivera.night --to handovers -o handovers.csv
```

The calendar:

```
cd app
npm install
npm run build
npm run preview        # http://localhost:5136
```

More commands and the tests are in [RUN.md](RUN.md). The full language is in [docs/LANGUAGE.md](docs/LANGUAGE.md).

## What the compiler catches

- Two homes at once, or none, down to the minute.
- The winter trap. "Christmas in even years, New Year in odd years" sounds fair and gives one home both, because the New Year after Christmas 2028 is in 2029.
- Phrases with two readings: "first weekend", "even weeks", "midnight", 04/05/2027.
- Every second week with no first date.
- Lists of school breaks that end years before the plan does.
- Rules that never take effect, and holidays that cannot be halved evenly.
- Broken promises. `expect at most 7 nights in a row away from Ana` is checked against every night.

Where a one-line repair exists, the message offers it. `repair` also tries combinations of up to three changes and lists the shortest ones that work.

## How it works

```
text -> tokens -> tree -> names -> stays -> timeline -> checks -> ics, csv, handovers, json, js, words
```

| File | Job |
| --- | --- |
| `src/parser.js` | Lexer and hand-written parser. One line, one statement, so one bad line costs one error. |
| `src/resolve.js` | Turns names into references and orders `beats` into a graph. A circle is an error. |
| `src/semantics.js` | Expands rules into stays, sweeps them into a timeline. `stateAt` answers one moment on its own, without the timeline. |
| `src/check.js` | The domain checks and their fixes. |
| `src/emit.js` | Calendar, spreadsheets of nights and of handovers, JSON, plain words, and a JavaScript module with no imports. |
| `src/tools.js` | Comparing two plans, and the repair search. |
| `src/calendar.js` | Dates without the `Date` object, and holidays including Easter, Passover and Hanukkah. |
| `src/edit.js` | Changes a plan by editing its text: add, change or remove a rule, set an order, write a note, agree a swap. |

The compiler is about 1,390 lines with no dependencies. The browser and the terminal run the same files.

The JavaScript back end does one real transformation. Once a plan has no errors, the partial order made by `beats` can be flattened into a single list, and the first rule that applies wins. Rules that can never win are dropped.

## The calendar

Vanilla JavaScript and Vite. The pictures are drawn in code: one valley, cut like a lino print, inked again for each month. The window that is lit is the home your child is in that night. The moon shows roughly the right phase.

Every button edits the text of the plan and compiles it again, so the month, the phone file, the agreement and the swap card cannot disagree. The back of the calendar has the text with live messages and fixes, ten lessons that check your answer, the language reference, a comparison of two versions and a study of real court forms.

Plans stay in your browser. A shared link holds the whole plan, names and birth dates too, in the part after `#`, which browsers do not send to the server.

## How it was tested

- 91 unit tests, including every example in the reference and every lesson answer.
- A fuzzer writes random plans and compares three answers for the same moments: the timeline, the separate point query and the generated JavaScript. The JavaScript joins in only when the plan has no errors, a little over half the time. The last three runs (seeds 61 to 63) covered 28,552 plans and 7.1 million moments with no difference. The same number of deliberately damaged texts never crashed it.
- Hebrew holidays were compared with the calendar in ICU for 1950 to 2149, with no mismatch.
- 36 browser tests on the built site: the first visit, sorting out, a swap between two browsers, printing to PDF, the back pages, damaged links, six screen sizes with a check that no control covers another, contrast, keyboard, and a check that nothing is requested from another site.
- The makers' own first-minute walk is in [docs/FIRST_RUN.md](docs/FIRST_RUN.md). It is not a test with real parents.

They ran in Chromium only.

## What real forms leave open

We wrote three published schedules in the language (`study/court-forms.js` repeats the counts):

- A [Nebraska district form](https://nebraskajudicial.gov/sites/default/files/rules/trial-courts/d3/d3-appendix-form3.pdf) ranks holidays above weekends but not against each other. With our example weekends and school dates, 77 of 365 possible birthdays for the mother put the child in two homes in some year.
- [Mississippi's suggested guidelines](https://www.mdhs.ms.gov/wp-content/uploads/2022/06/3-Suggested-Guidelines-for-SOV-6-1-22-with-Holidays-for-Clients.pdf) define the first weekend as "the 1st Fri, Sat & Sun". In 34 of the 120 months from 2027 to 2036 those three days are not next to each other.
- The Texas standard order says what replaces what, and compiles with no error or warning.

## Limits

- It is not legal advice, and a court order always comes first. It is not made for families where contact is unsafe.
- No parents, mediators or lawyers have tested it yet.
- A swap travels as a link you send yourself. Nothing tells you when the other home has opened it, and two people who edit at the same time have to agree which version to keep.
- Clearing the browser's storage clears the calendar. Copy a link or print it.
- Times are wall-clock times. There are no time zones, so it does not suit homes in different zones.
- "Night" means where the child is at 23:59.
- It cannot express rules that depend on events, such as make-up weekends or "if a parent travels".
- School dates in the examples are made up. The Texas text comes from a county copy with changes through 2009 and may be out of date.
- Messages and keywords are in English.

## Licence

MIT, see [LICENSE](LICENSE). The fonts are Grenze, Grenze Gotisch, Gochi Hand, Caveat Brush and Commit Mono (SIL Open Font License); the editor is CodeMirror 6 (MIT). Their licences are in `app/public/licenses.txt`.
