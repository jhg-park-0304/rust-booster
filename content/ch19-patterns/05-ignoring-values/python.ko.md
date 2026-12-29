Python에서도 안 쓰는 자리에 `_`를 쓰지만, 그것은 관례이고 `_`는 **보통의 변수**입니다. Rust의 `_`는 문법이고 변수가 아닙니다. 이 차이가 값이 사는 기간에서 정반대의 결과를 냅니다.

| | Python | Rust |
|---|---|---|
| `_`는 | 이름이 `_`인 변수. 값을 받는다 | 변수가 아니다. 아무것도 받지 않는다 |
| `_ = make()` / `let _ = make();` | 객체가 `_`에 묶여 **살아 있다** | 값이 그 문장 끝에서 **drop된다** |
| `_`를 나중에 읽기 | 된다. 마지막으로 넣은 값이 나온다 | 안 된다. 식으로 쓸 수 없다 |
| `_x` | 관례일 뿐인 이름 | 보통의 변수. 값을 옮겨 받는다 |
| 나머지 건너뛰기 | `first, *_, last = t`. `_`는 list가 된다 | `(first, .., last)`. 아무것도 만들지 않는다 |
| 두 번 쓰기 | `SyntaxError: multiple starred expressions in assignment` | `..` can only be used once per tuple pattern |
| `match` 안의 `_` | 여기서만 진짜 wildcard다. 묶지 않는다 | 어디서나 wildcard다 |

**`_`에 넣은 객체는 살아 있다.**

```python
_ = Step("parse")        # begin parse
print("working")         # working
_ = None                 # end parse  <- 여기서야 사라진다
```

Python의 `_ = Step("parse")`는 `x = Step("parse")`와 같습니다. 객체는 `_`가 다른 값을 가리키게 될 때까지 살아 있습니다. Rust의 `let _ = begin("parse");`는 반대입니다. `_`가 아무것도 묶지 않으므로 값은 그 문장이 끝날 때 drop됩니다. "쓰지 않을 값이니까 `_`에 넣어 둔다"는 Python 습관이 Rust에서는 "지금 버린다"가 됩니다. 살려 두려면 `_guard`처럼 `_` 뒤에 이름을 붙입니다.

**`*_`는 list를 만든다.**

```python
first, *_, last = (71, 69, 70, 68, 72)
print(_)                 # [69, 70, 68]
```

건너뛴 값들이 새 list에 담깁니다. Rust의 `..`는 건너뛴 자리에 대해 아무 일도 하지 않습니다.

**Python 개발자가 조심할 점.**

- Rust에서 `_text`는 "버리는 이름"이 아닙니다. `if let Some(_text) = note`는 `String`을 `_text`로 옮기고, 그 뒤 `note`는 쓸 수 없습니다(`E0382`). Python에서는 어떤 이름을 붙이든 원래 객체가 그대로라서 이런 차이가 없습니다.
- Python의 dict pattern과 class pattern은 적지 않은 key와 attribute를 언제나 무시합니다. Rust의 struct pattern은 `..`를 적어야만 무시하고, 적지 않으면 field가 빠졌다는 `E0027`이 납니다. "전부 다뤘는가"를 컴파일러에 맡길 수 있는 것은 Rust 쪽뿐입니다.
- Python REPL에서 `_`는 마지막 결과이고, gettext를 쓰는 코드에서는 `_()`가 번역 함수입니다. Rust의 `_`에는 그런 쓰임이 없습니다.
