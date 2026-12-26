Python의 `str`은 **code point의 나열**이고, Rust의 `String`은 **UTF-8 byte의 나열**입니다. 대부분의 차이가 여기서 나옵니다.

| | Python `str` | Rust `String` |
|---|---|---|
| `len("한글")` | 2. code point 수 | `"한글".len()`은 6. byte 수 |
| `s[0]` | 첫 code point | 컴파일 에러 |
| `s[0:3]` | code point 세 개 | `&s[0..3]`은 byte 세 개. 경계가 아니면 panic |
| `for c in s` | code point를 하나씩 | `for c in s.chars()`. `s` 그대로는 컴파일 에러 |
| 수정 | 할 수 없다. 모든 method가 새 `str`을 돌려준다 | `push_str` 등은 제자리에서 바꾼다 |
| `a + b` | 새 `str`. `a`와 `b`는 그대로 | `a`가 move된다 |

Python의 `len`과 가장 가까운 것은 `s.chars().count()`입니다. Python에서 byte 수를 보려면 `len(s.encode())`를 씁니다.

Python의 방식이 더 정확한 것은 아닙니다. code point도 사람이 보는 글자와 다릅니다.

```python
a = "한"                    # 한
b = "한"        # 한. 자모 세 개
print(len(a), len(b), a == b)   # 1 3 False
```

두 언어 모두 이 둘을 다른 문자열로 봅니다. Rust가 다른 점은 byte, `char`, 보이는 글자 중 **어느 것을 세는지 코드에 적게 한다**는 것입니다.

Python에서 온 사람이 자주 하는 실수는 반환값을 버리는 것입니다.

```python
name = "  Ferris "
name.strip()        # 아무 일도 없다. 경고도 없다
```

Python의 `str` method는 전부 새 값을 돌려주므로 이 실수는 Python에서도 똑같이 일어납니다. Rust에서는 제자리에서 바꾸는 method와 새 값을 돌려주는 method가 섞여 있어서 더 헷갈리기 쉽지만, 버려진 반환값에 rustc가 warning을 냅니다.
