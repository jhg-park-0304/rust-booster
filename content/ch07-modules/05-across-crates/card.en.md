## The model in one line

**`crate::` is the root of the crate that the file holding the line belongs to, and other crates are called by name. That name is written in the `Cargo.toml` of the package the file belongs to.**

This lesson takes what the four lessons before it taught beyond a single crate. Crates, packages and the places of crate roots were covered in 7.1. Two terms are added here.

| Term | Meaning |
|---|---|
| dependency | another package listed under `[dependencies]` in `Cargo.toml` |
| workspace | several packages built together; `[workspace]` in the top-level `Cargo.toml` |

The directory name `src/` means nothing in itself. `mod x;` looks for the file relative to **the directory that holds the root file**.

## A library and an executable in one package

```text
bat/
├── Cargo.toml            name = "bat"
└── src/
    ├── lib.rs            root of the library crate `bat`
    ├── config.rs         bat::config
    └── bin/bat/
        ├── main.rs       root of the executable crate
        └── config.rs     crate::config (of the executable)
```

- They are **different crates**. No `mod` joins them.
- The executable calls the library by the package name: `bat::config::Config`.
- In the executable, `crate::` is the executable's root. A module of the library cannot be reached as `crate::config`.
- The executable can use only what is `pub` in the library. `pub(crate)` stops at the library.
- Declaring the same file with `mod config;` in both `lib.rs` and `main.rs` compiles it twice. The `Config` of the two crates are **different types** that merely share a name, so a value of one cannot be passed to a function of the other.

## The first piece of a path

| First piece | Where to look |
|---|---|
| `crate`, `self`, `super` | inside the current crate |
| a name in the current module | inside the current crate: a `mod` declaration or a `use` line |
| the package's own name | the library root of the same package |
| `std`, `core`, `alloc` | the standard library |
| any other name | a dependency in the `Cargo.toml` **of the package the file belongs to** |

## Reading a dependency in Cargo.toml

```toml
[dependencies]
anyhow = "1.0.75"                                             # downloaded from crates.io
grep-matcher = { version = "0.1.10", path = "../matcher" }    # lives in this repository
```

- **The name.** `grep-matcher` in `Cargo.toml` is `grep_matcher` in code: `-` becomes `_`.
- **The place.** `path` is relative to the directory of that `Cargo.toml`. Without `path`, the source is outside the repository.
- **Only what is listed directly.** A dependency of a dependency cannot be called by name. To use it, list it in your own `Cargo.toml`, or go through a path that the crate in between exports again with `pub use` or `pub extern crate`.

## Opening an unfamiliar repository

1. Open the top-level `Cargo.toml`. If it has `[workspace]`, `members` is the list of packages.
2. Find the crate roots of each package: the fixed places, then `path` under `[lib]`, `[[bin]]` and `build`.
3. For the file you want to read, walk up the `mod` declarations to see which root it is under.
4. When the first piece of a path is a crate name, find the dependency in that package's `Cargo.toml`.
5. When the root you arrive at has no definition, look for a `pub use` or `pub extern crate` line.

## Reviewer's checkpoints

- **`mod` declarations for the same file in two roots.** The code is compiled twice and its types split in two. Keep it in the library and let the executable call it by the package name.
- **Logic that exists only in the executable.** `tests/` and other crates cannot use anything from a binary crate. Put logic that needs tests in the library.
- **A new dependency.** Which package's `Cargo.toml` got it? Other packages of the workspace cannot use that name.
- **A PR that moves code to another directory.** Did it move within one crate, or to another crate? In the second case, what used to be `pub(crate)` is no longer visible.
- **Files with the same name.** `config.rs`, `error.rs` and `util.rs` tend to exist once per crate. The first piece of the path tells you which crate's it is.

## In the Rust Book

The Book does not keep this lesson's material in one section.

- A library and an executable in one package: [the last part of 7.3](https://doc.rust-lang.org/book/ch07-03-paths-for-referring-to-an-item-in-the-module-tree.html#best-practices-for-packages-with-a-binary-and-a-library)
- Using a crate of another package: "Using External Packages" in [7.4](https://doc.rust-lang.org/book/ch07-04-bringing-paths-into-scope-with-the-use-keyword.html)
- Workspaces: [14.3 Cargo Workspaces](https://doc.rust-lang.org/book/ch14-03-cargo-workspaces.html)
