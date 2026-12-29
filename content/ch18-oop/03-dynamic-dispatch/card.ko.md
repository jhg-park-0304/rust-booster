## 한 줄 모델

**generic은 어느 구현을 부를지 컴파일할 때 정하고(static dispatch), trait object는 실행 중에 값이 들고 온 표에서 찾는다(dynamic dispatch).**

```rust
fn show_static<T: Draw>(item: &T) { item.draw(); }   // T마다 함수가 하나씩 만들어진다
fn show_dynamic(item: &dyn Draw)  { item.draw(); }   // 함수는 하나. 부를 주소를 실행 중에 읽는다
```

## trait object의 pointer는 두 칸이다

`&Button`은 주소 하나입니다. `&dyn Draw`와 `Box<dyn Draw>`는 주소 **둘**입니다.

```text
&dyn Draw
┌──────────┬──────────┐
│ data     │ vtable   │
└────┬─────┴────┬─────┘
     │          └──> Button의 Draw 표: [drop, size, align, draw]
     └──> Button { label: "OK" }
```

vtable은 "이 타입의 `draw`는 어디에 있는가"를 적어 둔 표이고, 타입과 trait의 쌍마다 하나씩 컴파일러가 만듭니다. `item.draw()`는 표에서 `draw`의 주소를 읽어 그리로 갑니다. 타입 정보는 지워졌지만 표가 값과 함께 다니므로 맞는 구현이 불립니다.

| | static dispatch (`T: Draw`, `impl Draw`) | dynamic dispatch (`dyn Draw`) |
|---|---|---|
| 부를 함수 | 컴파일할 때 정해진다 | 실행 중에 vtable에서 읽는다 |
| 만들어지는 code | 쓰인 타입마다 한 벌 (monomorphization) | 한 벌 |
| inline 등 최적화 | 된다 | 호출 너머로는 못 한다 |
| 서로 다른 타입을 섞기 | 못 한다 | 한다 |
| binary 크기 | 타입 수만큼 는다 | 늘지 않는다 |

호출 한 번의 차이는 주소를 한 번 더 읽는 정도입니다. I/O나 큰 계산을 하는 method에서는 보이지 않고, 아주 작은 method를 수백만 번 부르는 loop에서는 inline이 안 되는 것이 차이를 만듭니다. "`dyn`은 느리다"는 측정 없이 쓸 수 있는 말이 아닙니다.

## `dyn Trait`은 크기를 모른다

`dyn Draw` 자리에 올 값은 `Button`일 수도 `SelectBox`일 수도 있어서 크기가 정해지지 않습니다. 그래서 값으로 다룰 수 없습니다.

| 쓰는 곳 | 결과 |
|---|---|
| `fn show(item: dyn Draw)` | `E0277`. 크기를 알 수 없다 |
| `fn show(item: &dyn Draw)`, `Box<dyn Draw>` | 된다. pointer의 크기는 정해져 있다 |
| `fn make() -> impl Draw` | 된다. 단, **한 가지 타입만** 돌려줄 수 있다 |
| `fn make() -> Box<dyn Draw>` | 된다. 실행 중에 고른 서로 다른 타입을 돌려줄 수 있다 |

## dyn이 될 수 없는 trait

vtable에는 "타입을 몰라도 부를 수 있는 method"만 넣을 수 있습니다. 그렇지 않은 method가 있는 trait은 `dyn`으로 쓸 수 없습니다(`E0038`). 이 규칙을 dyn compatibility라고 합니다.

| trait에 있는 것 | 왜 안 되는가 |
|---|---|
| `fn clone(&self) -> Self` | 돌려줄 값의 타입과 크기를 호출하는 쪽이 모른다 |
| `fn put<T>(&mut self, value: T)` | `T`마다 다른 함수가 필요한데 표의 칸은 하나다 |
| `fn new() -> Self` (`self`가 없다) | 표를 들고 온 값이 없다 |

그런 method에 `where Self: Sized`를 붙이면 "이 method는 trait object에서는 쓰지 않는다"는 뜻이 되고, trait은 다시 `dyn`으로 쓸 수 있습니다. 표준 라이브러리의 `Clone`도 `dyn`이 될 수 없는 trait이어서 `Box<dyn Clone>`은 `E0038`입니다.

## 리뷰어의 체크포인트

- **`impl Trait`으로 충분한가.** 함수가 언제나 한 타입만 돌려주면 `-> impl Trait`이 `Box`와 vtable 없이 같은 일을 한다. 두 타입 이상을 돌려줘야 하면 `Box<dyn Trait>`이다.
- **parameter가 `Box<dyn Trait>`인가 `&dyn Trait`인가.** 보관하지 않으면 `&dyn Trait`이다.
- **`&Box<dyn Trait>`를 넘기는 코드.** `Box<dyn Draw>`는 `Draw`를 구현하지 않는다. `T: Draw`를 받는 함수에 넘기면 `E0277`이다. `boxed.as_ref()`나 `&*boxed`로 안의 값을 빌려 넘긴다.
- **public trait에 method를 더하는 변경.** `Self`를 돌려주는 method나 generic method를 더하면 그 trait을 `dyn`으로 쓰던 모든 코드가 깨진다.
- **성능을 이유로 든 변경.** `dyn`을 generic으로 바꾸면 서로 다른 타입을 섞을 수 없게 된다. 측정한 수치가 있는지, 섞을 필요가 정말 없는지 본다.
