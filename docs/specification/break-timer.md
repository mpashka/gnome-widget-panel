# Break timer — timers, resets and rest reminders

`@tag:widget-break-timer`

Back to the [user guide](user-guide.md) · [all widgets](widgets.md). Developer notes:
[`../../extension-src/plugins/break-timer/README.md`](../../extension-src/plugins/break-timer/README.md).

The **Break timer** widget (`break-timer`) is a Workrave-style rest reminder: it
measures how long you have actually been working — not how long the computer has
been switched on — and asks you to stop before you have been at it for too long.
This page is the user-facing contract for that behaviour: the three timers, when
each one resets, and the two-stage reminder (a passive warning first, a dimmed
break screen second).

Everything on this page is implemented.

## The three timers

Three timers run at once, each with its own work interval, break length and
colour, each drawn as its own horizontal bar. Their names, count and order are
fixed; every other field is configurable.

| Timer | Work interval | Break | Enabled by default | Colour |
| --- | --- | --- | --- | --- |
| **micro** — micro-break | 10 min | 30 s | yes | `#4ca6ff` |
| **rest** — rest break | 60 min | 8 min | yes | `#3dc752` |
| **daily** — daily limit | 8 h | — (see [Resetting the daily counter](#resetting-the-daily-counter)) | yes | `#ffb82e` |

A bar fills as its work interval is used up; once the interval is exhausted the
bar goes full width in the timer's overdue colour (`#f03333` by default) and
stays there until the timer resets. A disabled timer draws no bar at all, so
with the defaults above the widget shows **three** bars.

## What counts as work

Every timer counts **activity seconds**, not wall-clock seconds. Once a second,
the widget asks the session how long ago the last keyboard or mouse input was:

- Last input less than **5 seconds** ago → you are working: every enabled
  timer's counter grows by one second.
- Last input longer ago than that → the counters are frozen. Reading a page,
  sitting in a meeting or walking away all stop the clock; none of it counts as
  work, and none of it counts as a break either until the pause is long enough
  (below).

The daily limit therefore measures 8 hours *at the keyboard*, which is a longer
and more irregular stretch of wall-clock time.

## Resetting a timer

The rule is the same for the micro and rest timers, and it is the timer's own
break length that decides:

> A continuous idle period at least as long as the timer's configured break
> resets that timer's counter to zero.

That is the whole contract — the break was taken, so the interval starts again.
Three consequences worth stating explicitly:

- **A longer break also resets the shorter timers.** An 8-minute rest break is
  far longer than the 30-second micro break, so it resets both. You never owe a
  micro break immediately after a rest break.
- **A partial break resets nothing.** Twenty seconds away from a 30-second micro
  break leaves the counter frozen where it was, not reduced. Breaks do not
  accumulate from fragments.
- **A brief touch does not end a break in progress.** Nudging the mouse or
  pressing a key in passing — up to **3 seconds** of input — with at least
  **two minutes** away on **both** sides of it does not start the break over:
  the time away counts through it, and the touch is not counted as work. Until
  the two minutes after it have passed, the touch is only *pending*: input
  again before then means you are back after all — the break ends where the
  touch was, and the work since is counted in full. So reading, scrolling or
  clicking every few seconds or minutes never turns into a break, and nothing
  of it is lost. Longer input is a return, as before; breaks shorter than two
  minutes — the 30-second micro break — get no allowance at all. Each away
  stretch of two minutes or more leaves one line in the system journal (its
  length, the touches tolerated, the input that ended it), so the 3 seconds can
  be tuned from real use.
- **An overdue timer follows the same rule.** A red bar does not clear itself
  because time passed or because you dismissed a reminder; it clears when you
  actually stay away for the break length.

The reset is driven purely by idle time, so it happens whether the break came
from a reminder, from lunch, or from an unrelated interruption. Nothing needs to
be pressed for a break to count — and it does not matter how the time away is
spent: idle at an unlocked screen, behind the **lock screen** (the time before
the lock counts too, not only the time after it), or with the machine
**suspended**. Away at least as long as a timer's break, that timer starts over.

**A micro break is not offered when the rest break is close.** If, when a micro
break comes due, the rest break is less than **two thirds of the micro
interval** away (under 6:40 with the default 10 minutes), or is owed and being
offered right now, the micro break is settled silently: its timer starts over
as if it had been taken, and the rest break — which settles it anyway —
follows within minutes. Two interruptions in a row for the same purpose would
only teach you to wave both away. A rest break you **postponed** (or whose
message you let pass) does not count: it is not coming soon, so the micro
breaks go on as usual. Nor does the daily limit — it is not a break.

## Resetting the daily counter

The daily limit needs its own rules, because the idle rule above is wrong for
it. Its "break" is the end of the working day, and a lunch break is *part of* a
working day — a counter that a one-hour lunch zeroes does not measure a day.

The daily counter resets when **any** of these happens:

1. **The computer is switched on.** The working day starts at boot: the counter
   is tied to the current boot, so a reboot begins a new day and a GNOME Shell
   restart within the same boot does not. No wall-clock boundary is involved —
   work that runs past midnight is the same working day, and a counter that
   emptied at 00:00 would excuse exactly the session that most needs the
   warning.
2. **A night's sleep.** A pause of at least *shortest sleep that ends the day*
   (default **4 hours**, 0 disables this rule) that **began between the night
   hours** — default **22:00 to 07:00**. This is what starts a new day on a
   machine that is never switched off, and it is deliberately a clock rule, not
   an amount of absence: a night is a night because of when it happened, not
   because of how long you were gone.

   What follows from it, in the order it tends to surprise:

   - a pause that begins **before** the night hour counts from that hour: you
     stop at 21:59, the four hours are up at 02:00 — not at 01:59;
   - a pause that begins **after** the morning hour never ends the day, however
     long it runs. Away from 07:01 until the evening? Still the same working
     day. That is the point: an afternoon of meetings and errands is part of a
     working day, and only the night ends one;
   - a pause that begins **before** the morning hour does end the day, even
     though it finishes long after it: away from 06:40, back at 10:51 — a new
     day, started at 10:51;
   - the rule repeats through the night. Stop at 00:30, look in on the machine
     at 02:00 for ten minutes, sleep until 08:00: the ten minutes are a return
     to work, the four hours start again from 02:10, and the morning is a new
     day all the same;
   - **touching the machine every three hours all night means the day never
     ended** — and that is the answer the rule gives on purpose: nobody who did
     that has slept;
   - only a real touch interrupts the night. A nudged mouse or a key pressed to
     wake the screen — up to 3 seconds of input with a couple of minutes of
     quiet on either side — leaves the pause standing;
   - a **suspended** machine is away for as long as it slept, and a **locked**
     screen is no different: the panel is destroyed on lock, and the night is
     read back from the clock when the screen comes back;
   - a touch in the middle of an absence is not work: it neither starts the new
     day nor adds to it. The day starts when a burst longer than 5 minutes shows
     you are back — at that burst's first second, and its minutes count.

   When the new day starts after today's end of the working day (you were away
   from 06:50 and came back at 22:30), it is tomorrow's day, exactly as with
   *Start a new day* below — also when the night is noticed only as the screen
   is unlocked.

3. **You say so.** *Start a new day* in the widget's right-click menu — for a
   morning the widget could not recognise by itself, or simply a fresh start.
   It asks nothing and happens at once: today's counter, the day's start and
   tonight's postponement of the end-of-day window all start over. The break
   timers are not touched. Pressed **after** today's end of the working day
   (say at 23:00), the new day is tomorrow's: tonight's window does not come
   back, and the next one comes at tomorrow's end of day. Pressed before it —
   in the morning, or at 00:30 after a late night — the day is today's.

Nothing else resets it: not a micro break, not a rest break, not dismissing a
reminder, and not restarting GNOME Shell. A machine rebooted at lunchtime still
forgets the morning — the boot is the simple reading of "the day starts when I
switch the computer on".

**The counters are persisted** to
`$XDG_STATE_HOME/gnome-widget-panel/break-timer.json` (usually
`~/.local/state/…`) every half minute and when the widget goes away. The daily
counter in particular is meaningless if a shell restart, a crash or a logout
wipes it, so the counters are stored along with the boot and the moment they
were last updated, and restored on start:

- The daily counter is restored when the store belongs to the current boot and
  the gap since the save was not a night's sleep; otherwise it
  starts at zero.
- With it go **when the working day started** and **how long tonight's
  end-of-day window was put off**, under the same rule: changing a setting
  (which rebuilds the widget) neither brings back a window you have answered
  nor forgets the evening.
- The micro and rest counters are restored only when the time away is shorter
  than the timer's break length — a longer absence is itself a break, so those
  timers start at zero. The time away is the gap since the save **plus the idle
  already running at it**: the screen locks minutes into an absence, and the
  panel is put away (and saves) at that moment.

## The reminders

Reminders come in two stages. The first one warns; only the second one
interrupts. Both belong to the micro and rest timers; the daily limit has only
the first stage (see below).

### Stage 1 — the advance warning

Shortly before a break is due, a **passive on-screen message with a live
countdown** appears: `Rest break in 24 s`, ticking down every second.

- **It never takes focus and never grabs input.** It is a notification-style
  message, not a window: the focused window stays focused, keystrokes keep going
  where they were going, and nothing is raised over what you are doing. This is
  the whole point of the stage — you get to finish the sentence you are typing.
- **It steps aside once if you go near it.** The message sits on one of six
  anchors (top/bottom × left/centre/right, **top right** by default — the middle
  of the top edge belongs to the shell's own notifications). When the pointer
  reaches it, it flies in 150 ms to whichever anchor is furthest from the
  pointer, and then **stays there for the rest of that showing**. So the screen
  under it is free when you need to click what it was covering, and its own
  buttons stay clickable — a message that kept fleeing could never be pressed,
  and constant motion at the edge of your eye is precisely what a warning must
  not do to someone mid-sentence. It stays where it went: the pointer having
  arrived there is evidence that its old corner was in the way.
- **It can be dragged anywhere.** Press and drag it with the mouse; the place
  you drop it wins over the anchor from then on (until the panel restarts).
- If the message is somewhere unhelpful, the same actions live in the widget's
  own right-click menu (see [Pausing the timers](#pausing-the-timers)) — a
  target that never moves.
- **How early it appears** depends on the break length: half the break, clamped
  to between 5 and 30 seconds. With the defaults that is 15 s before a micro
  break and 30 s before a rest break. It is configurable per timer.
- **Going idle during the warning cancels it.** If you take the hint and stop,
  and the pause reaches the break length, the break has been taken: the message
  disappears, the timer resets and the break screen never comes.
- **Its buttons appear only after it has stepped aside.** While the warning is
  still on its opening anchor it is a plain hint — no buttons at all. Once it
  has flown out of the pointer's way it carries the same **Postpone** / **Skip**
  buttons as the break screen, when those are allowed. Before the flight they
  would act on a break that has not begun, and they could not be pressed anyway:
  the pointer coming for them is exactly what makes the message move.
- **In `message only` mode the message is all there is.** It stays for half a
  minute saying the break is due, then goes quiet for five minutes of work
  before saying so again. Nothing dims and nothing is enforced.

### Stage 2 — the break screen

When the countdown reaches zero and you are still working, the screen **dims**
and a modal break screen appears on every monitor, showing which break it is and
the break time remaining, counting down.

- **It takes input, not focus.** The overlay swallows keyboard and pointer input
  so typing cannot leak into applications, but window focus is untouched: when
  the break ends the overlay disappears and the window you were in is still the
  window you are in.
- **The countdown runs on wall-clock time** and does not restart because you
  touched the mouse. When it reaches zero the overlay closes and the timer
  resets.
- **Escape hatches**, each of which can be turned off per timer:
  - **Postpone** — the break is offered again a few minutes later (default 2 min
    for micro, 5 min for rest). The counter is *not* reset; you still owe the
    break.
  - **Skip** — this break does not happen. The counter *is* reset and the next
    work interval starts. Only *that* timer's counter: a skipped rest break does
    not settle the micro break the way a taken one does, so a micro break may
    follow it shortly.
  - `Esc` postpones when postponing is allowed, and does nothing otherwise.
  - With both turned off the break screen can only be waited out. This is
    deliberate ("strict mode") and is off by default.
- **It stays out of the way when interrupting would be harmful.** A fullscreen
  application, an active screen recording or screen share, or a locked session
  suppress the break screen; the break degrades to the stage-1 message and is
  offered again after a minute of further work, so it arrives as soon as the
  film or the presentation is over. Something *keeping the session awake* is
  stronger still and silences both stages — see below.

### The daily limit

The daily limit gets stage 1 only: reaching it shows the message
(`Daily limit reached — call it a day`) and the bar turns red, and that is all.
There is no dimmed screen and no countdown, because there is no break length to
count down and no useful way to enforce the end of a working day. While the
limit stands the message returns at most once an hour of work — until the end
of the working day, below, if that is switched on.

### The end of the working day

The *clock* half of the daily timer — **end of the working day**, off by
default, 21:30 — is different, and it is the one reminder that **does not go
away by itself**.

Every other reminder can be waited out: say nothing for thirty seconds and it
leaves. That is right for a break, which the widget can also see you take. The
end of the day cannot be taken — no amount of idling satisfies it — so a message
that expired would let the day close with nothing decided. This one therefore
stays until it is answered:

- **It never takes focus and never grabs input.** It is the stage-1 message,
  with all of that behaviour: keep typing, the keystrokes go where they were
  going.
- **Its answer is on it from the first moment, and it never runs from the
  pointer.** Unlike the advance warning, this window is a question rather than a
  hint, so stepping aside from the pointer would be stepping aside from the
  answer. If it is in the way, drag it — or answer it, which is what it is there
  for.
- **There is no close button, and `Escape` does nothing.** Every answer is a
  time; "make it go away without deciding" is not one of them.
- **It shows what the day cost** — time at the keyboard today, how much of that
  is past the limit, and when the day started. Today's numbers only: usage
  history is a [non-goal](#non-goals) and none is kept.

**The answer is one split button.** *Wrapping up — 10 min* is the default: long
enough to close the windows and shut the machine down, fixed rather than
configurable, because at the end of a long day the value of that button is that
it needs no thought. The chevron beside it offers the same action with a
different number — 20 min, 30 min, 1 h, a free length stepped the way every
duration here is stepped, or a **time of day** to work until.

**A postponement only ever moves tonight.** It never rewrites the configured end
of the working day: a window that edited that setting every evening would walk
it into the night within a week and quietly dismantle itself. Changing the
habitual time is a decision, and it is made in the widget's settings — the menu's
last item goes there.

Two consequences worth stating:

- **It never dims the screen**, and never will. What it asks for — close your
  work and shut down — needs a working screen; an overlay would physically
  prevent the thing it demands.
- **It stays away where it could not be answered**: a fullscreen application, a
  screen recording or share, the lock screen, and anything holding the session
  awake (Caffeine, or a paused timer). Nothing is marked as said, so it arrives
  by itself the moment the screen is yours again. A window that cannot be closed
  must not be able to appear on a shared one.

**A window whose day is no longer over is taken down** — a new day began, the
limit was switched off, or its time was moved later.

**Once the hour has come, the window is the daily limit's only voice.** The
two thresholds do not take turns: from the end of the working day on, the
"limit reached" message is not shown at all — not while the window is up, not
while it is put off, not while it waits for a free screen. A limit message that
happens to be up at that moment gives way to the window.

The postponement is wall-clock, not activity: ten minutes away from the keyboard
still ends in ten minutes, and the window is waiting when you sit back down —
however little you typed meanwhile. It survives a rebuild of the widget (see
the persistence above). A new working day (a reboot, the night rule, or
*Start a new day*) forgets it.

## Pausing the timers

Some hours are not the moment to be told to rest: a meeting, a presentation, a
call in which nothing is typed and nothing may cover the screen. Two gestures
cover that, and they mean the same thing to this widget — **stay silent, keep
counting**. The counters never stop, because a meeting tires the eyes too; the
break is simply owed the moment the quiet ends, which is a good time to stand up
anyway.

**Right-click the widget** for its menu:

- **Postpone** / **Skip** the reminder that is currently up, when that timer
  allows them. The panel button is a target that never moves, unlike the
  message.
- **Pause for 30 minutes · 1 hour · 1:30** (all three lengths are settings).
  Every pause expires by itself —
  a pause you can forget to end is a timer you have switched off by accident.
  **A pause keeps the screen awake as well**, for exactly as long as it lasts:
  the meeting a pause covers is the same meeting a lock screen would interrupt.
  It is the [Caffeine](widgets.md) gesture from the other end, so either widget
  alone covers a call — pause the timers here, or switch Caffeine on there.
- **Resume**, which also shows how much of the pause is left. Resuming hands the
  screen back at the same moment.
- **Start a new day**, always last, below a separator — see [Resetting the
  daily counter](#resetting-the-daily-counter).

**Anything keeping the session awake** silences the timers for as long as it
lasts — a screen-share inhibitor, a media player, and in particular the panel's
own [Caffeine](widgets.md) widget, whose right-click menu offers the same
15 min / 30 min / 1 h / 2 h durations. One click before a meeting therefore
covers both halves of it: the screen stays on and the timers stay quiet. Nothing
is shown until the inhibitor goes away — not the break screen, and not the
message either, which is the point when the screen is being shared.

**While paused the widget shows a coffee cup** and a single bar counting the
pause down, instead of three timer bars whose numbers nobody is watching during
a meeting. Silenced by something else — an inhibitor that is not ours — the
timer bars stay, only **dimmed**. Either way the hover tooltip says why
(`Paused — 42:10 left, screen kept awake`, or `Silent — the screen is kept
awake`).

The pause lives for the session: restarting GNOME Shell ends it, unlike the
counters, which are persisted.

## Settings

Per timer, on top of the existing enable switch, work interval, break length and
two colours:

- **Reminder** — `off` / `message only` / `message + break screen`
  (default `message + break screen` for micro and rest, `message only` for the
  daily limit).
- **Warn ahead by** — the stage-1 lead time in seconds (default: half the break,
  clamped to 5–30 s).
- **Allow postpone** / **Postpone by** — default on, 2 min for micro, 5 min for
  rest.
- **Allow skip** — default on.

The daily limit has no break length and no break screen, so it shows only the
enable switch, the work interval, the reminder mode (`off` / `message only`) and
its colours.

Each timer is a row in the settings page carrying its **summary**
(`10 min work · 30 s break · message + break screen`) and its enable switch, with
a settings button that opens that timer's own page — the same shape the panel's
widget list uses, so three timers can be compared without opening any of them.

Widget-wide, next to the unchanged graph width, tooltip on/off and tooltip
template (`{micro}`, `{rest}`, `{daily}`):

- **End the day after** — hours away from the keyboard that reset the daily
  counter, default 6 h, 0 to disable; brief touches in between do not break
  it. Switching the computer on always starts a new day.
- **Warning position** — which of the six anchors the advance warning starts on,
  default **top right**. It still steps aside once per showing and can still be
  dragged.

## Non-goals

Deliberately out of scope for this widget: usage statistics and history, exercise
suggestions during a break, sounds, per-application exemptions, and syncing
counters between machines. Anyone who needs those wants Workrave itself.

**Making the reminder cheaper to dismiss is also a non-goal.** A UX review
observed that answering the stage-1 warning is the panel's most frequent
interaction and its most expensive path — the pointer travels, the message
steps aside, the buttons appear only then — and proposed a one-key postpone.
Rejected deliberately: *the widget does not exist to be waved away*. Postponing
is breaking the working pattern the timers are there to enforce, so it is
correct that it costs more than taking the break, which costs nothing at all
(stop typing and the timer resets by itself). Cheap dismissal is how a rest
reminder becomes a reflex and then furniture. This is a decision, not an
oversight: do not "fix" it.

---

Back to the [user guide](user-guide.md) · [widgets catalog](widgets.md).
