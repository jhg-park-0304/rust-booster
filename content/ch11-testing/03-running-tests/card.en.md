## The one-line model

**`ok` means "none of the tests that ran failed".** How many ran is told by the numbers next to `ok`. The two have to be read together.

```text
test result: ok. 2 passed; 0 failed; 1 ignored; 0 measured; 3 filtered out
```

| Number | Meaning |
|---|---|
| `passed` | ran and passed |
| `failed` | ran and failed |
| `ignored` | not run, because it is marked `#[ignore]` |
| `filtered out` | not run, because it did not match what the command asked for |

The line above says that two of six tests were checked. Whether the other four pass is something this run does not say.

## The two halves of the command

The arguments after `cargo test` are split in two by `--`.

```text
cargo test <for cargo> -- <for the test binary>
```

| Command | Tests that run |
|---|---|
| `cargo test` | all without `#[ignore]` |
| `cargo test add` | those with `add` in their name |
| `cargo test -- --ignored` | **only** those marked `#[ignore]` |
| `cargo test -- --include-ignored` | all of them, the `#[ignore]` ones included |
| `cargo test -- --show-output` | the same tests. Output of passing tests is shown too |
| `cargo test -- --test-threads=1` | the same tests, one at a time |

## Choosing by name

`cargo test add` asks whether `add` occurs in the test's **full name**. The full name includes the module path.

| Full name of the test | `cargo test add` | `cargo test parse` |
|---|---|---|
| `tests::add_small` | runs | skipped |
| `tests::sub_after_add` | runs. `add` is in the middle of the name | skipped |
| `parse_tests::plain` | skipped | runs. `parse` is in the **module name** |
| `tests::Add_big` | skipped. Case matters | skipped |

Matching no test at all is not an error. The output is `running 0 tests` and `test result: ok`, and the command ends in success.

## `#[ignore]`

```rust
#[test]
#[ignore]
fn below_three_thousand() { ... }
```

A test marked `#[ignore]` is compiled but not run by default. Its result line says `ignored`. It is meant for keeping slow tests out of the usual run. `#[ignore = "reason"]` records why.

A test that does not run cannot fail either. Whether a switched-off test passes today is known only by running it with `--ignored`.

## Only failing tests show their output

A `println!` inside a test is captured. The output of a passing test is thrown away, and only the output of a failing test appears, in its failure report.

```text
---- tests::below_twenty stdout ----
checking below 20

thread 'tests::below_twenty' panicked at src/lib.rs:30:9:
```

To see the output of passing tests as well, use `cargo test -- --show-output`.

## Tests run at the same time

`cargo test` runs several tests at once on several threads. The order is not fixed. So tests must not lean on each other.

| What tests share | What happens |
|---|---|
| a file of the same name | one test reads or deletes it while another is writing |
| an environment variable, the current directory | one test changes it and another sees the changed value |
| state that another test set up first | it passes only on the days that test ran first |

`--test-threads=1` runs the tests one by one and hides such failures. It does not remove the cause. The fix is to give every test its own file and its own values.

## Reviewer's checkpoints

- **Read the numbers next to `ok`.** `0 passed` or a large `filtered out` means that almost nothing was checked.
- **Is there a filter in the CI command?** A CI that runs only `cargo test add` does not check the other tests. With one letter wrong it runs zero tests and succeeds.
- **Why is the `#[ignore]` there?** Left out for being slow and switched off for failing are different things. A test switched off for failing is a record of a bug to fix.
- **Does the suite need `--test-threads=1`?** Then the tests share something. Find out what.
- **`println!` in a test.** It is not shown when the test passes. Checking output by eye is not a test.
