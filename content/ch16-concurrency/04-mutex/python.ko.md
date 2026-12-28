Python의 `threading.Lock`과 Rust의 `Mutex`는 하는 일이 같고 놓인 자리가 다릅니다. Python의 lock은 데이터 **옆에** 있고, Rust의 `Mutex`는 데이터를 **안에** 갖고 있습니다.

| | Python `threading.Lock` | Rust `Mutex<T>` |
|---|---|---|
| lock과 데이터의 관계 | 없다. 어느 lock이 어느 값을 지키는지는 주석과 약속이다 | 타입이 묶는다. 값은 `Mutex` 안에 있다 |
| lock을 잡지 않고 값을 쓴다 | 실행된다. 경고도 없다 | 컴파일되지 않는다 |
| 풀기 | `with lock:` block의 끝. `acquire()`만 쓰면 `release()`를 잊을 수 있다 | guard가 사라질 때. 잊을 수 없다 |
| 같은 thread가 다시 잡는다 | 멈춘다. `RLock`은 다시 잡을 수 있다 | 돌아오지 않는다. `Mutex`는 다시 잡을 수 있는 lock이 아니다 |
| lock을 쥔 채 예외 | `with`가 lock을 풀고 끝난다. 값이 반쯤 바뀌었다는 표시는 없다 | panic이면 `Mutex`가 poisoned가 된다 |

**lock을 잊어도 실행된다.**

```python
import threading

lock = threading.Lock()
balance = 0

def deposit(n):
    global balance
    with lock:
        balance += n

def withdraw(n):
    global balance
    balance -= n          # lock을 잊었다. 실행되고, 경고도 없다
```

`withdraw`가 틀렸다는 것을 알려 주는 것은 아무것도 없습니다. `balance`와 `lock`이 관계있다는 사실이 코드 어디에도 적혀 있지 않기 때문입니다. 리뷰어는 `balance`를 쓰는 곳을 전부 찾아 하나씩 확인해야 합니다. Rust에서는 `balance`가 `Mutex<i64>` 안에 있으므로 `lock()` 없이 쓰는 코드는 컴파일되지 않습니다. 확인할 곳이 "값을 쓰는 모든 곳"에서 "`lock()`을 부르는 곳"으로 줄어듭니다.

**같은 thread가 다시 잡으면.**

```python
lock.acquire()
print(lock.acquire(blocking=False))    # False: 이미 잡혀 있다
```

Python의 `Lock`도 같은 thread가 두 번 잡을 수 없습니다. `blocking=False` 없이 불렀다면 영원히 멈춥니다. 이 점은 Rust의 `Mutex`와 같습니다. Python에서는 이 문제를 `RLock`으로 피하는 일이 많은데, Rust의 `Mutex`에는 그런 동작이 없습니다. guard를 쥔 구간을 짧게 만드는 것이 답입니다.

**lock을 쥔 채 실패하면.** Python의 `with lock:` 안에서 예외가 나면 lock은 풀리고 예외는 위로 올라갑니다. 그 안에서 값을 반만 바꾼 상태였더라도 다음 thread는 아무것도 모른 채 그 값을 씁니다. Rust는 그 상황에 poison이라는 표시를 남기고, 다음 `lock()`이 그것을 `Err`로 알려 줍니다.
