## 한 줄 모델

**`fn`은 코드 주소 하나를 담는 타입이고, `Fn`은 부를 수 있는 것이 구현하는 trait이다.**

```rust
fn a(f: fn(i32) -> i32)            // 타입. 함수와, 아무것도 붙잡지 않은 closure만
fn b(f: impl Fn(i32) -> i32)       // trait. 함수도, 붙잡은 closure도
```

| | `fn(i32) -> i32` | `impl Fn(i32) -> i32` | `Box<dyn Fn(i32) -> i32>` |
|---|---|---|---|
| 붙잡은 closure | 안 된다 | 된다 | 된다 |
| 여러 종류를 한 `Vec`에 | 된다 | 안 된다 | 된다 |
| heap | 쓰지 않는다 | 쓰지 않는다 | 붙잡은 값이 있으면 쓴다 |
| `Copy` | 그렇다 | closure에 따라 다르다 | 아니다 |

**받을 때는 `impl Fn` 계열이 기본입니다.** `fn`은 `Fn`, `FnMut`, `FnOnce`를 모두 구현하므로 아무것도 잃지 않습니다. `fn` 타입은 C 함수에 callback을 넘길 때, 또는 상태 없는 함수의 표를 만들 때 씁니다.

## 이름을 함수로 넘기기

부를 수 있는 이름은 closure 자리에 바로 넣을 수 있습니다.

```rust
.map(ToString::to_string)      // .map(|x| x.to_string())
.map(Status::Value)            // .map(|n| Status::Value(n))   값을 담는 variant
.map(Meters)                   // .map(|n| Meters(n))          tuple struct
.filter_map(Result::ok)
```

타입이 정확히 맞아야 합니다. closure 안의 method 호출은 자동으로 역참조하지만, 이름으로 넘기면 하지 않습니다. `&&str`을 내는 iterator에 `str::len`을 넘기면 에러입니다.

## field에 담은 함수 부르기

```rust
(button.on_click)(label);      // field에 든 함수
button.on_click(label);        // method를 찾는다. 없으면 E0599
```

## closure 돌려주기

closure마다 타입이 다르고 그 타입에는 이름이 없습니다. 그래서 반환 타입에는 trait으로 적습니다.

```rust
fn plus(amount: i32) -> impl Fn(i32) -> i32 {
    move |x| x + amount
}
```

`impl Trait`은 "**한 가지** 타입인데 이름은 말하지 않겠다"는 뜻입니다. 이 한 줄에서 규칙 둘이 나옵니다.

- 한 함수의 `if`와 `else`가 서로 다른 closure를 돌려줄 수 없다.
- 두 함수가 똑같이 `impl Fn(i32) -> i32`라고 적었어도 다른 타입이다. 한 배열에 섞을 수 없다.

여러 종류를 하나로 다뤄야 하면 `Box<dyn Fn(i32) -> i32>`입니다.

| 상황 | 반환 타입 |
|---|---|
| 언제나 같은 closure | `impl Fn(..)` |
| 조건에 따라 다른 closure | `Box<dyn Fn(..)>`, 또는 조건을 closure 안으로 |
| 붙잡는 것이 없는 여러 함수 중 하나 | `fn(..)` |

## 리뷰어의 체크포인트

- parameter가 `fn(..)`인데 closure를 받을 이유가 생길 수 있는가. `impl Fn(..)`으로 바꾸면 기존 호출은 그대로 된다.
- `Box<dyn Fn>`을 돌려주는데 closure가 하나뿐인가. `impl Fn`이면 할당과 간접 호출이 사라진다.
- 하는 일의 종류가 정해져 있는데 closure로 돌려주는가. `enum`과 method라면 `Debug`, 비교, exhaustiveness 검사를 얻는다.
- 이름으로 함수를 고르는 코드에서 모르는 이름은 어떻게 되는가. `_ =>`가 조용히 기본 동작을 고르지 않는가.
