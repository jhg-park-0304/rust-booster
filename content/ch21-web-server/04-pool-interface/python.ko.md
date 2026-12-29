`concurrent.futures.ThreadPoolExecutor`가 이 단원에서 설계하는 것과 같은 일을 합니다.

| | Python | Rust |
|---|---|---|
| 만들기 | `ThreadPoolExecutor(max_workers=4)` | `ThreadPool::new(4)` |
| 일 넣기 | `pool.submit(handle, conn)` | `pool.execute(move \|\| handle(conn))` |
| 크기가 0일 때 | `ValueError: max_workers must be greater than 0` | `assert!`의 panic, 또는 `Err` |
| 일이 할 수 있는 것 | 아무 callable | `FnOnce() + Send + 'static` |
| 일의 결과 | `Future`를 돌려준다 | 이 장의 `execute`는 돌려주지 않는다 |

**signature가 말하는 양이 다릅니다.** Python에서 `submit(fn, /, *args, **kwargs)`를 보고 알 수 있는 것은 "부를 수 있는 것을 받는다"입니다. 그것이 몇 번 불리는지, 다른 thread에서 불리는지, 지역 변수를 써도 되는지는 문서에 있습니다. Rust에서는 셋 다 조건에 적혀 있고, 어기면 컴파일되지 않습니다.

**"나중에 불린다"의 함정은 Python에도 있습니다.**

```python
for conn in connections:
    pool.submit(lambda: handle(conn))   # 모두 마지막 conn을 볼 수 있다
```

`lambda`는 `conn`이라는 **이름**을 기억하므로, 실행될 때의 값을 봅니다. loop가 먼저 돌면 여러 일이 같은 연결을 처리합니다. `pool.submit(handle, conn)`으로 써야 그때의 값이 넘어갑니다. Rust의 closure는 값을 가져가거나 빌리고, 빌리는 쪽은 `'static` 조건이 막습니다. 같은 실수를 쓸 수 없습니다.

**예외와 `Result`.** Python의 생성자는 `ValueError`를 던지는 것이 관습이고, 부르는 쪽이 `try`로 잡을 수 있습니다. Rust의 panic은 잡으라고 있는 것이 아닙니다. 부르는 쪽이 대처할 수 있는 실패라면 처음부터 `Result`를 돌려주는 `build`로 만듭니다. Python에서 예외 하나로 하던 일이 Rust에서는 "버그인가, 있을 수 있는 입력인가"에 따라 둘로 나뉩니다.
