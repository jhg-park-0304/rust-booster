## The model in one line

**Read a path by where it starts, and check each piece separately for whether it may be used. Without `pub`, an item is visible only in its module and below.**

## Where a path starts

| The path begins with | It starts at |
|---|---|
| `crate::` | the crate root. Means the same thing in every file |
| `super::` | the parent module |
| `self::` | the current module |
| (nothing) | the current module, as if `self::` were written |

```text
crate
└── shop            src/shop.rs
    ├── cart        src/shop/cart.rs
    └── tax         src/shop/tax.rs
```

From `cart.rs`, the path to `rate` in `tax` is `crate::shop::tax::rate` or `super::tax::rate`. `shop::tax::rate` works in `main.rs` but not in `cart.rs`, because the `cart` module has no name `shop`.

- `super` is one step up in the **module tree**, not in the directories. In `src/export/json.rs`, `super` is the `export` module, whose file is `src/export/mod.rs`.
- A sibling module is reached with `super::sibling`.

## Private is the default

A function, struct, field, method or module without `pub` is private.

**A private item is visible in the module that defines it and in every module below that one.**

| Used from | Allowed |
|---|---|
| the same module | yes |
| a child or grandchild module | yes |
| the parent module | no |
| a sibling module | no |

A child sees the private items of its ancestors; a parent does not see those of its children.

## Check every piece of the path

To write `storage::disk::read`, all three pieces, `storage`, `disk` and `read`, must be visible from where it is written.

```rust
// src/storage.rs
mod disk;              // private: visible in storage and below only

// src/storage/disk.rs
pub fn read() -> String { String::from("data") }
```

Although `read` has `pub`, `main.rs` cannot call `storage::disk::read()`. The path stops at the piece `disk`. **`pub` means "public to whoever can get to this module".**

## How far something is public

| Marker | Visible in |
|---|---|
| (none) | the defining module and below |
| `pub(super)` | the parent module and below |
| `pub(crate)` | this whole crate; not from other crates |
| `pub` | every place that can get to this module |

## Structs and enums

```rust
pub struct Account {
    pub owner: String,   // code outside may read and change it
    balance: u32,        // only this module reads and changes it
}

pub enum Plan { Free, Pro }   // every variant is public
```

- `pub struct` makes only the type name public. **Each field is decided separately.**
- With even one private field, code outside cannot build the struct with `Account { ... }`. It can only use the functions the module provides.
- Every variant of a `pub enum` is public.
- Methods in an `impl` get their own `pub`, one by one.

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `super::f()` | `f` of the parent module |
| `self::f()` | `f` of the current module; the same as `f()` |
| `crate::a::f()` | start at the root, then `f` of `a` |
| `pub fn f()` | whoever can get to this module may use `f` |
| `pub(crate) fn f()` | usable only inside this crate |
| `pub(super) fn f()` | usable only up to the parent module |
| `pub(crate) mod a;` | module `a` is visible only inside this crate |

## Reviewer's checkpoints

- **A diff that adds `pub`.** Was it added to silence a compile error, or to make something public on purpose? Would `pub(crate)` or `pub(super)` do?
- **`pub` on a field.** May code outside change that value? If it only needs to read, give it a method.
- **`pub(crate) mod` turned into `pub mod`.** Every `pub` item of that module becomes public at once.
- **A claim that "it is private, so nothing outside uses it".** Child modules can.
- **A claim that "it is `pub`, so anything can use it".** One private `mod` declaration above it stops the path.
- **A path copied from another file.** A path that does not start with `crate::` changes meaning when the file changes.
