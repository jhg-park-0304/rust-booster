## 한 줄 모델

**panic은 "여기서 계속하면 안 된다"는 선언이다.** 메시지를 남기고 그 자리에서 멈추며, 호출한 쪽은 값을 받지 못합니다.

## panic이 일어나면

1. stderr에 메시지와 위치(`파일:줄:열`)를 출력합니다.
2. 지금까지 호출한 함수를 거슬러 올라가며 값들을 정리합니다. 이것을 unwinding이라고 부릅니다.
3. main thread에서 일어났다면 프로세스가 종료 코드 101로 끝납니다.

panic한 줄 뒤의 코드는 실행되지 않습니다. 그 전에 이미 한 일은 되돌려지지 않습니다. 출력한 줄, 파일에 쓴 내용, 바꾼 값이 그대로 남습니다.

`Cargo.toml`의 `[profile.release]`에 `panic = "abort"`를 적으면 정리 과정 없이 바로 끝납니다.

## panic을 일으키는 코드

지금까지 본 것을 모으면 다음과 같습니다.

| 코드 | panic하는 경우 | panic하지 않는 쪽 |
|---|---|---|
| `v[i]`, `&v[a..b]` | 범위 밖 | `v.get(i)`, `v.get(a..b)` |
| `&s[a..b]` | 범위 밖이거나 글자 경계가 아니다 | `s.get(a..b)` |
| `map[&k]` | key가 없다 | `map.get(&k)` |
| `x.unwrap()`, `x.expect("...")` | `None`이다 | `match`, `if let`, `unwrap_or` |
| 정수의 `a / b`, `a % b` | `b`가 0이다. `i32::MIN / -1`도 panic한다 | `a.checked_div(b)` |
| 정수의 `a + b`, `a - b`, `a * b` | overflow. **debug build에서만** | `checked_add`, `saturating_sub` 등 |
| `panic!`, `assert!`, `unreachable!`, `todo!` | 코드가 직접 일으킨다 | |

실수(`f64`)의 나눗셈은 panic하지 않습니다. `1.0 / 0.0`은 `inf`이고 `0.0 / 0.0`은 `NaN`입니다.

## 메시지 읽기

```text
thread 'main' (12345) panicked at src/main.rs:3:10:
index out of bounds: the len is 2 but the index is 2
```

첫 줄의 `src/main.rs:3:10`이 panic한 위치이고, 둘째 줄이 이유입니다. 위치는 panic을 **일으킨 줄**이지, 틀린 값을 만든 줄이 아닙니다. 틀린 index는 다른 함수에서 넘어왔을 수 있습니다.

누가 그 함수를 불렀는지는 `RUST_BACKTRACE=1`을 주고 다시 실행하면 나옵니다.

```text
   6: main::nth_word
             at ./src/main.rs:3:10
   7: main::initial
             at ./src/main.rs:7:5
   8: main::main
             at ./src/main.rs:11:20
```

위쪽이 panic한 곳이고 아래로 갈수록 호출한 쪽입니다. 앞쪽 번호는 표준 라이브러리 안의 줄이므로, **내 파일이 처음 나오는 줄**부터 읽습니다.

## panic은 exception이 아니다

panic은 잡아서 계속 진행하라고 만든 것이 아닙니다. 호출한 쪽이 처리해야 하는 실패는 panic이 아니라 반환값으로 알립니다. 다음 단원의 `Result`입니다.

| 상황 | 쓰는 것 |
|---|---|
| 일어나면 안 되는 일이 일어났다. 코드의 버그다 | panic |
| 일어날 수 있는 실패다. 잘못된 입력, 없는 파일 | `Result` |

## `panic!`은 어떤 타입 자리에도 들어간다

```rust
let c: char = match s.chars().next() {
    Some(c) => c,
    None => panic!("empty string"),
};
```

`panic!`은 값을 돌려주지 않고 끝나므로, 타입이 맞지 않는다는 에러가 나지 않습니다. 반대로 `u32`를 돌려주기로 한 함수는 값 없이 `return;`으로 빠져나갈 수 없습니다. 값을 돌려주거나, panic하거나, 반환 타입을 바꿔야 합니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `panic!("bad id {id}")` | 이 메시지로 panic한다 |
| `assert!(n > 0, "n is {n}")` | 조건이 거짓이면 panic한다 |
| `assert_eq!(a, b)` | `a == b`가 아니면 두 값을 보여 주며 panic한다 |
| `unreachable!()` | 여기에는 올 수 없다는 선언. 오면 panic한다 |
| `todo!()` | 아직 쓰지 않은 자리. 실행되면 panic한다 |
| `a.checked_sub(b)` | `Option`. overflow면 `None` |
| `a.saturating_sub(b)` | overflow면 그 타입의 끝값에서 멈춘다 |
| `a.wrapping_sub(b)` | overflow면 반대쪽 끝으로 넘어간다 |

## 리뷰어의 체크포인트

- **panic할 수 있는 줄마다 묻는다.** 그 조건이 일어나지 않는다는 것을 무엇이 보장하는가. 보장이 같은 함수 안에 보이는가.
- **값이 어디서 왔는가.** 사용자 입력, 파일, 네트워크에서 온 값으로 panic할 수 있다면 버그입니다.
- **panic 앞에서 바꾼 상태.** panic이 나도 앞에서 한 일은 남습니다. 절반만 끝난 상태가 문제가 되는지 봅니다.
- **`unreachable!()`과 `_ => panic!()`.** 정말 올 수 없는지 조건을 따라가 확인합니다. 앞의 검사가 바뀌면 올 수 있게 됩니다.
- **정수 연산.** overflow는 debug build에서 panic하고 release build에서는 조용히 넘어갑니다. 테스트와 운영이 다르게 동작합니다.
- **나눗셈.** 나누는 수가 0이 될 수 있는지 봅니다. 개수, 길이, 사용자가 넣은 값이면 0이 될 수 있습니다.
