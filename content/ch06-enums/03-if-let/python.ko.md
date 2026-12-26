Python에서 `if let`에 가장 가까운 것은 `:=`(walrus)를 쓴 `if`이고, `let else`에 가장 가까운 것은 함수 첫머리의 guard입니다.

```python
import re

def first_number(text):
    if (m := re.match(r"\d+", text)):       # if let과 비슷하다
        return int(m.group())
    return None

def describe(age):
    if age is None:                          # let else와 비슷하다
        return "unknown"
    return "adult" if age >= 18 else "minor"
```

| | Python | Rust |
|---|---|---|
| 확인과 꺼내기 | 따로 한다. `if x is not None:` 뒤에도 `x`는 같은 변수다 | 한 번에 한다. pattern이 맞으면 안의 값이 새 이름에 들어간다 |
| 확인을 빠뜨리면 | 실행 중에 드러난다 | 꺼낼 방법이 없으므로 컴파일되지 않는다 |
| guard 뒤의 타입 | 실행 중에는 그대로다. type checker만 좁혀서 본다 | `let else` 뒤로는 타입 자체가 `u32`다 |
| guard가 떠나지 않으면 | 그대로 다음 줄로 간다 | 컴파일 에러. `else`는 반드시 떠나야 한다 |
| 조건 안에서 만든 이름 | `if` 밖에서도 보인다 | `if let`의 block 안에서만 보인다 |

Python의 guard는 **관례**입니다. `if age is None:` 안에서 `return`을 빠뜨리고 로그만 찍어도 프로그램은 실행되고, 다음 줄에서 `None >= 18`을 계산하다가 `TypeError`가 납니다. Rust의 `let else`에서는 같은 실수가 컴파일 에러입니다.

또 하나의 차이는 `if x:`입니다. Python에서 값이 있는지 확인할 때 흔히 쓰는 이 표현은 `0`과 빈 문자열도 거짓으로 봅니다. Rust의 `if let Some(n) = x`는 `Some(0)`에 맞습니다.
