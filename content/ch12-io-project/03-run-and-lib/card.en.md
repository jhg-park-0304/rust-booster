## The one-line model

**When failure travels up to `main` as a value, one place decides how to report it and which exit code to end with. When the value that arrives is thrown away, the failure disappears.**

## `run` returns a `Result`

The rest of the work moves into `run`, and `expect` becomes `?`.

```rust
fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    println!("With text:\n{contents}");

    Ok(())
}
```

| Part | How to read it |
|---|---|
| `Result<(), ...>` | There is no value to return on success. It only reports that it succeeded |
| `Box<dyn Error>` | Holds any type that implements the `Error` trait. It does not fix in advance which kind of error may occur |
| `?` | On an `Err`, ends the function here, carrying that error. It does not panic |
| `Ok(())` | Reaching the end is success. Without this line the function would return `()` and would not compile |

## `main` receives that value

```rust
if let Err(e) = run(config) {
    println!("Application error: {e}");
    process::exit(1);
}
```

`Config::build` was handled with `unwrap_or_else`, and this uses `if let`. `build` has a `Config` to take out on success. `run` has only `()` to take out, so only the failing case needs looking at.

## If nobody receives it

When nobody looks at the `Result` that `run` returns, the program fails and ends quietly.

| Written in `main` | Compiles | When the file is missing |
|---|---|---|
| `run(config);` | Yes, with the **warning** `unused Result that must be used` | no message, exit code **0** |
| `let _ = run(config);` | Yes, with no warning | no message, exit code **0** |
| `if let Err(e) = run(config) { ... exit(1) }` | Yes | a message, exit code 1 |

With `expect`, a failure at least showed as a panic. Changing it to `?` without receiving the result in `main` makes things worse than before. Exit code 0 tells the shell script or CI job that called the program "it worked".

## Splitting into `src/lib.rs`

The code that does the program's work moves into a library crate, and `main.rs` only calls it.

```text
minigrep
├── Cargo.toml
└── src
    ├── lib.rs      pub fn search(...)
    └── main.rs     use minigrep::search;
```

- `src/lib.rs` and `src/main.rs` are **two different crates**. The binary crate refers to the library crate by the package name: `use minigrep::search;`
- It is used from another crate, so it needs `pub`. The rule is the one from chapter 7.
- The reason for the split is testing. As chapter 11 showed, functions of a binary crate cannot be called from `tests/`, and `main` is hard to test directly. A function in `lib.rs` is tested by giving it arguments and checking what it returns.

The Book leaves four responsibilities in `main`.

| The job of `main` | In this program |
|---|---|
| Calling the command line parsing logic with the argument values | `Config::build(&args)` |
| Setting up any other configuration | reading an environment variable (12.5) |
| Calling a `run` function | `run(config)` |
| Handling the error if `run` returns an error | printing the message, `process::exit(1)` |

A `main` this small can be checked by reading it. All logic that needs testing then lives where it can be tested.

## The reviewer's checkpoints

- **Is a call to a function that returns a `Result` dropped at the end of a statement?** Look for `run(config);` and `let _ = ...`. The warning may be switched off, or silenced with `let _`.
- **Is the exit code 0 after a failure?** Printing a message and ending as a failure are two separate things. Check for `process::exit(1)`.
- **Does library code end the program by itself?** A `process::exit` or `panic!` inside `lib.rs` takes the choice away from the caller and makes testing hard.
- **Is there logic left in `main`?** A condition or a loop in `main` is a part that is not tested.
- **`{e}` or `{e:?}`.** Text shown to a user takes `{e}`, the `Display` form. `{e:?}` shows the internals, such as `Os { code: 2, kind: NotFound, ... }`.
