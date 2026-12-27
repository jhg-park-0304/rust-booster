## 한 줄 모델

**adapter는 iterator를 받아 새 iterator를 돌려줄 뿐이다. 일은 chain 끝의 소비자가 `next`를 부를 때 시작되고, 항목은 하나씩 chain 전체를 지나간다.**

```rust
let big: Vec<i32> = v
    .iter()                // 시작. &i32를 내준다
    .map(|x| x * 10)       // adapter. i32를 내준다
    .filter(|x| *x > 10)   // adapter. 통과한 i32만 내준다
    .collect();            // 소비자. 여기서 일이 시작된다
```

iterator의 method는 두 종류입니다.

| | 하는 일 | 예 |
|---|---|---|
| **adapter** | iterator를 감싼 새 iterator를 돌려준다. 항목은 건드리지 않는다 | `map`, `filter`, `enumerate`, `zip`, `skip`, `take`, `rev` |
| **소비자** | `next`를 불러 항목을 꺼내고 결과 하나를 돌려준다 | `collect`, `sum`, `count`, `max`, `last`, `for_each`, 그리고 `for` loop |

## 소비자가 없으면 아무 일도 일어나지 않는다

```rust
v.iter().map(|x| println!("{x}"));   // 아무것도 출력하지 않는다
```

`map`은 "나중에 이 closure를 적용하겠다"는 iterator를 만들고 끝납니다. 아무도 `next`를 부르지 않으므로 closure는 한 번도 실행되지 않습니다. rustc는 이것을 경고합니다.

```text
warning: unused `Map` that must be used
  = note: iterators are lazy and do nothing unless consumed
```

## 항목은 하나씩 흐른다

`map` 다음에 `filter`가 있다고 해서 "전부 `map`하고 나서 전부 `filter`"하지 않습니다. 소비자가 항목 하나를 요구하면 그 하나가 `map`과 `filter`를 차례로 지나갑니다. 그다음에 둘째 항목이 출발합니다.

여기서 두 가지가 나옵니다.

- **중간 collection이 없다.** 단계가 몇 개든 `Vec`은 `collect`가 만드는 하나뿐이다.
- **필요한 만큼만 일한다.** `next()`를 두 번 부르면 closure도 두 항목에만 실행된다. `take(2)`, `find`도 그렇다.

## closure가 받는 것

| method | closure의 인자 | 이유 |
|---|---|---|
| `map(\|x\| ...)` | 항목 그 자체 | 항목을 받아서 다른 값으로 바꾼다 |
| `filter(\|x\| ...)` | 항목의 **reference** | 보기만 한다. 통과한 항목은 그대로 다음 단계로 가야 한다 |

`v.iter()`의 항목은 이미 `&i32`입니다. 그래서 그 뒤의 `filter`에서 `x`는 `&&i32`입니다. 숫자와 비교하려면 `**x > 1`이라고 쓰거나 pattern으로 벗겨 `|&&x| x > 1`이라고 씁니다. field 접근과 method 호출은 reference를 자동으로 따라가므로 `order.total`은 그대로 쓸 수 있습니다.

## collect에는 목적지 타입이 필요하다

`collect`는 `Vec`, `HashMap`, `HashSet`, `String`을 비롯해 여러 collection을 만들 수 있습니다. 어느 것인지는 코드를 쓴 사람이 정합니다.

```rust
let v2: Vec<i32> = v1.iter().map(|x| x + 1).collect();
let v2 = v1.iter().map(|x| x + 1).collect::<Vec<i32>>();
```

항목의 타입도 맞아야 합니다. `iter()`에서 출발한 chain은 `&T`를 내주므로 `Vec<&T>`가 됩니다. `Vec<T>`가 필요하면 `into_iter()`에서 출발합니다.

## closure는 환경을 capture한다

```rust
fn shoes_in_size(shoes: Vec<Shoe>, shoe_size: u32) -> Vec<Shoe> {
    shoes.into_iter().filter(|s| s.size == shoe_size).collect()
}
```

`filter`의 closure가 함수의 인자 `shoe_size`를 씁니다. `filter`는 closure에 항목 하나만 넘기므로, 비교할 기준은 capture로 들어옵니다. 앞의 세 단원이 이 한 줄을 위한 것이었습니다.

## 리뷰어의 체크포인트

- **chain 끝에 소비자가 있는가.** 결과를 쓰지 않는 `map`, `let _ =`로 받은 chain은 실행되지 않는다.
- **`map`의 closure가 값을 만드는가, 무언가를 바꾸는가.** `push`나 출력을 하는 `map`은 `for` loop가 맞다.
- **`collect()` 바로 뒤에 `.iter()`가 오는가.** 중간 `Vec`이 쓸데없이 만들어진다. chain을 이어 쓴다.
- **`iter()` 뒤에 `cloned()`나 `clone()`이 있는가.** 원본을 더 쓰지 않는다면 `into_iter()`가 복사 없이 같은 일을 한다.
