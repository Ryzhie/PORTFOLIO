---
title: What the timer measures
slug: what-the-timer-measures
kind: article
topic: Learning
date: 2026-12-22
excerpt: A personal best of 15.876 seconds is a real measurement of something narrow. The trouble starts when a narrow measurement is read as a broad verdict.
firstEntry: true
---

My Rubik's cube personal best is 15.876 seconds. I know it to three decimal places, which is absurd, and I will come back to that. What matters first is that the number is real: a scramble, a solve I did with my own hands, a timer that started when I let go of the cube. It happened.

I keep it as a fixed point. When I want to know whether a new way of turning the last layer is actually better, I do not have to argue with myself about how it felt; I run fifty solves and look at the distribution. The number settles the question in a way my memory cannot.

That is what a benchmark is for. It turns a vague sense of improvement into something I can be wrong about.

## What a benchmark measures

A benchmark is a fixed task, under fixed conditions, reduced to a number. That definition is also its limitation. The tighter the conditions, the more precisely it measures, and the less of the world it covers.

15.876 seconds measures my hands on a 3×3 cube, on one day, with one cube, on one scramble. It says nothing about whether I understand the cube. Someone who has memorised a faster algorithm set will beat me without being able to explain why the algorithm works. We are doing the same thing, and only one of us could teach it.

A thermometer is excellent at temperature and useless at pressure, and nobody accuses it of dishonesty. The dishonesty happens later, when a narrow reading gets treated as a broad verdict.[^1]

## One variable at a time

The useful version of a benchmark is narrower than the impressive one. When I wanted to know which local model to keep, the tempting test was to try each of them on something interesting and pick the one that felt best. That is a preference with extra steps.

What I actually needed was one fixed set of prompts, run against each model size, with the same settings, and the output written down. Same task, one variable. Then the difference between two rows means something, because nothing else moved.

The slow, boring version is the only one that produces a fact. Judging by feel produces a story about my taste, which I already know.

The same discipline is why the cube number is worth keeping. Same scramble set, same cube, fifty solves. Change the cube and the number stops being comparable to last month's, and I have lost the only thing it was good for.

## Optimising for the measurement

Once a number exists, it starts pulling. You begin to do the thing that moves the number rather than the thing the number was meant to stand for.

I have watched this happen in my own systems. I run language models locally, on a laptop, and it is easy to lose an evening to tokens per second: quantising further, trimming context, benchmarking variants. I finish with a faster setup and no better understanding of what the model is doing. The number improved. The thing I cared about did not.

The same shape appears in an Arch install. It is possible to have a system that boots cleanly, reports no errors, and that I understand less well than the one I broke last month and had to repair by reading logs at midnight. A clean boot is a benchmark. Understanding is not.

The tell is a sentence like “it's working now”. Working by whose definition? If I cannot say what the number was a proxy for, I have stopped measuring and started optimising the measurement.

> [!aside]
> My own estimate of how something went is not a measurement either, and it is wrong in both directions, usually in the direction that flatters the story I already tell about myself.

## The other failure

There is a second way to get this wrong, and it is the one I am more tempted by: deciding that because benchmarks are narrow, they are not worth entering.

That sounds like humility and behaves like avoidance. If I never put my work next to anyone else's, I never find out where I actually am. I could believe I was good at physics for years without sitting a paper that disagreed with me. The absence of a measurement is an unexamined claim.

Competition is the cheapest calibration available. It reports the distance between what I think I can do and what I can do under conditions I did not choose. That distance is information, and it is usually larger than expected.

## The benchmark you didn't choose

Not every benchmark is one I picked. Most of the ones that will decide my next few years were chosen for me: a syllabus, a paper, a grade boundary.

An exam is a benchmark in the strict sense. Fixed task, fixed conditions, a number at the end. It measures something real. Whether I can retrieve and apply a body of material under time pressure, without notes, without a second attempt, is a genuine skill, and I would rather know whether I have it than assume I do.

It does not measure whether I would be any good at the work I want to do. Nobody has ever asked a bridge to sit a paper. The two things are related and they are not the same, and the honest position is to hold both at once: the grade is information about one axis, and the axis is narrow.

The mistake runs in both directions and it is the same mistake. Treating a bad result as a verdict on capability makes me stop. Treating it as noise makes me stop learning. It is a reading from an instrument. Read it, then go and find out what it did not cover.

## What actually transfers

Here is the part I keep returning to. A benchmark tells you where you are. It does not tell you how to get anywhere else. For that you need people, and people are not a leaderboard.

The most useful hours of my school year have been in a debate, and in Model UN, and they were useful for a reason that has nothing to do with winning. Someone stood up, took the position I had prepared against, and made a better case for it than I had. I lost the exchange. I also left with a version of the argument I could not have built alone, because I had never had to defend the weak side of it.

That is the asymmetry. A score is a scalar: it compresses everything onto one axis and discards the rest. A person is not. When someone better than me explains how they got there, I get the part the number cannot carry: the order they learned things in, the wrong turns, the thing they would do differently now.

The two work together. Competition calibrates; collaboration compounds. One reports the gap, the other closes it.

> Compete to calibrate. Collaborate to compound.

In practice that means entering the thing that will tell me where I am, taking the number seriously as a measurement, and then finding the person who is past it and asking how. It also means being the person someone else asks. Sharing what I have worked out costs me nothing, and it is the only reason any of this is legible to anyone but me.[^2]

## What this archive is for

Which brings me to the rule this site runs on, and to why the writing here is sparse.

Every claim sits at the level the evidence supports. Something I finished is described as finished. Something I am still learning is described as still learning. Something I tried once and abandoned is described as an experiment. It is a slower way to write about yourself, and it is the only one I have found that survives being read back a year later.

The project I am building now keeps its own record on this site: [KRYPT//ON](/projects/krypt-on), an A-Level Computer Science NEA — in progress, with everything not yet evidenced left as an open slot rather than a claim.

A benchmark is a measurement. So is a personal site. This is a record of where I have got to, kept honestly enough that the numbers in it mean something.

[^1]: The three decimal places are the same error in miniature. A hand-timed solve carries a reaction delay of roughly a fifth of a second; the timer reports milliseconds because that is what the hardware can do. Recording 15.876 is fine as long as I remember that the last two digits are decoration. Most precision is like this: the instrument is more confident than the thing being measured.
[^2]: It is also why I write things down. A result I cannot reproduce is a story; a result with the method attached is evidence. The difference is usually one page of notes.
