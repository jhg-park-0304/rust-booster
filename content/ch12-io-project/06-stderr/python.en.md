The channels belong to the operating system, so they are exactly the same as in Python. What differs is where things go by default.

| The job | Python | Rust |
|---|---|---|
| Write to stdout | `print(x)` | `println!("{x}")` |
| Write to stderr | `print(x, file=sys.stderr)` | `eprintln!("{x}")` |
| End as a failure | `sys.exit(1)` | `process::exit(1)` |
| An unhandled failure | a traceback to stderr, exit code 1 | a panic message to stderr, exit code 101 |
| Default output of `logging` | stderr | (the standard library has no logging) |

**Why this mistake shows less in Python.** A Python program reports most failures as exceptions. The traceback of an unhandled one goes to stderr by itself, and the exit code becomes 1 by itself. `logging` defaults to stderr too. Things come out right with no attention paid.

In Rust, once the code receives a `Result` and prints a message itself, both become manual: which channel to write to, and which exit code to end with. The most familiar macro is `println!`, so error messages drift to stdout, and without `process::exit(1)` the exit code is 0. It becomes the same code as Python's `except Exception as e: print(e)`, which also writes the message to stdout and ends with 0.

**`sys.exit("message")`.** In Python, giving `sys.exit` a string writes it to stderr and ends with exit code 1. The closest thing in Rust is `main` returning an `Err`, and then the message comes out in `Debug` form, as `Error: "message"`. To choose the wording, use `eprintln!` and `process::exit(1)`.
