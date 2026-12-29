Python 코드에서는 메모리 주소를 다룰 일이 없습니다. 하지만 `ctypes`와 C extension을 쓰는 순간 Python도 같은 문제를 갖습니다. 차이는 **경계가 코드에 표시되는가**입니다.

| | Python | Rust |
|---|---|---|
| 보통 코드 | 주소를 볼 수 없다 | reference. rustc가 확인한다 |
| 주소를 직접 다루기 | `ctypes` | raw pointer |
| 위험한 자리의 표시 | 없다. 보통 함수 호출과 똑같이 보인다 | `unsafe` |
| 잘못된 주소를 읽으면 | interpreter가 통째로 죽을 수 있다 | UB |

**`ctypes`는 표시 없는 `unsafe`다.**

```python
import ctypes
ctypes.string_at(0)      # 예외가 아니라 segmentation fault. try/except로 잡을 수 없다
```

```python
numbers = (ctypes.c_int * 3)(1, 2, 3)
p = ctypes.cast(numbers, ctypes.POINTER(ctypes.c_int))
p[2]      # 3
p[5]      # IndexError가 아니다. 옆 메모리에 있던 어떤 정수가 나온다
```

`p[5]`는 틀린 코드인데 정수를 하나 돌려줍니다. 이것이 UB의 모습입니다. Rust에서는 같은 일을 하려면 `unsafe`라고 적어야 하므로, 리뷰어는 `unsafe`를 검색해서 이런 자리를 모두 찾을 수 있습니다.

**safe abstraction은 numpy가 하는 일과 같다.** numpy의 안쪽은 C pointer이지만 `a[10]`은 범위를 확인하고 `IndexError`를 냅니다. 쓰는 사람은 안쪽을 몰라도 됩니다. Rust의 `Vec`도 안쪽은 raw pointer이고 바깥은 확인된 API입니다.

**Python 개발자가 조심할 점.**

- Python에서는 `items[0], items[-1] = items[-1], items[0]`으로 두 자리를 한 번에 바꿉니다. Rust에서 `&mut a[0]`과 `&mut a[2]`를 함께 만들면 `E0499`입니다. 여기서 `unsafe`를 떠올리지 마세요. `a.swap(0, 2)`나 `split_at_mut`이 있습니다.
- "에러 메시지에 `unsafe` block이 필요하다고 나왔으니 붙인다"는 가장 흔한 실수입니다. 그 메시지는 "부르기 전에 지켜야 할 조건이 문서에 있다"로 읽어야 합니다.
- `IndexError`에 익숙하면 범위를 벗어난 접근이 항상 예외로 끝날 것이라고 기대하게 됩니다. Rust의 `v[i]`는 panic하지만 `get_unchecked(i)`와 `*p.add(i)`는 아무 말도 하지 않습니다.
