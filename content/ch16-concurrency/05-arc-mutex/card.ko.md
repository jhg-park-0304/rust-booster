## 한 줄 모델

**`Arc<T>`는 여러 thread가 한 값을 함께 소유하게 하고, `Mutex<T>`는 그 값을 한 번에 한 thread만 바꾸게 한다. 둘은 서로 다른 문제를 푼다.**

```rust
use std::sync::{Arc, Mutex};
use std::thread;

let counter = Arc::new(Mutex::new(0));
let mut handles = Vec::new();

for _ in 0..4 {
    let counter = Arc::clone(&counter);      // 소유자를 하나 늘린다
    handles.push(thread::spawn(move || {     // 그 소유자를 thread로 옮긴다
        *counter.lock().unwrap() += 1;       // 잠그고, 바꾸고, 문장 끝에서 푼다
    }));
}
```

## 컴파일러가 차례로 막는 것

| 쓰려는 코드 | 컴파일러의 말 | 빠진 것 |
|---|---|---|
| loop 안에서 `move`로 같은 값을 thread마다 넘긴다 | `E0382` value moved ... in previous iteration of loop | 소유자가 하나뿐이다. `Arc` |
| `Rc`로 소유자를 늘려 thread로 보낸다 | `E0277` `Rc<...>` cannot be sent between threads safely | count를 세는 방식이 thread에 안전하지 않다. `Arc` |
| `Arc` 안의 값을 바꾼다 | `E0596` cannot borrow data in an `Arc` as mutable | `Arc`는 `&`만 준다. `Mutex` |

`Arc<Mutex<T>>`는 이 세 에러를 차례로 지나온 결과입니다. 타입의 각 층이 문제 하나씩에 대한 답입니다.

## 15장과 나란히

| thread 하나 | 여러 thread |
|---|---|
| `Rc<T>` | `Arc<T>` |
| `RefCell<T>` | `Mutex<T>`, 읽기가 대부분이면 `RwLock<T>` |
| `Rc<RefCell<T>>` | `Arc<Mutex<T>>` |
| `Cell<u32>` | `AtomicU32` 같은 atomic 타입 |

`Arc`는 `Rc`와 API가 같습니다. `Arc::clone(&a)`는 count만 올리고, `Arc::strong_count(&a)`로 소유자 수를 봅니다. thread가 끝나면 그 thread가 가졌던 `Arc`가 drop되어 count가 내려갑니다. cycle을 만들면 새는 것도 같고, `std::sync::Weak`가 있는 것도 같습니다.

## Arc만으로 충분할 때

**읽기만 한다면 `Mutex`가 필요 없습니다.**

```rust
let config = Arc::new(load_config());        // Arc<Config>
let worker_config = Arc::clone(&config);
thread::spawn(move || println!("{}", worker_config.name));
```

`Arc<T>`는 `&T`를 주고, 여러 thread가 동시에 읽는 것은 안전합니다. `Mutex`를 씌우면 읽는 thread끼리도 줄을 섭니다.

## counter 하나라면 atomic

```rust
use std::sync::atomic::{AtomicU32, Ordering};

let hits = Arc::new(AtomicU32::new(0));
hits.fetch_add(1, Ordering::Relaxed);        // lock도 guard도 없다
let n = hits.load(Ordering::Relaxed);
```

guard가 없으므로 쥔 채 멈출 일도, poison도 없습니다. 값 **하나**를 한 번의 연산으로 바꿀 때만 쓸 수 있습니다. 두 값이 함께 바뀌어야 하면 `Mutex`입니다.

## 컴파일러가 막지 않는 것: deadlock

Rust는 data race를 컴파일 시점에 막습니다. **deadlock은 막지 않습니다.** 타입은 "누가 값에 닿을 수 있는가"를 말할 뿐, "누가 누구를 기다리는가"는 말하지 않습니다.

| 모양 | 서로 기다리는 것 |
|---|---|
| guard를 쥔 채, 그 lock이 필요한 thread를 `join`한다 | main은 worker가 끝나기를, worker는 lock이 풀리기를 |
| thread 1은 A 다음 B를, thread 2는 B 다음 A를 잠근다 | 각자 하나씩 쥐고 상대의 것을 |
| guard를 쥔 채 `recv()`로 기다리는데, 보내는 쪽이 그 lock을 필요로 한다 | 받는 쪽은 메시지를, 보내는 쪽은 lock을 |

## 리뷰어의 체크포인트

- **`Arc<Mutex<T>>`가 정말 필요한가.** thread가 결과를 **돌려주기만** 한다면 `join()`의 값이나 channel로 충분하다. thread가 scope 안에서 끝난다면 `thread::scope`로 빌리면 된다. 공유 상태는 다른 길이 없을 때 쓴다.
- **`Arc::clone`이 `spawn` 앞에 있는가.** closure 안에서 clone하면 원본이 먼저 move된다.
- **guard를 쥔 채 기다리는 곳.** `join()`, `recv()`, 다른 `lock()`이 guard의 scope 안에 있는지 본다.
- **lock을 둘 이상 잡는 곳은 모두 같은 순서인가.** 순서가 다른 곳이 하나라도 있으면 deadlock이 가능하다.
- **함께 바뀌어야 하는 값이 각자 `Arc<Mutex<_>>`에 들어 있는가.** 하나의 `Mutex` 안에 struct로 둔다.
- **`Arc<Mutex<u32>>` 같은 counter.** atomic으로 충분한지 본다.
- **읽기만 하는 값에 `Mutex`가 씌워져 있는가.** `Arc<T>`만으로 된다.
