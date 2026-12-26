## The one-line model

**The function that reads the arguments returns its failure as a `Result`, and `main` decides how to tell the user about it.**

Up to 12.2, `main` reads the arguments, reads the file and prints, all by itself. The Book names four problems with that `main`.

| Problem | The fix |
|---|---|
| `main` does several jobs | one function per job |
| configuration values such as `query` and `file_path` are mixed in with other variables | group them in one struct |
| the error message does not say what went wrong | return the reason for the failure |
| error handling is scattered | handle errors in one place |

This lesson covers the first three. The fourth is the next lesson.

## Four steps

The same code changes four times. Each step changes one thing.

| Step | Shape | What changed |
|---|---|---|
| 1 | `fn parse_config(args: &[String]) -> (&str, &str)` | reading the arguments moved out of `main` |
| 2 | `fn parse_config(args: &[String]) -> Config` | the two values got names, and `Config` owns them |
| 3 | `Config::new(args: &[String]) -> Config` | the function that makes a `Config` belongs to `Config` |
| 4 | `Config::build(args: &[String]) -> Result<Config, &'static str>` | failure is returned as a value |

```rust
struct Config {
    query: String,
    file_path: String,
}

impl Config {
    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }

        let query = args[1].clone();
        let file_path = args[2].clone();

        Ok(Config { query, file_path })
    }
}
```

**Why `build` and not `new`.** By convention `new` is the name of a function that cannot fail. A constructor named `new` that can fail leaves its callers not expecting a `Result`.

## Why `clone`

`Config` owns its `String`s. `args` is a borrowed slice, so a `String` cannot be taken out of it. There are two ways out.

| Way | What it costs |
|---|---|
| `args[1].clone()` | two strings are copied once |
| let `Config` hold `&str` | it becomes `Config<'a>`, and the lifetime spreads through the code |

The Book picks `clone`. The cost is copying two short strings once at startup, and what it buys is simpler code. `clone` is not always the wrong choice. Chapter 13 does the same job without the copy, using iterators.

## The side that reports the failure

```rust
let config = Config::build(&args).unwrap_or_else(|err| {
    println!("Problem parsing arguments: {err}");
    process::exit(1);
});
```

| Part | How to read it |
|---|---|
| `unwrap_or_else(...)` | on `Ok`, takes the value out. On `Err`, runs the closure with the error |
| `\|err\| { ... }` | a closure. The `"not enough arguments"` inside the `Err` arrives as `err` |
| `process::exit(1)` | ends the program on the spot with exit code 1. It does not return |

The closure has to produce a `Config`, and it produces no value. It compiles anyway because `process::exit` never returns, and an expression that never returns fits where any type is expected.

## Three endings when an argument is missing

| Code | What the user sees | Exit code |
|---|---|---|
| `&args[2]` | `index out of bounds: the len is 2 but the index is 2` | 101 |
| `panic!("not enough arguments")` | `thread 'main' panicked at src/main.rs:20:13:`, then `not enough arguments` on the next line | 101 |
| `Err("not enough arguments")` and `process::exit(1)` | `Problem parsing arguments: not enough arguments` | 1 |

A panic speaks **to the programmer**. It comes with a source location and a note about backtraces, and it reads as "this code has a bug". Leaving out an argument is not a bug. It is a mistake a user can make. So it is returned as a `Result`, reported in words the user can read, and ended with an exit code that means failure.

## The reviewer's checkpoints

- **Does the count that is checked match the slots that are read?** Reading `args[2]` needs `args.len() < 3` filtered out. Counting without `args[0]` leaves the check one short.
- **Does a mistake the user can make cause a panic?** Look for `panic!`, `unwrap`, `expect`, and indexing with no check.
- **Is the exit code 0 after a failure?** If the code prints a message and `main` simply ends, the exit code is 0.
- **Can a function named `new` fail?** Then it should return a `Result` and be renamed.
- **Look at the value before flagging a `clone`.** One copy of two short strings at startup is not something to fix.
