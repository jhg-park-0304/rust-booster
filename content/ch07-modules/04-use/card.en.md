## The model in one line

**`use` creates one name in the module where it is written. With `pub` in front, that name is visible from outside too.**

## What use does

```rust
use crate::format::money;   // this module now has a name `money`
```

- It reads no file. It only names something already in the module tree.
- It works **only inside the module where it is written**: not in the parent, not in the children, not in other files.
- The path of a `use` is read by the same rules as any path. Without `crate::`, `super::` or `self::`, it starts at the current module.
- It gives no access to private items. What you cannot see, you cannot bring in.

## Reading the shapes

| Code | Names created in this module |
|---|---|
| `use a::b::f;` | `f` |
| `use a::b;` | `b`; call it as `b::f()` |
| `use a::b::{f, g};` | `f`, `g` |
| `use a::b::{self, f};` | `b`, `f` |
| `use a::b::f as g;` | `g`; no `f` is created |
| `use a::b::*;` | every public name of `b` (a glob) |
| `use a::{b::f, c::{g, h}};` | `f`, `g`, `h` |

Braces mean the path in front is shared. When they span several lines, go up to the line where the braces open and join the pieces.

## From a name in a body to its definition

1. Look at the name in the body. If it has a path (`a::f`), look at the first piece.
2. In the same file, find the line that defines that name or the `use` line that creates it.
3. Read the path of the `use` line by following `mod` declarations.
4. If the file you arrive at has no definition but a `pub use`, follow that path once more.

If step 2 finds nothing, it is one of three things.

- A `use something::*;` brought it in.
- The language provides it by default: `Option`, `Some`, `Result`, `String`, `Vec`, `println!` and so on.
- The first piece of the path is the name of another crate: `std`, or a name listed under `[dependencies]` in `Cargo.toml`. The lesson "Following a path across crates" covers these.

## The same name twice

One module cannot hold two of the same name. If both are needed, rename one with `as`, or bring in the parent modules and tell them apart as `circle::area` and `square::area`.

The conventions:

| Bringing in | Convention | Example |
|---|---|---|
| a function | stop at the parent module | `use std::fs;` then `fs::read_to_string(...)` |
| a struct or enum | the name itself | `use std::collections::HashMap;` |

## pub use: re-exports

```rust
// src/lib.rs
mod pretty_printer;                    // a private module
pub use pretty_printer::PrettyPrinter; // only the name is public, at the root
```

Code outside writes `bat::PrettyPrinter`. It cannot write `bat::pretty_printer::PrettyPrinter`.

- **The path users write is separated from the file layout.** Files can move; fix the `pub use` line and users' code stays as it is.
- The reader has one more step to follow. When the root file has no definition, look for a `pub use` line.
- `pub use` creates no access either. A private function cannot be exported with `pub use`.

## Reviewer's checkpoints

- **A new `use ...::*;`.** Names in the body can no longer be found as text. Outside places like `use super::*;` in a test module, ask for the names to be spelled out.
- **A name changed with `as`.** The name in the body differs from the name at the definition. Check whether the reason is a clash or mere taste.
- **Common names such as `Result` and `Error`.** Check in the `use` lines whether it is the standard library's or an alias the crate defines.
- **A `pub use` added to a library's root.** The public API grew. Check that it was meant to.
- **`pub mod` and `pub use` both exporting the same thing.** One type gets two paths.
- **A `use` line copied from another file.** If it does not start with `crate::`, its meaning changes.
