prepkit
Design System v1.0 · Light mode
The visual and interaction language for prepkit, a learning and exam-prep app. It blends the playful sticker-and-outline energy of the LingoLink reference with the soft, data-rich pastel cards of the fitness and health reference, so studying feels like a game you can actually trust.

Contents: 1 Foundations · 2 Colour · 3 Typography · 4 Shape, space and layout · 5 Stickers and illustration · 6 Data visualisation · 7 Components · 8 Core patterns · 9 Motion and rewards · 10 Voice · 11 Accessibility · 12 Performance · 13 Developer rules · Appendix: tokens

 1. Foundations
1.1 The references, decoded
Trait	Where it comes from	Rule we take
Cream page with pastel panels	LingoLink and health app	Pages sit on Cream 100. Pastel panels carry information.
Thick black outlines with a hard lip on cards and phones	LingoLink	Tappable cards and buttons use a 2px Ink outline and a 3px lip.
Starburst, speech-bubble and sticky-note stickers	LingoLink (“JOIN NOW!”, “TONIGHT!”, “GOAL”)	A small sticker set marks events, goals and rewards. Used sparingly.
Peach bottom navigation bar with labelled icons	LingoLink	A full-width peach bar with five labelled tabs.
Dotted line charts with ringed points and pale area fills	LingoLink	One chart style for trends: Ink dotted line, ringed points, pastel area.
Soft rounded cards, no outline, big numerals	Health app	Read-only data cards are outline-free, pastel and generous with radius.
Donut gauges with a delta chip (38%, +5%)	Health app	Mastery and readiness use donut gauges with a trend chip.
Circular icon buttons and pill chips	Health app	44px circular icon buttons; pill chips in pastels.
“Slide to connect” bar with circle handles	Health app	Slide to start for timed mock exams.
Diagnostic readouts and a calm “You are ready” result	Health app	Diagnostics and results screens that are reassuring, not scary.

1.2 The one rule that unifies both worlds
Layer	Look	Meaning
Soft	Pastel fill, no outline, radius 28, soft shadow	Information. You read it.
Outlined	Paper fill, 2px Ink outline, 3px lip	Action. You can tap it.
Sticker	Pastel fill, 2px Ink outline, hard offset shadow, tilted	Celebration or urgency. It wants attention.

If a student can tell at a glance whether something is data, a button or a reward, the interface is working.
1.3 Principles
•	Playful, not childish. Stickers and pastels are seasoning; the content is serious exam preparation.
•	Show progress honestly. Charts are accurate, readable and encouraging.
•	One focus per screen: a question, a challenge or a chart.
•	Reward effort. Points, streaks and badges celebrate practice, not only correct answers.
•	Never shame. A wrong answer is a chance to learn; a missed day is a fresh start.
•	Fast and light. Built for mid-range phones and limited data.
2. Colour
Base colours and the main pastels are sampled from the two references. Lilac, the 700 text tones and the cream scale are added to complete the palette so there is a colour for every subject and AA-safe text colours for each pastel.
2.1 Ink and cream
Swatch	Name	Token / hex	Use
	Ink 900	--pk-ink-900  #1A1A1C	Outlines, headlines, primary text, text on every pastel
	Ink 600	--pk-ink-600  #5F5F68	Secondary text on cream (AA)
	Paper 50	--pk-paper-50  #FFFCF7	Outlined cards, inputs, sheets
	Cream 100	--pk-cream-100  #FAF4E9	Default page background
	Cream 200	--pk-cream-200  #F1E8D8	Tracks, dividers, disabled fills
	Cream 300	--pk-cream-300  #E0D3BD	Soft borders, chart axes

