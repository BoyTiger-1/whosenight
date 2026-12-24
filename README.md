# Whosenight

Every night, one home. Whosenight is a small language for shared custody schedules. You write who has the child and when. The compiler goes through every minute until they are grown and tells you where two rules disagree, or where no rule applies.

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

It gives the first date, says how often it happens and offers the lines that would settle it.

![The home page. 77 yellow marks are days with two homes, and one line settles them.](docs/home-1440.png)

## Try it

The command line needs Node 20 or newer and nothing else.

```
node bin/whosenight.js check examples/start-here.night     # broken on purpose
node bin/whosenight.js repair examples/start-here.night    # finds the missing line
node bin/whosenight.js ask examples/rivera.night 2031-12-24
node bin/whosenight.js build examples/rivera.night --to ics -o maya.ics
```

The playground:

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
text -> tokens -> tree -> names -> stays -> timeline -> checks -> ics, csv, json, js, words
```

| File | Job |
| --- | --- |
| `src/parser.js` | Lexer and hand-written parser. One line, one statement, so one bad line costs one error. |
| `src/resolve.js` | Turns names into references and orders `beats` into a graph. A circle is an error. |
| `src/semantics.js` | Expands rules into stays, sweeps them into a timeline. `stateAt` answers one moment on its own, without the timeline. |
| `src/check.js` | The domain checks and their fixes. |
| `src/emit.js` | Calendar, spreadsheet, JSON, plain words, and a JavaScript module with no imports. |
| `src/tools.js` | Comparing two plans, and the repair search. |
| `src/calendar.js` | Dates without the `Date` object, and holidays including Easter, Passover and Hanukkah. |

The compiler is about 1,250 lines with no dependencies. The browser and the terminal run the same files.

The JavaScript back end does one real transformation. Once a plan has no errors, the partial order made by `beats` can be flattened into a single list, and the first rule that applies wins. Rules that can never win are dropped.

## The playground

An editor with live messages and fixes, a picture with one thread per night for the whole childhood, ten lessons that check your answer, a page that writes a first plan from a few questions, a comparison of two versions, and a study of real court forms. Plans stay in your browser. A shared link holds the whole plan in the part after `#`, which browsers do not send to the server.

## How it was tested

- 78 unit tests, including every example in the reference and every lesson answer.
- A fuzzer writes random plans and compares three answers for the same moments: the timeline, the separate point query and the generated JavaScript. The JavaScript joins in only when the plan has no errors, a little over half the time. The last three runs (seeds 41 to 43) covered 34,910 plans and 8.6 million moments with no difference. The same number of deliberately damaged texts never crashed it.
- Hebrew holidays were compared with the calendar in ICU for 1950 to 2149, with no mismatch.
- 24 browser tests on the built site: main flows, damaged links, downloads, five screen sizes, contrast, and a check that nothing is requested from another site.

They ran in Chromium only.

## What real forms leave open

We wrote three published schedules in the language (`study/court-forms.js` repeats the counts):

- A [Nebraska district form](https://nebraskajudicial.gov/sites/default/files/rules/trial-courts/d3/d3-appendix-form3.pdf) ranks holidays above weekends but not against each other. With our example weekends and school dates, 77 of 365 possible birthdays for the mother put the child in two homes in some year.
- [Mississippi's suggested guidelines](https://www.mdhs.ms.gov/wp-content/uploads/2022/06/3-Suggested-Guidelines-for-SOV-6-1-22-with-Holidays-for-Clients.pdf) define the first weekend as "the 1st Fri, Sat & Sun". In 34 of the 120 months from 2027 to 2036 those three days are not next to each other.
- The Texas standard order says what replaces what, and compiles with no error or warning.

## Limits

- It is not legal advice, and a court order always comes first. It is not made for families where contact is unsafe.
- No parents, mediators or lawyers have tested it yet.
- Times are wall-clock times. There are no time zones, so it does not suit homes in different zones.
- "Night" means where the child is at 23:59.
- It cannot express rules that depend on events, such as make-up weekends or "if a parent travels".
- School dates in the examples are made up. The Texas text comes from a county copy with changes through 2009 and may be out of date.
- Messages and keywords are in English.

## Licence

MIT, see [LICENSE](LICENSE). The fonts are Gabarito, Onest and Commit Mono (SIL Open Font License); the editor is CodeMirror 6 (MIT). Their licences are in `app/public/licenses.txt`.
