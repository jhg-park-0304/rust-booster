In Python you can `import` anything that is installed. In Rust you can call by name only the crates listed in your own `Cargo.toml`.

| | Python | Rust |
|---|---|---|
| Install name and name in code | no rule: `pip install scikit-learn`, then `import sklearn` | only `-` becomes `_`: `grep-matcher` is `grep_matcher` |
| The executable | `__main__.py` or a function under `[project.scripts]`; a module of the same package | a binary crate; **a different crate** from the library |
| Using the library from the executable | `from mypkg import config` | `use mypkg::config;` |
| Dependencies you can use | everything installed in the environment; dependencies of dependencies import too | only what your own `Cargo.toml` lists directly |
| Several packages in one repository | each installed with `pip install -e` | a workspace and `path` dependencies |

In Python, the code alone does not tell you whether `import requests` works "because I listed it" or "because another library pulled it in". If that library drops `requests`, your code breaks. In Rust this is stopped at compile time. When a crate name appears in code, the `Cargo.toml` of that package is sure to have a line for it.

The relation between executable and library differs too. Python's `__main__.py` is a module inside the package and can use even `_private` functions. A Rust executable crate is an outside user of the library, even in the same repository. It can use only what is `pub`, and its `crate::` points somewhere else.
