Python에는 `Send`와 `Sync`에 해당하는 것이 없습니다. 어떤 객체든 thread로 넘길 수 있고, 그 객체가 thread에 안전한지는 **문서를 읽어야** 압니다.

| | Python | Rust |
|---|---|---|
| "이 객체를 다른 thread로 넘겨도 되는가" | 문서에 적혀 있다. 적혀 있지 않으면 모른다 | 타입이 `Send`인가. 컴파일러가 안다 |
| "여러 thread가 함께 써도 되는가" | 문서에 "thread-safe"라고 적혀 있는가 | 타입이 `Sync`인가 |
| 틀렸을 때 | 실행 중에, 타이밍이 맞을 때 드러난다. 라이브러리가 검사하면 예외가 난다 | 컴파일되지 않는다 |
| 내가 만든 class | 아무 표시가 없다 | field에 따라 자동으로 정해진다 |

```python
import threading

class Stats:
    def __init__(self):
        self.seen = []

    def record(self, n):
        self.seen.append(n)

stats = Stats()
t = threading.Thread(target=lambda: [stats.record(n) for n in (1, 2, 3)])
t.start()
```

이 코드는 실행됩니다. `Stats`가 여러 thread에서 써도 되게 만들어졌는지는 아무도 확인하지 않았습니다. 이 lesson의 마지막 문제가 같은 구조의 Rust 코드이고, 그쪽은 컴파일되지 않습니다.

**실행 중에 검사하는 라이브러리도 있습니다.**

```python
import sqlite3, threading

conn = sqlite3.connect(":memory:")

def use_conn():
    conn.execute("select 1")     # ProgrammingError

threading.Thread(target=use_conn).start()
```

```text
ProgrammingError: SQLite objects created in a thread can only be used in that same thread.
```

`sqlite3`의 connection은 "만든 thread에서만 쓸 수 있다"는 규칙을 갖고 있고, 다른 thread에서 쓰면 **그 줄이 실행될 때** 예외를 냅니다. Rust의 말로 하면 이 connection은 `Send`가 아닙니다. 차이는 알게 되는 때입니다.

| | 규칙을 어디에 적는가 | 어겼을 때 |
|---|---|---|
| Python `sqlite3` | 라이브러리가 직접 쓴 실행 시점 검사 | 그 경로가 실행될 때 예외 |
| 검사가 없는 Python 객체 | 문서, 또는 어디에도 없음 | 가끔 틀린 결과 |
| Rust | 타입의 `Send`/`Sync` | 컴파일 에러 |

Python에서 온 사람에게 `Send` 에러는 처음에 방해물로 보입니다. "실행하면 될 텐데 왜 막는가." 답은 위의 표 가운데 줄입니다. 검사가 없는 객체를 thread에서 함께 쓰는 코드는 대부분의 실행에서 맞게 동작하고, 그래서 테스트를 통과합니다. Rust의 에러는 그 코드가 운영에서 가끔 틀리기 전에, 모든 경우에 대해 한 번 말해 줍니다.
