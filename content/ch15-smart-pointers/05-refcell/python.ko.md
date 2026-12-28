Python에는 `RefCell`에 해당하는 것이 필요 없습니다. 모든 객체가 어디서든 바뀔 수 있기 때문입니다. `Rc<RefCell<T>>`가 Python의 보통 객체와 가장 가까운 타입입니다.

| | Python | Rust |
|---|---|---|
| 공유한 값을 바꾸기 | 기본 동작 | `Rc<RefCell<T>>`라고 적어야 한다 |
| "읽는 동안 바꾸기"를 막는 것 | 거의 없다. 일부 자료구조만 실행 중에 확인한다 | 보통은 컴파일러. `RefCell`에서는 실행 중 검사 |
| 어겼을 때 | 조용히 틀린 결과, 또는 `RuntimeError` | panic. 조용히 넘어가지 않는다 |
| 바뀌지 않는 객체의 안쪽 | 안에 든 list는 바뀐다 | `RefCell`로 감싼 field만 바뀐다 |

**Python에서 같은 실수가 어떻게 보이는가.** list를 도는 동안 그 list를 바꾸면 에러 없이 결과가 틀립니다.

```python
items = [1, 2, 3, 4]
seen = []
for item in items:
    seen.append(item)
    if item == 2:
        items.remove(item)
print(seen, items)    # [1, 2, 4] [1, 3, 4]
```

`3`을 건너뛰었습니다. 아무 경고도 없습니다. dict는 실행 중에 확인합니다.

```python
d = {"a": 1, "b": 2}
for key in d:
    d[key + "x"] = 0
# RuntimeError: dictionary changed size during iteration
```

이 `RuntimeError`가 `RefCell`의 panic과 같은 종류의 검사입니다. "읽는 중에 바꿨다"를 실행 중에 알아내고 멈춥니다. Rust는 이 검사를 보통 컴파일할 때 하고, `RefCell`을 쓴 곳에서만 실행 중으로 미룹니다. list의 경우처럼 조용히 틀린 결과가 나오는 길은 어느 쪽에도 없습니다.

**interior mutability와 닮은 것.** Python의 tuple은 바꿀 수 없지만, 안에 든 list는 바뀝니다.

```python
t = ([1, 2], 3)
t[0].append(9)
print(t)    # ([1, 2, 9], 3)
```

"밖은 고정, 안은 변경 가능"이라는 점이 `RefCell`을 field로 가진 struct와 닮았습니다. 차이는 Rust에서는 그것이 **타입에 적혀 있다**는 것입니다. `hits: RefCell<u32>`를 보면 "이 field는 `&self`로도 바뀐다"를 알 수 있고, `RefCell`이 없는 field는 `&`를 통해서는 절대 바뀌지 않는다고 믿을 수 있습니다. Python에서는 어떤 객체가 안쪽에서 바뀌는지를 타입으로 알 방법이 없습니다.

**Python 개발자가 조심할 점.** `&mut` 때문에 컴파일 에러가 날 때 `RefCell`로 감싸면 에러가 사라집니다. 그러나 문제는 사라지지 않고, 컴파일 에러가 실행 중 panic으로 옮겨질 뿐입니다. 먼저 owner와 `&mut`의 흐름을 정리해서 풀 수 있는지 보고, `RefCell`은 그것으로 풀리지 않는 구조에서 씁니다.