2.2 Pastels
Swatch	Name	Token / hex	Use
	Mint 300	--pk-mint-300  #7FCAB5	Primary action, Chemistry, streak cards
	Mint 100	--pk-mint-100  #D5EFE6	Tints, correct fill
	Coral 300	--pk-coral-300  #F6B3AD	Progress headers, English, highlights
	Coral 500	--pk-coral-500  #E8705F	Gauge accents, urgent stickers
	Sky 300	--pk-sky-300  #B7DDEE	Mathematics, challenge cards, info
	Butter 300	--pk-butter-300  #FBE7A1	Economics, rewards, slide-to-start
	Peach 300	--pk-peach-300  #F4B68F	Navigation bar, Government
	Lime 300	--pk-lime-300  #CDE7B3	Biology, growth, readiness
	Lilac 300	--pk-lilac-300  #D6CBF0	Physics, rare badges

2.3 Text tones for coloured text
Use these only for small coloured text and icons on Paper or Cream. On pastel fills, text is Ink 900.
Swatch	Name	Token / hex	Use
	Mint 700	--pk-mint-700  #1D6B58	Text and icons on cream
	Coral 700	--pk-coral-700  #B03F30	Error text, urgent labels
	Sky 700	--pk-sky-700  #1F5E85	Info text
	Butter 700	--pk-butter-700  #7A5C00	Warning text
	Peach 700	--pk-peach-700  #9A4F1C	Warm text
	Lime 700	--pk-lime-700  #3E6A1F	Success text
	Lilac 700	--pk-lilac-700  #5B4A9A	Badge text

2.4 Subject colours
Each subject has a fixed pastel. It fills the subject circle, the subject card header and the subject’s chart series. Add further subjects by cycling the palette and always pair colour with the subject name.
Swatch	Subject	Pastel	Token
	Mathematics	Sky 300	--pk-sub-maths  #B7DDEE
	English	Coral 300	--pk-sub-english  #F6B3AD
	Biology	Lime 300	--pk-sub-bio  #CDE7B3
	Chemistry	Mint 300	--pk-sub-chem  #7FCAB5
	Physics	Lilac 300	--pk-sub-physics  #D6CBF0
	Economics	Butter 300	--pk-sub-econ  #FBE7A1
	Government	Peach 300	--pk-sub-gov  #F4B68F

2.5 State colours
State	Colours	Use
Correct	Mint 100 fill, Mint 700 check icon	Right answers, completed tasks
Incorrect	Coral 300 fill at 40%, Coral 700 cross icon	Wrong answers: always with an explanation
Warning	Butter 300 fill, Butter 700 icon	Time running low, streak at risk
Info	Sky 300 fill, Sky 700 icon	Tips, hints
Urgent sticker	Coral 500 fill, Ink text	Live events and deadlines only
Disabled	Cream 200 fill, Ink 600 text at 60%	Unavailable actions

2.6 Colour rules
•	Balance: about 55% cream and paper, 30% pastel, 10% ink, 5% sticker accents.
•	Text on every pastel fill is Ink 900. Never white. Coloured text uses the 700 tones on Cream or Paper only.
•	One pastel per card. Never put two pastels inside one card except in charts and subject legends.
•	Peach is reserved for the navigation bar and the Government subject.
•	State is never colour alone: correct and incorrect have icons and words.
•	No gradients. No pure black or pure white. Light mode only in v1.
•	Meet WCAG AA: 4.5:1 for body, 3:1 for large text and icons.
3. Typography
One friendly, geometric family keeps the system light: Plus Jakarta Sans (400, 500, 700, 800). Fallback: system-ui. Sticker text is the same family in 800 weight, uppercase.
Style	Size / line	Tracking	Weight	Use
Display	36 / 40	−0.02em	800	Welcome, big results
Numeral XL	48 / 48	−0.02em	800	Scores, mastery %, timer
H1	28 / 34	−0.01em	800	Screen titles (“My Progress”)
H2	20 / 26	0	700	Card titles
H3	16 / 22	0	700	Rows and list titles
Question	17 / 27	0	500	Question text and passages
Body	16 / 24	0	500	Paragraphs, explanations
Body S	14 / 20	0	500	Meta text
Caption	12 / 16	0.01em	700	Chart labels, chips
Sticker	13–20 / 1	0.02em	800, caps	Stickers only

