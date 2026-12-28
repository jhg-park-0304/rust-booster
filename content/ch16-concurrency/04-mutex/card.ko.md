## 한 줄 모델

**`Mutex<T>`는 값을 안에 넣고 잠근다. 안의 값에 닿는 길은 `lock()`뿐이다. `lock()`이 돌려주는 guard가 살아 있는 동안에는 다른 누구도 들어오지 못하고, guard가 사라지면 잠금이 풀린다.**

```rust
use std::sync::Mutex;

let total = Mutex::new(0);                  // total은 mut가 아니다

{
    let mut guard = total.lock().unwrap();  // 잠근다
    *guard += 1;                            // guard를 통해 안의 값을 쓴다
}                                           // guard가 사라지며 잠금이 풀린다
```

다른 언어의 lock은 데이터 옆에 따로 있습니다. Rust의 `Mutex`는 **데이터를 안에 갖고 있습니다.** 잠그지 않고는 값에 닿을 방법이 없습니다.

## lock이 하는 일

| 사실 | 뜻 |
|---|---|
| 이미 잠겨 있으면 풀릴 때까지 **기다린다** | panic도 에러도 아니다. 그 thread가 멈춰 있을 뿐이다 |
| `MutexGuard<T>`를 돌려준다 | `*guard`로 안의 값을 읽고 쓴다(15.2의 `Deref`) |
| guard의 `Drop`이 잠금을 푼다 | unlock을 부르는 함수는 없다. 잊을 수 없다(15.3) |
| `&self`를 받는다 | `Mutex`는 `mut`가 아니어도, `&`로 공유되어 있어도 안의 값을 바꿀 수 있다 |

기다리지 않고 확인만 하려면 `try_lock()`을 씁니다. 잠겨 있으면 바로 `Err`를 돌려줍니다.

## guard가 살아 있는 구간

| 코드 | 잠금이 풀리는 때 |
|---|---|
| `*m.lock().unwrap() += 1;` | 그 문장의 끝 |
| `let g = m.lock().unwrap();` | `g`의 scope가 끝날 때, 또는 `drop(g)` |
| `let _g = m.lock().unwrap();` | scope가 끝날 때 |
| `let _ = m.lock().unwrap();` | 그 자리에서 바로 |

guard는 **마지막으로 쓰인 뒤가 아니라 scope의 끝까지** 잠금을 쥐고 있습니다. 4장의 reference와 다르고, 15.5의 `Ref`, `RefMut`와 같습니다.

## RefCell과 나란히

| | `RefCell<T>` | `Mutex<T>` |
|---|---|---|
| 여는 호출 | `borrow_mut()` | `lock()` |
| 이미 열려 있으면 | panic | 풀릴 때까지 기다린다 |
| 같은 thread가 guard를 쥔 채 다시 열면 | panic | **돌아오지 않는다** |
| 여러 thread에서 | 쓸 수 없다 | 쓸 수 있다 |

`Mutex`는 thread 사이에서 쓸 수 있는 `RefCell`입니다. 규칙을 어겼을 때 `RefCell`은 큰 소리로 죽고, `Mutex`는 조용히 멈춥니다.

## poisoning

guard를 쥔 thread가 panic하면 그 `Mutex`는 **poisoned** 상태가 됩니다. 그 뒤의 `lock()`은 `Err(PoisonError)`를 돌려줍니다. "이 값은 바꾸던 도중에 버려졌을 수 있다"는 표시입니다.

```rust
let guard = m.lock().unwrap();                               // poisoned면 여기서 panic한다
let guard = m.lock().unwrap_or_else(|e| e.into_inner());     // 그래도 값을 쓴다
```

`lock().unwrap()`은 "다른 thread가 lock을 쥔 채 죽었다면 나도 죽는다"는 선택입니다.

## 리뷰어의 체크포인트

- **guard를 변수에 담은 채로 부르는 함수.** 그 함수가 같은 `Mutex`를 다시 잠그면 돌아오지 않는다. method끼리 서로 부르는 경우가 가장 흔하다.
- **guard를 쥐고 있는 구간에서 하는 일.** 파일이나 네트워크 I/O, `sleep`, 긴 계산이 그 안에 있으면 다른 thread가 전부 그동안 기다린다. 필요한 값만 꺼내서 잠금을 풀고, 일은 밖에서 한다.
- **확인과 변경을 두 번의 `lock()`으로 나눈 코드.** `if *m.lock().unwrap() > 0 { *m.lock().unwrap() -= 1; }`에서는 두 `lock()` 사이에 다른 thread가 들어올 수 있다. 한 guard 안에서 확인하고 바꾼다.
- **함께 바뀌어야 하는 값이 서로 다른 `Mutex`에 있는가.** 잔액과 거래 내역처럼 항상 맞아야 하는 값은 하나의 `Mutex` 안에 struct로 둔다.
- **`lock().unwrap()`이 poison을 panic으로 옮긴다.** worker 하나의 panic이 그 `Mutex`를 쓰는 모든 thread의 panic이 된다. 그것이 의도인지 본다.
- **안의 값을 `clone()`해서 내보내는 코드.** 잠금 밖으로 reference를 내보낼 수 없어서 생긴 복사다. 무엇을 얼마나 자주 복사하는지 본다.
