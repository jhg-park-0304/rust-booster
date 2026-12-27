## 한 줄 모델

**iterator는 `next()`를 부를 때마다 다음 항목을 `Some`에 담아 주고, 더 없으면 `None`을 주는 값이다. 어디까지 줬는지를 자기 안에 기억한다.**

```rust
pub trait Iterator {
    type Item;

    fn next(&mut self) -> Option<Self::Item>;

    // 나머지 method는 모두 next를 써서 만들어져 있다
}
```

구현해야 하는 method는 `next` 하나입니다. `sum`, `map`, `filter`, `collect`를 비롯한 나머지는 전부 `next`를 불러서 동작합니다.

`next`는 `&mut self`를 받습니다. 부를 때마다 "다음은 어디인가"라는 내부 상태가 바뀌기 때문입니다. 그래서 `next`를 직접 부르려면 iterator를 `let mut`으로 담아야 합니다.

```rust
let v = vec![10, 20, 30];
let mut it = v.iter();

it.next()   // Some(&10)
it.next()   // Some(&20)
it.next()   // Some(&30)
it.next()   // None
```

`for`가 하는 일이 이것입니다. iterator를 받아서 `None`이 나올 때까지 `next`를 부릅니다. `for`는 iterator의 ownership을 가져가고 안에서 `mut`으로 다루므로, `for`에 넘기는 iterator에는 `mut`을 쓰지 않아도 됩니다.

## iterator는 만들기만 해서는 아무 일도 하지 않는다

`v.iter()`는 `v`의 첫 항목을 가리키는 작은 값을 만들 뿐입니다. 항목을 읽지도 복사하지도 않습니다. 일은 누군가 `next`를 부를 때 일어납니다. 이것을 **lazy**하다고 합니다.

## 항목으로 무엇을 받는가

collection에서 iterator를 만드는 method가 셋 있고, 받는 항목의 타입이 다릅니다.

| method | `for`로 쓰면 | 항목의 타입 | collection은 |
|---|---|---|---|
| `v.iter()` | `for x in &v` | `&T` | 빌려준다. 끝나면 그대로 있다 |
| `v.iter_mut()` | `for x in &mut v` | `&mut T` | 바꿀 수 있게 빌려준다 |
| `v.into_iter()` | `for x in v` | `T` | 넘겨준다. 끝나면 쓸 수 없다 |

`iter()`로 받은 항목은 reference입니다. `it.next()`의 결과가 `Some(10)`이 아니라 `Some(&10)`인 것이 그 때문입니다.

## iterator를 소비하는 method

`sum`, `count`, `collect`, `max`, `last`는 `None`이 나올 때까지 `next`를 부르고 결과 하나를 돌려줍니다. 이런 method는 `self`를 값으로 받습니다. **iterator를 가져가서 다 써 버립니다.**

```rust
let it = v.iter();
let total: i32 = it.sum();   // it이 sum 안으로 옮겨졌다
let count = it.count();      // E0382: use of moved value
```

iterator는 한 방향으로 한 번 지나가는 값입니다. 다시 처음부터 보려면 collection에서 새로 만듭니다. `v.iter()`는 비용이 거의 없습니다.

## 리뷰어의 체크포인트

- **항목이 `T`인가 `&T`인가.** `iter()` 뒤에 오는 비교와 대입에서 `&`와 `*`가 맞는지 본다. 값이 필요한데 `iter()`를 쓰고 `clone()`으로 메운 곳은 `into_iter()`가 맞을 수 있다.
- **`into_iter()`나 `for x in v` 뒤에 `v`를 쓰는가.** 컴파일러가 막아 주지만, 고친 흔적으로 `v.clone()`이 남는다.
- **iterator를 변수에 담아 두 번 쓰려는 코드.** 두 번째는 새로 만들어야 한다.
- **`next()`를 직접 부르는 코드.** 그 뒤에 오는 `for`나 `sum`은 남은 항목만 본다. 첫 항목을 일부러 건너뛴 것인지 확인한다.
