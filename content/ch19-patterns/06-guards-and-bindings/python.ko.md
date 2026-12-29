Python의 `match`에도 guard(`case ... if ...`)와 이름 붙이기(`as`)가 있고, list pattern은 Rust의 slice pattern과 거의 같은 모양입니다. 다른 점은 둘입니다. `as`와 `@`의 우선순위가 반대이고, Python은 **빠진 경우를 알려 주지 않습니다.**

| | Python | Rust |
|---|---|---|
| guard | `case n if n < 0:` | `n if n < 0 =>` |
| guard와 `\|` | `case 1 \| 2 \| 3 if express:`. 셋 모두에 걸린다 | `1 \| 2 \| 3 if express =>`. 셋 모두에 걸린다 |
| guard만으로 끝나는 `match` | 아무 case도 안 맞으면 조용히 지나간다 | `E0004`. 컴파일되지 않는다 |
| 검사하고 이름 붙이기 | `case (301 \| 302 \| 307) as code:` 이름이 뒤 | `code @ (301 \| 302 \| 307)` 이름이 앞 |
| 괄호 없이 쓰면 | `case 301 \| 302 \| 307 as code:` 셋 모두를 `code`로 받는다 | `code @ 301 \| 302 \| 307`은 `E0408` |
| 나머지 받기 | `case [first, *rest]:` `rest`는 새 list | `[first, rest @ ..]` `rest`는 빌린 slice |
| 나머지 건너뛰기 | `case ["move", src, *_, dst]:` | `["move", from, .., to]` |

**guard가 모두 거짓이면 Python은 아무 말도 하지 않는다.**

```python
def sign(n):
    match n:
        case n if n < 0:
            return "negative"
        case n if n > 0:
            return "positive"

print(sign(0))      # None
```

0을 빠뜨렸지만 에러는 없고, 함수는 `None`을 돌려줍니다. 문제는 `None`이 쓰이는 먼 곳에서 드러납니다. Rust는 guard가 붙은 arm을 exhaustiveness에 세지 않으므로, 같은 코드는 guard 없는 arm을 하나 요구하며 컴파일되지 않습니다. 그 마지막 arm을 쓰는 순간이 "여기에 무엇이 오는가"를 정하는 순간입니다.

**`as`는 `|`보다 느슨하고, `@`는 `|`보다 단단하다.**

```python
case 301 | 302 | 307 as code:      # (301 | 302 | 307) as code
```

```rust
code @ 301 | 302 | 307             // (code @ 301) | 302 | 307  ->  E0408
code @ (301 | 302 | 307)           // 이렇게 쓴다
```

Python에서 괄호 없이 되던 것이 Rust에서는 괄호가 필요합니다. 한쪽 alternative에만 이름을 묶는 것은 두 언어 모두 거절합니다. Python의 메시지는 `SyntaxError: alternative patterns bind different names`입니다.

**Python 개발자가 조심할 점.**

- Python에는 range pattern이 없어서 `case n if 400 <= n <= 599:`처럼 guard로 씁니다. 이 습관대로 Rust에서 `n if n >= 400 && n <= 599`라고 쓰면 동작은 하지만 rustc의 빈틈 검사를 버리게 됩니다. Rust에서는 `n @ 400..=599`입니다.
- `case [first, *rest]`의 `rest`는 복사된 새 list입니다. Rust의 `rest @ ..`는 원래 slice의 일부를 빌린 것이라 복사가 없고, 원래 값이 살아 있는 동안만 쓸 수 있습니다.
- Python의 `as`로 받은 이름과 원래 객체는 같은 객체를 가리킬 뿐이라 "전체와 부분을 둘 다 가져간다"는 문제가 없습니다. Rust에서는 `whole @ Job { name, .. }`가 `String` 하나를 두 주인에게 주려는 것이 되어 `E0382`입니다.
