Python에서는 `with`가 같은 일을 합니다.

```python
from concurrent.futures import ThreadPoolExecutor

with ThreadPoolExecutor(max_workers=4) as pool:
    for request in requests:
        pool.submit(handle, request)
# 여기서는 모든 일이 끝나 있다
```

| | Python | Rust, 이 단원의 `ThreadPool` |
|---|---|---|
| 끝내기 | `with`의 끝, 또는 `pool.shutdown()` | scope의 끝, 또는 `drop(pool)` |
| 새 일 | `submit`이 `RuntimeError` | `drop`된 pool은 이름을 쓸 수 없다. 컴파일 에러 |
| 남은 일 | 모두 한다 | 모두 한다 |
| 남은 일 버리기 | `shutdown(cancel_futures=True)` | 직접 만들어야 한다 |
| 일의 실패 | `Future`에 담긴다. `result()`를 부를 때 보인다 | worker가 panic하고 `join()`이 `Err` |

**`main`이 끝날 때의 기본값이 반대입니다.** 이 단원의 첫 문제가 Python 개발자를 놀라게 하는 이유입니다.

| `main`이 끝났을 때 아직 도는 thread | |
|---|---|
| Python `Thread(...)` | interpreter가 끝날 때까지 **기다려 준다** |
| Python `Thread(..., daemon=True)` | 하던 자리에서 사라진다 |
| Rust `thread::spawn` | 하던 자리에서 사라진다. 언제나 `daemon=True`인 셈이다 |

`with` 없이 만든 `ThreadPoolExecutor`도 interpreter가 끝날 때 남은 일을 모두 합니다. Rust에서는 기다리는 줄을 직접 쓰지 않으면 아무도 기다리지 않습니다.

**정리하는 코드가 불리는 때.** `__del__`은 언제 불릴지 정해져 있지 않아서 Python은 `with`를 씁니다. `Drop`은 scope의 끝에서 불린다는 것이 정해져 있어서, `with`에 해당하는 문법이 따로 없습니다. 대신 `with`는 `__exit__`에서 예외를 던질 수 있고, `Drop`은 실패를 돌려줄 수 없습니다.

**실패를 알게 되는 곳.** Python의 pool에서 일이 예외를 던지면 `with`는 조용히 끝납니다. `future.result()`를 부르지 않으면 실패가 있었다는 것도 모릅니다. 이 단원의 pool에서는 worker의 `join()`이 `Err`를 돌려주므로, 버리지 않는 한 끝낼 때 드러납니다.
