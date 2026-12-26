Python 함수는 처음부터 "어떤 타입이든" 받습니다. `def largest(xs)`는 숫자 list에도 문자열 list에도 쓸 수 있고, 따로 할 일이 없습니다. 맞지 않는 타입이 들어왔다는 것은 그 줄이 실행될 때 알게 됩니다.

```python
def largest(xs):
    best = xs[0]
    for x in xs:
        if x > best:
            best = x
    return best

largest([1, "a"])   # TypeError: '>' not supported between instances of 'str' and 'int'
```

| | Python | Rust |
|---|---|---|
| 여러 타입에 쓰는 함수 | 그냥 쓴다 | `<T>`로 타입 자리를 선언한다 |
| 본문이 `>`를 쓴다 | 쓸 수 있다. 실행될 때 그 객체가 지원하는지 본다 | `T`가 비교할 수 있다고 시그니처에 적어야 쓸 수 있다 |
| 맞지 않는 타입으로 부르면 | 실행 중 그 줄에서 `TypeError` | 컴파일되지 않는다 |
| 검사하는 때 | 부를 때마다, 그 줄에 도착했을 때 | 본문은 한 번 모든 `T`에 대해, 호출은 호출마다 |
| `list[T]`, `TypeVar` | 힌트다. 실행에는 영향이 없고 mypy 같은 도구만 본다 | 타입 그 자체다. 맞지 않으면 실행 파일이 만들어지지 않는다 |
| 한 list 안의 타입 | `[1, "a", 2.5]`처럼 섞을 수 있다 | `Vec<T>`의 원소는 모두 같은 `T`다 |

Python의 방식을 duck typing이라고 합니다. 함수는 "이 객체가 `>`를 지원하는가"를 묻지 않고 그냥 써 봅니다. Rust의 generic 함수는 반대로, 본문이 쓰는 모든 연산을 시그니처에 미리 적어 두어야 합니다. 시그니처만 읽어도 그 함수가 `T`에게 무엇을 요구하는지 알 수 있고, 적히지 않은 일은 본문이 하지 않는다는 것도 알 수 있습니다.

`typing.TypeVar`를 써 본 적이 있다면 모양은 익숙합니다.

```python
T = TypeVar("T")
def first(xs: list[T]) -> T: ...
```

```rust
fn first<T>(xs: &[T]) -> &T
```

읽는 법은 같고 강제력이 다릅니다. Python에서는 힌트와 다른 값을 넘겨도 실행됩니다.
