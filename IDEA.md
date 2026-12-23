# Choosing the language

The brief asks for a language or DSL that solves a real problem. We looked for a job where ordinary people already write rules in plain sentences, where those rules contradict each other without anybody noticing, and where the mistake shows up years later.

## Ideas compared

| Idea | What a checker could prove | Why it was or was not picked |
| --- | --- | --- |
| Shared custody schedules | Every night until the child is grown has exactly one home | Picked. Long time span, many overlapping rules, and the errors cannot be seen by reading. |
| Medication schedules | Following the text exactly cannot exceed a daily limit | Strong check, but a wrong answer can hurt someone and we cannot validate it clinically. |
| Knitting patterns | Stitch counts match from row to row | KnitML and Knitout exist. |
| Recipes | Every ingredient is used, times add up | Cooklang exists, and a wrong recipe costs little. |
| Leases and benefit rules | Which clause applies | Catala and L4 cover this well, for trained users. |
| Club bylaws and votes | Quorum can always be reached | Useful, but the rules are few and people can check them by hand. |
| Shift rotas | Everybody gets their rest | Many scheduling products, and mostly an optimiser, not a language. |
| Asthma or seizure action plans | Every state has one instruction | Same clinical problem as medication. |
| Board game rules | No dead ends | Fun, low impact. |

## Why a language helps here

A parenting plan is already a program. It has a default, repeating rules, exceptions and exceptions to exceptions. It runs for ten years or more. It is written in prose, and prose has no way to say "these two paragraphs disagree on 8 May 2033".

A calendar app does not fix it. A calendar shows what somebody typed in, or picks a winner without saying so. A language can refuse. It can say which two sentences disagree, on which date, and which line would settle it.

## Prior art

We looked before building and this is what we found:

- family-schedulekit (PyPI) is a YAML and JSON schedule schema with a resolver, for custody. Its licence is PolyForm Noncommercial.
- custody-schedule-spec by parallelparent (MIT, November 2026) is a JSON format with a Python checker. In the version we read, it checks one-time overrides against each other for overlap. We did not find a check of recurring rules against each other.
- Custody X Change, OurFamilyWizard, 2houses, KidCal and Kustody Calendar are commercial calendar products. We found no mention of holiday against holiday warnings in their public pages, but we did not buy and test them.
- Catala and L4 are languages for law. Vestlang is one for share vesting. Yarunoka is a JSON schedule language.

So a machine-readable custody schedule is not new. What we did not find anywhere is a language for parents to write in, with recurring rules checked against each other over the whole childhood, explicit priority with no hidden default, checked promises and automatic repair.

The name was searched on npm and GitHub in December 2026 with no result. That is not a trademark search.

## Design decisions

1. There is no silent winner. File order means nothing. Two rules that disagree are an error until somebody writes `beats`.
2. Phrases that people read in two ways are refused, with an explanation: "first weekend", "even weeks", "midnight", 04/05/2027.
3. Even and odd years go by the named day. New Year's Eve 2028 belongs to New Year's Day 2029.
4. No guessed religious dates where the date depends on sighting the moon. Those are lists.
5. One statement per line, so one bad line gives one error.
6. Small on purpose: no variables, no conditions, no loops. Everything is a rule about dates, and the whole period can be checked by walking through it.
