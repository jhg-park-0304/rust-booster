## What this lesson does

In the five lessons before this one, the compiler and cargo knew the answer. Here you look at **code that compiles, has no warnings, and gives the right result on your own computer.** Whether it can be released is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | Pick, among implementations or docs that give the same output, the one that fits the requirements, and say why |
| Review | Write review comments on code an AI prepared |
| Design | Choose a procedure and a version number instead of code |

Answers are assessed against a rubric. A correct pick whose reasons do not connect to the requirements gets partial credit.

## The viewpoint of this chapter: what you saw is one build

What `cargo run` and `cargo test` confirmed is **the result of building the current code once, on your computer, with the dev profile.** Once a crate is released, the code is used under other conditions.

| What you checked | What happens to users |
|---|---|
| built with the dev profile | they build with the release profile. `debug_assert!` and overflow checks are gone |
| called it from inside the crate | they call from outside the crate, using only what is `pub`, only through public paths |
| read the source | they read only the docs, and trust the examples in them |
| can fix it in the next commit | a published version does not change. A fix needs a new number |

rustc and cargo do not check the following.

| Not checked | Example | Does it pass? |
|---|---|---|
| whether the check exists in release too | a caller's input is checked with `debug_assert!` | yes |
| whether the sentences in the docs are true | prose outside code blocks. An example marked `ignore` | yes |
| whether only what you meant to offer is public | an internal module is `pub mod` | yes |
| what is inside the uploaded files | a key written in the source | yes |
| whether the number fits the change | a breaking change given a patch number | yes |

So before releasing, ask these.

| Question | What to look at |
|---|---|
| Is it the same when built with release? | `debug_assert!`, `cfg!(debug_assertions)`, any `+` or `*` that can overflow |
| What checks the caller's input? | Checks on values passed in have to be `if` and `Result`. `debug_assert!` is for confirming internal assumptions |
| Do the examples in the docs run? | Is a code block marked `ignore`, `no_run` or `text`? The `ignored` count in `cargo test` |
| Do the docs say what the signature cannot? | When it panics, when it is `Err`, rounding and units |
| What is public? | `pub mod`, `pub fn`, `pub` fields. Write out every path a user can use |
| Is there a secret in the uploaded files? | keys, tokens, passwords, internal addresses |
| Does the code of a user who receives this change compile as it is? | If not, an incompatible version number is needed |

Code in this chapter is tested with **conditions your own build does not touch.**

| What to try | What it reveals |
|---|---|
| run with `--release` | checks that disappear, overflow that quietly gives a wrong value |
| pass input beyond the limit | whether there is a check, and what comes back |
| read the doc test lines of `cargo test` | examples that are `ignored`, examples that fail |
| use it from outside the crate: a doc example, or the `main` of another crate | private paths, a missing `pub use` |
| look at `cargo package --list` | the list of files that would be uploaded |

## What can be taken back and what cannot

How strict review has to be follows from the cost of taking something back.

| What was done | How to take it back |
|---|---|
| committed | fix it in the next commit |
| published a version | there is no way. It cannot be overwritten and the code stays. You can only release a new version |
| yanked a version | `cargo yank --undo`. A yank only stops new `Cargo.lock` files from picking the version, and deletes no code |
| offered something as public API | it can be removed only by releasing an incompatible version |
| uploaded a secret | there is no way. Revoke the secret and issue a new one |

A version number is a promise. A user who wrote `parcel = "1.4"` receives 1.4.3 and 1.5.0 on `cargo update`, and does not receive 2.0.0.

| Change | Users' code | Number |
|---|---|---|
| fixed a bug, signature unchanged | compiles as it is | patch |
| added a public function | compiles as it is | minor |
| added a variant to a public enum | a `match` covering every case breaks | major |
| added a field to a struct whose fields are all public | code that builds the struct directly breaks | major |
| changed a signature. Removed or renamed a public item | breaks | major |

In 0.x the middle number plays the part of major. Going from 0.1.0 to 0.2.0 is an incompatible change.

## The three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say what happens under which condition. "It uses `debug_assert!`" alone is weak. "The check on line 37 is absent from release builds. Users of this crate run release builds, so `135000` goes out for 45,000 g" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | gives a wrong result in users' builds, or skips a check it has to make. Or cannot be taken back once published |
| minor | behaves correctly now, but makes later change hard or confuses users |
| nit | style. It can be released without fixing |

## Do not make claims you have not checked

The following are not problems in this chapter's code.

- A `//!` at the very top of a file documents the crate as a whole. There is no reason to change it to `///`.
- A `pub use` may sit above the `mod`. The items of a module see each other whatever order they are written in.
- `pub use` does not make a second type. It only gives the same item one more path.
- A doc example that starts with the crate's name, as in `parcel::fee`, is right. A doc test is compiled outside the crate.
- `debug_assert!` is not always wrong. Used to confirm, during development, an assumption the function itself guarantees, it is used correctly. What is wrong is trying to stop a caller's input with it.
- A `+` that cannot overflow, because the requirements fix the range of the values, is not a problem. It becomes one where the caller decides the range.

Write a claim after running the code to see what really differs between dev and release. If you are not sure, write it as a question. Grading in this lesson also counts wrong claims separately.

## Checklist for this chapter

- **Profile.** Are the results and the checks the same when built with release? Is a `debug_assert!` guarding a caller's input?
- **Overflow.** Is a value whose size the caller decides computed with `+` or `*`? Does the type show what happens on overflow?
- **Docs.** Are the promises the signature cannot make written down? Do the examples run? Are the values in the examples right?
- **Public API.** Is only what you meant to offer `pub`? Are the paths users take tidied with `pub use`?
- **Secrets.** Is there no key or token in the files that get uploaded?
- **Version.** Does the code of a user who receives this change compile as it is? Are compatible and incompatible changes kept out of one release?
- **Procedure.** Did you check on the premise that publishing cannot be taken back? Did you avoid expecting a yank to delete anything?