•	Headlines are tight, bold and left-aligned. Sentence case except stickers.
•	Numerals use tabular figures in charts, timers and scores.
•	Question text is 17px with 27px leading and a 65-character maximum line length.
•	Minimum text size 12px (captions); anything the student must act on is 14px or larger.
4. Shape, space and layout
4.1 Spacing and grid
Base unit 4px: 4, 8, 12, 16, 20, 24, 32, 48. Screen padding 20px. Cards pad 16–20px; related items 8–12px apart; sections 24px apart. Keep 88px clear at the bottom for the navigation bar.
Breakpoint	Columns	Gutter	Layout
Mobile 0–599	4	16	Single column, bar at bottom
Tablet 600–1023	8	20	Two columns; practice shows question and palette side by side
Desktop 1024+	12	24	Left rail replaces the bar; max content 1120

4.2 Radius, outline and elevation
•	sm 12 (inputs, tags) · md 20 (outlined cards, rows) · lg 28 (soft data cards) · xl 36 (hero and sheet corners) · pill (buttons, chips) · circle (avatars, icon buttons).
•	Outline: 2px Ink 900. Lip: a solid Ink shadow offset 0 3px 0 on tappable elements. It collapses on press.
•	Sticker shadow: 3px 3px 0 Ink 900 (offset right and down). Stickers rotate between −10 and +10 degrees.
•	Soft cards use shadow-soft (very light, blurred) and no outline.
•	No other shadows. No gradients.
5. Stickers and illustration
5.1 Sticker set
Sticker	Shape and colour	Use
Starburst	12-point star, Butter, Mint or Coral fill, 2px outline, rotated ±8°. 1–2 words, 800 caps	Events and rewards: “JOIN NOW!”, “+50 POINTS”, “NEW”
Speech bubble	Rounded blob with a small tail, Mint or Sky fill, 2px outline	Time-based nudges: “TONIGHT!”, “LIVE”
Sticky note	Sky fill, folded corner, 2px outline, rotated −5°, handwritten-feel caps	Goals: “GOAL 1 hr/day”
Badge disc	56px circle, subject or lilac fill, 2px outline, icon	Achievements

