Python에서는 **모든 변수가 `None`일 수 있습니다.** `Optional[int]`라는 type hint가 있지만 실행에는 영향을 주지 않습니다.

```python
def find_age(users, name):
    for user, age in users:
        if user == name:
            return age
    # 못 찾으면 None

age = find_age([("ferris", 3)], "crab")
print(age + 1)      # 실행 중에 TypeError
```

Rust에서 이 함수의 반환 타입은 `Option<u32>`이고, `age + 1`은 컴파일되지 않습니다.

| | Python | Rust |
|---|---|---|
| 없을 수 있는 값 | 어떤 값이든 `None`일 수 있다 | `Option<T>`만 `None`일 수 있다. `T`는 절대 아니다 |
| 없는 값을 그냥 쓰면 | 실행 중 `TypeError`, `AttributeError` | 컴파일 에러 |
| 있는지 확인 | `if x:`는 `0`, `""`, `[]`도 거짓으로 본다. 정확히는 `if x is not None:` | `x.is_some()`, `match`. `Some(0)`은 있는 값이다 |
| 기본값 | `x or 10`은 `0`도 10으로 바꾼다 | `x.unwrap_or(10)`. `Some(0)`은 0이다 |
| 못 찾았을 때 | `str.find`는 `-1`, `dict.get`은 `None`, `list.index`는 예외 | 모두 `Option` |

"못 찾았다"를 나타내는 방법이 Python에서는 함수마다 다릅니다. `"nobody".find("@")`는 `-1`을 돌려주고, 그 값은 인덱스로 그대로 쓸 수 있어서 틀린 결과가 조용히 나옵니다. Rust는 이 경우를 전부 `Option`으로 통일했고, `Option<usize>`는 인덱스로 쓸 수 없습니다.

Rust의 `unwrap()`은 Python의 평소 동작과 같습니다. 값이 있다고 가정하고 쓰다가, 없으면 그 자리에서 죽습니다. 차이는 Rust에서는 그 가정이 **`unwrap()`이라는 글자로 코드에 남는다**는 점입니다. 리뷰어는 그 글자를 검색하면 됩니다.
