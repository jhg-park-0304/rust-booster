Python에는 refutable과 irrefutable의 구분이 없습니다. 모든 unpacking과 모든 "값이 있겠지"가 실행 중에 확인됩니다. Rust는 "맞지 않을 수 있다"를 타입에서 알아내고, 그 경우를 적지 않은 코드를 컴파일하지 않습니다.

| 하려는 일 | Python | Rust |
|---|---|---|
| dict에서 꺼내 바로 쓰기 | `count = d.get("cake")`. 없으면 `None`이 흘러간다 | `let Some(count) = d.get("cake");`는 `E0005` |
| 없으면 돌아가기 | `if count is None: return` | `let Some(count) = d.get("cake") else { return; };` |
| `None`이 섞인 목록 돌기 | `for x in items:`. 쓰는 줄에서 `TypeError` | `for Some(x) in items`는 `E0005` |
| 길이가 정해진 unpacking | `a, b = xs`. 길이가 다르면 `ValueError` | 배열이면 된다. slice면 `E0005` |

**`None`은 꺼낸 자리가 아니라 쓰는 자리에서 터진다.**

```python
count = stock.get("cake")     # None
...
print(count + 1)
# TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'
```

`get`이 `None`을 돌려준 줄과 예외가 나는 줄 사이에 코드가 얼마든지 있을 수 있습니다. Rust에서는 `get`이 `Option<&i32>`를 돌려주고, `Some(count)`로 풀려는 그 줄에서 "`None`일 때는?"을 물어 옵니다. 답을 적어야 다음 줄로 갈 수 있습니다.

**`let ... else`는 Python의 guard clause와 같은 자리다.**

```python
def run(line):
    words = line.split()
    if not words:
        print("(empty line)")
        return
    command, *args = words
```

```rust
let Some(command) = words.next() else {
    println!("(empty line)");
    return;
};
```

Python에서는 "확인"과 "꺼내기"가 따로 있어서, 확인을 잊고 꺼내도 문법으로는 문제가 없습니다. Rust의 `let ... else`는 꺼내는 pattern이 곧 확인이고, `else`가 떠나지 않으면 컴파일되지 않습니다(`E0308`).

**Python 개발자가 조심할 점.**

- `E0005`를 만났을 때 Python의 습관대로 "어차피 있을 값"이라고 보고 `.unwrap()`을 붙이면 Python과 같은 처지가 됩니다. 없을 때 panic합니다. rustc의 help는 `let ... else`를 권합니다.
- Python의 `match`는 맞는 `case`가 없으면 아무 일 없이 지나갑니다. Rust의 `match`는 모든 경우를 다뤄야 하고, 그래서 마지막 arm은 irrefutable pattern(`_`나 이름)인 경우가 많습니다.
- "이 pattern이 실패할 수 있는가"의 답은 Rust에서 타입에 있습니다. `Option`, `Result`, variant가 여럿인 enum, slice, 정수와 문자열의 literal이 실패할 수 있는 쪽입니다.
