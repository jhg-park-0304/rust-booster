## What this lesson does

In the three lessons before this one, the compiler and the program's output knew the answer. Here you look at **code that compiles and passes its tests**. Whether it is good code is a judgement a person makes against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two implementations that do the same job, pick the one that fits the requirements and say why |
| Review | write review comments on AI-written code |
| Design | choose which collection to keep the data in before implementing |

Answers are assessed against a rubric. A right choice still earns only partial credit when the reason is not tied to the requirements.

## This chapter's angle: try the inputs the tests left out

Code that works with collections behaves differently depending on the data. Passing tests means it was right **on the data the tests used**. Most of the problems in this chapter showed up on inputs that rarely make it into tests.

| Collection | Inputs to try |
|---|---|
| `Vec` | empty; one element; matching elements next to each other; one that runs the loop to its end |
| `String` | empty; containing Hangul or emoji; shorter than the expected length |
| `HashMap` | a missing key; the same key twice; two or more entries with equal values |

The reviewer's job is to **run these inputs in their head** while reading the code. Ask "what does this line do on an empty `Vec`?", "if the name is in Hangul, what does this number mean?", "if two people have the same score, who is picked?"

The compiler does not catch these. `v[i]`, `&s[..n]` and `map[k]` all compile, and so does code that leans on the order of a `HashMap`.

## Three parts of a good review comment

1. **Where.** Point at the line, the signature or the type.
2. **Why.** Say what is wrong in the light of the requirements. "A `HashMap` has no order" is not a reason. "On a tie the player who came first must be picked, and this loop picks a different player from run to run" is a reason.
3. **How.** Give a concrete alternative.

**Naming one input** that causes the problem makes a comment much stronger. "Given `[5, 3, 20]`, the 3 is left in" is hard to argue with.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement or produces a wrong result |
| minor | works, but is fragile |
| nit | style. It can merge without the change |

## Do not write a claim you have not checked

This chapter taught several "dangerous shapes". The same shape does not mean the same problem.

- `map[k]` panics when the key is missing. If `contains_key` checked it just above, it does not panic on that line.
- `for x in v` takes `v`. If `v` is already a `&Vec<T>`, what it takes is the reference.
- `&s[..n]` panics inside a character. If `n` came from `char_indices`, it does not.

Write it down after trying the values and types that actually reach that line. When unsure, write it as a question. The grading in this lesson counts wrong claims separately as well.

## Checklist for collections

- **Which collection.** Is an order needed? Is it looked up by key? Can one key have several values?
- **Indexes and `[]`.** For each `v[i]`, `map[k]` and `&s[a..b]`, what guarantees the range, the key, the character boundary?
- **Length.** Does `.len()` count what the requirements talk about? On a `String` it counts bytes.
- **Changing while looping.** What happens to the index after an element is removed?
- **Looping over a `HashMap`.** Does the result depend on the order?
- **`insert`.** When the same key comes again, the earlier value is gone. Is that intended?
- **What comes back when there is nothing.** Does an empty string, 0, or an empty `Vec` stand for "nothing"?
