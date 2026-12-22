---
slug: bench
question: What does a motor need before it can be told what to do?
state: open
since: 2026
on: Arduino, Raspberry Pi, stepper, servo, buck converter
order: 3
artefact: arm
tried:
  - "Worked through the parts one at a time: driver, rail, controller."
  - Put the power rail ahead of the code.
found:
  - A buck converter is less forgiving than a compiler.
  - I have handled the parts. Nothing has run closed loop yet.
open:
  - One loop that senses, decides, moves, and leaves a number behind to say whether it worked.
  - Photographs and measurements of the bench, so the build can be read instead of taken on trust.
holding:
  have: "The parts on the bench: Arduino, Raspberry Pi, stepper, servo, buck converter."
---
