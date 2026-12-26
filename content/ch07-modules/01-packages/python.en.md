In Python any `.py` file can be run with `python file.py`, and the same file can be imported as well. In Rust what is run and what is used by others are different crates.

| | Python | Rust |
|---|---|---|
| Where a program starts | the first line of the file that was run; by convention `if __name__ == "__main__":` | `fn main` in the root of a binary crate |
| What picks the starting file | whoever runs it; any file can be passed | Cargo: a conventional place, or a `path` in `Cargo.toml` |
| A file that is both run and imported | common | does not exist; it is split into a binary crate and a library crate |
| Unit of compilation | a file, executed one at a time as it is imported | a crate, compiled as a whole |
| Unit of distribution | a project with `pyproject.toml` | a package with `Cargo.toml` |

In a Python repository, "where does it start" is a convention you learn from the README or `[project.scripts]`. In a Rust repository, `Cargo.toml` and the conventional places settle the starting point.

Running a file with no `main` in Python does nothing and exits. A binary crate in Rust does not compile without `main`.
