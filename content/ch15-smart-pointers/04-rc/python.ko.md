CPython의 모든 객체는 이미 `Rc`처럼 동작합니다. Python에서는 기본인 것이 Rust에서는 골라서 쓰는 도구입니다.

| | Python (CPython) | Rust |
|---|---|---|
| owner를 여럿 두기 | 모든 객체가 그렇다. `b = a`면 된다 | `Rc<T>`로 감싼 값만. `Rc::clone(&a)`라고 적어야 한다 |
| count | 모든 객체에 있다. `sys.getrefcount` | `Rc`에만 있다. `Rc::strong_count` |
| count가 0이 되면 | 객체가 정리된다 | 값이 정리된다. `Drop`이 불린다 |
| 공유한 값을 바꾸기 | 그냥 된다 | 안 된다. `E0596`. `RefCell`이 따로 필요하다 |
| 다른 thread로 넘기기 | 그냥 된다 | `Rc`는 안 된다. `E0277`. `Arc`를 쓴다 |
| 순환 참조 | gc가 따로 찾아서 정리한다 | 정리되지 않는다. `Weak`로 끊어야 한다 |

**`b = a`가 하는 일.**

```python
a = [1, 2, 3]
b = a
b.append(4)
print(a, a is b)    # [1, 2, 3, 4] True
```

Python의 `b = a`는 Rust의 `let b = Rc::clone(&a);`와 같은 일을 합니다. 같은 객체에 이름이 하나 더 붙고 count가 1 오릅니다. 차이는 Rust에서는 그것이 코드에 **적혀 있다**는 것입니다. `let b = a;`라고만 쓰면 공유가 아니라 move이고, `a`는 더 쓸 수 없습니다.

**count를 직접 보기.**

```python
import sys

x = []
print(sys.getrefcount(x))   # 2
y = x
print(sys.getrefcount(x))   # 3
del y
print(sys.getrefcount(x))   # 2
```

`getrefcount`는 자기가 받은 인자도 하나로 세기 때문에 1이 아니라 2에서 시작합니다. `Rc::strong_count(&a)`는 reference를 받으므로 그런 덧셈이 없고, owner가 하나면 `1`입니다.

**Python에 없는 제약 둘.** Python에서는 공유한 list를 누구든 바꿀 수 있고, 위의 `b.append(4)`가 `a`를 바꾼 것이 그 예입니다. 편리하지만 "누가 이 list를 바꿨는가"를 찾는 버그의 원인이기도 합니다. Rust의 `Rc<T>`는 공유를 허락하는 대신 변경을 막습니다. 바꿔야 한다면 `Rc<RefCell<T>>`라고 타입에 적어야 하고, 그러면 "이 값은 여러 곳에서 바뀔 수 있다"는 사실이 타입에 드러납니다.

thread도 마찬가지입니다. Python에서는 어떤 객체든 다른 thread에 넘길 수 있고, count를 안전하게 올리고 내리는 일은 interpreter가 맡습니다. Rust는 그 비용을 필요한 곳에서만 치르게 합니다. 한 thread 안에서는 싼 `Rc`를 쓰고, thread 사이에서는 count를 atomic하게 다루는 `Arc`를 씁니다. 잘못 고르면 컴파일되지 않습니다.

**Python 개발자가 조심할 점.** Python에서 하던 대로 모든 것을 공유하려고 `Rc`를 곳곳에 넣게 되기 쉽습니다. Rust에서는 owner 하나와 `&` borrow로 풀리는 경우가 훨씬 많습니다. `Rc`는 "누가 마지막까지 쓸지 컴파일할 때 정할 수 없다"는 것이 분명할 때 꺼내는 도구입니다.
