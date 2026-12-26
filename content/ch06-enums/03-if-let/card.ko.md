## 한 줄 모델

**`if let`과 `let else`는 한 가지 경우만 꺼내는 `match`를 줄여 쓴 것이다.** 줄어든 만큼, 나머지 경우를 빠짐없이 다뤘는지 묻는 검사도 함께 사라집니다.

## `if let`

```rust
match limit {
    Some(max) => println!("max {max}"),
    _ => (),
}

// 같은 뜻
if let Some(max) = limit {
    println!("max {max}");
}
```

- `=`의 왼쪽이 pattern, 오른쪽이 값입니다. 비교가 아니라 "값을 pattern에 맞춰 본다"입니다.
- 맞으면 pattern 안의 이름에 값이 들어가고 block이 실행됩니다. 그 이름은 **block 안에서만** 쓸 수 있습니다.
- 맞지 않으면 아무 일도 하지 않습니다. `else`를 붙이면 맞지 않는 **모든** 경우가 그리로 갑니다.
- `if`처럼 expression입니다. `let n = if let Some(x) = limit { x } else { 0 };`

## `let else`

```rust
fn describe(age: Option<u32>) -> String {
    let Some(age) = age else {
        return String::from("unknown");
    };
    // 여기부터 age는 u32
    ...
}
```

- 맞으면 pattern 안의 이름이 **그 뒤의 코드 전체**에서 쓰입니다.
- 맞지 않으면 `else` block이 실행됩니다. 이 block은 `return`, `break`, `continue`, `panic!` 중 하나로 **반드시 떠나야** 합니다.
- "안 되는 경우를 먼저 내보내고, 되는 경우를 들여쓰기 없이 이어 쓴다"는 모양이 됩니다.

## 셋 중 무엇을 쓰는가

| | 쓰는 때 | 나머지 경우 |
|---|---|---|
| `match` | 경우마다 할 일이 다를 때. 빠짐없이 다뤄야 할 때 | 전부 적어야 컴파일된다 |
| `if let` | 한 경우에만 할 일이 있을 때 | 무시하거나 `else` 하나로 묶인다 |
| `let else` | 한 경우에만 계속 진행하고, 나머지는 끝낼 때 | `else`에서 떠난다 |

`Option`처럼 variant가 둘뿐이고 앞으로도 늘지 않을 타입에는 `if let`과 `let else`가 잘 맞습니다. 직접 만든 enum에 쓸 때는 `else`가 **앞으로 추가될 variant까지** 받는다는 점을 기억합니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `if let P = v { ... }` | `v`가 `P`에 맞으면 block을 실행한다 |
| `if let P = v { ... } else { ... }` | 맞지 않는 모든 경우는 `else` |
| `let P = v else { return ...; };` | 맞으면 계속 가고, 아니면 `else`에서 떠난다 |
| `if let Some(n) = &name` | 빌려서 맞춰 본다. `n`은 reference이고 `name`은 남는다 |

## 리뷰어의 체크포인트

- **`else` 없는 `if let`.** 맞지 않으면 조용히 아무 일도 하지 않습니다. 그것이 의도인지, 처리를 빠뜨린 것인지 봅니다.
- **직접 만든 enum에 쓴 `if let ... else`.** `else`에 들어가는 variant가 전부 그 동작에 맞는지, variant가 추가되어도 맞을지 봅니다.
- **`let else`의 `else`가 돌려주는 값.** `0`, 빈 문자열, `false`를 돌려주고 끝낸다면 호출한 쪽이 "값이 없었다"를 구분할 수 있는지 봅니다.
- **겹겹이 들어간 `if let`.** `let else` 몇 줄로 펼 수 있는지 봅니다.
- **`if let Some(x) = value`가 값을 가져가는가.** 뒤에서 `value`를 다시 쓴다면 `= &value`여야 합니다.
