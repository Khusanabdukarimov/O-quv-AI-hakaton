# MAP card — appa: Appendix A, The meta-analyses by topic
Source: Visible Learning (John Hattie, 2009), PDF pp.274–307. File: 1-raw/file-appa.txt
Compact card: this appendix is a pure reference table — **no prose, no commentary, not one sentence of Hattie's own voice** in 34 pages. Every figure below was produced by parsing the file with a script (815 rows), not read off by eye, and each quoted row was re-checked against its raw line. Numbers are written exactly as printed (incl. `1.101`, `0.159`); the PDF minus sign '–' is written as '-'. OCR spacing artifacts in the source are kept as printed ("T ypes of schools", "Y oshida", "T utorial training").

## 1. Situation — what it is and how to read it
The complete evidence base under the book: every individual meta-analysis Hattie collected, listed in the book's own topic order (domain → topic group → influence), each with its own effect size. Appendix B ranks the 138 **influences**; Appendix A shows the 815 **meta-analyses those influences are averaged from**. Heading: "Appendix A / The meta-analyses by topic" (Visible Learning, PDF p.274)

The 11-column header, repeated verbatim at the top of all 34 pages:
> "No. Domain Author Year No. studies Total no. No. effects Mean se CLE Variable" (Visible Learning, PDF p.274)

