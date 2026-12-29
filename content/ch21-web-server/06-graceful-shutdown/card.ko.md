## 한 줄 모델

**pool의 `Drop`은 두 가지를 이 순서로 한다. 먼저 `Sender`를 없애 "더 없다"를 알리고, 그다음 worker를 `join`한다. 순서를 바꾸면 서로를 기다리며 멈춘다.**

```rust
pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());                    // 1. channel을 닫는다

        for worker in self.workers.drain(..) {       // 2. 기다린다
            println!("Shutting down worker {}", worker.id);
            worker.thread.join().unwrap();
        }
    }
}
```

```rust
// worker의 loop: channel이 닫히고 비면 끝난다
loop {
    let message = receiver.lock().unwrap().recv();
    match message {
        Ok(job) => job(),
        Err(_) => break,
    }
}
```

`let message = ...;`로 먼저 꺼내는 것은 앞 단원에서 본 이유 때문입니다. `match receiver.lock().unwrap().recv()`로 합치면 일하는 동안 lock을 쥡니다.

## 끝나는 과정

| 단계 | main | worker |
|---|---|---|
| 1 | `sender.take()`를 drop한다 | 하던 일을 계속한다 |
| 2 | `join()`에서 기다린다 | queue에 남은 일을 모두 꺼내 한다 |
| 3 | | 비었고 닫혔다. `recv()`가 `Err`, `break` |
| 4 | `join()`이 돌아온다. 다음 worker로 | thread가 끝났다 |

닫힌 channel은 남은 일을 버리지 않습니다. `recv()`는 **닫히고 비었을 때만** `Err`입니다.

## `&mut self`에서 값을 꺼내는 방법

`drop`은 `self`를 빌리기만 합니다. 그런데 `join`과 `drop(sender)`는 값을 소비합니다. 빌린 struct에서 field를 빼내면 구멍이 생기므로(`E0507`), 무언가를 남기고 꺼냅니다.

| 꺼낼 것 | 방법 | 남는 것 |
|---|---|---|
| `Vec`의 원소 전부 | `drain(..)` | 빈 `Vec` |
| `Default`가 있는 값 | `std::mem::take(&mut self.x)` | 기본값 |
| "비어 있음"이 없는 값 | `Option`으로 감싸고 `take()` | `None` |

`Option`은 마지막 선택입니다. 언제나 있는 값을 `Option`으로 감싸면 쓰는 곳마다 `as_ref().unwrap()`이 생깁니다.

## `drop`의 본문과 field

```text
pool이 scope를 벗어난다
  1. Drop::drop의 본문
  2. field들이 선언된 순서대로 drop된다
```

`Drop`을 구현하지 않아도 2번에서 `Sender`는 사라집니다. 본문에서 **기다리는 코드를 쓰는 순간**, 2번에서 저절로 일어나던 일을 본문으로 당겨 와야 합니다.

## `Drop`이 할 수 없는 것

| 하지 못하는 것 | 이유 | 대신 |
|---|---|---|
| 실패를 돌려주기 | 돌려주는 타입이 없다 | 직접 부르는 `shutdown()`을 따로 둔다 |
| 안전하게 panic하기 | 이미 panic 중이면 프로그램이 abort된다 | `if let Err(_) = worker.join()`으로 기록만 한다 |
| 언제나 불리기 | Ctrl-C, `process::exit`, `mem::forget`은 `Drop`을 부르지 않는다 | 신호를 받아 `main`이 정상으로 끝나게 한다 |
| 시간을 제한하기 | `join()`에는 제한이 없다 | 끝났다는 신호를 `recv_timeout`으로 기다린다 |

## 리뷰어의 체크포인트

- **`join()`이 있는 `Drop`마다, 그 thread를 끝내는 줄이 `join()`보다 위에 있는가.** 그 줄이 보이지 않으면 멈춘다.
- **`Sender`가 어딘가에 복사되어 남아 있는가.** `clone`이 하나라도 살아 있으면 닫히지 않는다.
- **컴파일러가 제안한 `.clone()`을 그대로 받아들였는가.** 타입은 맞고 뜻은 달라질 수 있다.
- **worker의 `recv().unwrap()`.** 정상 종료마다 panic한다.
- **`Drop` 안의 `unwrap()`.** 남은 정리를 건너뛰고, panic 중이라면 abort한다.
- **테스트가 `sleep`으로 끝을 짐작하는가.** pool을 drop하면 정확히 기다린다.
