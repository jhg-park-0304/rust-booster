## 한 줄 모델

**`_`는 값을 건드리지 않고, `_x`는 값을 받아 놓고 쓰지 않으며, `..`는 적지 않은 나머지를 모두 건너뛴다.**

```rust
if let Some(_) = note { ... }           // 있는지만 본다. note는 그대로다
if let Some(_text) = note { ... }       // String을 _text로 옮긴다. note는 더 쓸 수 없다
let Point { x, .. } = point;            // x만 꺼낸다. 나머지 field는 보지 않는다
```

## 셋의 차이

| | `_` | `_x` | `..` |
|---|---|---|---|
| 이름을 만드나 | 아니다 | 만든다. "안 쓰는 변수" 경고만 끈다 | 아니다 |
| 값을 옮기나 | 아니다 | 옮긴다 | 아니다 |
| 건너뛰는 개수 | 하나 | 하나 | 남은 전부. 0개일 수도 있다 |
| 값이 사는 기간 | 묶지 않으므로 상관없다 | 그 scope의 끝까지 | 상관없다 |

`_x`는 보통의 변수입니다. 이름이 `_`로 시작하면 rustc가 `unused_variables` 경고를 내지 않을 뿐이고, 소유권과 drop 시점은 `x`와 같습니다.

## `_`가 쓰이는 자리

```rust
fn on_event(&self, _: Event, count: u32) { ... }     // trait이 요구하지만 쓰지 않는 parameter
(Some(_), Some(_)) => ...                            // 둘 다 값이 있다는 것만 본다
let (_, email, _) = entry;                           // 가운데 것만 꺼낸다
```

tuple과 tuple 모양 variant는 자리 수가 맞아야 하므로, 쓰지 않는 자리마다 `_`를 하나씩 씁니다.

## `let _ =`는 그 자리에서 버린다

```rust
let _guard = begin("load");     // 이름이 있다. scope 끝까지 살아 있다
let _ = begin("parse");         // 이름이 없다. 이 문장이 끝나면 drop된다
```

`_`는 값을 묶지 않으므로 오른쪽에서 만든 값은 주인이 없는 임시값이 되고, 문장이 끝날 때 사라집니다. `Drop`에 의미가 있는 값(lock guard, 파일, 시간을 재는 guard)에서는 이 한 글자가 동작을 바꿉니다. `Mutex`의 guard에 대해서는 rustc가 에러로 막습니다.

```text
error: non-binding let on a synchronization lock
  |
6 |     let _ = counter.lock().unwrap();
  |         ^ this lock is not assigned to a binding and is immediately dropped
```

## `..`

```rust
let (first, .., last) = lap_times;            // tuple: 가운데를 건너뛴다
let Settings { volume, .. } = settings;       // struct: 나머지 field를 건너뛴다
```

- tuple pattern에서 `..`는 **한 번만** 쓸 수 있습니다. 두 번 쓰면 몇 개를 건너뛸지 정할 수 없습니다.
- struct pattern에서 `..`는 맨 끝에 씁니다.
- struct pattern에 `..`가 없으면 모든 field를 적어야 합니다. 빠지면 `E0027`입니다.

`..`는 **나중에 더해질 field까지** 건너뜁니다. enum의 `_` arm과 같은 성질입니다.

| struct pattern | field를 새로 더하면 |
|---|---|
| `Settings { volume, muted, theme }` | `E0027`. 이 줄을 다시 보게 된다 |
| `Settings { volume, muted, theme, .. }` | 그대로 컴파일된다. 새 field는 조용히 무시된다 |

모든 field를 다뤄야 하는 코드(비교, 복사, 저장, 합치기)에서는 `..` 없이 적습니다. 필요한 것 몇 개만 꺼내는 코드에서는 `..`가 맞습니다.

## 리뷰어의 체크포인트

- **`_x`가 값을 가져가는가.** `Some(_x)`, `Err(_e)`가 `Copy`가 아닌 값을 옮긴다. 확인만 하려면 `_`를 쓴다.
- **`let _ =`의 오른쪽이 guard인가.** 바로 drop되는 것이 의도인지 본다. 살려 두려면 `_guard`처럼 이름을 준다.
- **`..`가 "전부 다뤄야 하는" 코드에 있는가.** field가 늘 때 컴파일러가 알려 주지 못한다.
- **`_`로 버린 값이 에러인가.** `let _ = file.write_all(..)`은 실패를 버린다. 버려도 되는 이유가 있어야 한다.
