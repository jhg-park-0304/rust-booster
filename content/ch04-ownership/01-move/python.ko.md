Python에서 `b = a`는 **같은 객체에 이름을 하나 더 붙입니다.** 두 이름 모두 계속 쓸 수 있고, 한쪽으로 바꾸면 다른 쪽에서도 보입니다.

```python
a = [1, 2]
b = a            # 이름 두 개, 객체 하나
b.append(3)
print(a)         # [1, 2, 3]
```

Rust에서 같은 모양의 코드는 이름을 **옮깁니다.** 객체가 하나면 owner도 하나입니다.

| | Python | Rust |
|---|---|---|
| `b = a` | 같은 객체를 공유한다 | ownership이 move되고 `a`는 무효가 된다 |
| 사본 만들기 | `copy.deepcopy(a)` | `a.clone()` |
| 정리되는 시점 | refcount가 0이 될 때. 순환 참조는 GC가 나중에 | owner의 scope가 끝나는 자리. 항상 같다 |
| 자원 해제 | `with open(...) as f:` | scope를 벗어나면 된다 |

Python의 `with` 블록이 모든 값에 기본으로 걸려 있다고 보면 가깝습니다. 반대로 "함수에 넘겨준 뒤에도 계속 쓰는" Python 습관은 Rust에서 컴파일되지 않습니다.
