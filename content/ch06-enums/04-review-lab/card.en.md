## What this lesson does

In the three lessons before this one, the compiler and the program's output knew the answer. From here on you look at **code that compiles and passes its tests**. Whether it is good code is a judgement a person makes against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two implementations that do the same job, pick the one that fits the requirements and say why |
| Review | write review comments on AI-written code |
| Design | choose a type or a signature before implementing |

Answers are assessed against a rubric. A right choice still earns only partial credit when the reason is not tied to the requirements.

## This chapter's angle: find where the check was switched off

Enums and `Option` make the compiler check two things.

- Was every variant handled?
- Was the absent case dealt with?

This chapter also taught the **ways to switch those checks off**.

| Code | The check that goes away |
|---|---|
| `_ => ...` | compiles even when a variant is added |
| `if let ... else` | the `else` takes all the remaining variants |
| `.unwrap()`, `.expect(...)` | panics on `None` |
| `.unwrap_or(default)` | `None` turns into an ordinary value and can no longer be told apart |

All of these are syntax with legitimate uses. A reviewer's job is not to ban them but to confirm, at each use, **what makes it acceptable to switch the check off here**.

## Three parts of a good review comment

1. **Where.** Point at the line, the variant or the signature.
2. **Why.** Say what is wrong in the light of the requirements. "`unwrap` is dangerous" is not a reason. "Most accounts have no coupon, so this line panics on most requests" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement or produces a wrong result |
| minor | works, but is fragile |
| nit | style. It can merge without the change |

## Do not write a claim you have not checked

Remembering the "dangerous shapes" from earlier chapters is good, but the same shape does not mean the same problem. Write it down after trying the values and types that actually reach that line. When unsure, write it as a question.

The grading in this lesson counts wrong claims separately as well.

## Checklist for enums

- **`bool`s and strings that stand for state.** Two `bool`s make four combinations. Is one of them a combination that must not exist?
- **Fields that mean something only in one state.** Could they move inside that variant?
- **`_` and `else` over an enum.** If a variant is added tomorrow, where does it go? Is that behaviour the safe one?
- **`unwrap()`.** What guarantees a `Some`? Do the tests include a `None` case?
- **Sentinels.** Does `0`, `-1` or an empty string stand for "nothing"? Does the return type show that the function can fail?
- **Defaults.** Does anything later need to tell a value filled in by `unwrap_or` from one that was really there?
