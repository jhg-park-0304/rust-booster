Python에서 함수에 객체를 넘기면 함수는 **언제나** 그 객체를 바꿀 수 있습니다. 바꾸는지 아닌지는 본문을 읽어야 알 수 있습니다.

```python
@dataclass
class Rectangle:
    width: int
    height: int

def double_width(r):
    r.width *= 2            # 호출한 쪽의 객체가 바뀐다

rect = Rectangle(30, 50)
double_width(rect)
print(rect)                 # Rectangle(width=60, height=50)
```

Rust에서는 같은 함수가 `&mut Rectangle`을 받아야 하고, 호출하는 줄에도 `&mut rect`가 보입니다.

| | Python | Rust |
|---|---|---|
| 함수가 인자를 바꾸는가 | 본문을 읽어야 안다 | 시그니처의 `&mut` |
| `b = a` | 같은 객체에 이름이 하나 더 붙는다. `b`를 바꾸면 `a`도 바뀐다 | move. `Copy` 타입이면 독립된 사본 |
| 사본 만들기 | `copy.copy(a)`, `copy.deepcopy(a)` | `a.clone()`. `Clone`을 derive해야 한다 |
| 출력 | 어떤 객체든 `print`된다. 기본 모양은 `<__main__.Rect object at 0x...>` | `Debug`를 derive하지 않으면 컴파일 에러 |
| 개발자용 / 사용자용 출력 | `__repr__` / `__str__` | `Debug` (`{:?}`) / `Display` (`{}`) |
| `==` | 기본은 같은 객체인지 비교한다. `@dataclass`는 field를 비교한다 | `PartialEq`가 없으면 컴파일 에러 |

`@dataclass`는 `__repr__`와 `__eq__`를 한꺼번에 만들어 줍니다. Rust의 `derive`는 같은 일을 **기능 하나씩** 고르게 합니다. 그래서 struct 정의의 첫 줄만 읽어도 그 타입으로 무엇을 할 수 있는지 알 수 있습니다.

Python의 `b = a` 뒤에 `b.width = 1`을 하면 `a.width`도 1이 됩니다. 이름 두 개가 한 객체를 가리키기 때문입니다. Rust에서 `Copy` struct의 `let b = a;`는 그 반대로, 서로 영향을 주지 않는 값 두 개가 됩니다.
