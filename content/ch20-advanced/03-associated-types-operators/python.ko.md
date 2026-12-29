operator를 method로 구현하는 것은 같습니다. Python은 `__add__`, Rust는 `Add::add`입니다. 다른 것은 **어느 구현을 부를지 언제 정하는가**입니다.

| | Python | Rust |
|---|---|---|
| `a + b` | `a.__add__(b)`. 안 되면 `b.__radd__(a)` | `Add::add(a, b)`. 왼쪽만 본다 |
| 오른쪽 타입 구분 | 안에서 `isinstance`로 나눈다 | `impl Add<Meters>`, `impl Add<Millimeters>`를 따로 쓴다 |
| 지원하지 않는 조합 | 실행 중 `TypeError` | 컴파일 에러 |
| `a += b` | `__iadd__`가 없으면 `__add__`로 대신한다 | `AddAssign`이 없으면 `E0368` |
| 연산 뒤의 `a` | 그대로 쓸 수 있다 | `Copy`가 아니면 옮겨졌다 |

**오른쪽 타입으로 나누기.** Python에서는 한 method 안에서 나눕니다.

```python
def __add__(self, other):
    if isinstance(other, Millimeters):
        return Millimeters(self.value + other.value)
    if isinstance(other, Meters):
        return Millimeters(self.value + other.value * 1000)
    return NotImplemented
```

Rust는 `impl` 두 개로 나눕니다. 어느 것이 불릴지 컴파일할 때 정해지고, 없는 조합은 실행해 보기 전에 드러납니다.

**날짜는 Python도 똑같이 설계했다.**

```python
date - date        # timedelta
date + timedelta   # date
date + date        # TypeError: unsupported operand type(s) for +: 'datetime.date' and 'datetime.date'
```

뜻이 없는 조합을 일부러 빼 둔 것이 같습니다. Rust에서는 그 빈자리가 컴파일 에러입니다.

**`+=`의 함정이 Rust에는 없다.** Python에서 `a += [2]`는 `a`를 함께 가리키는 다른 이름에도 보이고, `a = a + [2]`는 보이지 않습니다. Rust에서는 `+=`가 `&mut self`를 받으므로, 바꾸는 동안 그 값을 다른 이름으로 볼 수 없습니다.

**associated type에 가까운 것은** `typing`의 `Iterator[int]`입니다. 다만 Python에서는 타입 표시일 뿐이라, 한 class가 두 가지 `Iterator`라고 적어도 실행은 됩니다. Rust에서는 "이 타입의 `Item`은 하나"가 `E0119`로 지켜집니다.

**Python 개발자가 조심할 점.**

- `__radd__`에 해당하는 자동 대체가 없습니다. `b + a`도 되게 하려면 `impl Add<A> for B`를 따로 씁니다.
- `total += price`가 `E0368`이면 `Add`가 아니라 `AddAssign`이 없는 것입니다. Python처럼 `+`로 대신해 주지 않습니다.
- `a + b` 뒤에 `a`를 쓰는 습관이 `E0382`로 막힙니다. `&a + &b`를 지원하도록 구현하거나, 더 쓸 일이 없는지 확인하세요.
