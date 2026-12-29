Written by hand in Python, the same response looks like this.

```python
def respond(conn, status_line, filename):
    with open(filename, encoding="utf-8") as f:
        contents = f.read()
    body = contents.encode("utf-8")
    head = f"{status_line}\r\nContent-Length: {len(body)}\r\n\r\n"
    conn.sendall(head.encode("ascii") + body)
```

**`len` counts different things.** This is where the two languages part most in this lesson.

| | Python | Rust |
|---|---|---|
| `len("café")`, `"café".len()` | 4 (characters) | 5 (bytes) |
| Number of bytes | `len(s.encode("utf-8"))` | `s.len()` |
| Number of characters | `len(s)` | `s.chars().count()` |

In Python, using `len(contents)` for `Content-Length` is a common mistake, and in Rust the plain `len()` is right. The other way round, someone used to Python who thinks "`len()` is bytes, so I should correct it to characters" and writes `chars().count()` brings the same bug into Rust code.

**The border between `str` and `bytes`.** Python's `conn.sendall("...")` is a `TypeError`. It has to go through `encode`. A Rust `String` is UTF-8 bytes already, so `as_bytes()` only borrows a view of them, with no copy.

**What `match` takes.** Python's `match request_line: case "GET / HTTP/1.1":` compares with `==`. A literal pattern in Rust needs the same type as well, so a `String` is turned into a `&str` with `as_str()`.

**Path traversal is the same in both languages.**

```python
open("pages" + path)          # a file outside, if path is "/../secret.txt"
Path("pages") / "/etc/passwd" # PosixPath('/etc/passwd'): throws away the front
```

Rust's `Path::join` throws away the front too when an absolute path is joined on. The check done with `Path.resolve()` and `is_relative_to()` in Python is done with `fs::canonicalize` and `Path::starts_with` in Rust. The static file features of frameworks (`StaticFiles`, `tower_http::services::ServeDir`) have this check built in.
