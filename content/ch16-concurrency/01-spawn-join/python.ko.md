Python의 `threading`과 모양은 비슷하지만, 기본 동작 세 가지가 반대입니다.

| | Python | Rust |
|---|---|---|
| thread 만들기 | `threading.Thread(target=f).start()` | `thread::spawn(\|\| ...)` |
| main이 끝날 때 | daemon이 아닌 thread가 끝날 때까지 **기다린다** | 기다리지 않는다. `join`해야 한다 |
| 결과 받기 | `join()`은 `None`을 돌려준다. 값은 공유 변수나 `Queue`로 꺼낸다 | `join()`이 closure의 반환값을 돌려준다 |
| thread 안에서 실패 | traceback이 stderr에 찍히고, `join()`은 아무 일 없이 돌아온다 | `join()`이 `Err`를 돌려준다 |
| 동시에 실행 | GIL 때문에 Python 코드는 한 번에 한 thread만 돈다 | 여러 코어에서 실제로 동시에 돈다 |

**main이 끝날 때.**

```python
import threading, time

def work():
    time.sleep(0.5)
    print("worker done")

threading.Thread(target=work).start()
print("main done")
# main done
# worker done      <- 프로세스가 worker를 기다렸다
```

같은 모양의 Rust 프로그램은 `main done`만 출력하고 끝납니다. Rust의 thread는 Python에서 `daemon=True`로 만든 thread처럼 동작합니다. Python에서 넘어온 사람이 가장 먼저 놓치는 것이 이 `join`입니다.

**thread 안에서 실패했을 때.**

```python
def bad():
    raise ValueError("bad input")

t = threading.Thread(target=bad)
t.start()
print("join returns", t.join())    # join returns None
print("main continues")
```

Python에서는 traceback이 stderr에 찍힐 뿐, `join()`을 부른 쪽은 실패를 알 수 없습니다. Rust의 `join()`은 `Result`를 돌려주므로 실패가 값으로 옵니다. 그 `Result`를 쓰지 않고 버리면 컴파일러가 경고합니다. 무시하려면 `let _ = handle.join();`처럼 무시한다고 적어야 합니다.

**동시에 실행.** CPython의 보통 빌드에서는 GIL 때문에 thread를 늘려도 계산이 빨라지지 않고, thread는 주로 I/O를 기다리는 데 씁니다. Rust의 thread는 실제로 동시에 돌기 때문에 계산이 빨라지고, 그만큼 "두 thread가 같은 값을 동시에 건드린다"가 실제 문제가 됩니다. 이 장의 나머지는 Rust가 그 문제를 컴파일할 때 어떻게 막는지를 다룹니다.
