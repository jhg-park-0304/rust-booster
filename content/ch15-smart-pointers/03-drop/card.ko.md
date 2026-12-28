## 한 줄 모델

**값의 owner가 사라지는 순간 Rust가 그 값의 `drop`을 부른다. 그 순간은 코드에서 정확히 읽어 낼 수 있다.**

```rust
struct Guard(&'static str);

impl Drop for Guard {
    fn drop(&mut self) {
        println!("drop {}", self.0);
    }
}
```

`drop`은 직접 부르는 method가 아닙니다. 컴파일러가 값이 사라지는 자리마다 호출을 끼워 넣습니다. `Box`가 heap을 해제하고, 파일이 닫히고, lock이 풀리는 것이 모두 이 방식입니다.

## 언제 불리는가

| 상황 | `drop`이 불리는 때 |
|---|---|
| `let a = ...;` `let b = ...;` | scope가 끝날 때. **만든 순서의 반대로** `b`, `a` |
| `{ let y = ...; }` | 안쪽 block이 끝날 때 |
| `drop(x);` | 그 줄에서 |
| `consume(x);`로 옮겼다 | 받은 함수가 끝날 때. 그 함수가 다시 다른 곳으로 옮기지 않았다면 |
| `let _ = make();` | **그 줄에서 바로** |
| `let _g = make();` | scope가 끝날 때 |
| `make();` (받지 않았다) | 그 문장이 끝날 때 |
| `vec![a, b]` | `Vec`이 사라질 때, 앞의 원소부터 |
| `let g = one(); let g = two();` | 둘 다 scope가 끝날 때. shadowing은 값을 없애지 않는다 |

`_`와 `_g`의 차이가 가장 자주 버그가 됩니다. `_`는 변수가 아니라 "받지 않겠다"는 pattern이라 값이 그 자리에서 사라집니다. `_g`는 이름이 `_`로 시작하는 보통 변수입니다.

## 일찍 정리하기

`drop` method는 직접 부를 수 없습니다.

```rust
c.drop();    // E0040: explicit use of destructor method
drop(c);     // OK
```

`c.drop()`이 허용되면 scope가 끝날 때 Rust가 한 번 더 불러서 같은 값을 두 번 정리하게 됩니다. `drop(c)`는 `std::mem::drop` 함수이고 prelude에 들어 있습니다. 하는 일은 **값을 받아서 아무것도 하지 않는 것**입니다. ownership이 함수 안으로 옮겨졌으므로 함수가 끝나면서 정리됩니다. `c`는 옮겨졌으니 그 뒤에 쓰면 `E0382`이고, 두 번 정리될 일도 없습니다.

안쪽 block으로 scope를 좁혀도 같은 결과입니다.

```rust
{
    let lock = Lock::acquire();
    lock.write("...");
}                       // 여기서 풀린다
slow_report();
```

## 정리를 맡기는 타입

만들 때 무언가를 얻고 사라질 때 돌려주는 타입을 guard라고 부르곤 합니다. lock, 파일, 연결, 시간 측정이 이 모양입니다.

| 장점 | 주의할 점 |
|---|---|
| 정리를 잊을 수 없다. 일찍 `return`하거나 `?`로 나가도 불린다 | 정리되는 시점이 코드에 글자로 적혀 있지 않다 |
| 정리되는 순서가 정해져 있다 | guard가 살아 있는 동안은 계속 잡고 있다 |

## 리뷰어의 체크포인트

- **`let _ = guard();`** guard가 그 줄에서 사라진다. timer라면 시작하자마자 멈춘다. `let _guard = guard();`가 맞다. rustc는 표준 library의 lock에 대해서만 이것을 에러로 잡아 준다. 직접 만든 guard에는 경고도 없다.
- **guard를 필요 이상으로 오래 들고 있는 코드.** lock을 잡은 채로 느린 일을 한다. `drop(guard)`나 안쪽 block으로 범위를 좁힌다.
- **순서에 기대는 코드.** 변수는 만든 순서의 반대로 정리된다. 선언 순서를 바꾸는 리팩터링이 동작을 바꿀 수 있다.
- **`drop`은 실패를 알릴 수 없다.** signature가 `fn drop(&mut self)`라서 `Result`를 돌려줄 수 없다. 실패를 알아야 하는 마무리는 `close()`나 `flush()` 같은 method로 따로 부른다.
- **`drop`이 반드시 불린다고 가정하는 코드.** 순환 참조로 값이 해제되지 않으면 `drop`도 불리지 않는다(15.6).
