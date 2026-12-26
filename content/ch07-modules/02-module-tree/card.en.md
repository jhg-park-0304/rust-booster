## The one-line model

**A crate is a module tree that starts from one root file. A file joins that tree only when a `mod` declaration points at it.**

## Terms

| Term | Meaning |
|---|---|
| crate | What rustc compiles in one go. It starts from one root file |
| crate root | That starting file: `src/main.rs` for a program, `src/lib.rs` for a library |
| module | A unit that groups names. The crate root is the topmost module, written `crate` in paths |

## How rustc finds files

rustc is handed the crate root and nothing else. Each time it meets `mod x;` it opens one more file. It does not scan directories to collect files.

```text
src/
├── main.rs          mod config;  mod server;
├── config.rs
├── server.rs        mod http;
└── server/
    └── http.rs
```

Where rustc looks depends on which file holds the `mod x;`.

| File that says `mod x;` | Where rustc looks |
|---|---|
| `src/main.rs`, `src/lib.rs` | `src/x.rs` or `src/x/mod.rs` |
| `src/a.rs` | `src/a/x.rs` or `src/a/x/mod.rs` |
| `src/a/mod.rs` | `src/a/x.rs` or `src/a/x/mod.rs` |

- **Exactly one** of the two places must hold a file. Both, or neither, is a compile error.
- A `.rs` file that no `mod` points at is not compiled. If it has errors, nobody tells you.

## Three ways to make a module

```rust
mod text {            // 1. On the spot. No file
    pub fn describe() -> String { String::from("text") }
}

mod shapes;           // 2. src/shapes.rs
                      // 3. or src/shapes/mod.rs
```

All three mean the same. The `shapes.rs` layout and the `shapes/mod.rs` layout can be mixed in one repository.

## `mod` and `use` do different jobs

| | What it does | Where it is written |
|---|---|---|
| `mod x;` | Reads a file and **creates** the module `x` in the tree | Once in the whole crate, in the parent module's file |
| `use a::b::c;` | **Gives a short name** to something already in the tree | In every file that wants it |

`use` reads no file. Without the `mod`, `use` has nothing to point at.

## Reading a path

In `benchmark::scheduler::Scheduler` only the last piece is an item; every piece before it is a module. Each module has one `mod` declaration.

A path that starts with `crate::` begins at the crate root, wherever the current file is.

## Finding a name in an unfamiliar repository

1. See where the path starts. `crate::` means the crate root.
2. Look for the line `mod name;` for the first module in the path.
3. Open the file according to the table above, based on **the file that line is in**.
4. Repeat 2 and 3 for the next piece, and look for the last piece inside the file you opened.

This is what an editor's go to definition does. If you can do it in your head, you can read code where the tool is missing, such as a diff on GitHub.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `mod x;` | Create a child module `x` and read its contents from a file |
| `mod x { ... }` | Create a child module `x` whose contents are inside the braces |
| `pub mod x;` | The same, and other modules may use `x` too (7.3) |
| `a::b::f()` | Call `f` inside module `b` inside module `a` |
| `crate::a::f()` | Start at the crate root and call `f` inside `a` |
| `use a::b::f;` | Let this file call `a::b::f` just `f` (7.4) |

## Reviewer's checkpoints

- **Did a new `.rs` file arrive with its `mod` declaration?** Without one, the file is not in the build.
- **Was a `mod` line removed while the file stayed?** The file left behind is dead code that is neither compiled nor tested.
- **Is `mod x;` in a file that is neither the crate root nor a `mod.rs`?** Check whether a child module was meant, or `use` was.
- **In a PR that moves a file, was the old file deleted?** With both `x.rs` and `x/mod.rs` present the crate does not compile.
- **Was a file guessed from its name?** Files with the same name can exist in several places. The evidence is the `mod` declaration.
