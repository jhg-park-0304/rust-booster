## 한 줄 모델

**부르는 쪽의 코드를 먼저 원하는 모양으로 쓰고, signature가 그 모양을 약속하게 한 다음, 본문을 채운다. 컴파일러는 모양을 확인해 주고, 일이 정말 실행되는지는 확인해 주지 않는다.**

```rust
// 원하는 모양을 먼저 쓴다
let pool = ThreadPool::new(4);
pool.execute(|| handle_connection(stream));
```

```rust
// 그 모양에서 signature가 나온다
impl ThreadPool {
    /// Creates a pool of `size` threads.
    ///
    /// # Panics
    ///
    /// Panics if `size` is zero.
    pub fn new(size: usize) -> ThreadPool { /* ... */ }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    { /* ... */ }
}
```

Book은 이것을 compiler-driven development라고 부릅니다. 없는 타입을 쓰고, 에러를 읽고, 그 에러가 말하는 것 하나를 채우기를 되풀이합니다. 타입이 없다(`E0433`), `new`가 없다(`E0599`), `execute`가 없다(`E0599`)의 순서입니다.

## execute의 조건 셋

thread를 만드는 함수와 하는 일이 비슷하므로 `thread::spawn`의 signature를 보고 정합니다.

| 조건 | 왜 필요한가 | 빼거나 바꾸면 |
|---|---|---|
| `FnOnce()` | 일 하나를 한 번 실행한다. 값을 소비하는 closure도 받는다 | `Fn()`이면 `stream`을 넘기는 closure를 받지 못한다 (`E0507`) |
| `Send` | 다른 thread로 옮긴다 | thread로 보내는 자리에서 `E0277` |
| `'static` | thread가 언제 실행할지, 언제 끝낼지 모른다 | `thread::spawn`에 줄 때 `E0310` |

`&self`인 것도 결정입니다. `&mut self`였다면 pool을 여러 thread가 나눠 쓰며 일을 넣을 수 없습니다.

## 크기: 타입이 막는 것과 막지 못하는 것

| | -1 | 0 | 1,000,000 |
|---|---|---|---|
| `usize` | 막는다 | 통과 | 통과 |
| `usize` + `assert!(size > 0)` | 막는다 | panic | 통과 |
| `NonZeroUsize` | 막는다 | 막는다 | 통과 |
| `build` + `Result` | 막는다 | `Err` | 한도를 두면 `Err` |

`new`가 panic할 수 있다면 문서에 `# Panics`를 적습니다. signature에는 나타나지 않는 정보입니다. 크기가 코드에 적힌 상수면 `new`, 밖에서 오면 `build`가 맞습니다.

## thread는 저장해 둘 수 없다

`thread::spawn`은 closure를 받는 즉시 실행하고, closure가 끝나면 thread도 끝납니다. 저장하는 것은 thread가 아니라 `JoinHandle<()>`입니다.

```rust
struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

pub struct ThreadPool {
    workers: Vec<Worker>,
}
```

그래서 "만들어 두고 나중에 일을 준다"는 직접 만들어야 합니다. thread가 끝나지 않고 다음 일을 기다리게 하는 것이 다음 단원의 내용입니다. `Worker`는 그 개념에 붙인 이름이고, pool을 쓰는 쪽은 알 필요가 없으므로 `pub`이 아닙니다.

## 컴파일된다는 것이 말해 주는 것

`execute`의 본문이 비어 있어도 모든 것이 컴파일됩니다. 일을 담아만 두어도 그렇습니다.

| 확인된 것 | 확인되지 않은 것 |
|---|---|
| 이름, 인자, 돌려주는 타입이 맞는다 | 받은 일을 실행하는가 |
| 넘긴 값이 thread로 가도 안전하다 | thread를 정말 만들었는가 |
| 빌린 것이 먼저 사라지지 않는다 | 몇 개를 동시에 하는가 |

오른쪽 칸은 테스트와 리뷰의 몫입니다.

## 리뷰어의 체크포인트

- **조건이 본문이 쓰는 것보다 강한가.** 한 번만 부르면서 `Fn`을 요구하거나, 쓰지 않는 `Clone`, `Sync`를 요구하는지 본다.
- **`# Panics`가 있는가.** `assert!`, `unwrap()`, 인덱스가 부르는 쪽의 값에 달려 있으면 적혀 있어야 한다.
- **signature와 본문이 같은 말을 하는가.** `Result`를 돌려주면서 panic하거나, 이름은 `execute`인데 실행하지 않는지 본다.
- **이미 있는 것을 닮았는가.** 비슷한 일을 하는 표준 라이브러리의 signature와 다르다면 이유가 있어야 한다.
- **`Vec::with_capacity(size)`에 밖에서 온 수가 들어가는가.** 큰 수는 그만큼의 메모리를 한 번에 요구한다.
