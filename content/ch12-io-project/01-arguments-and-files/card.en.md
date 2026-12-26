## The one-line model

**The arguments a program gets are a list of strings. The first slot is the program itself, and how many slots there are is decided by whoever runs it.**

```text
$ cargo run -- needle haystack
```

| Slot | Value | Who decides it |
|---|---|---|
| `args[0]` | `target/debug/minigrep` | The operating system: the path the program was started by |
| `args[1]` | `needle` | The user |
| `args[2]` | `haystack` | The user |

What comes before `--` is for cargo. What comes after is for the program you built.

## The code that reads them

```rust
use std::env;

let args: Vec<String> = env::args().collect();
let query = &args[1];
let file_path = &args[2];
```

| Part | How to read it |
|---|---|
| `env::args()` | An iterator that hands out the arguments one at a time |
| `.collect()` | Gathers them into a collection. `collect` cannot decide **which** collection, so `Vec<String>` has to be written |
| `&args[1]` | Borrows the second slot. If there is no such slot, it **panics** |

All the compiler knows about the arguments is "several strings". How many and what they say is settled when the program runs.

- **How many.** If the user leaves one out, `args[2]` is a slot that does not exist. The code compiles, and the run panics.
- **Splitting into words.** The shell splits the arguments. With quotes, as in `"safe, fast"`, a value with a space is still one slot.
- **Type.** Typing `3` still gives the program a `String`. Using it as a number takes a `parse`, which can fail too.
- **Unicode.** `env::args()` panics on an argument that is not valid Unicode. A program that must accept those uses `env::args_os()`.

## Reading a file

```rust
use std::fs;

let contents = fs::read_to_string(file_path)
    .expect("Should have been able to read the file");
```

`fs::read_to_string` reads a whole file into one `String` and returns `Result<String, io::Error>`. A missing file, or one you may not read, is an `Err`.

**A relative path starts at the directory the program was run from.** It does not start where the source file is. `cargo run` starts the program in the top directory of the package, so `poem.txt` means the file next to `Cargo.toml`. A file inside `src/` opens only as `src/poem.txt`.

## The three things one run leaves behind

A run of a command line program has three results. The `Run?` problems of this chapter ask for all three.

| What it leaves | What it is | Who writes to it |
|---|---|---|
| stdout | The channel for the program's results | `println!` |
| stderr | The channel for words meant for a person | panic messages, `eprintln!`, `dbg!` |
| exit code | A number from 0 to 255 left when it ends | `0` for a normal end, `101` for a panic |

In a terminal, stdout and stderr show up mixed on the same screen. That they are two channels shows in 12.6, when the output is sent to a file.

A panic ends the program at that line. Lines already written with `println!` have gone out to stdout by then.

```text
Searching for the                     ← stdout, printed before the panic
In file poem.txt                      ← stdout

thread 'main' panicked at src/main.rs:14:10:        ← stderr
Should have been able to read the file: Os { code: 2, kind: NotFound, ... }
```

## The reviewer's checkpoints

- **Is the count checked before `args[n]`?** If not, a user who leaves out an argument sees `index out of bounds`.
- **Is `args[0]` being used as user input?** The first slot is the program path. Reading everything one slot too early is a common slip.
- **What is a file path relative to?** Opening a file that sits next to the source by a relative path fails when the program is run from another directory.
- **Who is the `expect` message written for?** A panic message comes with a source location. It is not what a user who mistyped a file name should be shown.
- **Is it fine to hold the whole file in memory?** `read_to_string` uses as much memory as the file is large. For a small tool that is enough.
