Python에서 같은 pool을 직접 쓰면 `queue.Queue`가 `Arc`, `Mutex`, channel의 일을 모두 합니다.

```python
import queue, threading

jobs = queue.Queue()

def worker():
    while True:
        job = jobs.get()       # 일이 올 때까지 기다린다. lock은 get 안에서 잡고 놓는다
        job()

for _ in range(4):
    threading.Thread(target=worker, daemon=True).start()

jobs.put(lambda: print("request handled"))
```

| | Python `queue.Queue` | Rust `mpsc` |
|---|---|---|
| 받는 쪽이 여럿 | 된다 | 안 된다. `Arc<Mutex<Receiver>>`로 만든다 |
| 다른 thread와 나누기 | 이름만 닿으면 된다 | `Arc::clone` |
| 담을 수 있는 것 | 무엇이든, 섞어서 | 한 타입. 섞으려면 `Box<dyn ...>` |
| 한도 | `Queue(maxsize=100)` | `sync_channel(100)` |
| 닫기 | 3.13부터 `shutdown()`. 그전에는 `None` 같은 신호 값을 보낸다 | 모든 `Sender`가 drop되면 닫힌다 |

**lock을 쥔 채 일하는 버그가 Python에는 잘 생기지 않습니다.** `get()`이 끝나면 lock도 풀려 있습니다. `with lock:`을 직접 쓴다면 들여쓰기가 lock의 범위를 보여 줍니다. Rust의 guard는 **값**이고, 이름 없는 임시값이면 범위가 눈에 보이지 않습니다. `while let` 한 줄이 문제가 되는 것은 그래서입니다.

**일이 실패하면.** 위의 Python worker도 `job()`이 예외를 던지면 `while` loop를 빠져나가 thread가 끝납니다. Rust와 똑같이 worker가 하나씩 사라집니다. `ThreadPoolExecutor`는 `except BaseException`으로 잡아서 `Future`에 담아 줍니다. Rust의 `catch_unwind`가 그 자리에 해당합니다.

| | 직접 만든 worker | 가져다 쓰는 pool |
|---|---|---|
| Python | `try: job() except Exception:`이 필요하다 | `ThreadPoolExecutor`가 한다 |
| Rust | `catch_unwind`가 필요하다 | `rayon`, `threadpool` 같은 crate가 한다 |

**일의 타입.** Python의 queue에는 무엇이든 들어가고, 부를 수 없는 것을 넣은 실수는 worker가 꺼냈을 때 드러납니다. `Box<dyn FnOnce() + Send>`는 "부를 수 있고 보낼 수 있다"를 넣는 자리에서 확인합니다.
