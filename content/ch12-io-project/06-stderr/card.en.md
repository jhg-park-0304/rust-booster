## The one-line model

**Only the program's results go to stdout. Words meant for a person go to stderr. Whether it worked is told by the exit code.**

Each of the three has a different receiver.

| What it leaves | Receiver | Taken by `>` and `\|` |
|---|---|---|
| stdout | a file, the next program | yes |
| stderr | the person at the terminal | no. It stays on the screen |
| exit code | the shell, scripts, CI | does not apply |

```text
$ cargo run -- to poem.txt > output.txt
```

`>` sends **stdout only** to the file. stderr still comes out on the terminal. So an error message written with `println!` shows nothing on the screen and lands inside the result file.

## Who writes where

| What writes | Channel |
|---|---|
| `println!`, `print!` | stdout |
| `eprintln!`, `eprint!` | stderr |
| `dbg!` | stderr |
| a panic message | stderr |
| the `Error: ...` printed when `main` returns an `Err` | stderr |

The fix is one macro name.

```rust
let config = Config::build(&args).unwrap_or_else(|err| {
    eprintln!("Problem parsing arguments: {err}");
    process::exit(1);
});

if let Err(e) = run(config) {
    eprintln!("Application error: {e}");
    process::exit(1);
}
```

The code that reports errors sits in two places in `main`, so there are only two places to change. That is what the restructuring in 12.3 bought.

## How it ends, and the exit code

| How it ends | stderr | Exit code |
|---|---|---|
| `main` runs to its end | only what was written | 0 |
| `process::exit(n)` | only what was written | `n` |
| a panic | the panic message | 101 |
| `main` returns `Err(e)` | `Error: ` followed by the `Debug` form of `e` | 1 |

**Writing a message and ending as a failure are two separate things.** If an error is reported with `eprintln!` and `main` then simply ends, the exit code is 0. A person sees the message and knows it failed. The next command chained with `&&`, and CI, see only the exit code.

```text
$ minigrep to poem.txt > output.txt && upload output.txt
```

If `minigrep` fails and still ends with 0, `upload` uploads an empty file.

## stderr is not for errors only

Progress, summaries and warnings, **everything said that is not a result**, goes to stderr. A line such as `Searching for to` or `2 lines found` written with `println!` gets mixed into the result file, and the next program that consumes the output reads it as a matching line. cargo writes `Compiling ...` and `Finished ...` to stderr for the same reason.

## The reviewer's checkpoints

- **Is an error message leaving through `println!`?** Look for a `println!` holding words such as `Error`, `failed` or `could not`.
- **Does every failing path end with a non-zero exit code?** Check that `eprintln!` is followed by `process::exit(1)` or `return Err(...)`.
- **Is anything that is not a result mixed into stdout?** Progress lines, summary lines, debug output.
- **Are results going to stderr?** The opposite mistake exists too. Results written with `eprintln!` leave the file from `>` empty.
- **If `main` returns a `Result`, is the shape of the message acceptable?** It comes out in `Debug` form, like `Error: "not enough arguments"`.
