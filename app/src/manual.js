// The language reference as data. The Reference page and docs/LANGUAGE.md are
// both made from it, and tests/manual.test.js compiles every example.
const TOP = 'homes Ana, Ben\nchild Maya born 2019-03-14\nfrom 2027-01-04 until 2030-01-04\nexchange at 18:00\n', BASE = `${TOP}usually Ana\n\n`;
const e = (id, title, text, code, before = BASE, after = '') => ({ id, title, text, code, source: `${before}${code}\n${after}` });
export const MANUAL = [
  e('shape', 'The shape of a plan', ['One statement per line. Lines under `rule` and `dates` belong to it; the indent is for the reader. `#` starts a comment.', 'Names can have several words and any script. Put a name in quotes if it contains a word of the language: `"Then and Now"`. Capitals do not matter, spelling does.', 'The order of the lines never decides anything. Move them as you like.'], 'plan "Maya\'s two homes"      # optional title\n\nhomes Ana, Ben\nchild Maya born 2019-03-14\nfrom 2027-01-04 until Maya is 18\nexchange at 18:00\nusually Ana', ''),
  e('homes', 'homes, child, from', ['Two to six homes on one line. Each child gets a line; the birth date is optional, but birthdays and “is 18” need it.', '`from` and `until` set the period. The plan starts at 00:00 on the first day and stops at 00:00 on the last one, so the last date is not included.'], 'homes Rosa, Luis, Grandma Jo\nchild Sofia born 2021-02-11\nchild Leo born 2023-06-30\nfrom 2027-02-01 until Leo is 18', '', 'exchange at 17:30\nusually Rosa\n'),
  e('exchange', 'exchange, usually', ['`exchange at` is the handover time for every stay that does not give its own. `usually` names the home that applies when no rule does.', 'Times use the 24 hour clock. `noon` works. “Midnight” is refused because it can mean either end of a day; write `00:00` or `24:00`.'], 'exchange at 18:00\nusually Ana', 'homes Ana, Ben\nchild Maya born 2019-03-14\nfrom 2027-01-04 until 2030-01-04\n'),
  e('with', 'rule and with', ['A rule has a name, a `with` line and one line that says when. `with` can name one home, take turns by year, split the stay in half with `then`, or say `the other home`, which means the home that does not have the child at that moment.', 'Even and odd go by the year of the named day in the `from` line. For “from New Year’s Day - 1 day”, that is the year of New Year’s Day.'], 'rule Winter break\n  with Ana then Ben in even years, Ben then Ana in odd years\n  every year from Dec 20 to Jan 3'),
  e('weekly', 'every week, every 2 weeks', ['Name the first and the last day. More than one week needs `counting from`, because “every other weekend” does not say which ones.', '“Even weeks” is refused. Years with 53 weeks break the pattern: 2032, 2037, 2043 and 2048 do.'], 'rule Weekends\n  with Ben\n  every 2 weeks from Friday to Monday 08:00\n  counting from 2027-01-08'),
  e('monthly', 'every month', ['Count by a day of the week: `1st`, `2nd`, `3rd`, `4th`, `5th` or `last`. “First weekend” is refused, since a month can begin on a Saturday.'], 'rule Weekends\n  with Ben\n  every month from 1st, 3rd, 5th Friday to Sunday'),
  e('yearly', 'every year', ['Days of the year can be fixed dates, named days, counted weekdays, a weekday before or after another day, or any of these plus or minus days or weeks.', 'A birthday is a named day too: `Maya’s birthday`.'], "rule Thanksgiving\n  with Ben\n  every year from Wednesday before Thanksgiving to Friday after Thanksgiving\n\nrule Spring\n  with Ben\n  every year from Easter - 1 week to Easter + 1 day\n\nrule Long weekend\n  with Ben\n  every year from 1st Friday of October 15:00 to 1st Friday of October + 3 days"),
  e('lists', 'dates and once', ['School breaks and moon holidays do not follow a formula you can trust, so list them. The compiler warns when the list ends before the plan does.', '`once` is for a single stay.'], 'dates Spring break\n  2027-04-05 to 2027-04-11\n  2028-04-03 to 2028-04-09\n  2029-04-02 to 2029-04-08\n\nrule Spring break\n  with Ben\n  every Spring break\n\nrule Wedding\n  with Ben\n  once from 2027-08-13 to 2027-08-15'),
  e('rotate', 'rotate', ['Turns in nights, repeated for the whole plan. It starts on the `counting from` date and also runs backwards from it, so there is no hole at the start.'], 'rule 2-2-3\n  rotate Ana 2, Ben 2, Ana 3, Ben 2, Ana 2, Ben 3\n  counting from 2027-01-04', TOP),
  e('narrow', 'season, during, outside, for', ['A `season` returns every year. `during` and `outside` keep a rule inside or outside a season or a list. `for` limits it to some of the children.'], 'season Summer from Jun 20 to Aug 25\n\nrule Summer weeks\n  rotate Ben 14, Ana 14\n  counting from 2027-06-20\n  during Summer\n\nrule Football\n  with Ben\n  every week from Tuesday 16:00 to Wednesday 08:00\n  outside Summer\n  for Maya'),
  e('day', 'day', ['Gives a day of the year a name of your own. It can then be used in any rule.'], 'day Grandma’s day is 2nd Sunday of September\n\nrule Grandma’s lunch\n  with Ben\n  every year from Grandma’s day 11:00 to Grandma’s day 17:00'),
  e('beats', 'beats and group', ['When two rules want different homes at the same moment, the plan must say which wins. There is no default. `A beats B beats C` also means A beats C. A circle is an error.', 'A `group` names several rules so one line can order them all.', 'Rules that agree with each other never clash, whatever their order.'], "rule Weekends\n  with Ben\n  every week from Friday to Sunday\n\nrule Mother's Day\n  with Ana\n  every year from Mother's Day 09:00 to Mother's Day\n\nrule Easter\n  with Ana\n  every year from Easter - 2 days to Easter + 1 day\n\ngroup Holidays is Mother's Day, Easter\nHolidays beat Weekends"),
  e('expect', 'expect', ['A promise, checked against every night. A broken one is an error that shows the first place it fails.', 'Other forms: `Ana has at least 40% of nights each year`, `Ana has Christmas Day in even years`, `Maya is with Ben on 2027-08-14`, `handovers between 07:30 and 19:00`, `at most 3 handovers each week`, `children together`.'], 'rule Alternating weeks\n  rotate Ana 7, Ben 7\n  counting from 2027-01-04\n\nexpect at most 7 nights in a row away from Ana\nexpect Ben has at least 45% of nights each year', TOP),
  e('note', 'note', ['Something written on one day, like on a kitchen calendar. It has no effect on where the child is. It is printed on that day and goes into the calendar file.'], 'note 2027-03-04 Dentist at 15:30\nnote 2027-03-12 Bring the violin'),
  e('because', 'because', ['A reason, kept with the rule and printed in the plain-words version. It also turns the compiler’s warnings about that rule into notes. It never silences an error.'], 'rule Night shifts\n  with Ben\n  every week from Tuesday to Wednesday 06:00\n  because Ana works nights on Tuesdays'),
];
export const GRAMMAR = `plan        = { line newline } ;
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
ordinal     = "1st" | "2nd" | "3rd" | "4th" | "5th" | "last" | "first" | ... ;`;
export const MEANING = [
  'Every rule becomes a list of stays: a start minute, an end minute and a home. The start minute is included and the end minute is not.',
  'At any minute, look at the stays that are running. Drop each one that is beaten by another running rule. If the rest agree, that is the home. If they disagree, it is an error. If nothing is running, it is the `usually` home.',
  '`the other home` is worked out last, from what the plan would say without that rule. It needs exactly two homes.',
  'A night belongs to the home where the child is at 23:59.',
  'Times are wall-clock times. There are no time zones; a stay across a clock change is still “Friday 18:00 to Sunday 18:00”.',
];