•	Maximum two stickers per screen, and never over text that must be read or over inputs.
•	Stickers overlap card corners by 12–24px, partly outside the card, as in the reference.
•	Sticker text is also provided as real text to assistive technology; the sticker is not the only place information appears.
•	Stickers appear on events, goals, milestones and rewards, never on routine content.
5.2 Illustration and icons
•	Icons: 2px rounded line icons, 24px grid, Ink 900, 44px tap area. Filled only for the active nav tab.
•	Avatars: circular, 2px outline, an online dot (Mint 300 with outline) at the bottom right.
•	Illustration: flat, friendly characters and objects in the pastel palette with 2px Ink outlines. Used on onboarding and empty states.
•	Photos: for clubs and people only; cropped to radius md; never behind text.
6. Data visualisation
•	Trend line (usage, questions mastered): Ink 900 dotted 2px line, 10px ringed points (Paper fill, 2px outline), pale area fill in the card’s pastel at 60%. Light axis labels in Caption.
•	Bars (practice streak): rounded-top bars, Paper 50 on a Mint 300 card; today’s bar Ink 900.
•	Donut gauge (mastery, readiness): 12px ring, Cream 200 track, fill in Mint 300 or Coral 500, big numeral at the centre, and a delta chip (+5%).
•	Pace chart (mock exam): your pace as an Ink line against the target pace as a dotted Cream 300 line, with markers per 10 questions.
•	Weekly streak: seven 36px circles (M T W Th F S S). Done: Mint 300 with outline; today: Peach ring; missed: empty, never red.
•	Every chart has a one-line plain-language summary above it and a text alternative.
7. Components
Component	Spec	States and notes
Primary button	Pill, 52px, Mint 300 fill, 2px Ink outline, 3px lip, 16px 700 Ink label. Full width on mobile.	Press: lip collapses (translateY 3px). Disabled: Cream 200 fill, Ink 600 label, no lip.
Secondary button	Pill, 52px, Paper 50 fill, outline and lip.	Press: Cream 200.
Icon button	44px circle, Paper 50 fill, 1.5px Cream 300 border, 24px icon (bell, back, edit). Notification dot: 10px Coral 500 with outline.	Press scale 0.94.
Slide to start	Butter 300 bar, 56px, with circular handles and the label “Start mock >>>”. Handle drags to the end to confirm.	Keyboard: a button alternative.
Top bar	Avatar (44px) and greeting left, bell right; or back arrow, centred title, menu.	Colour: matches the screen’s pastel header or Cream 100.
Pastel header	Page header with a wavy pastel bottom edge (Coral or Mint) containing the title, as in My Progress and My Profile.	One per screen.
Subject selector	Row of 56px circles filled with subject pastels, icon inside, label under. Selected: 2px outline, lip and a check badge.	Scrolls horizontally.
Hero challenge card	Sky 300, radius xl, no outline. Label chip (Challenge), title, a primary “Get started” pill with a circular play button, and an illustration on the right.	Daily challenge refreshes at midnight.
Stat card	Pastel fill, radius lg, no outline. Label (Caption), numeral (Numeral XL), mini chart or gauge.	One pastel per card.
Gauge card	Paper 50 card with donut gauge, title, subtitle (“Your general goal achievements”) and delta chip.	Never red for low values; use Coral 500 ring and encouragement copy.
Streak card	Mint 300 card, “Practice streak” title, “14 days” numeral, 92% ring top right, white bars below.	Rest day shown with a dashed bar.
Weekly streak	Seven circles with weekday letters; today ringed in Peach; time under filled days (“45m”).	Tap a day for its summary.
Event card	Outlined, Paper 50, radius md, 2px outline and lip. Pastel inset behind it creates the stacked-card look. Title, time, avatar and a sticker (JOIN NOW!).	Time-based sticker only within 24 hours.
Club card	Outlined, photo or icon, name, rating star and member count, distance.	Join button: primary pill.
Question card	Paper 50, outline, radius md, 20px padding. Subject chip, question number, question text, optional diagram on a pastel blob.	Diagrams have text alternatives.
Option button	Full width, 56px min, Paper 50 fill, outline, lip, letter badge A–D. Selected: Cream 200 with 3px outline. Correct: Mint 100 with check icon. Incorrect: Coral 300 at 40% with cross icon.	Locked after checking.
Explanation card	Mint 100 soft card (no outline), heading “Why” and the explanation. May include steps and a “Try a similar one” pill.	Always shown after an answer.
Timer ring	Ring 12px stroke, Cream 200 track, Mint 300 fill, time in Numeral XL, label below. Under 10 minutes: Butter 300; under 2: Coral 300.	No flashing.
Question palette	Grid of 44px outlined squares numbered 1–40: unanswered Paper 50; answered Mint 300; flagged Butter 300 with a flag; current has a 3px outline.	Tap to jump.
Info row	Outlined row with a 40px icon tile (pastel), title, subtitle and chevron. Used in profile and settings.	Press: Cream 200.
Chips	Pill, 36px. Pastel chips for status (Stress, Recovery → Accuracy, Speed); outlined chips for filters.	Selected filter: Ink 900 fill with Paper 50 text.
Badge row	Circular 56px badge discs with outline, in subject or Lilac fills.	Locked badges: Cream 200 with a lock icon.
Navigation bar	Peach 300 bar, 2px Ink top border, 72px high, five tabs (Home, Learn, Practice, Progress, Clubs) with 24px icons and 11px labels. Active tab: icon in Ink on a Paper 50 pill with outline.	Badge dot: Coral 500.
Bottom sheet	Paper 50, radius xl top corners, 2px outline, grabber, 20px padding.	Used for results, filters and hints.
Toast	Ink 900 pill, Paper 50 text, 3s. Optional sticker for rewards.	Undo link where it applies.
Input	56px, radius sm, Paper 50 fill, 2px Ink 900 border. Label above in Caption.	Focus: 3px Mint 300 ring. Error: Coral 700 border, icon and message.
8. Core patterns
8.1 Onboarding
•	Choose an exam track (for example JAMB UTME, WAEC, NECO), then subjects (with their pastels), exam date and a daily goal.
•	A sticky-note sticker confirms the goal: “GOAL 1 hr/day”.
•	End with a “Start prepping” primary button and a quick diagnostic offer.
8.2 Home
•	Top bar with avatar, greeting (“Hello, Sophia”) and bell.
•	Hero challenge card, then the subject selector, then “Today’s activity”: three stat cards (time, routine, points).
•	Weekly streak row and a goal sticky note. An upcoming club event card with a time sticker.
8.3 Learn
•	Subject header in its pastel, topics list as outlined info rows with progress bars.
•	Lesson screen: short blocks, an inline check question, and a primary “Next” button. A “Save to review” pill is always present.
8.4 Practice
•	Header with subject chip, progress bar and points. Question card, four option buttons and a “Check answer” primary button.
•	Feedback: result, a sticker for points (“+10 POINTS!”), the explanation card, and Back and Next buttons.
8.5 Mock exam
•	Pre-start: rules, a Butter “Slide to start” bar.
•	In exam: timer ring, question card, option buttons, palette, flag and submit.
•	After: results with readiness, accuracy and speed chips, a pace chart and weak topics.
8.6 Diagnostics and results
•	Sky card with a big readout (“Mastery 82%”) and a trend line across topics.
•	Topic cards in Lime and Mint with scores, and a calm result card: “You’re on track.” with chips for Accuracy and Speed.
•	Next steps are listed as outlined rows: practise weak topics, retake the quiz, join a club.
8.7 Clubs and community
•	Active members avatar row with online dots, most-loved clubs, event cards with stickers, and a club finder with a distance list.
•	“Start a club” is a primary button. Moderation and reporting are always one tap away.
8.8 Progress and profile
•	Progress: Coral header, usage and questions-mastered trend cards, weekly streak, goal sticky note, and a milestone starburst (“1,480 QUESTIONS”).
•	Profile: Mint header, avatar with outline, level and badges counts, daily lessons info row, friends online and achievements badge row.
9. Motion and rewards
Token	Value	Use
Easing	cubic-bezier(.2,.8,.2,1)	Everything
dur-1	120ms	Press and lip collapse
dur-2	200ms	Chips, toggles, tabs
dur-3	320ms	Option feedback, sheets
dur-4	500ms	Gauge fill, count-up

