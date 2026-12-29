## 한 줄 모델

**trait에 비워 둔 타입 자리는 두 종류다. 구현하는 쪽이 하나로 정하는 associated type과, 부르는 쪽이 고르는 generic parameter.**

```rust
trait Iterator {
    type Item;                                   // 구현할 때 하나로 정한다
    fn next(&mut self) -> Option<Self::Item>;
}

trait From<T> {                                  // T마다 따로 구현할 수 있다
    fn from(value: T) -> Self;
}
```

| | associated type | generic parameter |
|---|---|---|
| 한 타입이 구현하는 횟수 | 한 번 | `T`마다 한 번 |
| 부를 때 타입을 적는가 | 적을 필요가 없다 | 모호하면 적어야 한다 |
| 조건에 쓰는 모양 | `I: Iterator<Item = u32>` | `S: From<u32>` |
| 뜻 | "이 타입의 Item은 이것이다" | "이 타입은 T로부터 만들 수 있다" |

`String`은 `From<&str>`, `From<char>`, `From<Box<str>>`를 모두 구현합니다. 여럿이 동시에 참일 수 있으니 generic parameter입니다. `Vec<u8>`의 iterator가 내는 값은 `u8` 하나이니 associated type입니다.

## operator는 trait의 method다

```rust
trait Add<Rhs = Self> {
    type Output;
    fn add(self, rhs: Rhs) -> Self::Output;
}
```

이 정의 하나에 두 가지가 다 들어 있습니다. **무엇을 더할지**(`Rhs`)는 여러 가지일 수 있어서 generic parameter이고, 왼쪽과 오른쪽이 정해졌을 때 **무엇이 나오는지**(`Output`)는 하나라서 associated type입니다.

`Rhs = Self`는 default type parameter입니다. 적지 않으면 자기 자신입니다.

```rust
impl Add for Point { ... }                  // Point + Point
impl Add<Meters> for Millimeters { ... }    // Millimeters + Meters
```

| 기호 | trait | 기호 | trait |
|---|---|---|---|
| `a + b` | `Add` | `a += b` | `AddAssign` |
| `a - b` | `Sub` | `-a` | `Neg` |
| `a * b` | `Mul` | `a == b` | `PartialEq` |
| `a[i]` | `Index` | `*a` | `Deref` |

새 기호를 만들 수는 없습니다. `std::ops`에 있는 것만 구현합니다. 표의 `a == b`만 `std::cmp`에 있습니다.

## 알아야 할 네 가지

**1. 왼쪽 타입이 정한다.** `a + b`가 된다고 `b + a`가 되지는 않습니다. 필요하면 따로 구현합니다.

**2. 피연산자는 옮겨진다.** `add(self, rhs: Rhs)`는 값으로 받습니다. `Copy`가 아니면 `a + b` 뒤에 `a`를 쓸 수 없습니다. 남겨 두려면 `impl Add for &T`를 구현합니다.

**3. `Add`와 `AddAssign`은 별개다.** 하나를 구현해도 다른 하나는 생기지 않습니다.

**4. generic 함수에서는 `Output`도 조건에 적는다.** `T: Add`만으로는 결과가 `T`라는 보장이 없습니다. `T: Add<Output = T>`라고 적습니다.

## 언제 operator를 구현할까

숫자처럼 행동하는 타입(금액, 길이, 벡터, 기간)에는 잘 맞습니다. 뜻이 없는 조합은 **구현하지 않는 것**이 설계입니다. `Day - Day`는 기간이지만 `Day + Day`는 없습니다.

읽는 사람이 "이 `+`는 무엇을 하지?"라고 찾아봐야 한다면 이름 있는 method가 낫습니다. `config + overrides`보다 `config.merged_with(overrides)`가 분명합니다.

## 리뷰어의 체크포인트

- trait에 generic parameter가 있는데 구현은 늘 하나뿐인가. associated type이면 부르는 쪽의 타입 표시가 사라진다.
- `+`가 실제로 더하기인가. I/O를 하거나 실패할 수 있는 일을 operator 뒤에 숨기지 않았는가.
- newtype의 연산을 `.0`으로 꺼내서 하고 있지 않은가. 그 자리에서 타입이 지켜 주던 것이 사라진다.
- 에러를 없애려고 뜻이 없는 연산(`Won * Won`)을 구현하지 않았는가.
- 정수 연산이 넘칠 때 어떻게 되는가. `Won(self.0 + other.0)`은 안쪽 `u64`의 규칙을 그대로 따른다.
