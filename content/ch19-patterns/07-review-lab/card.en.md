## What this unit is for

In the six units before this one, the compiler and the program's output knew the answer. Here you look at code that **compiles, has no warnings, and prints what its test expects**. Whether its patterns fit the requirements is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | Pick, from implementations that print the same thing, the one that fits the requirements, and say why |
| Review | Write review comments on code an AI wrote |
| Design | Pick the structure that fits the requirements |

Answers are assessed against a rubric. A right pick whose reasons are not tied to the requirements gets partial credit.

## The view of this chapter: a pattern is something said to the compiler

The more specific a pattern, the more the compiler knows, and the more it checks. In the other direction, these four are syntax that tells the compiler **this part need not be looked at**.

| Written | What it tells the compiler | The check that goes off |
|---|---|---|
| a `_` arm | anything else comes here | missing cases (`E0004`): a new variant, a gap in the ranges |
| `..` in a struct pattern | fields not written are ignored, from now on too | missing fields (`E0027`): a new field |
| a guard (`if ...`) | what this arm covers is known only by running it | exhaustiveness, shadowed arms |
| `let _ =` | this value is not needed | none. The value is dropped on the spot |

Each of the four has its proper place. The question in review is not "is this allowed" but **does the requirement need the check that was turned off here**.

## What the compiler guaranteed and what it did not

If the code compiled, these can be trusted.

| The compiler guaranteed | What enforces it |
|---|---|
| A `match` receives every value in some arm | `E0004` |
| The pattern of a `let`, a `for` or a parameter cannot fail | `E0005` |
| The `else` of a `let ... else` always leaves | `E0308` |
| A struct pattern without `..` mentions every field | `E0027` |
| Patterns joined by `\|` bind the same names | `E0408` |
| A value moved by a pattern is not used again later | `E0382`, `E0507` |
| A name in a slice pattern means a value is in that position | the pattern's length test |

rustc does not check these.

| Not checked | Example | Symptom |
|---|---|---|
| What actually reaches a `_` | `1..=9`, `11..=100`, `_` | 10 quietly goes to the last arm |
| How guards relate to each other | a wide guard above a narrow one | the lower arm is never chosen. No warning either |
| Whether the order of arms fits the policy | the coupon arm above the member arm | whichever matches first wins |
| Whether a field skipped by `..` should have been looked at | `..` in a comparing function | a new field drops out of the comparison |
| What the `Drop` of a value thrown away by `let _ =` does | a guard, a span, a temporary directory | the scope ends on that line |
| Leftover input | calling `next()` on an iterator only as often as needed | trailing words are silently thrown away |
| Ranges that partly overlap | `1..=600`, `501..=2000` | no warning. The upper arm wins |

## Reading order

**1. Find "every", "without exception" and "will grow" in the requirements.** The `match`es and struct patterns those words apply to are the centre of the review.

| Words in the requirements | What to look for in the code |
|---|---|
| "more kinds will come", "the bands change" | the `_` of the `match` on that value |
| "fields get added", "every field" | `..` in a struct pattern, field access with no pattern |
| "no input may panic" | indexing (`words[1]`), `unwrap` |
| "with the reason", "at which step" | an `else` that lumps failures together, a let chain |
| "until it is done", "between" | `let _ =` |

**2. For every `_` arm, write down "what arrives here today".** If the answer is "nothing" or "one thing only", the arm can be written out. If you cannot write the answer straight away, that is the problem.

**3. Follow arms with guards from top to bottom.** Pick a value that matches two arms and see which way it goes. Check that at least one value can reach each lower arm.

**4. Feed the ranges their boundary values.** The end of each band and the number after it. Is it `..=` or `..`, and is a number missing between one end and the next start?

**5. Mark each `let _ =` and each `_name`.** See whether the type of the value on the right implements `Drop`. A `_name` that receives a value that is not `Copy` has moved it from where it was.

**6. On seeing an index or an `unwrap`, find the length check above it.** When the check and the use are apart, see whether one pattern could join them.

## The three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say what happens for which input. "Do not use `_`" alone is weak. "With a stock of 10, neither the `1..=9` on line 83 nor the `11..=100` on line 84 matches, so it goes to the `_` on line 85 and becomes `overstock`" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Grade | Meaning |
|---|---|
| major | for some input a value goes wrong, there is a panic, or a check the requirements asked for is silently missing |
| minor | the behavior is right today, and a place is left where the next change makes a bug |
| nit | style |

## Do not write a claim you have not checked

These are not problems in this chapter's code.

- **Matching on a reference does not move the value.** In `match event` with `event` a `&Event`, the `item` of `Event::Sold { item, qty }` is a `&String`. A comment asking for `ref` recommends code that does not compile in edition 2024.
- **A name that starts with `_`, like `_span`, is not a throwaway name.** It is the way to keep a value alive to the end of the scope. A comment asking to change it to `_` creates a bug.
- **`let ... else` does not panic.** When the pattern does not match, the `else` runs, and the `else` always leaves.
- **`1..=9` includes 9.** The one that leaves the end out is `1..9`.
- **`_` is not always bad.** For values whose cases cannot all be written out, such as strings and slices, and wherever "everything else is handled the same way" is the requirement, `_` is right.
- **Nor is `..` always bad.** Making a function that reads a couple of fields write every field is noise.
- **The cost of collecting into a `Vec` to use a slice pattern** does not matter where one line typed by a person is being handled.

Write a comment when you can point at a situation where a value really goes wrong or the code really does not compile. If unsure, write it as a question. The grading in this unit counts wrong claims separately as well.

## Checklist for this chapter

- **`_`.** What arrives here today? May a new variant or a gap between bands fall in here?
- **`..`.** Does this function read a few fields, or must it consider every field?
- **Guards.** Could the condition be a pattern? Does any value reach the lower arms?
- **Order.** Does a value that matches two arms go the intended way?
- **Boundaries.** Is a number missing between the end of one band and the start of the next?
- **`let _ =`.** Does the `Drop` of the discarded value do something that matters?
- **`_name`.** Did it take a value that is not `Copy`? Would `_` do?
- **Length.** Are an index and an `unwrap` apart from their length check? Is leftover input silently dropped?
- **Reasons for failure.** Are different failures lumped into one `else`?
