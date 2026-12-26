In Python an exception travels up without your writing anything. In Rust, both sending it up and receiving it are written in the code.

| The job | Python | Rust |
|---|---|---|
| Passing a failure up | write nothing | `?` |
| Receiving it at the top | `try: run(config)` `except Exception as e:` | `if let Err(e) = run(config)` |
| When it is not received | a traceback, exit code 1 | **nothing happens.** Exit code 0 |
| A type that takes any error | `Exception` | `Box<dyn Error>` |
| Separating logic from the entry point | a module and `if __name__ == "__main__":` | `src/lib.rs` and `src/main.rs` |

**The unreceived case is the opposite.** In Python, an unhandled exception stops the program. Passing over it quietly takes a deliberate `except: pass`. A Rust `Result` is only a value, so if nobody looks at it, it is simply dropped. `run(config);` does what `try: run(config)` `except Exception: pass` does in Python. The compiler tells you with the `unused Result` warning, and a warning does not stop the build.

**What `main()` returns.** The common Python idiom `sys.exit(main())` uses the number `main` returns as the exit code. A Rust `main` either calls `process::exit(1)` itself, or is declared as `fn main() -> Result<(), Box<dyn Error>>` and returns an `Err`. The second writes the error to stderr in `Debug` form and ends with exit code 1.

**`lib.rs` and `main.rs`.** The purpose is the same as putting the run code under `if __name__ == "__main__":` so that the rest can be imported: tests have to be able to import the logic and call it. The difference is that in Rust the two are different crates. `main.rs` can use only what is `pub` in `lib.rs`.