How to read a row — using row 1 as printed, "1 Student Boulanger 1981 34 — 62 1.09 0.039 77% Ability related to science learning" (Visible Learning, PDF p.274):
- **No.** = the running number of the meta-analysis, 1–815, continuous, no gaps and no duplicates (verified by parse).
- **Domain** = one of the six book domains: Student, Home, School, Teacher, Curricula, Teaching.
- **Author / Year** = the meta-analyst, *not* Hattie. These are other people's syntheses that he re-analysed.
- **No. studies** = studies inside that meta-analysis; **Total no.** = total people (often "—"); **No. effects** = effect sizes inside it.
- **Mean** = the meta-analysis's mean effect size d — this is the number that matters.
- **se** = standard error, printed for only 294 of 815 rows (36%); "—" everywhere else.
- **CLE** = Common Language Effect, the probability statement matching d (e.g. d=1.09 → 77%); negative d gives a negative CLE.
- **Variable** = what was actually compared/measured — read it before trusting the d, because the row's d belongs to that comparison, not to the topic heading above it.
- Topic/group headings sit on their own lines between rows (162 such lines: 20 group headings + 142 influence sub-headings). Column-value quirks as printed: "na" or "—" instead of a study count (5 rows, e.g. #306 Fendick 1990, #548 Lee & Genovese 1988), missing se (most rows), missing CLE (5 rows: #429, #459, #548, #549, #762), and two rows with no Variable text at all (#588 Whitener 1989 p.298, #778 Clark & Angert 1980 p.306).

## 2. Diagnosis sequence
none (reference table)

## 3. First reaction
none (reference table)

## 4. Verdicts
none (reference table)

## 5. Priorities
none (reference table)

## 6. Numbers

### 6a. Coverage (computed by parsing; not printed in the book)
- **815 meta-analyses listed**, numbered 1–815, spanning PDF pp.274–307 (34 pages).
- Six domains, in this order and page range:

| Domain | Rows | No. range | Pages |
|---|---|---|---|
| Student | 139 | 1–139 | pp.274–279 |
| Home | 35 | 140–174 | pp.279–281 |
| School | 101 | 175–275 | pp.281–285 |
| Teacher | 31 | 276–306 | pp.285–287 |
| Curricula | 144 | 307–450 | pp.287–293 |
| Teaching | 365 | 451–815 | pp.293–307 |

- Distribution of the 815 means: min -0.69, max 3.10, median 0.37, unweighted mean 0.400; 373 rows (46%) at d ≥ 0.40; 47 rows (6%) negative.
- Hattie's own research appears as source material, not commentary: e.g. Hattie & Hansford 1983 (#2, #26), Hansford & Hattie 1982 (#30), Purdie, Hattie & Carroll 2002 (#69).

### 6b. The 24 topic blocks, with the strongest and weakest single meta-analysis inside each
(Block = a top-level topic group; strongest/weakest = highest/lowest **Mean** column inside the block.)

| # | Topic block (domain) | Nos | n | Pages | Strongest inside | d | Weakest inside | d |
|---|---|---|---|---|---|---|---|---|
| 1 | Prior achievement / Piagetian / Self-reported grades / Creativity (Student) | 1–25 | 25 | 274–275 | Kuncel, Crede, & Thomas 2005, "Self-assessment of college GPA" (p.275) | 3.10 | Samson, Graue, Weinstein, & Walberg 1984 (p.274) | 0.31 |
| 2 | Attitudes and dispositions (Student) | 26–53 | 28 | 275–276 | Kumar 1991, "Engagement in science" (p.275) | 1.09 | Mikolashek 2004, "Resilience for at risk students" (p.275) | 0.03 |
| 3 | Physical influences (Student) | 54–112 | 59 | 276–278 | Bhutta, Cleves, Casey, Cradock, & Anand 2002, "Full vs. pre-term birth weight" (p.276) | 0.73 | Cohn 1991, "Gender on ego enhancement" (p.277) | -0.61 |
| 4 | Pre-school interventions (Student) | 113–139 | 27 | 278–279 | Fusaro 1997, "Full vs. half day kindergarten" (p.279) | 1.43 | Timmerman 2006, "Family vs. day care" (p.279) | 0.10 |
| 5 | Socioeconomic status … Home visiting (Home) | 140–174 | 35 | 279–281 | Iverson & Walberg 1982, "Home environment and school learning" (p.280) | 0.80 | Razel 2001, "TV on achievement" (p.280) | -0.26 |
| 6 | School effects / Finances (School) | 175–179 | 5 | 281 | Hedges, Laine, & Greenwald 1994, "Effect of $500 per student" (p.281) | 0.70 | Childs & Shakeshaft 1986, "Educational expenditure" (p.281) | 0.00 |
| 7 | T ypes of schools (School) | 180–196 | 17 | 281–282 | Walberg 1982, "Desegregated vs. segregated classes in US" (p.281) | 0.88 | Armor 1983, same variable (p.281) | 0.05 |
| 8 | School compositional effects (School) | 197–214 | 18 | 282–283 | Chin 2007, "Transformational leadership" (p.283) | 1.12 | Jones 1989, "Mobility and achievement" (p.282) | -0.50 |
| 9 | Classroom compositional effects (School) | 215–254 | 40 | 283–284 | Draney & Wilson 1992, "Retained vs. non retained within same year" (p.284) | 0.66 | Holmes 1983, "Retained vs. non-retained" (p.284) | -0.42 |
| 10 | School curricula for gifted students (School) | 255–264 | 10 | 284–285 | Kulik & Kulik 1984, "On achievement outcomes on gifted" (p.284) | 0.88 | Kulik & Kulik 1992, "Classroom organization on gifted" (p.284) | 0.02 |
| 11 | Classroom influences (School) | 265–275 | 11 | 285 | Bender & Smith 1990, "Classroom behavior of disabled and learning disabilities" (p.285) | 1.101 | Reid, Gonzalez, Nordness, Trout, & Epstein 2004, "Emotional/behavioral disturbance" (p.285) | -0.69 |
| 12 | Teacher effects … Teacher clarity (Teacher) | 276–306 | 31 | 285–287 | Yeany & Padilla 1986, "Teacher training on teacher skills in science" (p.286) | 1.18 | Druva & Anderson 1983, "Teacher background in science" (p.286) | 0.06 |
| 13 | Reading, writing, and the arts (Curricula) | 307–373 | 67 | 287–289 | Miller 1999, "Phonemic awareness programs" (p.287) | 1.53 | Jeynes & Littell 2000, "Effects of whole language instruction" (p.289) | -0.65 |
| 14 | Math and sciences (Curricula) | 374–404 | 31 | 290–291 | Fischer & Tarver 1997, "Videodisc math" (p.290) | 1.01 | Bredderman 1980, "Textbooks vs. process curricula" (p.290) | 0.12 |
| 15 | Other curricula programs (Curricula) | 405–450 | 46 | 291–293 | Oh 1987, "Bilingual programs for Asian students in NY" (p.292) | 1.21 | Beelmann, Pfingsten, & Losel 1994, "Social competence training on achievement outcomes" (p.291) | -0.04 |
| 16 | Strategies emphasizing learning intentions (Teaching) | 451–479 | 29 | 293–294 | Kozlow 1978, "Advance organizers" (p.293) | 0.89 | Catts 1992, "Incidental learning" (p.293) | -0.03 |
| 17 | Strategies emphasizing success criteria (Teaching) | 480–492 | 13 | 294 | Block & Burns 1976, "Mastery learning" (p.294) | 0.83 | Slavin 1987, "Mastery learning" (p.294) | 0.04 |
| 18 | Strategies emphasizing feedback (Teaching) | 493–543 | 51 | 294–296 | Standley 1996, "Music as reinforcement" (p.295) | 2.87 | DerSimonian & Laird 1983, "Coaching on the SAT -M/V" (p.296) | 0.07 |
| 19 | Strategies emphasizing student perspectives in learning (Teaching) | 544–565 | 22 | 296–297 | Phillips 1983, "T utorial training of conservation" (p.297) | 0.98 | DuBois, Holloway, Valentine, & Cooper 2002, "Mentoring on academic outcomes" (p.297) | 0.13 |
| 20 | Strategies emphasizing student meta-cognitive/self-regulated learning (Teaching) | 566–605 | 40 | 297–299 | Mastropieri & Scruggs 1989, "Mnemonic keyword recall program" (p.298) | 1.62 | Horak 1981, "Individualization in math" (p.299) | -0.07 |
| 21 | Implementations emphasizing teaching strategies (Teaching) | 606–674 | 69 | 299–302 | Mellinger 1991, "Increasing cognitive flexibility" (p.300) | 1.13 | Newman 2004, "PBL in medicine" (p.301) | -0.30 |
| 22 | Implementations that emphasize school-wide teaching strategies (Teaching) | 675–684 | 10 | 302 | Swanson, Hoskyn, & Lee 1999, "Single-subject designs" (p.302) | 0.90 | Willett, Yamashita & Anderson 1983, "Co-teaching in science" (p.302) | 0.06 |
| 23 | Implementations using technologies (Teaching) | 685–796 | 112 | 303–307 | Gillingham & Guthrie 1987, "Computer-based instruction" (p.303) | 1.05 | Willett, Yamashita & Anderson 1983, "Visual aids in science" (p.306) | 0.02 |
| 24 | Implementations using out-of-school learning (Teaching) | 797–815 | 19 | 307 | DeBaz 1994, "Homework in science" (p.307) | 0.39 | Cavanaugh, Gillan, Kromrey, Hess, & Blomeyer 2004, "Distance in all classes" (p.307) | -0.03 |

Blocks 1, 5, 6 and 12 have no group heading of their own — they simply open their domain, with the domain word printed in front of the first topic ("Student Prior achievement", "Home Socioeconomic status", "School School effects", "Teacher Teacher effects"); the Curricula and Teaching domains open with a real group heading carrying the same prefix ("Curricula Reading, writing, and the arts", "Teaching Strategies emphasizing learning intentions"). Largest block: Implementations using technologies, 112 meta-analyses (14% of the appendix). Smallest: School effects/Finances, 5.

### 6c. The 10 largest single means in the whole appendix

| No. | Author, year | Variable (as printed) | d | Domain | Page |
|---|---|---|---|---|---|
| 23 | Kuncel, Crede, & Thomas 2005 | Self-assessment of college GPA | 3.10 | Student | p.275 |
| 510 | Standley 1996 | Music as reinforcement | 2.87 | Teaching | p.295 |
| 22 | Falchikov & Goldfinch 2000 | Self-assessment in college | 1.91 | Student | p.275 |
| 21 | Ross 1998 | Self-assessment in second language | 1.63 | Student | p.274 |
| 574 | Mastropieri & Scruggs 1989 | Mnemonic keyword recall program | 1.62 | Teaching | p.298 |
| 323 | Miller 1999 | Phonemic awareness programs | 1.53 | Curricula | p.287 |
| 134 | Fusaro 1997 | Full vs. half day kindergarten | 1.43 | Student | p.279 |
| 18 | Jordan & Brownlee 1981 | Piagetian tasks and reading and math | 1.28 | Student | p.274 |
| 572 | Rolheiser-Bennett 1986 | Memory training | 1.28 | Teaching | p.298 |
| 438 | Oh 1987 | Bilingual programs for Asian students in NY | 1.21 | Curricula | p.292 |

(Next below: #2 Hattie & Hansford 1983, "Intelligence and achievement", 1.19, p.274.)

### 6d. The 10 smallest single means in the whole appendix

| No. | Author, year | Variable (as printed) | d | Domain | Page |
|---|---|---|---|---|---|
| 274 | Reid, Gonzalez, Nordness, Trout, & Epstein 2004 | Emotional/behavioral disturbance | -0.69 | School | p.285 |
| 350 | Jeynes & Littell 2000 | Effects of whole language instruction | -0.65 | Curricula | p.289 |
| 89 | Cohn 1991 | Gender on ego enhancement | -0.61 | Student | p.277 |
| 199 | Jones 1989 | Mobility and achievement | -0.50 | School | p.282 |
| 248 | Holmes 1983 | Retained vs. non-retained | -0.42 | School | p.284 |
| 254 | Jimerson 2001 | Retained vs. non-retained | -0.39 | School | p.284 |
| 252 | Y oshida 1989 | Retention on elementary students | -0.38 | School | p.284 |
| 249 | Holmes & Matthews 1984 | Retention on all students on elementary students | -0.37 | School | p.284 |
| 93 | Yang 1997 | Math and gender | -0.34 | Student | p.277 |
| 110 | Hall 1980 | Emotional cues and gender | -0.32 | Student | p.278 |

(Next above: #646 Newman 2004, "PBL in medicine", -0.30, p.301. Six of the ten lowest are School-domain; five of those are retention/mobility studies.)

## 7. Trade-offs
none (reference table)

## 8. Own stories and cases
none (reference table)

## 9. Values and red lines
none (reference table)

## 10. Critique style
none (reference table)

## 11. Voice samples
none (reference table — the only non-tabular text is the title "Appendix A / The meta-analyses by topic", the repeated column header, and the running feet "Appendix A continues" / "Appendix A continued", Visible Learning, PDF pp.274–307)

## 12. Worked-example candidate
none (reference table)

## 13. Surprises
none (reference table) — though the row-level spread is itself the surprise: the same named topic contains meta-analyses on both sides of the hinge (Mastery learning 0.83 at #480 and 0.04 at #485, both p.294; retention -0.42 at #248 but +0.66 at #253, both p.284; desegregation 0.88 at #189 and 0.05 at #190, both p.281).

## 14. Response patterns
none (reference table) — use Appendix B (card appb.md) for an influence's d; use this appendix only to show what a single influence's average is built from.

## Caveats a reader must apply before quoting any number here
1. **A single row is not an influence.** Each row is one researcher's meta-analysis of one comparison. The book's influence effect sizes (Appendix B, the barometers) are **means across several of these rows**, so no row here can be cited as "Hattie's d for X". Example: "Self-assessment of college GPA" is 3.10 at #23 (p.275) while the influence Self-report grades is 1.44 in Appendix B (p.308).
2. **The extremes are the least safe numbers.** The top of 6c is dominated by self-assessment/self-report correlations and one small music-as-reinforcement synthesis — these are relationships or narrow lab effects, not classroom interventions, and the Variable column says so.
3. **Read the Variable column, always.** Many rows are *correlations* (ability↔achievement, SES↔achievement) or *group differences* (male–female, blind vs. sighted, retained vs. non-retained) where sign and size mean something different from an intervention effect. Negative here can mean "the second group scored higher", not "this harms learning".
4. **Precision is not uniform.** se is printed for only 294 of 815 rows; "No. studies" runs from 4 (#195 Goldring & Addi 1989, p.282) to 4,000 (#614 Marzano 1998, p.299) and "Total no." is absent ("—") for most rows, so a d of 1.43 from 23 studies and a d of 0.01 from 232 studies carry very different weight. A few cells are "na" or blank in the source.
5. **Nothing here is Hattie's voice.** There is no commentary in these 34 pages: author names in this table are other researchers, and any interpretation must come from the chapters, never from a row.
6. **No. is a position, not a rank.** Rows are ordered by topic, not by size, so #1 is not the biggest effect and #815 is not the smallest.
