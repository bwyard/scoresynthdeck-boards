# The list before ordering

Copy it for each order, fill it in, and put name and date below it. It builds on the lists of
[OSH Park](https://docs.oshpark.com/submitting-orders/preorder-checklist/) and [JAK](https://jak-services.github.io/en/pcb-design-rules.html).

## The machine ticks
"Not yet" means that we have no check for it, so a person does it.

- [ ] All checks are green, on exactly this commit, with KiCad 10.0.9
- [ ] No open connections. KiCad has filled the copper areas again. No warning is switched off without a reason
- [ ] KiCad finds every mistake on the bad board, so our rules are really read
- [ ] The bench with the makers' models is as new as the circuit
- [ ] The files for the factory, made twice, are the same. List of parts, places and drawing name the same parts. *Not yet*
- [ ] Revision on the board, in the files and in the tag are the same. *On the board and in the files: yes. The tag: not yet*
- [ ] This factory can make it: `makersFor` in `fabs/limits.ts`, with the exceptions of the board. Open the page of the factory again, its numbers change

## A person ticks
- [ ] R1 and R2 are done, and every finding has an answer. See [the stages](stages.md)
- [ ] Contact 1 of each chip, plug and diode, against the drawing of the maker and not against our own code
- [ ] Every plug: from which side is it seen? What happens when it is turned round, or one row beside?
- [ ] Printed on paper, 1 to 1. The parts that we have are put on it
- [ ] The files for the factory, opened in **another** program than KiCad: outline, holes, solder mask, words
- [ ] Each layer alone. Is the ground whole? Does a clock cross a gap?
- [ ] How each chip is turned, in the picture that the factory shows
- [ ] A test point for each supply, with ground beside it, and room for a probe
- [ ] Everything unsure has a way out: an empty place, a bridge, a part of 0 ohm
- [ ] All parts can be had, looked up in the last 7 days. None is no longer made
- [ ] In the case: height, screws, plugs, cables
- [ ] The plan for the first hour is written: [the order of switching on](by-hand.md#switching-on-for-the-first-time)
- [ ] Thickness, copper, colour, finish, number of boards
- [ ] The owner has said yes to this order
