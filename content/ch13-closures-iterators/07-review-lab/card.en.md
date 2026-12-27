## What this lesson is for

In the six lessons before this one, the compiler and the output knew the answer. Here you look at **code that compiles, has no warnings, and gives the right result on the sample data.** Whether it is good code is for a person to judge against the requirements.

| Kind | What you do |
|---|---|
| Compare | pick, of two implementations that print the same output, the one that fits the requirements, and say why |
| Review | write review comments on code an AI wrote |
| Design | choose the shape of a signature before implementing |

Answers are assessed against a rubric. A right pick whose reasons do not connect to the requirements earns partial credit.

## This chapter's angle: read when, and how many times, code runs

Closures and iterators **separate where code is written from where it runs.** The body of a closure runs when whoever received it calls it. An adapter works when a consumer asks for an item.

rustc checks that the types fit. It does not check the following.

| What the compiler does not look at | Example | Compiles? |
|---|---|---|
| Whether it runs | a `map` with no consumer. A chain received with `let _ =` | yes |
| How many times, and how far, it runs | a chain that keeps going after a failure. Code that processes everything when three are needed | yes |
| Which adapter it is | `take_while` where `filter` belongs | yes |
| Whether the condition is right | `>` where `>=` belongs | yes |

So when reading a chain, ask these.

| Question | What to look at |
|---|---|
| Who consumes this chain? | is there a `collect`, `sum`, `count` or `for` at the end? With none, it does not run |
| Does the closure make a value, or change the outside? | a `map` that sends, saves or pushes should be a `for` loop |
| What happens on failure? | filtering `Result`s with `filter` makes errors vanish. Does it carry on when it should stop? |
| How far does the work go? | is `take` before or after the expensive step? |
| Is there a `collect` in the middle? | a `Vec` used only once is not needed |
| Are items borrowed or taken? | a `clone` after `iter()`. For a collection received by value, `into_iter()` |
| Does the closure's bound fit the body? | called once, `FnOnce`. Many times, `FnMut`. Must not change state, `Fn` |
| Is what comes back a result or a plan? | a `Vec` is work already done. An `impl Iterator` leaves the decision to the caller |

Code in this chapter is tested with **the cases the sample data does not touch.**

| Data to try | What it reveals |
|---|---|
| empty input, input where nothing meets the condition | division by zero, `[0]` |
| a value exactly equal to the boundary | `>` versus `>=` |
| an item that fails in the middle | swallowing the error, or stopping |
| a matching item after a non-matching one | `filter` versus `take_while` |
| the result of a side effect (a log, an outbox) | a chain that never ran |

## Choosing between a chain and a loop

This chapter recommends iterators, and still a chain is not always better.

| The job | The right tool |
|---|---|
| filter, transform and gather values | a chain. `filter`, `map`, `collect` |
| reduce to a single value | a chain. `sum`, `count`, `max`, `any` |
| change something outside for each item | a `for` loop |
| return from the function with `?` partway | a `for` loop. A `?` inside a closure only returns from the closure |

## Three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say what happens on which input. "It uses `map`" is weak. "The `map` on line 18 is never consumed, so the closure does not run. `audit` stays empty. The existing test does not check `audit`, so it did not show" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | on an input the requirements cover, it gives a wrong result, fails to do something it must, or panics |
| minor | it behaves correctly, but is hard to read or does needless work |
| nit | style. Mergeable without the fix |

## Do not write unchecked claims

The following are not problems in this chapter's code.

- Reading a field in a `filter` closure, as in `order.total`, works as written. Even when `order` is an `&&Order`, the `.` follows the references.
- Calling `iter()` on a slice (`&[T]`) is right. On a borrowed slice `into_iter()` gives `&T` too, so swapping changes nothing.
- Cloning a `String` out of a borrowed collection to carry it into the result is a necessary copy. Nothing can be taken out of something borrowed.
- A `collect()` with no type written is not a problem when the field or return type the result goes into decides the destination.
- Gathering a result that is used several times into a `Vec` is right. An iterator can be gone through only once.

Write a claim after following which values reach which line on that input. If you are not sure, write it as a question. Grading in this lesson counts wrong claims separately too.

## This chapter's checklist

- **Consumption.** Does every chain end in a consumer? What is a `let _ =` ignoring?
- **Side effects.** Do the closures of `map` and `filter` leave the outside alone?
- **Failure.** Is a `Result` dropped or filtered away? Does it stop when it should?
- **Boundaries.** Does it divide, or read by index, on empty input? Do `>` and `>=` match the requirements?
- **Amount.** Does it do only the work needed? Is there a `Vec` in the middle that is used once?
- **Ownership.** Is the right one of `iter()`, `iter_mut()` and `into_iter()` chosen? Is there a `clone` that could go?
- **Bounds.** Does a function taking a closure ask for no more than its body needs?
- **Return.** Is it building in full a result the caller may use only part of?
