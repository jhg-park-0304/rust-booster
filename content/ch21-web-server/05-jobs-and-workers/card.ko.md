## 한 줄 모델

**일(closure)을 `Box`에 담아 channel로 보내고, worker들은 channel의 받는 쪽 하나를 `Arc<Mutex<_>>`로 함께 쓴다. lock은 일을 꺼내는 동안만 쥐고, 일을 하는 동안에는 놓는다.**

```rust
use std::sync::{Arc, Mutex, mpsc};
use std::thread;

type Job = Box<dyn FnOnce() + Send + 'static>;

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: mpsc::Sender<Job>,
}

impl ThreadPool {
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();
        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(size);
        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }
        ThreadPool { workers, sender }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        self.sender.send(Box::new(f)).unwrap();
    }
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let job = receiver.lock().unwrap().recv().unwrap();   // 꺼내고, 여기서 lock을 놓는다
                println!("Worker {id} got a job; executing.");
                job();
            }
        });
        Worker { id, thread }
    }
}
```

## 타입을 바깥에서 안으로 읽기

`Arc<Mutex<mpsc::Receiver<Box<dyn FnOnce() + Send + 'static>>>>`는 이 책에서 가장 긴 타입입니다. 층마다 문제 하나의 답입니다.

| 층 | 푸는 문제 | 없으면 |
|---|---|---|
| `Arc` | worker 여럿이 함께 소유한다 | `E0382` 두 번째 worker에게 줄 것이 없다 |
| `Mutex` | 한 번에 한 명만 꺼낸다 | `E0277` cannot be **shared** between threads safely |
| `Receiver` | 일이 없으면 기다리고, 오면 깨어난다 | 직접 확인하며 도는 loop |
| `Box<dyn ...>` | 타입이 제각각인 closure를 한 줄에 세운다 | closure마다 다른 타입이라 channel 하나에 못 넣는다 |
| `FnOnce()` | 일을 꺼내서 한 번 부른다 | |
| `Send` | 일을 다른 thread로 보낸다 | `E0277` cannot be **sent** between threads safely |
| `'static` | 언제 실행될지 모른다 | 빌린 것이 먼저 사라질 수 있다 |

`dyn`으로 만들면 closure가 가졌던 정보가 지워지므로, `Send`를 `dyn` 옆에 다시 적어야 합니다.

## lock이 어디까지 사는가

이 단원에서 가장 중요한 표입니다. 컴파일러도, 결과를 보는 테스트도 알려 주지 않습니다.

| 코드 | 일하는 동안 lock | 동시에 하는 일 |
|---|---|---|
| `let job = receiver.lock().unwrap().recv().unwrap(); job();` | 놓았다 | worker 수만큼 |
| `while let Ok(job) = receiver.lock().unwrap().recv() { job(); }` | **쥐고 있다** | **1** |
| `match receiver.lock().unwrap().recv() { Ok(job) => job(), .. }` | **쥐고 있다** | **1** |

`let` 문의 임시값은 `;`에서 사라지고, `while let`과 `match`의 임시값은 본문이 끝날 때 사라집니다. 짧고 예쁜 쪽이 틀린 드문 경우입니다.

일이 없을 때 worker 한 명이 `recv()`로 기다리면서 lock을 쥐고 있는 것은 괜찮습니다. 나머지도 어차피 할 일이 없어서 `lock()`에서 기다립니다. 일이 오면 그 한 명이 꺼내며 lock을 놓고, 다음 사람이 `recv()` 앞에 섭니다.

## 일이 panic하면

요청마다 thread를 만들 때와 달리 pool의 thread는 다시 쓰는 것입니다.

| | 잃는 것 |
|---|---|
| 요청마다 thread | 그 요청 |
| pool, lock을 놓고 일한다 | 그 요청과 **worker 한 명** |
| pool, lock을 쥐고 일한다 | poison으로 **pool 전체** |

실무의 pool은 일을 부르는 자리에서 `catch_unwind`로 panic을 멈춥니다.

## 리뷰어의 체크포인트

- **`lock()`이 `while let`, `match`, `for`의 첫 줄에 있는가.** 본문 전체에서 lock을 쥔다.
- **`recv()`와 `send()`의 `unwrap()`.** 상대가 사라지면 `Err`다. 언제 사라지는지, 그때 panic이 맞는지 본다.
- **queue에 한도가 있는가.** `mpsc::channel()`은 끝없이 쌓인다. `mpsc::sync_channel(n)`은 `n`개에서 멈춘다.
- **일이 panic하면 worker가 살아남는가.**
- **동시에 도는지를 확인한 테스트가 있는가.** 결과만 보는 테스트는 한 번에 하나씩 해도 통과한다.
- **`Box<dyn Trait>`에 `Send`가 필요한데 빠졌는가.** 에러는 정의가 아니라 `spawn`에서 난다.
