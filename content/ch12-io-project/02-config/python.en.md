In Python, most of what this lesson does is done for you by `argparse`. This lesson writes out by hand what `argparse` was doing.

| The job | Python | Rust (this lesson) |
|---|---|---|
| Grouping configuration values | `@dataclass class Config`, or an `argparse.Namespace` | `struct Config` |
| An argument is missing | `argparse` prints usage and an error and exits with code **2** | `Config::build` returns an `Err`, and `main` prints a message and calls `process::exit(1)` |
| Reporting failure | `raise ValueError("not enough arguments")` | `return Err("not enough arguments")` |
| Receiving failure | `try: ... except ValueError as err:` | `.unwrap_or_else(\|err\| { ... })` |
| Ending the program | `sys.exit(1)` | `process::exit(1)` |

**Where "this can fail" is visible.** `def build(args) -> Config` can raise `ValueError`, and the signature does not say so. A caller has to read the documentation or the body. `fn build(args: &[String]) -> Result<Config, &'static str>` says in its signature "this can fail, and when it does you get a string". The caller cannot use the `Config` without taking the `Result` apart.

**When it is not handled.** In Python, without an `except`, the exception leaves `main` and the program ends with a traceback. It becomes a program that shows a traceback for a user's mistake. In Rust, an `.unwrap()` in the same place makes a program that shows a panic message. They are the same mistake with the same fix: catch it and turn it into words the user can read.

**`sys.exit` and `process::exit`.** `sys.exit` raises `SystemExit`, so `finally` blocks run. `process::exit` ends the process on the spot. The `drop` of values still alive does not run. Called at the top of `main`, that causes no trouble.
