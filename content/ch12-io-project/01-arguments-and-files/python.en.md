`sys.argv` and `open` each have a counterpart. What differs is what a failure shows and how the program ends.

| To do this | Python | Rust |
|---|---|---|
| The argument list | `sys.argv`, a `list[str]` from the start | `env::args().collect()`, with the target type `Vec<String>` written out |
| The first slot | `sys.argv[0]` is the script path | `args[0]` is the path of the executable |
| Reading a missing slot | `IndexError`, a traceback, exit code 1 | a panic, exit code **101** |
| An argument as a number | `int(sys.argv[1])`, which raises `ValueError` | `args[1].parse::<u32>()`, which returns a `Result` |
| Reading a whole file | `open(path).read()`, which raises `FileNotFoundError` | `fs::read_to_string(path)`, which returns a `Result` |
| What a relative path is relative to | the directory it was run from | the directory it was run from |

**Where a failure shows.** In Python, when `open(path).read()` fails, the exception travels up by itself. The program stops without your writing anything. Rust's `read_to_string` returns a `Result`, and the code has to say what to do with it. `.expect(...)` says "if this fails, panic here". Because that choice is written in the code, a reviewer can point at it.

**Exit code.** A Python program that ends with an unhandled exception exits with 1. A Rust panic exits with 101. Neither is 0, so a shell and a CI system treat both as failures.

**Relative paths.** Python also starts from the directory the program was run from. If you are used to writing `Path(__file__).parent / "poem.txt"` to open a file next to the script, Rust gives you the same problem for the same reason.
