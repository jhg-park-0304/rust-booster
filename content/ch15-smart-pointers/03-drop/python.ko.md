Python에서 `Drop`과 같은 일을 하는 것은 `__del__`과 `with` 둘입니다. **`Drop`과 닮은 쪽은 `with` 문입니다.**

| | Python | Rust |
|---|---|---|
| 정리 코드를 두는 곳 | `__exit__` (context manager), `__del__` | `Drop::drop` |
| 범위가 끝날 때 정리 | `with` block을 써야 한다 | 모든 변수에 자동으로 |
| 정리되는 시점 | `with`는 block이 끝날 때. `__del__`은 언어가 약속하지 않는다 | owner가 사라지는 바로 그 자리 |
| 일찍 정리 | `with` block을 일찍 끝낸다. `close()`를 부른다 | `drop(x)` |
| 정리한 뒤에 쓰기 | 된다. 닫힌 파일을 쓰면 실행 중에 에러다 | `E0382`. 컴파일되지 않는다 |

**`with`가 Rust에서는 기본 동작입니다.**

```python
with Lock("w"):          # __enter__과 __exit__이 이름을 출력하는 class
    print("inside")
print("after with")
# enter w
# inside
# exit w
# after with
```

Rust에서는 `with`를 쓸 필요가 없습니다. `let guard = Guard::new();`만 써도 scope가 끝날 때 정리됩니다. Python에서 `with`를 빠뜨리고 `f = open(...)`만 쓰면 파일이 언제 닫히는지가 불분명해지는데, Rust에는 그렇게 빠뜨릴 방법이 없습니다.

**`del`은 `drop`이 아닙니다.**

```python
g = Guard("g")           # __del__이 "del"과 이름을 출력하는 class
h = g
del g
print("after del g")     # 아직 __del__이 불리지 않았다
del h                    # 여기서 del g가 출력된다
```

`del g`는 **이름 하나를 지울 뿐**입니다. 같은 객체를 가리키는 `h`가 남아 있으므로 객체는 살아 있습니다. Rust의 `drop(g)`는 값 자체를 정리하고, `g`를 다른 곳에서 빌리고 있었다면 컴파일되지 않습니다.

**`__del__`에 기대면 안 되는 이유.** CPython은 마지막 이름이 사라질 때 `__del__`을 바로 부르지만, 그것은 CPython의 구현 방식이고 언어의 약속이 아닙니다. 순환 참조에 묶인 객체는 gc가 돌 때까지 남습니다. 그래서 Python에서는 자원 정리를 `with`로 하라고 권합니다. Rust의 `Drop`은 시점이 정해져 있어서 lock이나 파일 같은 자원의 정리를 맡길 수 있습니다.

**순서.** Rust는 변수를 만든 순서의 반대로 정리한다고 정해 두었습니다. Python에서는 `with a, b:`가 `b`, `a` 순서로 `__exit__`을 부르는 것이 같은 규칙입니다. 나중에 얻은 것이 먼저 얻은 것에 기대고 있을 수 있기 때문입니다.
