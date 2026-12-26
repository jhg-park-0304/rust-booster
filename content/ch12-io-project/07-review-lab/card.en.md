## What this lesson does

In the six lessons before this one, cargo knew the answer. Here you look at **a command-line program that compiles and gives the right result when you run it once.** Whether it is a good command-line tool has to be judged by a person, against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two implementations that print the same thing, pick the one that fits the requirements and say why |
| Review | write review comments on a command-line tool written by an AI |
| Design | before implementing, choose how to treat arguments, environment variables and errors |

Answers are assessed against a rubric. A correct choice whose reason does not connect to the requirements earns partial credit.

## This chapter's angle: read the runs nobody tried

Ask an AI to "make a tool like grep" and a program comes out, and running the example command prints the right lines. That one run is the case where **every argument is there, the file exists, the environment variable is set, and a person is looking at a terminal.**

The outside of a command-line tool is wider than a function signature.

| What comes in | What goes out |
|---|---|
| arguments (`env::args`) | stdout |
| environment variables (`env::var`) | stderr |
| files, the current directory | the exit code |

A review changes these six one at a time and reads, in the code, "what happens on this run?"

| A run nobody tried | Where to look in the code | A common result |
|---|---|---|
| no arguments | `args[1]`, `args[2]` | a panic with index out of bounds, exit code 101 |
| one argument too many | the length check | silently ignored |
| a missing file | the `Result` of `read_to_string` | a panic from `unwrap`, or a message through `println!` and an exit with 0 |
| no environment variable | the `Result` of `env::var(...)` | a panic from `unwrap` |
| the variable set to `0` or to nothing | `is_ok()`, or a comparison of the value? | the opposite of what the requirements say |
| `> out.txt` | every `println!` | errors and progress messages mixed into the file |
| `&& next` | how it ends after a failure | it failed and the next command still runs |

In a tool written in Python, `argparse` and the traceback take care of several of these. In a tool written with only Rust's standard library, every one of them has to be visible in the code. What is not in the code is not handled.

## Structure is under review too

The structure from 12.3 is not a matter of taste. Each part has a reason.

| Structure | What it buys |
|---|---|
| `Config::build` returns a `Result` | a user's mistake is reported with a message, not a panic. A test can check the `Err` |
| `run` returns a `Result` | errors are reported in one place, `main` |
| `search` lives in `lib.rs` and returns a value | it is tested without running the program. Whether to print or to count is the caller's decision |
| `main` is thin | the code that cannot be tested is short enough to check by eye |

A program with everything in one `main` behaves the same, and the only way to test it is to run the program.

## The three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say which run does what. "It uses `unwrap`" alone is weak. "On an everyday run with `IGNORE_CASE` not set, line 9 panics. The example command set the variable, so it did not show" is a reason.
3. **How.** Give a concrete alternative.

**Writing down one command line** makes a comment much stronger, as in `cargo run -- to nofile.txt > out.txt && echo ok`. The reader can run it and see.

## Severity

| Level | Meaning |
|---|---|
| major | a run the requirements cover panics, or ends on the wrong channel or with the wrong exit code |
| minor | it behaves correctly, but the structure makes it hard to test or change |
| nit | style or a small waste. Mergeable without the fix |

## Do not write unchecked claims

The following are not problems in this chapter's programs.

- Skipping `args[0]` and reading from `args[1]` is right. `args[0]` is the name of the program.
- Cloning the arguments is fine. It happens once, at startup, for two short strings. The Book accepts this cost too, for simplicity.
- Reading the whole file with `fs::read_to_string` is fine unless the requirements mention large files.
- `env::var(...).is_ok()` not looking at the value is the right behaviour when the requirement is "if it is set".
- `process::exit(1)` inside `main` is fine. What is a problem is `process::exit` inside a library function.

Write a claim after following which values reach which line on that run. If you are not sure, write it as a question. Grading in this lesson counts wrong claims separately too.

## This chapter's checklist

- **Arguments.** Is the length checked? When some are missing, does it explain the usage, or panic?
- **Environment variables.** What happens when one is absent? Do the requirements say "set", or "has the value 1"?
- **Files.** Does a failed read travel up to `main` as a `Result`?
- **stdout.** Do only results leave through it? No progress messages or summary lines mixed in?
- **stderr.** Do error messages leave through `eprintln!`?
- **Exit code.** Does every failing path end with a non-zero value?
- **Panics.** Is there a place where a user's mistake leads to a panic?
- **Structure.** Can the search logic be tested without running the program? Are the function that prints and the function that computes separate?
- **Precedence.** When an argument and an environment variable are both there, is it decided which one wins?
