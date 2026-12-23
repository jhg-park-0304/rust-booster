## What this lesson is for

In the previous three lessons the compiler knew the answer. From here on you look at **code that compiles and passes its tests**. Whether it is good code is a human judgement made against the requirements.

There are three kinds of problem.

| Kind | What you do |
|---|---|
| Compare | pick, from two implementations of the same job, the one that fits the requirements, and say why |
| Review | write review comments on AI-written code |
| Design | choose a signature and data structure before anything is implemented |

## Three parts of a good review comment

1. **Where.** Point at a line or an expression.
2. **Why.** Say what is wrong in terms of the requirements or the cost. "clone is bad" is not a reason. "This function runs once per line, and every call makes two heap allocations" is a reason.
3. **How.** Give a concrete alternative, together with what that alternative costs.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement, or costs more than the requirements can accept |
| minor | behaves correctly but is fragile or constrains callers for no reason |
| nit | style. Mergeable without fixing |

## Do not write a claim you have not checked

Before writing "this panics on empty input", trace the code and see whether it does. One wrong finding costs the credibility of several right ones. When unsure, write it as a question: "What happens on this line when the input is empty?"

Grading in this lesson counts incorrect claims separately.

## Ownership checklist

- **Parameters.** `&str`, `&[T]`, `&T` to read. `&mut T` to modify. `T` only to store or consume.
- **Return values.** Borrowed, as `&str`, when it is part of the input. Owned, as `String`, when it is newly created.
- **`.clone()`, `.to_string()`, `.to_owned()`.** Can you explain why each is needed? If you can, it is not a problem.
- **Stored values.** Must it outlive the original? Then it has to be owned.
- **Indexing and `unwrap`.** On which inputs does it panic?
