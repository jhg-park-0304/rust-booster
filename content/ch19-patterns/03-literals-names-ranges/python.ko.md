Python 3.10의 `match`도 같은 규칙에서 출발합니다. `case` 뒤의 맨 이름은 비교가 아니라 capture입니다. 그 다음부터가 다릅니다.

| | Python `match` | Rust `match` |
|---|---|---|
| `case 3:` / `3 =>` | 값 비교 | 값 비교 |
| 맨 이름 `case limit:` / `limit =>` | 무엇이든 받아 묶는다 | 무엇이든 받아 묶는다 |
| 묶인 이름이 사는 곳 | 함수 전체. 바깥의 같은 이름을 **덮어쓴다** | 그 arm 안. 바깥 이름은 그대로다 |
| 상수와 비교 | 점이 있는 이름만(`Limit.FREE`) | `const`, enum variant |
| 맨 이름 뒤에 `case`가 더 있으면 | `SyntaxError` | 경고(`unreachable_patterns`) |
| 여럿 가운데 하나 | `case 1 \| 2:` | `1 \| 2 =>` |
| 범위 | 문법이 없다. `case n if 1 <= n <= 5:` | `1..=5 =>` |
| 빠진 값 | 조용히 지나간다 | `E0004` |

**capture한 이름이 바깥 변수를 덮어쓴다.**

```python
reading = 5
limit = 10
match reading:
    case 50:
        print("exactly 50")
    case limit:
        print("matched, limit =", limit)     # matched, limit = 5
print("at the end: limit =", limit)          # at the end: limit = 5
```

Python의 `case limit:`은 `limit = reading`이라는 대입입니다. `match`가 끝난 뒤에도 `limit`은 5입니다. 같은 모양의 Rust 코드는 arm 안에서만 5이고, 끝나면 10으로 돌아옵니다. arm이 새 scope이기 때문입니다. 두 언어 모두 "비교하려던 것이 capture가 됐다"는 같은 실수를 할 수 있고, Python 쪽이 피해가 더 큽니다.

**상수와 비교하기.**

```python
case FREE_LIMIT:     # capture. 뒤에 case가 있으면 SyntaxError:
                     # name capture 'FREE_LIMIT' makes remaining patterns unreachable
case Limit.FREE:     # 점이 있으면 값 비교
```

Python은 이름에 점이 있는지로 capture와 비교를 가릅니다. Rust는 그 이름이 무엇으로 정의되어 있는지로 가릅니다. `const`나 enum variant로 정의된 이름이면 비교이고, 아니면 새 변수입니다. 그래서 Rust에서는 `const`를 지우거나 variant의 `Direction::`을 빼면 같은 줄의 뜻이 바뀝니다. variant 쪽은 rustc가 `E0170`으로 막아 줍니다.

**범위.**

Python의 pattern에는 범위가 없어서 guard로 씁니다. guard는 임의의 조건이라 도구가 빈틈과 겹침을 찾아 주지 못합니다. Rust의 range pattern은 컴파일러가 이해하는 모양이라서, 겹친 끝점과 한 칸 빈 자리에 경고가 나고 빠진 값은 `E0004`가 됩니다.

**Python 개발자가 조심할 점.**

- Python의 `range(1, 5)`와 slice는 끝을 빼지만, Rust pattern에서 흔히 쓰는 `1..=5`는 끝을 포함합니다. `1..5`라고 쓰면 Python처럼 끝이 빠집니다. 두 모양이 한 `match`에 섞여 있으면 경계값을 직접 따져 봅니다.
- 문자 비교는 `'a'..='z'`로 쓰지만 이것은 ASCII 소문자 26자입니다. 대문자와 `é` 같은 글자는 들어가지 않습니다. Python의 `"a" <= c <= "z"`와 같은 범위입니다.
- Python의 `match`는 어느 `case`에도 맞지 않으면 `None`을 돌려주는 함수가 됩니다. Rust는 그 자리에서 컴파일이 멈춥니다.
