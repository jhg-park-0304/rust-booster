Python에서는 thread에 무엇을 넘길지 고민할 일이 없습니다. 모든 thread가 모든 변수를 그대로 봅니다. Rust에서는 "이 값은 이제 누구 것인가"를 thread를 만드는 자리에서 정해야 합니다.

| | Python | Rust |
|---|---|---|
| thread가 바깥 변수를 쓴다 | 그냥 쓴다. 모두가 같은 객체를 본다 | `move`로 넘겨받거나 scope 안에서 빌린다 |
| 넘긴 뒤 원래 쪽에서 쓴다 | 된다. 양쪽이 동시에 바꿀 수도 있다 | move했으면 `E0382`. 복사했으면 서로 다른 값 |
| 두 thread가 같은 list를 바꾼다 | 실행된다. 결과는 타이밍에 달려 있다 | `E0499`. 컴파일되지 않는다 |
| closure가 변수를 잡는 때 | 호출할 때 변수를 다시 읽는다 | `move`는 만들 때 값을 가져간다 |

**모두가 같은 것을 본다.**

```python
import threading

count = 0
log = ["start"]

def work():
    global count
    count += 10
    log.append("worker")

t = threading.Thread(target=work)
t.start()
t.join()
count += 1
print(count, log)    # 11 ['start', 'worker']
```

thread가 바꾼 `count`와 `log`가 main에서 그대로 보입니다. Rust에서 `move` closure로 같은 일을 하면 thread는 `count`의 복사본을 올리고 `log`를 통째로 가져갑니다. main의 `count`는 `1`이 되고, `log`는 main에서 더 쓸 수 없습니다. "같은 것을 함께 본다"는 Rust에서 `Arc`와 `Mutex`를 적어야만 얻는 동작입니다(16.3).

Python의 방식은 편하지만, 어느 thread가 어느 값을 건드리는지가 코드에 적혀 있지 않습니다. 리뷰어는 함수 안을 전부 읽어야 압니다. Rust에서는 `move`와 closure가 쓰는 변수만 보면 thread로 넘어간 것의 목록이 나옵니다.

**closure가 변수를 잡는 때.**

```python
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])            # [2, 2, 2]

funcs = [lambda i=i: i for i in range(3)]
print([f() for f in funcs])            # [0, 1, 2]
```

Python의 closure는 변수 `i` 자체를 가리키고, 호출할 때 그 값을 읽습니다. 그래서 loop에서 만든 thread들이 모두 마지막 `i`를 보는 버그가 흔합니다. Rust의 `move` closure는 **만드는 순간의 값**을 가져가므로 loop 안에서 `thread::spawn(move || ... i ...)`를 쓰면 thread마다 자기 `i`를 갖습니다.
