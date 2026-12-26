## 한 줄 모델

**bound는 타입 자리에 붙인 조건이다.** 본문은 bound에 적힌 일만 할 수 있고, 호출하는 쪽은 bound를 지키는 타입만 넣을 수 있습니다.

```rust
fn largest<T: PartialOrd>(list: &[T]) -> &T
```

`T: PartialOrd`는 "`T`는 `PartialOrd`를 구현한 타입이다"로 읽습니다.

## bound가 하는 두 가지 일

| | bound가 없다 `<T>` | bound가 있다 `<T: PartialOrd>` |
|---|---|---|
| 본문 | `>`를 쓸 수 없다 | `>`를 쓸 수 있다 |
| 호출 | 어떤 타입이든 넣는다 | 비교할 수 있는 타입만 넣는다 |

그래서 에러가 나는 자리로 원인을 알 수 있습니다.

| 에러 위치 | 뜻 | 고칠 곳 |
|---|---|---|
| generic 함수의 본문 | 본문이 bound에 없는 일을 했다 | bound를 더하거나 본문을 바꾼다 |
| 호출하는 줄 | 넘긴 타입이 bound를 지키지 않는다 | 그 타입에 trait을 구현하거나 다른 타입을 넘긴다 |

## 같은 뜻의 세 가지 표기

| 표기 | 쓰는 때 |
|---|---|
| `fn notify(item: &impl Summary)` | 짧게 쓸 때 |
| `fn notify<T: Summary>(item: &T)` | `T`를 여러 곳에 써야 할 때 |
| `fn notify<T>(item: &T) where T: Summary` | bound가 길어서 시그니처가 읽기 어려울 때 |

다른 점이 하나 있습니다. `impl Trait`은 쓸 때마다 **별개의 타입 자리**입니다.

| 시그니처 | `a`와 `b`의 타입 |
|---|---|
| `fn pair(a: &impl Summary, b: &impl Summary)` | 서로 달라도 된다 |
| `fn pair<T: Summary>(a: &T, b: &T)` | 같아야 한다 |

## 여러 조건

```rust
fn report<T: Display + PartialOrd>(a: T, b: T)

fn mix<T, U>(a: &T, b: &U) -> String
where
    T: Display + Clone,
    U: Summary,
```

`+`는 "둘 다"입니다. 본문이 `{}`로 출력하고 `>`로 비교한다면 두 trait이 모두 적혀 있어야 합니다.

## 자주 보는 bound

| bound | 본문이 할 수 있게 되는 일 |
|---|---|
| `PartialEq` | `==`, `!=` |
| `PartialOrd` | `<`, `>`, `<=`, `>=` |
| `Display` | `{}`로 출력, `to_string()` |
| `Debug` | `{:?}`로 출력 |
| `Clone` | `.clone()` |
| `Copy` | reference 뒤의 값을 그대로 꺼내 쓰기 |

## `-> impl Trait`

```rust
fn newest() -> impl Summary
```

"`Summary`를 구현한 **어떤 한 가지** 타입을 돌려준다. 그 타입의 이름은 알려 주지 않는다"는 뜻입니다.

| 자리 | 타입을 정하는 쪽 |
|---|---|
| 인자의 `impl Trait` | 호출하는 쪽. 호출마다 다른 타입을 넘길 수 있다 |
| 반환의 `impl Trait` | 함수. 함수 하나에 타입 하나다 |

호출한 쪽은 받은 값으로 그 trait의 method만 쓸 수 있습니다. 함수가 실제로 `Post`를 돌려주더라도 `item.text`는 컴파일되지 않습니다. `if`의 두 갈래가 서로 다른 타입을 돌려주는 것도 안 됩니다.

## 조건이 붙은 `impl`

| 코드 | 읽는 법 |
|---|---|
| `impl<T: Display + PartialOrd> Pair<T> { ... }` | `T`가 조건을 지키는 `Pair<T>`만 이 method들을 갖는다 |
| `impl<T: Display> ToString for T { ... }` | `Display`를 구현한 **모든** 타입에 `ToString`을 구현한다 |

둘째를 blanket impl이라고 합니다. `Display` 하나를 구현하면 `to_string()`이 따라오는 것은 표준 라이브러리에 이 `impl`이 있기 때문입니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `T: Summary` | `T`는 `Summary`를 구현한 타입 |
| `T: Display + PartialOrd` | `T`는 두 trait을 모두 구현한 타입 |
| `&impl Summary` | `Summary`를 구현한 어떤 타입의 reference |
| `where T: Summary` | bound를 시그니처 뒤에 적은 것. 뜻은 같다 |
| `f64::NAN` | "수가 아님"을 나타내는 `f64` 값. `0.0 / 0.0`의 결과다 |

## 리뷰어의 체크포인트

- **bound가 본문이 쓰는 것과 맞는가.** 본문이 쓰지 않는 bound는 호출할 수 있는 타입만 줄인다. 반대로 bound에 `Clone`이 있으면 본문 어딘가에서 복제가 일어난다.
- **`PartialOrd`와 실수.** `f64`에는 어떤 값과 비교해도 거짓인 `NaN`이 있다. `>`로 최댓값을 찾는 코드는 `NaN`이 어디 있느냐에 따라 결과가 달라진다.
- **`impl Trait` 인자가 둘이면** 두 타입이 달라도 되는지, 같아야 하는지 본다.
- **`-> impl Trait`.** 호출한 쪽이 구체 타입에 기대지 않게 하는 장치다. 숨길 이유가 없으면 타입 이름을 쓰는 것이 읽기 쉽다.
- **blanket impl.** 손대지 않은 타입에 method가 생긴다. 처음 보는 method가 `i32`나 `String`에 붙어 있으면 `impl<T: ...> Trait for T`를 찾는다.
