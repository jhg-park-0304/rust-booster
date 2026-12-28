## 한 줄 모델

**thread는 운영체제가 돌리고, task는 runtime이 돌리고, future는 task 안에서 돈다. 계산이 무거운 일은 thread에, 기다림이 많은 일은 async에 맡긴다. 둘 중 하나를 고르는 것이 아니라 섞어 쓰는 것이 보통이다.**

```rust
let (tx, mut rx) = trpl::channel();

thread::spawn(move || {                       // 무거운 일은 thread에서
    for frame in 1..=3 {
        tx.send(encode(frame)).unwrap();      // send는 async가 아니다. thread에서 그냥 부른다
    }
});

trpl::block_on(async {                        // 기다리는 일은 async에서
    while let Some(done) = rx.recv().await {
        println!("{done}");
    }
});
```

## 세 단위

| | thread | task | future |
|---|---|---|---|
| 만드는 방법 | `thread::spawn(closure)` | `trpl::spawn_task(future)` | `async { }`, async fn 호출 |
| 누가 돌리는가 | 운영체제 | runtime | 그것을 `.await`하거나 `join`한 task |
| 차례가 바뀌는 때 | 아무 때나 | `.await`에서 | `.await`에서 |
| 하나의 비용 | 크다. 자기 stack을 가진다 | 작다 | 가장 작다. 값 하나다 |
| 수만 개를 동시에 | 어렵다 | 된다 | 된다 |
| 안에서 blocking 코드가 돌면 | 그 thread만 선다 | runtime의 worker thread 하나를 붙든다 | 같은 task의 future가 모두 선다 |
| 넘기는 것의 조건 | `Send + 'static` | `Send + 'static` | 없다 |

runtime 자신이 여러 thread로 되어 있습니다. task는 그 worker thread들 위에서 돌고, `.await`을 지나며 다른 thread로 옮겨질 수 있습니다. 그래서 `spawn_task`에 넘기는 future는 `Send`여야 합니다. `join`과 `select`로 묶은 future는 한 task 안에 머물므로 그런 조건이 없습니다.

## 어느 것을 쓰는가

| 일의 성격 | 예 | 맞는 도구 |
|---|---|---|
| CPU-bound. 계산이 시간을 쓴다 | 인코딩, 압축, 해시, 큰 데이터 처리 | thread |
| I/O-bound. 기다림이 시간을 쓴다 | network 요청, 메시지 수신, timer | async |
| 둘 다 | 계산하고, 그 결과를 알린다 | thread에서 계산하고 async channel로 보낸다 |

## 두 세계를 잇는 방법

| 방향 | 방법 |
|---|---|
| thread에서 async 쪽으로 값 보내기 | `trpl::channel`의 `tx.send(v)`. async가 아니라서 어디서든 부를 수 있다 |
| async에서 blocking 일 맡기기 | `thread::spawn` + channel. tokio에는 `tokio::task::spawn_blocking(..).await`도 있다 |
| 동기 코드에서 future 하나를 끝까지 돌리기 | `trpl::block_on(fut)` |
| async 코드에서 future를 기다리기 | `.await`. **`block_on`을 부르면 panic한다** |

## Send가 아닌 future

```text
error: future cannot be sent between threads safely
note: future is not `Send` as this value is used across an await
```

future는 `.await`에서 멈추는 동안 살아 있는 지역 변수를 모두 품고 있습니다. 그중 하나라도 `Send`가 아니면 future 전체가 `Send`가 아닙니다.

| `.await`을 건너 들고 있는 값 | `spawn_task`에 | 고치는 방법 |
|---|---|---|
| `Rc<T>` | 막힌다 | `Arc<T>` |
| `std::sync::MutexGuard` | 막힌다 | `.await` 전에 guard를 drop한다 |
| `Arc<T>`, `String`, `Vec<T>` | 된다 | |
| `.await` 전에 scope가 끝난 `Rc<T>` | 된다 | |

이 에러에는 `E0277` 같은 번호가 없습니다. note가 문제의 값과 `.await` 줄을 정확히 가리킵니다.

## 리뷰어의 체크포인트

- **async 안의 무거운 계산.** yield를 뿌리는 것은 임시방편이다. thread로 옮기고 결과를 channel이나 handle로 받는다.
- **blocking 코드를 `spawn_task`로 옮긴 것.** 호출한 쪽은 풀려나지만 runtime의 worker 하나가 붙들린다. worker는 CPU 코어 수만큼뿐이다.
- **async 안에서 부르는 동기 helper.** 그 안에 `block_on`이 있으면 실행 중에 panic한다. 컴파일러는 알려 주지 않는다.
- **`future cannot be sent between threads safely`.** note가 가리키는 값을 본다. `.await` 전에 놓을 수 있는가, `Send`인 타입으로 바꿀 수 있는가.
- **thread가 쥔 `Sender`.** thread가 끝나야 channel이 닫힌다. thread가 끝나지 않는 loop를 돌면 받는 쪽도 끝나지 않는다.
- **async가 꼭 필요한가.** 기다릴 일이 없는 계산 위주의 프로그램은 thread나 보통의 동기 코드가 더 단순하다.
