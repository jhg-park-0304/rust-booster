If you have ever uploaded a Python package to PyPI, nearly everything here has a counterpart.

| | Python | Rust |
|---|---|---|
| Package settings | `[project]` in `pyproject.toml` | `[package]` in `Cargo.toml` |
| Registry | PyPI | crates.io |
| Uploading | `twine upload`, `uv publish` | `cargo publish` |
| Making a short path | `from .kinds import PrimaryColor` in `__init__.py` | `pub use self::kinds::PrimaryColor;` in the root |
| The public list | `__all__` (a convention) | `pub` (the compiler enforces it) |
| Marking internals | `_name` (a convention) | private, `pub(crate)` (the compiler enforces it) |

**Re-exporting is the same idea.** Put `from .kinds import PrimaryColor` in `art/__init__.py` and users can write `from art import PrimaryColor`. That is what `pub use` does, and it is also true in both that the two paths point at the same object.

**The difference is whether you can close a door.** In Python, whatever `__init__.py` offers, you cannot stop a user from writing `from art.kinds import PrimaryColor` or `from art._internal import helper`. The underscore is a request. So a Python library worries, every time it changes its internals, "is someone importing this directly?" In Rust, leaving a module private turns that path into a compile error. What can be used from outside is exactly what was offered as `pub`, and that list can be read off the code.

**When you find out something broke differs too.** When a Python library changes a function's parameters, the user meets a `TypeError` **when that line runs.** If no test passes through the line, they meet it in production. In Rust it all shows up as compile errors on the first build after the dependency is upgraded.

**Version requirements are read differently.** This one needs care.

| Written | Meaning |
|---|---|
| pip: `art==0.1.0` | exactly 0.1.0 |
| pip: `art>=0.1.0` | anything from 0.1.0 up. 9.0.0 too |
| pip: `art~=0.1.0` | at least 0.1.0, below 0.2.0 |
| Cargo: `art = "0.1.0"` | **a version compatible with 0.1.0.** At least 0.1.0, below 0.2.0 |

Cargo's `"0.1.0"` is not a pin. It is close to pip's `~=`. So in the Rust ecosystem, whether a library author follows Semantic Versioning affects users' builds more directly than it does in Python. Which version was really used is written in `Cargo.lock`.

**Not being able to delete is similar.** PyPI does not let you upload a file for the same version again either, and PyPI has yanking as well. If what you uploaded had a secret in it, the answer is the same in both places: assume someone has already downloaded it, and issue a new secret.
