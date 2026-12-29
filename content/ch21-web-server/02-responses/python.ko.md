같은 응답을 Python으로 직접 쓰면 이렇습니다.

```python
def respond(conn, status_line, filename):
    with open(filename, encoding="utf-8") as f:
        contents = f.read()
    body = contents.encode("utf-8")
    head = f"{status_line}\r\nContent-Length: {len(body)}\r\n\r\n"
    conn.sendall(head.encode("ascii") + body)
```

**`len`이 세는 것이 다릅니다.** 이 단원에서 두 언어가 가장 크게 갈리는 곳입니다.

| | Python | Rust |
|---|---|---|
| `len("café")`, `"café".len()` | 4 (글자 수) | 5 (바이트 수) |
| 바이트 수 | `len(s.encode("utf-8"))` | `s.len()` |
| 글자 수 | `len(s)` | `s.chars().count()` |

Python에서 `len(contents)`를 `Content-Length`에 쓰는 것이 흔한 실수이고, Rust에서는 기본값인 `len()`이 맞습니다. 거꾸로 Python에 익숙한 사람이 "`len()`은 바이트니까 글자 수로 고쳐야지" 하고 `chars().count()`로 바꾸면 Rust 코드에 같은 버그가 들어옵니다.

**`str`과 `bytes`의 경계.** Python의 `conn.sendall("...")`은 `TypeError`입니다. `encode`를 거쳐야 합니다. Rust의 `String`은 이미 UTF-8 바이트이므로 `as_bytes()`는 복사 없이 빌려 볼 뿐입니다.

**`match`의 대상.** Python의 `match request_line: case "GET / HTTP/1.1":`은 `==`로 비교합니다. Rust의 literal pattern은 타입까지 같아야 해서 `String`을 `as_str()`로 바꿔 줍니다.

**path traversal은 두 언어가 같습니다.**

```python
open("pages" + path)          # path가 "/../secret.txt"이면 밖의 파일
Path("pages") / "/etc/passwd" # PosixPath('/etc/passwd'): 앞을 버린다
```

Rust의 `Path::join`도 절대 경로를 붙이면 앞을 버립니다. Python에서 `Path.resolve()`와 `is_relative_to()`로 하던 검사를 Rust에서는 `fs::canonicalize`와 `Path::starts_with`로 합니다. 프레임워크의 정적 파일 기능(`StaticFiles`, `tower_http::services::ServeDir`)을 쓰면 이 검사가 들어 있습니다.
