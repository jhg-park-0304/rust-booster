Python also has ways to keep several packages in one repository, and tools such as uv call that a workspace and share one lock file. The idea of tying things together is the same. The difference is in **the walls between the things tied together.**

| | Python | Rust |
|---|---|---|
| Importing a package you did not declare | **works** if it is installed | compile error (`E0433`) |
| Importing a dependency of a dependency | **works** | compile error |
| Using an internal name from another package | `_name` imports too | compile error unless it is `pub` |
| A file opened by a relative path | looked up in the folder you ran from | looked up in the folder you ran from |

**Python's import only asks "is it installed?"** With nothing but `requests` in the `dependencies` of `pyproject.toml`, `import urllib3` still works: `requests` brought `urllib3` along, and it is installed in the same environment. Then the day `requests` moves to another library, your code breaks with `ModuleNotFoundError`. The declaration and the real use had drifted apart, and nothing told anyone.

In Rust that drift cannot happen. A crate can call by name **only what its own `Cargo.toml` lists directly.** Even though `add_two` uses `add_one`, `adder` has to list `add_one` in `adder/Cargo.toml` before calling it. So reading `[dependencies]` gives, with nothing missing, what that crate leans on.

**Python has nothing that corresponds to `pub(crate)`.** Python packages in one repository can import each other's `_helper` freely, and once they are tangled that way a package is hard to pull out. In Rust, the moment code is split into crates everything that is not `pub` is closed off, so whether the structure can be split shows up at once in compilation.

**Something is the same, too.** Where `open("number.txt")` looks is decided in Python as well by **the folder you ran from**, not by where the script is. If you have seen `python pkg/main.py` and `cd pkg && python main.py` behave differently, what happens when `cargo run -p adder` is run at the top of a workspace is the same thing.
