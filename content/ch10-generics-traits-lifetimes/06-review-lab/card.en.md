## What this lesson does

In the five lessons before this one, the compiler and the program's output knew the answer. Here you look at **code that compiles and passes its tests.** Whether it is good code has to be judged by a person, against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two implementations doing the same job, pick the one that fits the requirements and say why |
| Review | write review comments on code an AI wrote |
| Design | before implementing, choose the shape of the types and the signature |

Answers are assessed against a rubric. A correct choice whose reason does not connect to the requirements earns partial credit.

## This chapter's angle: read the promises a signature makes

Generics, trait bounds and lifetimes are all written in signatures. rustc checks **whether the body keeps those promises.** It does not check **whether the promises themselves are right.**

| What is wrong with the promise | Example | Does it compile? |
|---|---|---|
| too wide | a `<T>` used with one type only. A bound that admits types it should not | yes |
| too narrow | an `'a` on an argument that is never returned. A bound the body does not use | yes. Callers are blocked for no reason |
| means something else | a derived `>` that differs from what the requirements call "greater" | yes |

So read the signature before the body, and ask these.

| Question | What to look at |
|---|---|
| How many types is this type blank really used with? | if one, the generic is not needed |
| Does the bound admit a type that must not be admitted? | `f64` for money, a type that can go negative for a count |
| Does the bound match what the body uses? | leftover bounds, a needless `Clone` |
| Which argument is the returned reference tied to? | match it against what the body really returns |
| Which body does this method call run? | the type's own, a default, one made by `derive`, a blanket impl |

Code in this chapter is tested less with failing input than with **other ways of calling it.**

| What to try | Example |
|---|---|
| call it with another type | `f64`, a negative number, a struct of your own |
| drop an argument early | build the argument in an inner scope and use the result outside |
| pass empty input | an empty slice, a search that matches nothing |
| pass data on which the meanings of "order" part ways | strings whose dictionary order and length order differ |

## Three parts of a good review comment

1. **Where.** Name the line, the signature, the type.
2. **Why.** Say what is wrong against the requirements. "There are too many `'a`s" is not a reason. "The search term carries `'a`, so it has to be kept alive as long as the results. The requirement is to drop the term right after the search" is a reason.
3. **How.** Give a concrete alternative.

**Writing down one call or input** that brings the problem out makes a comment much stronger.

## Severity

| Grade | Meaning |
|---|---|
| major | breaks a requirement or gives a wrong result. A signature that cannot be called in the required way belongs here too |
| minor | behaves correctly but is fragile, or carries a needless constraint or cost |
| nit | style. It can merge without the change |

## Do not write unchecked claims

The same shape does not mean the same problem.

- A function returning a local `Vec` is not a dangling reference. The value moves to the caller. Dangling is returning a **reference** to a local value.
- When a loop variable is a `&str`, the original it points at is still there after the loop ends.
- A lifetime annotation makes no copy and does not change what the program does.
- A generic function is not slow. It is compiled separately for each type.

Write a claim only after trying a value and a type that really reach the line. If you are not sure, write it as a question. Grading in this lesson counts wrong claims separately.

## This chapter's checklist

- **`<T>`.** How many types is it used with? Is it right for the same letter to force the same type?
- **Bounds.** Do they match what the body uses? Do they admit a type that must not be admitted? Can floats come in under `PartialOrd`?
- **Traits.** Is a format or a rule in one place, or repeated in every `impl`? Does the change add a required method?
- **derive.** The order of `PartialOrd` is the order the fields are written in. Is that order what the requirements mean?
- **Lifetimes.** Are the arguments the result is tied to the ones the body returns? Was a `'static` added to silence an error?
- **`<'a>` on a struct.** How far does the value travel? Does it have to outlive the original?
- **Signature and body.** Does the signature say nothing of failure while the body panics on `[0]` or `unwrap`?
