## What this lesson does

In the lessons before this one, the compiler and the index knew the answer. Here you look at **code that compiles and passes its tests**. Whether its structure is good is a judgement a person makes against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two implementations that do the same job, pick the one that fits the requirements and say why |
| Review | write review comments on AI-written code |
| Design | choose where code goes before implementing |

Answers are assessed against a rubric. A right choice still earns only partial credit when the reason is not tied to the requirements.

The code in this lesson is written as `mod name { ... }` blocks to fit on one screen. In real code each module is a file of its own, and the rules are the same.

## This chapter's angle: `pub` is a promise

The module system makes the compiler check one thing: **may this name be used here?**

Each `pub` switches that check off one step further.

| Code | What opens up |
|---|---|
| `pub fn`, `pub struct` | all code that can reach the parent module may use it |
| a `pub` field | anyone builds and changes the value directly |
| `pub mod` | the module's name and every `pub` item in it become paths |
| `pub use` | a name that lives elsewhere becomes public API here |
| `use path::*` | every `pub` name of that module comes in, including ones added later |

All of these are syntax with legitimate uses. A reviewer's job is not to ban `pub` but to confirm, at each one, **whether this is meant as a promise to the outside**. Once someone uses what was made public, it can no longer be changed.

Tests do not catch this. Tests check what the code does, not what other code **has become able to do**.

## Three parts of a good review comment

1. **Where.** Point at the line, the item, the place where `pub` sits.
2. **Why.** Say what is wrong in the light of the requirements. "`pub` fields are bad" is not a reason. "`expires_at` is `pub`, so anyone can change the expiry of an issued token" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement or produces a wrong result |
| minor | works, but is fragile |
| nit | style. It can merge without the change |

## Do not write a claim you have not checked

Module rules are easy to remember wrongly, **the unit of scope** above all.

- Privacy goes by module, not by file.
- A name created by `use` works only inside the module where it is written.
- A child module can see private items of its ancestors; a parent cannot see private items of its children.

Before writing "this line does not compile", follow the path one segment at a time. When unsure, write it as a question. The grading in this lesson counts wrong claims separately as well.

## Checklist for modules

- **`pub` fields.** Does the type have a condition to keep? If so, is it acceptable that the fields can be built and changed directly?
- **`pub mod`.** The module's name goes into the paths outside code writes. Will this module never be split or renamed?
- **`pub` on a helper.** Called only inside its own module, it needs no `pub`. Used only inside the crate, `pub(crate)` is enough.
- **Glob imports.** Can where this file's names come from be found as text?
- **`pub use`.** Does it export only the names meant to be public? Do internal module paths leak out alongside?
- **Where `mod` is declared.** Is one file declared in two crate roots? Does code that tests and other packages need sit in a binary crate?
