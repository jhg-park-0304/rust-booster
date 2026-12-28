Python에서 channel에 해당하는 것은 `queue.Queue`입니다. 쓰는 모양은 비슷하고, 두 가지가 다릅니다. 넣은 값이 누구 것인지, 그리고 "더 올 것이 없다"를 어떻게 아는지입니다.

| | Python `queue.Queue` | Rust `mpsc::channel` |
|---|---|---|
| 넣기 | `q.put(x)`. `x`는 넣은 쪽에서도 그대로 쓸 수 있다 | `tx.send(x)`. `x`는 넘어갔다. 그 뒤에 쓰면 `E0382` |
| 꺼내기 | `q.get()`. 올 때까지 멈춘다 | `rx.recv()`. 올 때까지 멈춘다 |
| 더 올 것이 없다는 표시 | 직접 보낸다. 보통 `None` 같은 값 | `Sender`가 모두 사라지면 자동으로 닫힌다 |
| 표시를 빠뜨리면 | `get()`이 영원히 기다린다 | `Sender`가 하나라도 남으면 `recv()`가 영원히 기다린다 |
| 양 끝 | queue 하나를 모두가 넣고 꺼낸다 | 보내는 끝과 받는 끝의 타입이 다르다 |

**넣은 값이 누구 것인가.**

```python
import queue

q = queue.Queue()
report = ["3 files checked"]
q.put(report)
report.append("changed after put")
print(q.get())    # ['3 files checked', 'changed after put']
```

queue에 들어간 것은 list의 복사본이 아니라 같은 list입니다. 넣은 쪽이 그 뒤에 바꾼 내용이 받는 쪽에 보입니다. 두 thread가 같은 객체를 동시에 건드릴 수 있고, queue는 그것을 막아 주지 않습니다. Rust의 `send`는 값을 move하므로, 보낸 쪽에는 그 값이 남지 않습니다. "메시지로 주고받으면 공유가 없다"가 약속이 아니라 타입으로 보장됩니다.

**더 올 것이 없다는 표시.**

```python
def worker():
    for n in (10, 20, 30):
        q.put(n)
    q.put(None)              # 끝났다는 표시를 직접 보낸다

threading.Thread(target=worker).start()
while (value := q.get()) is not None:
    print("got", value)
```

Python에서는 끝을 알리는 값을 정해서 직접 보냅니다. 보내는 쪽이 여럿이면 몇 번 받아야 끝인지도 세어야 합니다. Rust에서는 `Sender`가 사라지는 것이 그 표시입니다. thread가 끝나면 그 thread의 `Sender`도 drop되므로 표시를 빠뜨릴 수 없습니다.

그 대신 반대쪽 실수가 생깁니다. **쓰지 않는 `Sender`가 어딘가에 살아 있으면** channel이 닫히지 않습니다. Python에서 `None`을 빠뜨린 것과 증상이 같습니다. 프로그램이 에러 없이 멈춰 있습니다.
