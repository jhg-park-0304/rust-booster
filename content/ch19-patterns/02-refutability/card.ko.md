## 한 줄 모델

**pattern은 두 종류다. 어떤 값이 와도 맞는 irrefutable pattern과 맞지 않을 수 있는 refutable pattern. 자리마다 받는 종류가 정해져 있다.**

```rust
let x = 5;                          // x: 무엇이든 맞는다. irrefutable
let (a, b) = pair;                  // tuple은 언제나 tuple이다. irrefutable
if let Some(n) = maybe { ... }      // None이면 맞지 않는다. refutable
```

## 종류는 타입이 정한다

pattern의 생김새가 아니라 **그 타입에 다른 모양의 값이 있을 수 있는가**가 기준입니다.

| pattern | 값의 타입 | 종류 |
|---|---|---|
| `x`, `_` | 무엇이든 | irrefutable |
| `(a, b)`, `Point { x, y }`, `Celsius(d)` | tuple, struct | irrefutable |
| `Some(n)`, `Ok(n)` | `Option`, `Result` | refutable. `None`, `Err`가 있다 |
| `0`, `1..=5`, `"add"` | 정수, 문자열 | refutable. 다른 값이 있다 |
| `Source::Sensor(r)` | variant가 하나뿐인 enum | irrefutable |
| `Source::Sensor(r)` | variant가 둘 이상인 enum | refutable |
| `[a, b]` | 배열 `[i32; 2]` | irrefutable. 길이가 타입에 있다 |
| `[a, b]` | slice `&[i32]` | refutable. 길이가 실행 중에 정해진다 |

## 자리와 종류

| 자리 | irrefutable | refutable |
|---|---|---|
| `let`, `for`, 함수와 closure의 parameter | 이것만 된다 | `E0005` |
| `if let`, `while let`, `let ... else` | 되지만 경고(`irrefutable_let_patterns`) | 원래 쓰임 |
| `match`의 arm | 마지막 arm에 쓴다 | 그 앞의 arm들 |

`let Some(x) = value;`가 안 되는 이유는 단순합니다. `None`일 때 `x`에 넣을 값이 없고, `let`에는 "그러면 무엇을 한다"를 적을 자리가 없습니다.

```text
error[E0005]: refutable pattern in local binding
  |
8 |     let Some(count) = stock.get("cake");
  |         ^^^^^^^^^^^ pattern `None` not covered
```

반대로 `if let x = 5`는 컴파일되지만 경고가 납니다. 언제나 맞는 조건은 조건이 아니기 때문입니다.

## let ... else

맞지 않을 때 할 일을 `let`에 붙여 적는 문법입니다.

```rust
let Some(command) = words.next() else {
    println!("(empty line)");
    return;
};
println!("{command}");          // command는 여기서부터 계속 보인다
```

- **`else` 블록은 반드시 떠나야 한다.** `return`, `break`, `continue`, `panic!` 가운데 하나로 끝난다. 값을 내면 `E0308`이다. 맞지 않았을 때 이름에 넣을 값이 없으므로 그 아래로 내려가면 안 된다.
- **묶인 이름은 `let`이 있는 scope에 남는다.** `if let`은 이름이 중괄호 안에 갇힌다. 이것이 둘의 가장 큰 차이다.

| | 이름이 보이는 곳 | 맞지 않으면 |
|---|---|---|
| `if let P = v { A }` | `A` 안 | 건너뛴다 |
| `if let P = v { A } else { B }` | `A` 안 | `B`를 실행하고 계속 간다 |
| `let P = v else { B };` | 그 아래 전부 | `B`를 실행하고 **떠난다** |

확인할 것이 여러 개일 때 `if let`을 겹치면 들여쓰기가 깊어지고, `let ... else`를 나란히 쓰면 "안 되는 경우"가 위에 모이고 본론은 들여쓰기 없이 이어집니다.

## 리뷰어의 체크포인트

- **`E0005`를 `.unwrap()`으로 고치지 않았는가.** 컴파일은 되지만 맞지 않는 경우가 panic으로 바뀔 뿐이다. `let ... else`나 `match`로 그 경우를 적는다.
- **`let ... else`의 `else`가 무엇을 하고 떠나는가.** 조용히 `return`하는 것이 맞는지, 기록이나 에러를 남겨야 하는지 본다.
- **`if let`에 경고가 났는가.** `irrefutable_let_patterns`는 작성자가 그 타입에 다른 경우가 있다고 잘못 알고 있다는 신호다.
- **variant가 하나뿐인 enum을 `let`으로 풀었는가.** 지금은 맞다. variant가 늘면 그 `let`이 `E0005`로 멈추고, 그것은 고칠 곳을 알려 주는 좋은 에러다.
