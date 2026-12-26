Python에서 trait에 가장 가까운 것은 `abc.ABC`와 `typing.Protocol`입니다. `__str__`이나 `__lt__` 같은 특별한 method도 같은 역할을 합니다. "이 이름의 method가 있으면 이 기능을 쓸 수 있다"는 약속입니다.

| 하는 일 | Python | Rust |
|---|---|---|
| 약속을 정의한다 | `class Summary(ABC):`와 `@abstractmethod` | `trait Summary { fn author(&self) -> String; }` |
| 약속을 지킨다고 선언한다 | class 정의에 적는다. `class Post(Summary):` | 타입 정의 **밖에** 따로 적는다. `impl Summary for Post` |
| 필수 method를 빠뜨리면 | 인스턴스를 만들 때 `TypeError` | 컴파일되지 않는다 |
| 기본 구현 | base class의 보통 method | default method |
| `{}`로 출력 | `__str__` | `Display` |
| 개발자용 출력 | `__repr__` | `Debug` (`{:?}`) |
| `==`, `<` | `__eq__`, `__lt__` | `PartialEq`, `PartialOrd` |
| 자동으로 만들기 | `@dataclass(order=True)` | `#[derive(PartialEq, PartialOrd)]` |

가장 큰 차이는 **구현을 적는 자리**입니다. Python class는 자기가 무엇을 상속하는지를 정의 안에 적습니다. 이미 있는 class에 base class를 더할 수는 없습니다. Rust의 `impl Summary for Post`는 `Post`의 정의와 떨어져 있으므로, 내가 만든 trait을 `i32`나 `Vec<i32>` 같은 남의 타입에도 구현할 수 있습니다.

```rust
trait Describe {
    fn describe(&self) -> String;
}

impl Describe for Vec<i32> {
    fn describe(&self) -> String {
        format!("{} items", self.len())
    }
}
```

Python에서 `list.describe = ...`는 `TypeError`입니다. 내장 타입에는 method를 붙일 수 없습니다. 직접 만든 class에는 붙일 수 있고(monkey patching), 두 모듈이 같은 이름을 붙이면 나중에 실행된 쪽이 이깁니다. Rust는 그런 충돌이 생길 수 없도록, trait과 타입이 둘 다 남의 것이면 구현을 금지합니다.

`@dataclass(order=True)`와 `derive(PartialOrd)`는 동작이 같습니다. 둘 다 field를 적힌 순서대로 비교합니다. `Player("ann", 90) > Player("bob", 10)`은 두 언어 모두에서 거짓입니다. 이름을 먼저 비교하기 때문입니다.

상속은 없습니다. Rust의 struct는 다른 struct를 상속하지 않고, trait은 field를 갖지 않습니다. Python에서 base class에 두던 공통 field는 Rust에서는 각 struct에 따로 두고, 공통 동작만 trait의 default method로 둡니다.
