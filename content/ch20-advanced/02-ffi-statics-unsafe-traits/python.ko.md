Python에서 C 함수를 부르는 `ctypes`에도 signature를 적는 자리가 있습니다. 두 언어 모두 그 signature가 맞는지 **확인해 주지 않습니다.** 다른 점은 적지 않았을 때입니다.

| | Python `ctypes` | Rust |
|---|---|---|
| signature 적기 | `argtypes`, `restype`. 적지 않아도 된다 | `extern` block. 반드시 적는다 |
| 반환 타입을 적지 않으면 | `int`라고 가정한다 | 컴파일되지 않는다 |
| 문자열 | `b"rust"`. 끝의 0 byte는 알아서 붙는다 | `c"rust"` 또는 `CString` |
| 부르는 자리의 표시 | 없다 | `unsafe { }` |
| 전역 변수 바꾸기 | `global hits` | `static` + atomic 또는 `Mutex` |

```python
import ctypes
libc = ctypes.CDLL(None)
libc.strlen.argtypes = [ctypes.c_char_p]
libc.strlen.restype = ctypes.c_size_t
print(libc.strlen(b"rust"))       # 4
print(libc.strlen(b"a\0b.txt"))   # 1. C는 0 byte에서 끝난 것으로 본다
```

마지막 줄은 에러가 아닙니다. Rust의 `CString::new("a\0b.txt")`는 같은 입력을 `Err`로 돌려줍니다.

**전역 counter.** Python에서 자주 보는 모양입니다.

```python
hits = 0

def record_hit():
    global hits
    hits += 1
```

여러 thread가 부르면 Python에서도 셈이 빠질 수 있습니다. 읽고, 더하고, 쓰는 사이에 다른 thread로 넘어갈 수 있기 때문입니다. 다만 Python에서는 수가 틀릴 뿐이고, Rust의 `static mut`에서는 프로그램 전체의 의미가 사라지는 UB입니다. 그래서 Rust는 이 모양에 `unsafe`를 요구합니다. 두 언어 모두 답은 lock이나 atomic입니다.

**`const`는 Python에 없는 개념이다.** Python에서 `START = Counter()`라고 쓰면 module에 객체 하나가 생기고 모두가 그것을 함께 씁니다. 이것은 Rust의 `static`입니다. Rust의 `const START`는 객체가 아니라 식에 붙인 이름이라, 쓸 때마다 새 값이 나옵니다. Python의 "대문자 이름 = 상수"라는 습관으로 `const COUNTER: AtomicU32`를 쓰면 늘 0부터 시작하는 counter가 됩니다.

**Python 개발자가 조심할 점.**

- `CString::new(name)?.as_ptr()`를 변수에 담아 두지 마세요. Python에서는 reference count가 원본을 살려 두지만, Rust의 raw pointer는 아무것도 살려 두지 않습니다.
- `unsafe impl Send`는 type checker를 달래는 `# type: ignore`가 아닙니다. `# type: ignore`가 틀려도 실행은 그대로이지만, 틀린 `unsafe impl Send`는 data race를 만듭니다.
