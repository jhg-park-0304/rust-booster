Python에서 `x = 5`는 선언이자 대입이고, 같은 이름에 무엇이든 다시 넣을 수 있습니다. Rust는 이 한 가지 동작을 셋으로 나눕니다.

```python
x = 5
x = 6            # 다시 대입
x = "six"        # 타입이 달라도 된다
```

| 하려는 일 | Python | Rust |
|---|---|---|
| 새 변수 만들기 | `x = 5` | `let x = 5;` |
| 같은 변수의 값 바꾸기 | `x = 6` | `let mut x`로 선언했을 때만 `x = 6;` |
| 같은 이름에 다른 타입 넣기 | `x = "six"` | `let x = "six";` (shadowing, 새 변수) |
| 상수 | `MAX = 3` (관례일 뿐, 바꿀 수 있다) | `const MAX: u32 = 3;` (바꾸면 컴파일 에러) |

Python에는 선언 키워드가 없어서 **이름을 잘못 쓰면 새 변수가 조용히 생깁니다.** `total = 0` 뒤에 `totl += 1`이라고 쓰면 실행 중에야 `NameError`를 만납니다. Rust에서는 `let` 없이 처음 보는 이름에 대입하면 컴파일되지 않습니다.

Python의 재대입에 가장 가까운 것은 shadowing이 아니라 `mut`입니다. shadowing은 scope를 벗어나면 풀리기 때문입니다. loop 안에서 `let total = total + n;`이라고 쓰면 Python의 `total = total + n`과 달리 바깥 `total`은 바뀌지 않습니다.
