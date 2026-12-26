Python에는 실패를 알리는 방법이 exception 하나입니다. 없는 파일도, 잘못된 입력도, 코드의 버그도 모두 `raise`되고, `try`/`except`로 잡습니다. Rust는 이것을 둘로 나눕니다.

| 실패의 종류 | Python | Rust |
|---|---|---|
| 코드의 버그. 일어나면 안 된다 | exception | panic |
| 일어날 수 있는 실패 | exception | `Result` (다음 단원) |

그래서 Python의 exception 중 일부만 panic에 해당합니다.

| Python | Rust |
|---|---|
| `v[99]`는 `IndexError` | `v[99]`는 panic |
| `d["x"]`는 `KeyError` | `map["x"]`는 panic |
| `1 // 0`은 `ZeroDivisionError` | `1 / 0`은 panic |
| `assert x > 0` | `assert!(x > 0)` |
| `raise NotImplementedError` | `todo!()` |

가장 큰 차이는 **잡지 않는다**는 것입니다.

```python
try:
    value = items[index]
except IndexError:
    value = None
```

Python에서는 흔한 모양입니다. 먼저 해 보고 실패하면 잡습니다. Rust에서는 panic을 잡아서 계속하는 코드를 쓰지 않습니다. 실패할 수 있으면 처음부터 panic하지 않는 쪽을 고릅니다.

```rust
let value = items.get(index);   // Option
```

숫자에서 다른 점도 있습니다.

| 식 | Python | Rust |
|---|---|---|
| `1.0 / 0.0` | `ZeroDivisionError` | `inf` |
| `-7 // 2`와 `-7 / 2` | `-4` | `-3` |
| 큰 정수의 곱 | 자릿수가 늘어난다 | overflow. debug에서 panic, release에서 넘어간다 |

`assert`도 다릅니다. Python은 `-O`로 실행하면 `assert`를 지웁니다. Rust의 `assert!`는 release build에도 남습니다. release에서 빠지는 것은 `debug_assert!`입니다.