•	Sticker pop: stickers scale from 0.6 to 1.08 to 1 (320ms) with a ±4° tilt settle, once per event.
•	Correct answer: option fills Mint 100, check draws in, points count up and a “+10” starburst appears for 1.6 seconds.
•	Incorrect: calm colour change only; no shake.
•	Gauges and charts draw in over 500ms the first time a screen opens.
•	Reduced motion: no pop, tilt or draw; static stickers and instant values.
•	Haptics and sound optional, off by default in mock exams.
10. Voice and content
•	Upbeat, clear and encouraging, like a friendly study partner.
•	Headlines are short and energetic: “Speak, Play, Repeat” becomes “Study. Practise. Repeat.”
•	Correct: “Nice one!” Incorrect: “Not quite. Here’s why.” Never “Wrong”.
•	Streaks: “Your streak is resting.” never “Streak lost”.
•	Sticker copy: one or two words, caps, with an exclamation at most.
•	Explanations: short steps, one idea at a time; show the working for maths.
•	Use typographic apostrophes and quotation marks.
11. Accessibility
•	WCAG 2.2 AA. Every pastel pairs with Ink 900 text; coloured text uses the 700 tones on Cream or Paper.
•	Stickers are decorative. Their meaning appears as real text nearby and in the accessibility tree.
•	Never colour alone for state: icon plus words for correct, incorrect and flagged.
•	Touch targets 44px (option buttons 56px), 8px apart.
•	Text scales to 200% without clipping; stickers reflow and never overlap text at large sizes.
•	Charts have text summaries; gauges expose their value as text.
•	Reduced motion respected; no flashing; timers announce at 10, 5 and 1 minute.
•	Visible focus: 3px Mint 300 ring plus 2px Ink outline.
12. Performance and data
•	Target 2 GB RAM phones on patchy networks; first screen under 150 KB.
•	One font family with font-display: swap and a system fallback.
•	Stickers and illustrations are inline SVG; no raster stickers.
•	Allow downloadable question packs for offline practice and a data saver mode that disables sticker animation.
•	Animate only transform and opacity; virtualise long lists.
13. Developer rules
Always	Never
Use tokens, never raw hex or arbitrary px	Use white text on pastel fills
Soft pastel for data, outlined for tappable, stickers for rewards	Outline read-only data cards or put stickers on routine content
Ink 900 text on every pastel	Put two pastels in one card (except charts)
Pair state colour with icon and words	Use red for missed days or low scores
Limit to two stickers per screen	Cover text or inputs with stickers
Provide text for charts and stickers	Rely on tilt, colour or motion to convey meaning
Respect reduced motion and data saver	Add gradients or blurred heavy shadows

