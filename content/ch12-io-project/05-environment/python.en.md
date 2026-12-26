`os.environ` maps over almost one to one. What differs is the habit around "absent" and "empty".

| The job | Python | Rust |
|---|---|---|
| Read, fail if absent | `os.environ["IGNORE_CASE"]`, a `KeyError` if absent | `env::var("IGNORE_CASE").unwrap()`, a panic if absent |
| Read, absent is fine | `os.environ.get("IGNORE_CASE")`, `None` if absent | `env::var("IGNORE_CASE")`, `Err(NotPresent)` if absent |
| Is it set | `"IGNORE_CASE" in os.environ` | `env::var("IGNORE_CASE").is_ok()` |
| Lowercase | `line.lower()` | `line.to_lowercase()` |

**`is_ok()` corresponds to `in`.** The common Python form is `if os.environ.get("IGNORE_CASE"):`. That is false both when the variable is absent and when it is **an empty string**. Rust's `is_ok()` is true for an empty string.

| Run | `if os.environ.get("IGNORE_CASE"):` | `env::var("IGNORE_CASE").is_ok()` |
|---|---|---|
| variable absent | false | false |
| `IGNORE_CASE=` | **false** | **true** |
| `IGNORE_CASE=0` | true | true |
| `IGNORE_CASE=1` | true | true |

Both languages treat `=0` as on, because `"0"` is a string that is not empty. To let `0` and `false` turn it off, the value has to be read and compared, in either language.

**The lowercased value.** `line.lower()` and `line.to_lowercase()` both make a new string. In Rust that result is a `String`, and `contains` takes a `&str`, so it has to be written `&query`. Python has no such distinction.
