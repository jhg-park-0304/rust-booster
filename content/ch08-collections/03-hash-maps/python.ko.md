`dict`에 해당하는 타입이 `HashMap`입니다. 문법은 다르지만 대응 관계는 단순합니다.

| 하는 일 | Python `dict` | Rust `HashMap` |
|---|---|---|
| 넣기 | `d[k] = v` | `map.insert(k, v)` |
| 찾기. 없으면 실패 | `d[k]`는 `KeyError` | `map[&k]`는 panic |
| 찾기. 없어도 된다 | `d.get(k)`는 `None` | `map.get(&k)`는 `None` |
| 기본값과 함께 찾기 | `d.get(k, 0)` | `map.get(&k).copied().unwrap_or(0)` |
| 없을 때만 넣기 | `d.setdefault(k, v)` | `map.entry(k).or_insert(v)` |
| 세기 | `d[k] = d.get(k, 0) + 1` | `*map.entry(k).or_insert(0) += 1` |
| 순회 순서 | **넣은 순서** (3.7부터 보장) | 정해져 있지 않다 |

가장 조심할 것은 순서입니다. Python에서 `for k in d:`는 넣은 순서대로 돌고, 많은 코드가 이 사실에 기대고 있습니다. 같은 코드를 Rust로 옮기면 컴파일도 되고 동작도 하는데 출력 순서가 실행할 때마다 달라집니다.

`d[k] += 1`도 그대로 옮길 수 없습니다.

```python
counts = {}
counts["red"] += 1      # KeyError: 'red'
```

Python에서는 실행 중에 `KeyError`가 납니다. Rust에서는 `counts["red"] += 1`이 아예 컴파일되지 않고, rustc가 `entry`를 쓰라고 알려 줍니다.

`collections.defaultdict`와 비슷한 것은 `entry`입니다. 다만 `defaultdict`는 **읽기만 해도** key를 만들고, Rust에서는 `entry(k).or_insert(v)`라고 적은 줄에서만 key가 생깁니다. `get`은 아무것도 만들지 않습니다.

key의 조건도 비슷합니다. Python은 hashable한 값만 key로 받아서 `list`는 key가 될 수 없습니다. Rust는 `Eq`와 `Hash`를 요구합니다. 다른 점은 직접 만든 타입입니다.

```python
class Point:
    def __init__(self, x, y):
        self.x, self.y = x, y

d = {Point(1, 2): "home"}
print(d.get(Point(1, 2)))       # None
```

Python의 class는 기본적으로 **객체가 같은 것인지**로 hash하므로, 내용이 같은 `Point`를 새로 만들어 찾으면 찾지 못합니다. 에러는 없습니다. Rust에서는 derive가 없는 struct를 key로 쓰면 컴파일되지 않고, `#[derive(PartialEq, Eq, Hash)]`를 붙이면 field의 값으로 비교합니다.

소유권은 Python에 없는 부분입니다. `map.insert(name, 10)`은 `name`을 map으로 move하므로 그 뒤에 `name`을 쓸 수 없습니다.
