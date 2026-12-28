## 한 줄 모델

**여러 일을 함께 진행시키는 방법은 둘이다. `spawn_task`는 future를 runtime에 맡겨 곧바로 실행되게 하고, `join`은 여러 future를 지금 task 안에서 번갈아 진행시킨다. 맨 바깥 future가 끝나면 남은 task는 그 자리에서 버려진다.**

```rust
trpl::block_on(async {
    let handle = trpl::spawn_task(async { load("a").await });    // 지금부터 실행된다
    let (b, c) = trpl::join(load("b"), load("c")).await;         // 둘을 함께 진행시키고, 둘 다 기다린다
    let a = handle.await.unwrap();                               // task가 끝나기를 기다린다
});
```

## spawn_task와 join

| | `trpl::spawn_task(fut)` | `trpl::join(a, b).await` |
|---|---|---|
| 언제 시작하는가 | 부르는 즉시 | `.await`할 때 |
| 어디서 도는가 | 새 task. 다른 thread에서 돌 수 있다 | 지금 task 안. 한 thread에서 번갈아 |
| 바깥 변수 | 빌릴 수 없다(`'static`). `async move`로 가져간다 | 빌릴 수 있다 |
| 결과 | `handle.await`이 `Result<T, JoinError>` | `(A, B)` |
| 안에서 panic하면 | 그 task만 끝난다. `handle.await`이 `Err` | 지금 task가 panic한다 |
| 다른 일과의 순서 | 정해지지 않는다 | 인자 순서대로 진행시킨다. 실행할 때마다 같다 |

task는 runtime이 관리하는 가벼운 thread라고 보면 됩니다. 16.1의 표가 거의 그대로 옮겨집니다.

| thread (16.1) | task (17.2) |
|---|---|
| `thread::spawn(closure)` | `trpl::spawn_task(future)` |
| `handle.join()`. thread를 멈추고 기다린다 | `handle.await`. task를 멈추고, thread는 다른 일을 한다 |
| `main`이 끝나면 남은 thread는 중단된다 | `block_on`에 넘긴 future가 끝나면 남은 task는 버려진다 |
| `thread::sleep(d)` | `trpl::sleep(d).await` |

## 함께 진행된다는 것

`.await`을 연달아 쓰면 차례로 실행됩니다(17.1). `join`에 넘기면 함께 진행됩니다.

```rust
let a = load("a").await;                                  // 1초
let b = load("b").await;                                  // 또 1초. 합쳐서 2초

let (a, b) = trpl::join(load("a"), load("b")).await;      // 합쳐서 1초
```

`join`은 첫 번째 future를 멈출 때까지 실행하고, 두 번째 future를 멈출 때까지 실행하고, 다시 첫 번째로 돌아옵니다. 멈추는 자리는 `.await`입니다. **한 thread에서 번갈아 실행하는 것이지 동시에 두 줄이 실행되는 것이 아닙니다.** 그래서 기다리는 일(network, timer)은 겹쳐지고, 계산하는 일은 겹쳐지지 않습니다.

| 이름 | 받는 것 |
|---|---|
| `trpl::join(a, b)` | future 둘 |
| `trpl::join3(a, b, c)` | future 셋 |
| `trpl::join!(a, b, c, ...)` | 개수가 정해진 future 여러 개. 타입이 서로 달라도 된다 |
| `trpl::join_all(futures)` | 개수를 실행 중에 아는 future들. 타입이 모두 같아야 한다(17.5) |

## 리뷰어의 체크포인트

- **서로 상관없는 일을 `.await`으로 줄 세운 곳.** 뒤의 일이 앞의 결과를 쓰지 않는다면 `join`으로 묶어 기다리는 시간을 줄일 수 있다.
- **`spawn_task`가 돌려준 handle을 버린 곳.** 그 task가 끝나기 전에 프로그램이 끝날 수 있고, task 안의 panic을 아무도 모른다. 16.1의 `join` 없는 thread와 같은 문제다.
- **`spawn_task(...)`에 곧바로 `.await`을 붙인 곳.** task를 만들자마자 기다리면 차례로 실행된다. 먼저 모두 spawn하고, 그다음에 handle을 기다려야 함께 돈다.
- **`join` 안의 future 하나가 panic하면 같이 묶인 나머지도 끝난다.** 하나의 실패가 나머지를 죽이면 안 되는 자리라면 task로 나누거나 `Result`로 실패를 돌려준다.
- **task끼리의 출력 순서에 기대는 코드.** 서로 다른 task는 다른 thread에서 돌 수 있다. 순서가 필요하면 `handle.await`으로 받아서 정해진 순서로 쓴다.
- **`async move`가 가져간 것.** `spawn_task`에 넘긴 block은 쓰는 변수를 통째로 가져간다. 그 뒤에 같은 변수를 쓰면 `E0382`다.
