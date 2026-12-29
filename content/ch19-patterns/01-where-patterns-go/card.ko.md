## 한 줄 모델

**pattern은 값의 모양을 적은 것이고, `match` 말고도 값에 이름을 붙이는 거의 모든 자리에 쓰인다.**

```rust
match event { Event::Key(c) => ... }         // match arm
let (low, high) = range;                     // let
if let Some(code) = coupon { ... }           // if let
while let Some(job) = jobs.pop() { ... }     // while let
for (i, name) in names.iter().enumerate()    // for
fn area(&(w, h): &(u32, u32)) -> u32         // 함수 parameter
orders.iter().map(|(_, qty, price)| ...)     // closure parameter
```

`let x = 5;`의 `x`도 pattern입니다. "어떤 값이든 맞고, 그 값에 `x`라는 이름을 붙인다"는 가장 단순한 pattern입니다. 6장에서 `match`로 배운 것이 이 자리들에 그대로 적용됩니다.

## 자리마다 다른 것

같은 pattern이라도 놓인 자리에 따라 "맞지 않았을 때 일어나는 일"이 다릅니다.

| 자리 | 맞지 않으면 | 모든 경우를 다뤘는지 컴파일러가 확인하나 |
|---|---|---|
| `match` | 다음 arm을 본다 | 한다. 빠지면 `E0004` |
| `if let` | `else`로 간다. `else`가 없으면 아무 일도 없다 | 안 한다 |
| `while let` | loop가 끝난다 | 안 한다 |
| `let`, `for`, parameter | 맞지 않을 수 있는 pattern은 쓸 수 없다 | 다음 단원 |

## let: 모양이 다르면 타입 에러

```rust
let (low, high) = stats(&scores);     // stats가 (u32, u32, u32)를 돌려주면 E0308
```

tuple의 개수가 다른 것은 실행 중의 문제가 아니라 타입이 다른 것입니다. 쓰지 않는 자리는 `_`로 채우거나 `..`로 건너뜁니다(이 장의 뒤쪽 단원).

## if let: 이어 쓰기와 가려진 이름

`if let`, `else if`, `else if let`, `else`는 섞어 쓸 수 있고, 조건들이 같은 값을 볼 필요도 없습니다. 위에서부터 처음 맞는 가지 하나만 실행됩니다.

```rust
if let Some(code) = coupon { ... }
else if is_member { ... }
else if let Ok(age) = age { ... }     // 이 중괄호 안에서만 age는 u8이다
else { ... }
```

- `if let Ok(age) = age`의 새 `age`는 **그 중괄호 안에서만** 보입니다. 밖의 `age`는 여전히 `Result`입니다.
- `if let`은 "나머지 경우"를 묻지 않습니다. enum에 variant가 늘어도 이어 쓴 `if let`은 그대로 컴파일되고, 새 variant는 조용히 지나갑니다.
- edition 2024에서는 `if let Ok(age) = age && age >= 65`처럼 `&&`로 이을 수 있습니다(let chain). `let`으로 묶은 이름은 `&&`의 오른쪽에서 바로 쓸 수 있습니다. `||`로는 이을 수 없습니다.

## while let: 조건을 매번 다시 계산한다

```rust
while let Some(job) = jobs.pop() { ... }
```

한 바퀴 돌 때마다 `jobs.pop()`을 다시 부릅니다. 본문이 `jobs`에 넣은 것도 다음 바퀴에 나옵니다. `for job in &jobs` 안에서는 `jobs`를 바꿀 수 없으므로(`E0502`), "하다가 일이 늘어나는" loop는 `while let`으로 씁니다.

## for와 parameter

`for` 뒤에 오는 것도, 함수와 closure의 parameter도 pattern입니다.

```rust
for (i, (name, score)) in scores.iter().enumerate() { ... }

fn print_coordinates(&(x, y): &(i32, i32)) { ... }
```

pattern의 모양은 값의 모양과 같아야 합니다. `enumerate()`가 내는 것은 `(index, item)`이라는 2개짜리 tuple이고, `item`이 다시 tuple이면 괄호를 한 번 더 씁니다.

pattern에 `&`를 쓰면 "reference를 벗기고 안의 값을 꺼낸다"는 뜻입니다. 안의 값이 `Copy`가 아니면 꺼낼 수 없습니다(`E0507`). `&`를 빼면 이름들이 reference로 묶입니다.

| pattern | `&(String, u32)`에 대해 | `name`의 타입 |
|---|---|---|
| `(name, minutes)` | 된다 | `&String` |
| `&(name, minutes)` | `E0507` | `String`을 꺼내려 한다 |
| `&(ref name, minutes)` | 된다 | `&String` |

## 리뷰어의 체크포인트

- **이어 쓴 `if let`에 빠진 variant가 있는가.** 컴파일러는 알려 주지 않는다. 모든 variant를 다뤄야 하는 자리라면 `match`가 맞다.
- **`else`가 없는 `if let`이 의도인가.** "맞지 않으면 아무것도 하지 않는다"가 요구사항에 있는지 본다.
- **`while let`의 조건이 매번 새 값을 내는가.** `while let Some(x) = v.iter().next()`는 매번 새 iterator를 만들어 첫 원소만 본다. 끝나지 않는다.
- **pattern의 `&`가 값을 꺼내는가, 그냥 빌리는가.** `Copy`가 아닌 값 앞에서는 `&`를 뺀다.
