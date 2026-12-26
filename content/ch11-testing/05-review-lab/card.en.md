## What this lesson does

In the four lessons before this one, `cargo test` knew the answer. Here you look at **code that compiles and whose tests all pass.** Whether those are good tests has to be judged by a person, against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two tests checking the same thing, pick the one that fits the requirements and say why |
| Review | write review comments on a function and its tests, both written by an AI |
| Design | before implementing, choose where the tests go and how |

Answers are assessed against a rubric. A correct choice whose reason does not connect to the requirements earns partial credit.

## This chapter's angle: read what the green checked

Ask an AI to "write tests too" and tests appear, and they pass. The same author wrote the code and the tests with the same understanding. If the code misread the requirements, the tests misread them in the same direction.

`cargo test` checks **that a test did not panic.** It does not check **that the test checked anything.**

| Tests that pass without checking | Example |
|---|---|
| no assert | calls the function and only prints with `println!` |
| passes for another reason | `#[should_panic]`, and the setup code panics first |
| does not run | `#[ignore]`, a name filter, outside the target chosen with `--test` |
| an expected value copied from the implementation | `assert_eq!(f(a, b), a * b + 3_000)` |
| stays away from the boundary | "50,000 or more", and only 60,000 and 3,000 are tried |

So when reading a test, ask these questions.

| Question | What to look at |
|---|---|
| What has to be wrong for this test to fail? | if the answer is "nothing", it checks nothing |
| Where did the expected value come from? | worked out by a person from the requirements, or the same formula as the implementation |
| Is there a test at each boundary in the requirements? | for "or more": exactly that value, and the one just below |
| When it fails, does the output point to the cause? | the test name, `left` and `right`, the panic message |
| Does it actually run? | `#[ignore]`, the command in CI |

The code in this chapter is tested by **breaking the implementation on purpose.** It is the surest way to assess tests.

| Try this | If the tests are good |
|---|---|
| change `>=` to `>` | the boundary test fails |
| delete the line that applies the discount | the discount test fails |
| delete the check that rejects an input | the `should_panic` test fails |
| run the switched-off tests with `--include-ignored` | they pass |

If everything is still green after breaking it, those tests are not checking that behaviour.

## Three parts of a good review comment

1. **Where.** Point at the test name and the line.
2. **Why.** Say what goes unchecked. "There is no assert" alone is weak. "This test passes even with a 0% discount. No test at all checks the 10% discount in the requirements" is a reason.
3. **How.** Give a concrete alternative. Best of all, write the input and the expected value.

**Naming one change to the implementation** that the tests miss makes a comment much stronger, for example "with `>` on line 9 everything still passes".

## Severity

| Level | Meaning |
|---|---|
| major | a requirement goes unchecked, or a test is hiding a bug |
| minor | it does check, but it is brittle or makes the cause hard to find when it fails |
| nit | style. Mergeable without the fix |

## Do not write unchecked claims

Test code is a place that is easy to read with habits from other languages. The following are not problems in Rust.

- `use super::*;` inside `mod tests` is the convention. Advice against glob imports does not apply here.
- The two arguments of `assert_eq!` have no set order. Failure output labels them `left` and `right`, not `expected` and `actual`.
- A unit test calling a private function is allowed and common.
- `unwrap()` inside a test is fine. If it fails it panics, and a panic is that test failing.
- Code inside `#[cfg(test)]` is not part of what `cargo build` produces.

Write a claim after following which values really reach which line in that test. If you are not sure, write it as a question. Grading in this lesson counts wrong claims separately too.

## This chapter's checklist

- **Asserts.** Does every test have one? Is it a test that asks you to look at a `println!` by eye?
- **Expected values.** A literal, or the implementation computed again?
- **Boundaries.** The value where `>` and `>=` part ways, empty input, 0.
- **`#[should_panic]`.** Is there an `expected`? Does it panic on the intended line?
- **`#[ignore]`.** Is a reason written down? Does it pass when run?
- **Scope of one test.** Are independent rules bundled into one test? Does the name state the rule?
- **Brittleness.** Is it comparing `{:?}` output or a whole error sentence instead of the value it wants to check?
- **Place.** Internals in unit tests, the flow of the public API in `tests/`. Did `pub` grow because of a test?
- **Independence.** Does it share a file, an environment variable or the running order with another test?
