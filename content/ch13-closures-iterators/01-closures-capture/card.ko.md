## 한 줄 모델

**closure는 이름 없는 함수에, 그것이 정의된 자리의 변수를 붙여 놓은 값이다.**

```rust
let tax_rate = 10;
let with_tax = |price| price + price * tax_rate / 100;

with_tax(1000)   // 1100
```

`|price|`가 parameter이고 그 뒤가 body입니다. `tax_rate`는 parameter가 아닌데도 body에서 쓰입니다. closure가 주변에서 가져다 쓰는 것을 **capture**라고 합니다.

| | `fn` | closure |
|---|---|---|
| parameter | `(price: u32)` | `\|price\|` |
| 타입 표기 | 반드시 쓴다 | 추론한다. `\|price: u32\| -> u32`처럼 써도 된다 |
| 주변의 지역 변수 | 쓸 수 없다 (`E0434`) | 쓸 수 있다 |
| 무엇인가 | item. 이름으로 부른다 | 값. 변수에 담고 인자로 넘긴다 |

body가 식 하나면 중괄호가 없어도 됩니다. 여러 문장이면 `|x| { ... }`로 씁니다.

## 왜 쓰는가: 나중에 실행할 코드를 넘긴다

closure를 정의하는 것만으로는 body가 실행되지 않습니다. **호출할 때** 실행됩니다. 그래서 "필요하면 그때 실행해 달라"는 코드를 다른 함수에 넘길 수 있습니다.

```rust
user_preference.unwrap_or_else(|| self.most_stocked())
```

`unwrap_or_else`는 값이 `Some`이면 closure를 부르지 않고, `None`일 때만 부릅니다. 이 closure는 `self`를 capture했기 때문에 `unwrap_or_else` 안에서도 `self.most_stocked()`를 부를 수 있습니다. `unwrap_or_else`는 `self`가 무엇인지 모릅니다.

비슷하게 생긴 두 method의 차이가 여기에서 나옵니다.

| 코드 | `fallback()`이 실행되는 때 |
|---|---|
| `value.unwrap_or(fallback())` | 언제나. 인자는 호출 전에 계산된다 |
| `value.unwrap_or_else(\|\| fallback())` | `value`가 `None`일 때만 |

## 타입은 처음 쓰일 때 정해지고 고정된다

closure는 좁은 범위에서 쓰이므로 타입을 적지 않아도 컴파일러가 추론합니다. 추론한 타입은 하나로 고정됩니다. closure는 generic이 아닙니다.

```rust
let show = |x| x;
let name = show(String::from("Ferris"));   // 여기서 x는 String으로 정해진다
let count = show(3);                       // E0308: expected `String`, found integer
```

추론은 위에서 아래로 진행됩니다. body가 parameter의 method를 부르면 그 자리에서 타입을 알아야 하는데, 아래쪽의 호출은 아직 보지 못한 상태입니다. 이럴 때는 타입을 적습니다.

```rust
let length = |text| text.len();          // E0282: type annotations needed
let length = |text: &str| text.len();    // OK
```

## 리뷰어의 체크포인트

- **무엇을 capture하는가.** body에 나오는 이름 가운데 `|...|` 안에 없는 것을 찾는다. 그것이 이 closure가 바깥과 연결된 곳이다.
- **언제, 몇 번 실행되는가.** 정의한 줄이 아니라 호출되는 곳을 본다. 넘겨받은 함수가 부르지 않으면 한 번도 실행되지 않는다.
- **`unwrap_or(...)`의 인자에 함수 호출이 있는가.** 비용이 크거나 로그를 남기거나 실패할 수 있는 호출이면 `unwrap_or_else`여야 한다. `ok_or(...)`와 `ok_or_else(...)`, `or(...)`와 `or_else(...)`도 같은 관계다.
- **closure가 필요 없는 자리는 아닌가.** `|| fallback()`은 `fallback`이라고만 써도 된다. 함수 이름도 closure 자리에 넘길 수 있다. `unwrap_or_else(Vec::new)`처럼 쓴다.
