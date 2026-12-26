## The model in one line

**A crate is what rustc compiles in one go, starting from one root file; a package is the crates that one `Cargo.toml` groups.**

## Terms

| Term | Meaning |
|---|---|
| crate | what rustc compiles in one go |
| crate root | the file rustc starts reading from; one per crate |
| binary crate | a crate that becomes an executable; its root must have `fn main` |
| library crate | a crate other crates use; it has no `main` |
| package | one `Cargo.toml` and the crates it groups: at most one library, any number of binaries |

rustc does not compile a directory. It is given one root file and reads on from there. Which file is a root is decided by Cargo.

## Places that are crate roots

Cargo treats files at these places as crate roots. Nothing has to be written in `Cargo.toml`.

| Place | Crate |
|---|---|
| `src/main.rs` | an executable named after the package |
| `src/lib.rs` | the library, named after the package |
| `src/bin/name.rs`, `src/bin/name/main.rs` | an executable called `name` |
| `examples/name.rs` | an example; one file is one crate |
| `tests/name.rs` | an integration test |
| `build.rs` | the build script, run before the package is compiled |

Writing it in `Cargo.toml` allows other places.

```toml
build = "build/main.rs"

[[bin]]
name = "rg"
path = "crates/core/main.rs"
```

## Several crates in one package

```text
bat/
├── Cargo.toml              name = "bat", build = "build/main.rs"
├── build/main.rs           root of the build script
├── examples/simple.rs      root of an example crate
└── src/
    ├── lib.rs              root of the library crate `bat`
    └── bin/bat/main.rs     root of the executable `bat`
```

- Each crate is compiled separately.
- The executable, each example and the build script have a `fn main` of their own. The library has none. Several `main` functions in one repository is nothing unusual.
- The library crate is named after the package. Other crates call the library by that name: `bat::PrettyPrinter`.
- A file that is not a root becomes part of a crate only when the root leads to it. How it does so is the subject of 7.2.

## Finding where an unfamiliar repository starts

1. Open the top-level `Cargo.toml`. The `name` under `[package]` is the package name.
2. Where `build`, `[lib]` or `[[bin]]` give a file path, that file is a root.
3. Crates with no such line are found at the conventional places.
4. In the root of the executable, find `fn main`. The program starts there.

A `[workspace]` in `Cargo.toml` means a repository with several packages. The lesson "Following a path across crates" covers it.

## What a reviewer checks

- **Which crate does this file belong to?** Crates in the same repository are still compiled separately. Fixing one does not change the other.
- **A PR that changes `build.rs`.** The build script runs on the machine of whoever builds, before the package is compiled. It can read and write files and run commands, so read it with more care than other code.
- **A PR that changes `[[bin]]` or a `path`.** The program's starting point has moved to another file.
