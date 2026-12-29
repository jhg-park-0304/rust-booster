Python의 표준 라이브러리에는 이 단원의 세 구조가 그대로 있습니다.

| 구조 | Python | Rust |
|---|---|---|
| 하나씩 | `HTTPServer` | `for stream in listener.incoming()` |
| 요청마다 thread | `ThreadingHTTPServer` | `thread::spawn` |
| thread pool | `ThreadPoolExecutor(max_workers=4)` | 표준 라이브러리에 없다. 이 장에서 만든다. 실무에서는 crate |
| async | `asyncio`, uvicorn | tokio, axum |

```python
from concurrent.futures import ThreadPoolExecutor

pool = ThreadPoolExecutor(max_workers=4)
while True:
    conn, _ = server.accept()
    pool.submit(handle_connection, conn)
```

**`python -m http.server`는 요청마다 thread를 만듭니다.** `HTTPServer`로 직접 만들면 하나씩 처리하므로, 같은 handler라도 느린 요청에서 다르게 행동합니다.

**GIL이 바꾸는 것.** Python의 thread 4개는 기다리는 일은 동시에 하지만, 계산은 한 번에 하나만 합니다(보통의 CPython). 그래서 CPU를 쓰는 일에는 `ProcessPoolExecutor`나 worker process 여러 개를 씁니다. Rust의 thread 4개는 계산도 동시에 합니다. process를 나눌 필요가 없고, 대신 pool의 크기를 CPU core 수에 맞춥니다(`std::thread::available_parallelism()`).

**thread 하나가 실패하면.**

| | Python | Rust |
|---|---|---|
| 직접 만든 thread에서 예외, panic | 메시지를 쓰고 그 thread만 끝난다 | 같다 |
| pool에 준 일에서 | `Future` 안에 담긴다. `result()`를 부르지 않으면 **아무 메시지도 없다**. thread는 살아남는다 | pool을 어떻게 만들었는지에 달렸다 |

마지막 줄의 "thread는 살아남는다"는 `ThreadPoolExecutor`가 해 주는 일입니다. 직접 만드는 pool에서는 그 일도 우리 몫이고, 이 장에서 그것을 빠뜨리면 어떻게 되는지 봅니다.
