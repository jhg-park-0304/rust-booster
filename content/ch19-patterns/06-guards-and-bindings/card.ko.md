## 한 줄 모델

**guard는 pattern이 맞은 뒤에 한 번 더 묻는 `if`이고, `@`는 pattern으로 검사한 값에 이름을 붙인다.**

```rust
match reading {
    Some(n) if n == limit => ...,      // pattern이 맞고, 조건도 참일 때만 이 arm
    Some(n @ 1..=9) => ...,            // 1..=9인지 검사하고, 그 값을 n으로 쓴다
    Some(n) => ...,
    None => ...,
}
```

## guard: pattern으로 쓸 수 없는 조건

pattern은 값의 **모양**과 **상수**만 봅니다. 다른 변수와 비교하거나 계산이 필요한 조건은 guard에 씁니다.

```rust
Some(n) if n == limit => ...        // 바깥 변수와 비교한다. Some(limit)이라고 쓰면 새 변수가 된다
Some(n) if n % 2 == 0 => ...        // 계산
Cart { coupon: Some(off), total, .. } if off <= total => ...   // 묶은 값끼리 비교
```

guard가 거짓이면 그 arm은 **없던 것**이 되고, 다음 arm부터 다시 맞춰 봅니다. `match` 전체가 실패하는 것이 아닙니다.

## guard에서 알아야 할 세 가지

**1. `|`보다 guard가 바깥이다.** guard는 arm 전체에 걸립니다.

```rust
4 | 5 | 6 if y => ...       // (4 | 5 | 6) if y.  6에만 걸리는 것이 아니다
```

**2. guard가 붙은 arm은 exhaustiveness 검사에서 세지 않는다.** rustc는 guard의 식을 계산해 보지 않습니다. 사람이 보기에 모든 경우를 덮어도 `E0004`입니다.

```rust
match n {
    n if n < 0 => "negative",
    n if n == 0 => "zero",
    n if n > 0 => "positive",       // error[E0004]: `i32::MIN..=i32::MAX` not covered
}
```

```text
= note: match arms with guards don't count towards exhaustivity
```

마지막 arm의 guard를 떼거나, 조건을 pattern으로 옮깁니다(`..0`, `0`, `1..`). pattern으로 쓸 수 있는 조건은 pattern으로 쓰는 쪽이 낫습니다. rustc가 빈틈과 완전히 가려진 arm을 찾아 줍니다.

**3. guard 안에서는 묶은 값을 옮길 수 없다.** guard는 값을 읽기만 합니다.

```text
error[E0507]: cannot move out of `text` in pattern guard
```

## `@`: 검사와 이름을 한 번에

range나 literal로 검사하면 값에 이름이 없고, 이름을 쓰면 검사가 없습니다. `@`는 둘을 합칩니다.

| 쓴 것 | 검사 | arm 안에서 쓸 이름 |
|---|---|---|
| `id: 3..=7` | 한다 | 없다 |
| `id` | 안 한다 | `id` |
| `id: n @ 3..=7` | 한다 | `n` |

`이름 @ pattern`의 순서입니다. `@`는 `|`보다 먼저 묶이므로 여러 값을 한 이름으로 받으려면 괄호가 필요합니다.

```rust
code @ (301 | 302 | 307) => ...     // 된다
code @ 301 | 302 | 307 => ...       // (code @ 301) | 302 | 307.  error[E0408]: variable `code` is not bound in all patterns
```

`|`로 이은 pattern들은 **모두 같은 이름**을 묶어야 합니다.

`@`는 값 전체에도 붙습니다. 이때 전체와 부분을 **둘 다 옮길 수는 없습니다.**

```rust
failed @ Job { retries: 3.., .. } => archive(failed),   // 검사만 한다. 된다
failed @ Job { name, retries: 3.. } => ...               // name도 옮긴다. error[E0382]
```

## slice pattern (Book 밖)

Book의 19장에는 없지만 `@`와 `..`가 가장 자주 함께 쓰이는 자리입니다.

```rust
match words.as_slice() {
    [] => ...,                      // 비었다
    ["add", item] => ...,           // 정확히 두 개, 첫째가 "add"
    ["add", items @ ..] => ...,     // "add"로 시작한다. 나머지는 items(slice)
    [first, .., last] => ...,       // 두 개 이상
    [first, rest @ ..] => ...,      // 하나 이상
}
```

`..`는 0개도 덮습니다. `["add", items @ ..]`는 `["add"]`에도 맞고, 그때 `items`는 빈 slice입니다. 길이를 검사한 뒤 index로 꺼내는 코드(`if words.len() == 2 { words[1] }`)를 대신합니다. 길이 검사와 꺼내기가 한 pattern에 있어서 어긋날 수 없습니다.

## 리뷰어의 체크포인트

- guard가 붙은 arm들만으로 끝나는 `match`가 있는가. 컴파일되려면 어딘가에 `_`가 있을 것이다. 그 `_`에 실제로 무엇이 오는지 확인한다.
- guard의 조건이 pattern으로 쓸 수 있는 것인가(`n if n >= 1 && n <= 9`는 `1..=9`다). pattern으로 옮기면 빈틈 검사를 받는다.
- arm의 순서. guard가 거짓이면 아래 arm으로 내려가고, 위 arm이 참이면 아래의 "더 맞는" arm은 보지 않는다.
- `name @ a | b`에 괄호가 빠지지 않았는가.
- `whole @ Struct { field, .. }`에서 field를 정말 꺼내야 하는가. 검사만 하면 되는 경우가 많다.
