## What this lesson does

In the four lessons before this one, the compiler and the program's output knew the answer. Here you look at **code that compiles and passes its tests**. Whether it is good code is for a person to judge against the requirements.

| Kind | What you do |
|---|---|
| Compare | pick, of two implementations of the same job, the one that fits the requirements, and say why |
| Review | write review comments on code an AI wrote |
| Design | choose how a failure will be reported, before implementing |

Answers are assessed against a rubric. A right choice whose reasons do not connect to the requirements earns partial credit.

## The angle of this chapter: follow the failing path

Error-handling code **cannot be told apart on inputs that succeed.** Code with `unwrap()`, code with `?` and code with `unwrap_or(0)` all give the same result when the input is valid. Tests are mostly written with valid input, so the failing path is often code that has never once run.

So for every line that can fail, put in an input that fails and follow three things.

| Question | What to look at |
|---|---|
| What does the caller learn? | nothing (it carries on with a default), only that it failed (`None`), the reason as well (`Err(e)`), or the program dies (panic) |
| What is left of the changes made so far? | lines run before the failure are not undone |
| Is that failure an input that can occur? | if the requirements say "users write it" or "it comes from a file", it can |

Inputs worth trying:

| Kind | Example |
|---|---|
| a value in the wrong format | letters where a number goes, an empty string, a line with no separator |
| a value whose first part is valid | a lone `7` where a comma is needed |
| a value outside the range of the type | a negative, 65536 for a `u16` |
| one bad item in the middle of several | the second of three lines |
| a missing value versus a wrong value | the setting is absent; the setting has a typo |

## Three parts of a good review comment

1. **Where.** Point at the line, signature or type.
2. **Why.** Say what is wrong in the light of the requirements. "`unwrap_or` drops the error" is not a reason. "A typo in a quantity goes in as 0 and the import reports success; the requirement is to fail and name that line" is.
3. **How.** Give a concrete alternative.

A comment gets much stronger when it **names one input** that causes the problem.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement or gives a wrong result |
| minor | behaves correctly but is fragile or short of information |
| nit | style; mergeable without fixing |

## Do not write a claim you have not checked

The same shape is not always the same problem.

- An `expect` can panic. Not when the value is a literal written on that very line.
- `parts[1]` panics when there is one piece. `parts[0]` does not: `split` always yields at least one piece.
- A `return` inside a loop ends the function, not the loop.

Write a claim after trying the values that actually reach the line. If you are not sure, write it as a question. The grading in this lesson counts wrong claims separately as well.

## An error-handling checklist

- **Lines that can panic.** For each `unwrap`, `expect`, `[]` and division, look at where the value came from.
- **Lines where the error is dropped.** `unwrap_or`, `.ok()`, `if let Ok`, `let _ =`. Is this a place that needs to know it failed?
- **Missing versus wrong.** Are the two being merged into one default?
- **What was changed before a `?` or a `return Err`.** Is a half-finished state left behind?
- **The error type.** Does the caller have to tell kinds apart? Is it comparing message text?
- **What the error carries.** Does it say which part of which input was wrong?
- **Signature versus body.** Does it claim to return a `Result` and panic anyway?
