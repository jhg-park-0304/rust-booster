## 한 줄 모델

**runtime은 `.await`에서만 다른 future로 넘어갈 수 있다. `.await`과 `.await` 사이의 코드는 보통의 동기 코드이고, 그 코드가 도는 동안 함께 묶인 다른 future는 모두 서 있다.**

```rust
let a = async {
    slow_work();                      // 여기서는 아무도 끼어들지 못한다
    trpl::yield_now().await;          // 여기서만 다른 future에게 차례가 간다
    slow_work();
};
```

## 차례를 넘기는 코드, 넘기지 않는 코드

| 코드 | 다른 future에게 차례가 가는가 |
|---|---|
| `trpl::sleep(d).await` | 간다. 시간이 될 때까지 |
| `rx.recv().await` | 간다. 받을 메시지가 없는 동안 |
| `trpl::yield_now().await` | 간다. 그리고 곧바로 다시 차례를 받는다 |
| `thread::sleep(d)` | **가지 않는다.** thread가 통째로 멈춘다 |
| 긴 계산, `.await` 없는 loop | **가지 않는다** |
| `std::fs`, `std::net`의 blocking I/O | **가지 않는다** |

한 future가 `.await` 없이 오래 도는 바람에 다른 future가 진행하지 못하는 것을 **starvation**이라고 합니다.

## cooperative multitasking

| | thread (16장) | future (17장) |
|---|---|---|
| 누가 차례를 바꾸는가 | 운영체제. 아무 때나 끊고 바꾼다 | 코드 자신. `.await`에서만 넘긴다 |
| 오래 도는 코드 하나가 | 다른 thread를 막지 못한다 | 함께 묶인 future를 모두 막는다 |
| 책임 | 없다 | **각 future가 오래 붙들지 않을 책임을 진다** |

## yield_now

```rust
for chunk in chunks {
    process(chunk);                   // 동기 코드
    trpl::yield_now().await;          // 덩어리 사이마다 차례를 넘긴다
}
```

`trpl::sleep(1ms).await`으로도 차례는 넘어가지만, 기다릴 이유가 없는데 최소 1ms씩 쉽니다. `yield_now`는 기다리지 않고 차례만 넘깁니다.

공짜는 아닙니다. 계산을 잘게 쪼개 yield를 뿌리면 계산 자체가 느려질 수 있습니다. 정말 무거운 계산은 별도의 thread로 보내는 것이 맞고, 그 이야기는 17.6에서 합니다.

## future를 조립해서 timeout 만들기

```rust
use trpl::Either;

async fn timeout<F: Future>(
    future_to_try: F,
    max_time: Duration,
) -> Result<F::Output, Duration> {
    match trpl::select(future_to_try, trpl::sleep(max_time)).await {
        Either::Left(output) => Ok(output),       // future가 먼저 끝났다
        Either::Right(_) => Err(max_time),        // 타이머가 먼저 끝났다
    }
}
```

| 부분 | 뜻 |
|---|---|
| `F: Future` | 어떤 future든 받는다 |
| `F::Output` | 그 future가 끝나면서 내놓는 값의 타입. `F`와 다르다 |
| `trpl::select(a, b)` | 둘을 경주시킨다. 먼저 끝난 쪽이 `Left(a의 값)` 또는 `Right(b의 값)` |
| 인자 순서 | `select`는 언제나 첫 번째 인자를 먼저 poll한다. 시도할 future를 앞에 둔다 |
| 진 쪽 | **drop된다.** 기다리던 `.await`에서 그대로 끝나고, 그 뒤 코드는 실행되지 않는다 |

실제 프로젝트에서는 직접 만들지 않고 `tokio::time::timeout(duration, future).await`을 씁니다. 원리는 같습니다.

## timeout도 await point에서만 듣는다

timeout은 "타이머 future가 poll될 기회"가 있어야 동작합니다. 감싼 future가 `.await` 없이 돌고 있으면 타이머는 poll되지 않습니다. 시간이 지나도 아무 일도 일어나지 않습니다.

## 리뷰어의 체크포인트

- **async 안의 `thread::sleep`, `std::fs`, `std::net`, 긴 loop.** 그 줄이 도는 동안 같은 task의 모든 것이 선다. async 판(`trpl::sleep`, `trpl::read_to_string`)이 있으면 그것을 쓴다.
- **상태를 확인하며 도는 loop 안에 `.await`이 있는가.** `while !ready() { thread::sleep(..) }`는 timeout으로 감싸도 끊기지 않는다.
- **timeout으로 감싼 future가 실제로 await하는가.** 하지 않으면 그 timeout은 장식이다.
- **timeout에 진 future는 `.await`에서 버려진다.** 파일을 반쯤 쓰다가, 두 단계 중 한 단계만 하다가 끊겨도 괜찮은지 본다.
- **`select`의 인자 순서.** 먼저 적은 쪽이 먼저 poll된다.
- **yield를 줄마다 뿌린 코드.** 측정하고 넣었는지 묻는다. 무거운 계산이라면 thread가 맞는 도구다.
