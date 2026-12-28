Python에서는 모든 객체가 reference count로 관리되고, 모든 thread가 모든 객체에 닿을 수 있습니다. 그래서 `Arc`에 해당하는 것을 **쓸 일이 없습니다.** Rust는 그 두 가지를 타입에 적게 합니다.

| | Python | Rust |
|---|---|---|
| 여러 thread가 한 객체를 함께 쓴다 | 아무것도 쓰지 않아도 된다. 이름만 닿으면 된다 | `Arc<T>`로 감싸고 thread마다 `Arc::clone` |
| 그 객체를 thread에서 바꾼다 | 그냥 바꾼다. lock은 약속이다 | `Mutex<T>` 없이는 컴파일되지 않는다 |
| "이 값은 여러 thread가 바꾼다"는 사실 | 코드를 다 읽어야 안다 | 타입 `Arc<Mutex<T>>`에 적혀 있다 |
| 읽기만 하는 공유 | 구분이 없다 | `Arc<T>`. 바꾸는 코드는 컴파일되지 않는다 |

```python
import threading

lock = threading.Lock()
hits = {}

def record(word):
    with lock:
        hits[word] = len(word)

threads = [threading.Thread(target=record, args=(w,)) for w in ["apple", "kiwi", "banana"]]
```

`hits`가 세 thread에서 쓰인다는 것은 `record`의 본문을 읽어야 압니다. `hits`의 타입은 그냥 `dict`입니다. 같은 일을 하는 Rust 코드에서는 그 값의 타입이 `Arc<Mutex<HashMap<&str, usize>>>`입니다. 타입이 길어진 만큼 정보가 들어 있습니다. 함수의 인자 타입만 보고도 "이 값은 다른 thread와 공유되고, 바뀐다"를 알 수 있습니다.

**`counter += 1`은 한 단계가 아닙니다.**

```python
counter += 1     # 읽고(LOAD), 더하고(BINARY_OP), 다시 쓴다(STORE)
```

읽기와 쓰기 사이에 다른 thread가 끼어들면 더한 것 하나가 사라질 수 있습니다. Python은 이것을 막지 않으므로 lock을 직접 잡아야 하고, 잊어도 실행됩니다. Rust에서는 `Arc<u32>`를 `+= 1` 하는 코드가 컴파일되지 않습니다. `Mutex`의 guard를 통하거나 atomic의 `fetch_add`를 써야 하고, 둘 다 읽기와 쓰기를 한 덩어리로 만듭니다.

**deadlock은 두 언어가 같습니다.**

```python
with lock:
    t = threading.Thread(target=work)   # work도 lock을 잡는다
    t.start()
    t.join()                            # 돌아오지 않는다
```

lock을 쥔 채 그 lock이 필요한 thread를 기다리면 Python에서도 멈춥니다. 이 종류의 실수는 Rust의 타입도 잡지 못합니다. Rust가 막아 주는 것은 "lock 없이 값을 쓰는 것"까지이고, "lock을 쥔 채 무엇을 기다리는가"는 여전히 사람이 읽어야 합니다.
