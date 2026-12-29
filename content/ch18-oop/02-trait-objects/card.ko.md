## 한 줄 모델

**`dyn Draw`는 "`Draw`를 구현한 어떤 타입의 값"이다. 타입이 무엇인지는 지워지고, `Draw`의 method를 부를 수 있다는 사실만 남는다.**

```rust
trait Draw {
    fn draw(&self) -> String;
}

let components: Vec<Box<dyn Draw>> = vec![
    Box::new(Button { .. }),       // Box<Button>이 Box<dyn Draw>로 바뀐다
    Box::new(SelectBox { .. }),    // Box<SelectBox>도 Box<dyn Draw>로 바뀐다
];
```

이런 값을 trait object라고 합니다.

## 왜 필요한가

`Vec<T>`의 원소는 모두 같은 타입이어야 합니다. `Button`과 `SelectBox`는 다른 타입이므로 한 `Vec`에 넣을 수 없습니다(`E0308`). 지금까지 배운 도구로는 답이 둘이었습니다.

| 방법 | 한 `Vec`에 섞어 담기 | 새 종류를 더하려면 |
|---|---|---|
| `enum Component { Button(..), SelectBox(..) }` | 된다 | enum을 고친다. enum을 가진 crate만 할 수 있다 |
| `struct Screen<T: Draw> { components: Vec<T> }` | **안 된다.** `T`는 한 타입으로 정해진다 | |
| `Vec<Box<dyn Draw>>` | 된다 | `Draw`를 구현하기만 하면 된다. 다른 crate도 할 수 있다 |

trait object는 "어떤 종류가 올지 이 코드를 쓸 때는 모른다"에 대한 답입니다. GUI library가 사용자가 만든 component를 받아야 하는 경우가 그렇습니다.

## 쓰는 모양

`dyn Draw`는 크기를 알 수 없는 타입이어서 혼자서는 변수에 담을 수 없고, 언제나 pointer 뒤에 둡니다.

| 타입 | 뜻 |
|---|---|
| `Box<dyn Draw>` | 소유한다. heap에 있다 |
| `&dyn Draw` | 빌린다. 원래 값은 어디에 있어도 된다 |
| `&mut dyn Draw` | 바꿀 수 있게 빌린다 |
| `Rc<dyn Draw>`, `Arc<dyn Draw>` | 여럿이 소유한다 |

`Box<Button>`에서 `Box<dyn Draw>`로의 변환은 **타입이 적혀 있는 자리에서** 자동으로 일어납니다. 변수의 타입 표기, 함수의 parameter와 반환 타입, struct의 field가 그런 자리입니다. 타입을 적지 않으면 일어나지 않습니다. `vec![Box::new(Button { .. }), Box::new(SelectBox { .. })]`는 첫 원소를 보고 `Vec<Box<Button>>`으로 정해 버립니다.

## 타입을 지운 대가

| 얻는 것 | 내주는 것 |
|---|---|
| 서로 다른 타입을 한 collection에 담는다 | 원래 타입의 field와 고유한 method에 닿지 못한다 (`E0599`) |
| 새 타입을 더해도 받는 쪽 코드를 고치지 않는다 | method 호출이 실행 중에 결정된다 (18.2의 뒷부분) |

`Box<dyn Draw>`로 할 수 있는 일은 `Draw`에 적힌 method를 부르는 것이 전부입니다. `Button`에만 있는 `click`은 부를 수 없습니다. 필요한 동작은 trait에 있어야 합니다.

duck typing과 닮았지만 검사 시점이 다릅니다. `Draw`를 구현하지 않은 `String`을 넣으려 하면 실행 중이 아니라 컴파일할 때 `E0277`로 막힙니다.

## 리뷰어의 체크포인트

- **`dyn`이 필요한가.** 원소가 모두 한 타입이면 `Vec<T>`로 충분하다. 종류가 정해져 있고 이 crate 안에서 끝나면 enum이 더 단순하다.
- **타입 표기가 있는가.** `Vec<Box<dyn Trait>>`가 되려면 어딘가에 그 타입이 적혀 있어야 한다. `E0308`이 "expected `Button`, found `SelectBox`"라고 하면 표기가 빠진 것이다.
- **trait에 없는 동작을 쓰려는 코드.** trait object에서 원래 타입을 되찾으려는 코드(이름 문자열 비교, downcast)가 보이면, 그 동작이 trait의 method여야 하는 것은 아닌지 묻는다.
- **`Box`인가 `&`인가.** 값을 넘겨받아 보관하면 `Box<dyn Trait>`, 잠깐 쓰고 돌려주면 `&dyn Trait`이다. 빌리기만 하는 함수가 `Box`를 요구하면 호출하는 쪽이 필요 없는 할당을 한다.
- **default method.** trait object를 통해 불러도 타입이 덮어쓴 구현이 불린다. 덮어쓰지 않은 타입에서는 default가 불린다.
