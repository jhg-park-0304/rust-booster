Python에서는 함수, method, class, lambda가 모두 "부를 수 있는 객체" 하나로 통합니다. Rust에서는 **무엇을 붙잡고 있는가**에 따라 타입이 갈립니다.

| | Python | Rust |
|---|---|---|
| 함수를 인자로 받기 | `Callable[[int], int]` | `impl Fn(i32) -> i32` |
| 이름만 넘기기 | `map(str, items)` | `.map(ToString::to_string)` |
| 생성자를 함수로 | `map(Point, xs)` | `.map(Meters)`, `.map(Status::Value)` |
| dispatch 표 | `{"add": add, "neg": lambda n: -n}` | `match`나 `HashMap<&str, fn(i32) -> i32>` |
| field에 든 함수 | `button.on_click(x)` | `(button.on_click)(x)` |
| 함수를 돌려주기 | 그냥 돌려준다 | `impl Fn` 또는 `Box<dyn Fn>` |

**표에 상태가 있는 함수를 섞기.**

```python
offset = 100
ops = {
    "abs": abs,
    "shift": lambda n: n + offset,
}
```

Python의 lambda는 바깥 변수를 쓰든 말든 같은 종류의 객체입니다. Rust에서 `"shift"`는 `offset`을 붙잡으므로 `fn(i32) -> i32`에 들어가지 않습니다. 표 전체를 `Box<dyn Fn(i32) -> i32>`로 만들어야 합니다.

**붙잡는 때가 다르다.** Python의 lambda는 변수를 **부를 때** 읽습니다.

```python
fs = [lambda n: n + i for i in range(3)]
[f(0) for f in fs]      # [2, 2, 2]
```

Rust의 `(0..3).map(|i| move |n| n + i)`는 만들 때의 `i`를 갖고 있어서 0, 1, 2가 됩니다. 이 유명한 함정이 없습니다.

**Python 개발자가 조심할 점.**

- `obj.callback(x)`가 `E0599`이면 field에 든 함수입니다. 괄호를 붙이세요. Python은 attribute를 먼저 찾아 부르므로 둘이 구분되지 않습니다.
- `if` 양쪽에서 다른 lambda를 돌려주는 코드는 Python에서 흔합니다. Rust에서는 `Box<dyn Fn>`이거나, 많은 경우 `enum`이 더 나은 답입니다.
- `map(str.upper, items)`처럼 이름을 넘기는 습관은 그대로 쓸 수 있지만, reference가 한 겹 더 있으면 맞지 않습니다. 그때는 closure로 쓰면 됩니다.
