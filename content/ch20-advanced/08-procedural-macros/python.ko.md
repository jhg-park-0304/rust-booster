모양은 decorator와 닮았습니다. 하는 때와 받는 것이 다릅니다.

| | Python | Rust |
|---|---|---|
| `@logged` / `#[logged]` | 만들어진 **함수 객체**를 받아 다른 객체를 돌려준다 | 함수의 **코드**를 받아 다른 코드를 돌려준다 |
| `@dataclass` / `#[derive(...)]` | import할 때 class를 살펴보고 method를 붙인다 | 컴파일할 때 struct의 코드를 읽고 `impl`을 만든다 |
| 언제 | 프로그램이 돌 때 | 빌드할 때. 실행 파일에는 결과만 남는다 |
| 틀리면 | import나 호출에서 예외 | 컴파일 에러 |

**가장 가까운 것은 `@dataclass`입니다.** field를 읽고 `__init__`, `__repr__`, `__eq__`의 코드를 문자열로 만들어 `exec`합니다. derive macro도 같은 일을 하지만, 만든 코드를 rustc가 손으로 쓴 코드와 똑같이 검사합니다.

**wrapper의 `return`이 다르게 움직입니다.** Python의 decorator는 원래 함수를 **부릅니다**.

```python
def logged(f):
    def wrapper(*args):
        print("enter", f.__name__)
        result = f(*args)          # f 안의 return은 여기로 돌아온다
        print("leave", f.__name__)
        return result
    return wrapper
```

그래서 `f`가 일찍 `return`해도 `leave`가 출력됩니다. attribute macro가 함수의 본문을 **옮겨 넣었다면** 그 `return`은 바깥 함수에서 나갑니다. decorator의 직감으로 읽으면 놓치는 버그입니다.

**macro는 타입을 알지 못합니다.** decorator는 `f.__annotations__`에서 진짜 타입 객체를 얻고, alias를 따라갈 수 있습니다.

```python
UserId = int

@dataclass
class User:
    id: UserId

User.__annotations__      # {'id': <class 'int'>}
```

Rust의 derive macro는 이 자리에서 `UserId`라는 글자만 봅니다.

**Python 개발자가 조심할 점.**

- 실행 중에 field의 이름을 도는 `getattr`, `__dict__`, `inspect`는 Rust에 없습니다. 그런 일이 필요하면 derive를 찾습니다. JSON의 `serde`, 명령줄 인자의 `clap`이 그렇습니다.
- 대부분의 사람은 procedural macro를 **쓰기만** 합니다. 직접 만드는 것은 같은 `impl`을 많은 타입에 되풀이하고 있고, 그 내용이 field에 따라 달라질 때입니다.
- `#[tokio::main]`, `#[test]`처럼 `#[...]`가 붙은 함수는 적힌 대로가 아닐 수 있습니다. 이상하면 `cargo expand`로 펼친 코드를 보세요.
