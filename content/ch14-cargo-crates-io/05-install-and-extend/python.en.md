You already draw the same line in Python.

| What you want to do | Python | Rust |
|---|---|---|
| Add a library your code uses | `pip install requests`, `uv add requests` | `cargo add rand`, `[dependencies]` |
| Install a command line tool on your computer | `pipx install ruff`, `uv tool install ruff` | `cargo install ripgrep` |
| Where an installed tool goes | `~/.local/bin` | `~/.cargo/bin` |
| Add a subcommand to a tool | put `git-foo` on `$PATH` for `git foo` | put `cargo-foo` on `$PATH` for `cargo foo` |

`cargo install` corresponds to `pipx install`. It does not change a project's dependencies; it puts one program on your computer. No single command does both jobs, the way `pip install` does, so there is less to mix up.

**What you receive is different.** `pipx install` fetches Python source (or a wheel) into a virtual environment, and the Python interpreter reads it each time it runs. That computer needs Python. `cargo install` fetches source and **compiles it at the moment of installing**, making one machine-code executable. So installing takes time and needs the Rust toolchain, but the file it makes runs without Rust.

**That this compile is a release build is a trap Python does not have.** A Python tool runs the same code the same way whether you run it while developing or a user installs and runs it. A Rust tool is built with dev during development and with release when installed. The `debug_assert!` panic and the overflow panic you saw during development are not in the installed program.

**The subcommand scheme is the same as git's.** You may have seen `git foo` work because an executable called `git-foo` is on `$PATH`. cargo uses the same convention. The difference is in the arguments handed over: cargo passes the subcommand name along as the first argument, so `cargo-foo` has to skip it.

**No entry point is written down separately.** For a Python package to provide a command, `[project.scripts]` in `pyproject.toml` names it and its function. In Rust, a `src/main.rs` is the binary target, and the package name becomes the command name.
