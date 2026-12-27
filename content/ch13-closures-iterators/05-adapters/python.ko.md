Python에도 lazy한 것과 eager한 것이 둘 다 있습니다. Rust의 adapter는 lazy한 쪽과 같습니다.

| Python | 언제 실행되는가 | Rust |
|---|---|---|
| `[f(x) for x in v]` | 그 줄에서 바로 | `v.iter().map(f).collect::<Vec<_>>()` |
| `(f(x) for x in v)`, `map(f, v)` | 누가 꺼낼 때 | `v.iter().map(f)` |
| `filter(p, v)`, `(x for x in v if p(x))` | 누가 꺼낼 때 | `v.iter().filter(p)` |
| `list(it)` | 그 줄에서 전부 꺼낸다 | `it.collect::<Vec<_>>()` |
| `sum(it)` | 그 줄에서 전부 꺼낸다 | `it.sum()` |

Python 개발자가 가장 많이 쓰는 list comprehension은 **eager**합니다. 그 습관으로 Rust의 `v.iter().map(f)`를 읽으면 "여기서 `f`가 실행된다"고 생각하게 됩니다. Rust에는 list comprehension에 해당하는 문법이 없고, `map(...)`에 `.collect()`를 붙인 것이 그 역할을 합니다.

**항목이 하나씩 흐르는 것도 같습니다.** `filter(p, map(f, v))`를 `list`로 감싸면 `f(1)`, `p(...)`, `f(2)`, `p(...)` 순서로 실행됩니다.

다른 점은 셋입니다.

**쓰지 않은 lazy 값.** Python에서 `map(save, items)`만 쓰고 결과를 버리면 아무것도 저장되지 않고, 아무 경고도 없습니다. Rust는 `unused Map that must be used`로 경고합니다.

**`filter`의 closure가 받는 것.** Python의 `lambda x: x > 1`에서 `x`는 항목 그 자체입니다. Rust의 `filter`는 항목의 reference를 넘기므로 `|x| *x > 1`처럼 한 겹을 벗겨야 할 때가 있습니다.

**결과의 타입.** `list(it)`, `set(it)`, `dict(it)`은 함수 이름으로 목적지를 고릅니다. Rust는 method가 `collect` 하나이고, 목적지는 타입으로 고릅니다. `let s: HashSet<i32> = it.collect();`