Pre-merge checklist
•	Can a student tell data from buttons from rewards at a glance?
•	Is there one focus and one primary action on the screen?
•	Are all pastels paired with Ink text and all states paired with icons?
•	Are there two stickers or fewer, none covering content?
•	Does it work at 360, 768 and 1280px, at 200% text, with reduced motion?

 Appendix: design tokens (CSS)
:root{
 --pk-ink-900:#1A1A1C; --pk-ink-600:#5F5F68;
 --pk-paper-50:#FFFCF7; --pk-cream-100:#FAF4E9; --pk-cream-200:#F1E8D8; --pk-cream-300:#E0D3BD;
 --pk-mint-300:#7FCAB5; --pk-mint-100:#D5EFE6; --pk-coral-300:#F6B3AD; --pk-coral-500:#E8705F;
 --pk-sky-300:#B7DDEE; --pk-butter-300:#FBE7A1; --pk-peach-300:#F4B68F; --pk-lime-300:#CDE7B3; --pk-lilac-300:#D6CBF0;
 --pk-mint-700:#1D6B58; --pk-coral-700:#B03F30; --pk-sky-700:#1F5E85; --pk-butter-700:#7A5C00;
 --pk-peach-700:#9A4F1C; --pk-lime-700:#3E6A1F; --pk-lilac-700:#5B4A9A;
 --pk-sub-maths:#B7DDEE; --pk-sub-english:#F6B3AD; --pk-sub-bio:#CDE7B3; --pk-sub-chem:#7FCAB5;
 --pk-sub-physics:#D6CBF0; --pk-sub-econ:#FBE7A1; --pk-sub-gov:#F4B68F;
 --font-ui:'Plus Jakarta Sans',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;
 --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:20px; --sp-6:24px; --sp-7:32px; --sp-8:48px;
 --r-sm:12px; --r-md:20px; --r-lg:28px; --r-xl:36px; --r-pill:999px;
 --outline:2px solid #1A1A1C; --lip:0 3px 0 #1A1A1C; --sticker:3px 3px 0 #1A1A1C;
 --shadow-soft:0 1px 2px rgba(26,26,28,.04),0 8px 24px rgba(26,26,28,.07);
 --ease:cubic-bezier(.2,.8,.2,1); --dur-1:120ms; --dur-2:200ms; --dur-3:320ms; --dur-4:500ms;
}
