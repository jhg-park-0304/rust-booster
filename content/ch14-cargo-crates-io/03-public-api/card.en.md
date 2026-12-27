## The one-line model

**What you offer as `pub` is a promise, and publishing makes the promise impossible to take back. `pub use` is the tool that shapes the promise without changing the internal structure.**

## Deciding the face with pub use

The structure that suits the author and the structure that suits the user are different.

```rust
// the internal structure
pub mod kinds {
    pub enum PrimaryColor { Red, Yellow, Blue }
}
pub mod utils {
    pub fn mix(/* ... */) { /* ... */ }
}
```

```rust
// what a user has to write
use art::kinds::PrimaryColor;
use art::utils::mix;
```

A `pub use` in the root makes a short path without moving any definition.

```rust
pub use self::kinds::PrimaryColor;
pub use self::utils::mix;
```

```rust
// now this works too
use art::PrimaryColor;
use art::mix;
```

| Fact | Meaning |
|---|---|
| `pub use` gives one more name | the two paths are the same type. They mix freely |
| `pub use` cannot widen visibility | exporting a `pub(crate)` item is `E0364` |
| a private module closes its path | with `mod kinds` + `pub use`, only `art::PrimaryColor` is left |
| the front page of the docs gains a Re-exports list | users need not dig through modules |

## What to fill in before publishing

```toml
[package]
name = "guessing_game"
version = "0.1.0"
edition = "2024"
description = "A fun game where you guess what number the computer has chosen."
license = "MIT OR Apache-2.0"
```

| Field | Rule |
|---|---|
| `name` | must be unique across crates.io. First come, first served |
| `description` | required. It appears in search results |
| `license` | required. An SPDX identifier. Several are joined with `OR` |

The API token you get for `cargo login` is stored in `~/.cargo/credentials.toml`. That token is a secret.

## A publish cannot be taken back

In the Book's own words: a publish is permanent. The version can never be overwritten, and the code cannot be deleted except in certain circumstances. A major goal of crates.io is to keep code permanently, so that every project depending on a crate from crates.io keeps building.

| What you want to do | Can you? |
|---|---|
| fix it and upload the same version again | no |
| upload a new version | yes. Change `version` and `cargo publish` |
| delete a version you uploaded | assume not |
| stop new projects from picking that version | yes. `cargo yank --vers 1.0.1` |

## What a yank does and does not do

| | A yanked version |
|---|---|
| A `Cargo.lock` created from now on | does not pick this version |
| A `Cargo.lock` that already names this version | still downloads it and builds |
| The code | **is not deleted** |
| Undoing it | `cargo yank --vers 1.0.1 --undo` |

If you uploaded a secret by accident (an API key, a password), a yank does not solve it. As the Book says, you must **reset that secret immediately.**

## What a version number communicates

Semantic Versioning reads a number as `MAJOR.MINOR.PATCH`.

| What changed | In 1.x.y | In 0.x.y |
|---|---|---|
| only bug fixes | PATCH | PATCH |
| additions that break no existing code | MINOR | PATCH |
| may break existing code | MAJOR | MINOR |

cargo trusts this rule. To a user who wrote `art = "0.1.0"` it may hand out 0.1.1, and it does not hand out 0.2.0. Ship a breaking change under a compatible number and users' builds break without warning.

**Examples of breaking changes.** The compiler reports them on the user's side.

| Change | The user's error |
|---|---|
| removing or renaming a `pub` item. Making a `pub mod` private | `E0432`, `E0603` |
| adding a `pub` field to a struct whose fields are all `pub` | `E0063` |
| adding a variant to a public enum | `E0004` |
| changing the parameters or return type of a public function | `E0061`, `E0308` |

**Examples of non-breaking changes.** Adding a `pub use`. Adding a new function or a new module. Changing something private.

## Reviewer's checkpoints

- **Everything marked `pub`.** Is it really something to promise to the outside? An internal helper should be `pub(crate)` or private.
- **The user's first `use` line.** Do the most used types and functions come straight from the root?
- **A diff that changes a public item.** Does it break the code of people using it today? If so, does the version say so?
- **The files about to be published.** Is there a secret in them? Once uploaded it cannot be deleted.
- **`description` and `license`.** If they are empty, the publish is refused.
