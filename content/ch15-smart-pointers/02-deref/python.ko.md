Python에는 `*`로 주소를 따라가는 연산이 없습니다. 변수는 언제나 주소이고, 이름을 쓰면 언제나 그 주소를 따라간 객체가 나옵니다. "주소 자체"와 "주소가 가리키는 값"을 구별할 방법도, 구별할 필요도 없습니다.

| | Python | Rust |
|---|---|---|
| 주소를 따라가기 | 언제나 자동이다. 문법이 없다 | `*y`. method 호출과 인자에서는 자동이다 |
| 주소와 값을 비교 | 일어나지 않는다. `y == 5`는 값끼리의 비교다 | `E0277`. `&i32`와 `i32`는 다른 타입이다 |
| 감싼 타입을 안쪽 값처럼 쓰기 | `__getattr__`로 넘겨준다 | `Deref`를 구현한다 |
| 함수가 받는 타입 | 검사하지 않는다 | 검사한다. deref coercion이 맞춰 준다 |

**`Deref`와 가장 닮은 것은 `__getattr__`로 하는 위임입니다.**

```python
class Wrapper:
    def __init__(self, inner):
        self._inner = inner

    def __getattr__(self, name):
        return getattr(self._inner, name)

Wrapper("hello").upper()     # 'HELLO'
```

`Wrapper`에 `upper`가 없으면 안쪽 객체에서 찾습니다. Rust의 `m.len()`이 `MyBox`에 `len`이 없을 때 `deref`를 따라가 `String`에서 찾는 것과 같은 동작입니다.

차이는 **언제 정해지는가**입니다.

| | Python의 `__getattr__` | Rust의 `Deref` |
|---|---|---|
| 찾는 시점 | 실행 중, 호출할 때마다 | 컴파일할 때 한 번 |
| 없는 이름을 부르면 | 실행 중에 `AttributeError` | 컴파일 에러 |
| 비용 | 호출마다 탐색한다 | 없다. 컴파일된 코드에는 직접 호출만 남는다 |

**deref coercion은 Python에서는 필요 없는 장치입니다.** Python 함수는 인자의 타입을 확인하지 않으므로, `str`처럼 동작하는 객체면 무엇이든 넘어갑니다. Rust 함수는 `&str`만 받겠다고 선언하고, 컴파일러가 그 선언을 지키게 합니다. deref coercion은 그 엄격함 위에서 `&String`, `&Box<String>`을 `&str` 자리에 쓸 수 있게 해 주는 예외입니다. 바뀌는 방향은 `Deref`가 정한 한 방향뿐이고, 그 밖의 타입 불일치는 여전히 에러입니다.

두 언어에 공통된 주의점도 있습니다. `__getattr__`로 모든 것을 넘겨주는 wrapper는 감싼 객체의 method를 전부 노출합니다. 일부만 허용하려고 감쌌다면 목적이 사라집니다. Rust에서 smart pointer가 아닌 타입에 `Deref`를 구현하는 것이 같은 문제입니다.
