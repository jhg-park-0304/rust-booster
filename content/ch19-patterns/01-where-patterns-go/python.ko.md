Python도 값을 풀어 이름에 담는 문법(unpacking)을 같은 자리들에 씁니다. 모양은 거의 같고, 모양이 틀렸을 때 알게 되는 시점이 다릅니다.

| 자리 | Python | Rust |
|---|---|---|
| 대입 | `low, high = stats(scores)` | `let (low, high) = stats(&scores);` |
| 개수가 다르면 | 실행 중 `ValueError` | 컴파일 에러 `E0308` |
| `for` | `for i, (name, score) in enumerate(scores):` | `for (i, (name, score)) in scores.iter().enumerate()` |
| 값이 있을 때만 | `if (m := find(x)) is not None:` | `if let Some(m) = find(x)` |
| 있는 동안 반복 | `while stack:` 다음 줄에 `top = stack.pop()` | `while let Some(top) = stack.pop()` |
| parameter | 풀 수 없다. 본문에서 `x, y = point` | `fn f(&(x, y): &(i32, i32))` |

**개수가 다른 unpacking은 실행해야 드러난다.**

```python
low, high = stats([70, 95, 82])
# ValueError: too many values to unpack (expected 2)
```

함수가 값을 셋 돌려주도록 바뀌면 Python에서는 그 줄이 실행될 때 예외가 납니다. `for rank, name, score in enumerate(...)`처럼 괄호를 빠뜨린 것도 첫 원소를 꺼낼 때 `ValueError: not enough values to unpack (expected 3, got 2)`로 알게 됩니다. Rust에서는 둘 다 `E0308`이고 프로그램이 만들어지지 않습니다. tuple의 길이가 타입의 일부이기 때문입니다.

**`:=`로 묶은 이름은 `if` 밖에서도 보인다.**

```python
if (number := int(text)) > 40:
    ...
print(number)        # 여기서도 쓸 수 있다
```

Rust의 `if let Ok(number) = text.parse::<i32>()`에서 `number`는 그 중괄호 안에서만 보입니다. 밖에서 쓰면 `E0425`입니다. 밖에서도 쓰려면 다음 단원의 `let ... else`를 씁니다.

**`while stack:`은 "비어 있지 않은가"와 "꺼내기"가 두 줄이다.**

```python
while stack:
    top = stack.pop()
```

Rust의 `while let Some(top) = stack.pop()`은 두 일을 한 줄에서 합니다. `pop()`이 `Option`을 돌려주고, pattern이 "값이 있다"를 확인하면서 꺼냅니다. 비어 있는데 꺼내는 순서 실수가 생길 자리가 없습니다.

**Python 개발자가 조심할 점.**

- Python 3에는 parameter에서 tuple을 푸는 문법이 없습니다(Python 2에 있다가 없어졌습니다). Rust에서는 함수와 closure의 parameter가 pattern이라서 `|(name, qty)|`, `|&(x, y)|` 같은 모양이 iterator 코드에 흔합니다. 괄호와 `&`의 개수가 값의 타입과 같아야 합니다.
- Python의 `for x in items:`는 `items`를 소비하지 않습니다. Rust의 `for x in items`는 `Vec`을 옮기고, `for x in &items`는 빌립니다. pattern에 묶이는 이름의 타입도 그에 따라 값 또는 reference가 됩니다.
- Python 3.10의 `match`도 pattern을 쓰지만 `match` 문 안에서만입니다. Rust는 `let`과 `for`와 parameter까지 같은 pattern 문법 하나를 씁니다.
