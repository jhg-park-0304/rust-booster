## The one-line model

**`env::var` returns a `Result`. `is_ok()` looks only at whether the variable is set, never at its value.**

```rust
let ignore_case = env::var("IGNORE_CASE").is_ok();
```

| Run | `env::var("IGNORE_CASE")` | `.is_ok()` |
|---|---|---|
| `cargo run -- to poem.txt` | `Err(NotPresent)` | `false` |
| `IGNORE_CASE=1 cargo run -- to poem.txt` | `Ok("1")` | `true` |
| `IGNORE_CASE=0 cargo run -- to poem.txt` | `Ok("0")` | **`true`** |
| `IGNORE_CASE=false cargo run -- to poem.txt` | `Ok("false")` | **`true`** |
| `IGNORE_CASE= cargo run -- to poem.txt` | `Ok("")` | **`true`** |

The Book decided "the value does not matter, only whether it is set" and wrote it this way. A user who does not know that decision expects `IGNORE_CASE=0` to turn it off. The only way to turn it off is to unset the variable.

## Searching without regard to case

```rust
pub fn search_case_insensitive<'a>(
    query: &str,
    contents: &'a str,
) -> Vec<&'a str> {
    let query = query.to_lowercase();
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.to_lowercase().contains(&query) {
            results.push(line);
        }
    }

    results
}
```

| Line | How to read it |
|---|---|
| `let query = query.to_lowercase();` | `to_lowercase` makes **a new `String`**. It shadows the old name, so below this only the lowercase `query` is visible |
| `line.to_lowercase().contains(&query)` | The comparison is lowercase against lowercase. `query` is a `String` now, so `&` passes it as a `&str` |
| `results.push(line)` | What goes in is **the original `line`**. Results come out with the case they have in the file |

Both sides have to be lowercased. Lowercasing only one works only when the search word happens to be lowercase.

## Configuration goes in `Config`

```rust
pub struct Config {
    pub query: String,
    pub file_path: String,
    pub ignore_case: bool,
}
```

The environment variable is read once, in `Config::build`, and kept in the `ignore_case` field. `run` looks only at that `bool`.

```rust
let results = if config.ignore_case {
    search_case_insensitive(&config.query, &contents)
} else {
    search(&config.query, &contents)
};
```

`search` and `search_case_insensitive` do not read the environment. Their results are settled by their arguments alone, so no test has to touch an environment variable.

## An environment variable is input you cannot see

| | Command line argument | Environment variable |
|---|---|---|
| Where it is written | in the command, every run | once before the command, or in the shell with `export` |
| Visible from the command alone | yes | an exported one is **not** |
| How long it lasts | that one run | with `export`, until that shell ends |

Written before the command, as in `IGNORE_CASE=1 cargo run ...`, it applies to that run only. `export IGNORE_CASE=1` applies to every run after it and does not show in the command. When the same command gives a different result than yesterday, look at the environment.

In PowerShell it takes two commands, `$Env:IGNORE_CASE=1; cargo run -- to poem.txt`, and the variable stays until it is removed with `Remove-Item Env:IGNORE_CASE`.

## The reviewer's checkpoints

- **Does it look at the value, or only at presence?** `is_ok()` treats `=0` and `=false` as on. Check that this is intended and documented.
- **`env::var(...).unwrap()`.** The variable being absent is the ordinary case. Every run by a user who did not set it panics.
- **Where is the environment read?** Once at startup, into `Config`. Read deep inside a library function, it cannot be tested, and what changes the behaviour is hard to find.
- **Are both sides changed the same way?** Ignoring case takes `to_lowercase` on the search word **and** on the line.
- **When an argument and an environment variable are both given, which wins?** If that is not decided, ask.
