Python의 `int("x")`는 `ValueError`를 냅니다. 이 사실은 함수의 시그니처에 없습니다. 문서를 읽거나 실행해 봐야 압니다. Rust의 `"x".parse::<i32>()`는 `Result<i32, ParseIntError>`를 돌려주고, 그 타입이 "실패할 수 있다"는 표시입니다.

| 하는 일 | Python | Rust |
|---|---|---|
| 실패를 알린다 | `raise ValueError("...")` | `return Err(...)` |
| 실패를 다룬다 | `try: ... except ValueError: ...` | `match r { Ok(v) => ..., Err(e) => ... }` |
| 실패를 무시한다 | `except ValueError: pass` | `let _ = r;`, `r.ok()`, `r.unwrap_or(d)` |
| 무엇이 실패할 수 있는지 안다 | 문서나 본문을 읽는다 | 반환 타입을 본다 |
| 다루지 않으면 | 위로 올라가다 잡히지 않으면 프로그램이 끝난다 | 값을 꺼낼 수 없어 컴파일되지 않는다 |

```python
def total(cells):
    return sum(int(c) for c in cells)
```

이 함수가 `ValueError`를 낼 수 있다는 것은 `int`의 동작을 알아야 보입니다. Rust에서 같은 함수는 반환 타입이 `Result<i32, ...>`가 되거나, 본문에 `unwrap()` 또는 `unwrap_or(0)`이 보입니다. 어느 쪽이든 실패를 어떻게 다뤘는지가 코드에 적혀 있습니다.

`int`와 `parse`는 받아들이는 글자가 다릅니다.

| 입력 | Python `int(s)` | Rust `s.parse::<i32>()` |
|---|---|---|
| `"42"`, `"-7"`, `"+5"` | 성공 | 성공 |
| `" 8"` | 8 | 실패 |
| `"1_000"` | 1000 | 실패 |
| `"3.5"`, `""` | `ValueError` | 실패 |

Python의 `int`는 앞뒤 빈칸과 `_`를 받아 줍니다. Rust의 `parse`는 받지 않습니다. 사용자 입력이나 파일에서 온 값은 `s.trim().parse()`로 씁니다.

`except ValueError: pass`에 해당하는 Rust 코드는 여러 모양입니다. `unwrap_or(0)`, `.ok()`, `let _ =`는 모두 짧고 눈에 덜 띄므로, 리뷰할 때 찾아보는 목록에 넣어 둡니다.
