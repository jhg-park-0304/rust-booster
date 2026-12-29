## 한 줄 모델

**Rust에는 class와 상속이 없다. 데이터는 `struct`와 `enum`에, 동작은 `impl`에, 감추는 것은 `pub`의 유무에, 공유하는 동작은 trait에 나뉘어 있다.**

```rust
pub struct AveragedCollection {
    list: Vec<i32>,      // private. 이 module 밖에서는 닿을 수 없다
    average: f64,        // private
}

impl AveragedCollection {
    pub fn add(&mut self, value: i32) { /* list와 average를 함께 바꾼다 */ }
    pub fn average(&self) -> f64 { self.average }
}
```

## 객체 지향의 세 가지를 Rust에서 찾기

| 객체 지향에서 | Rust에서 | 다른 점 |
|---|---|---|
| 객체: 데이터와 동작을 묶는다 | `struct`/`enum` + `impl` | 같다 |
| 캡슐화: 내부를 감춘다 | field와 method는 기본이 private. `pub`을 붙인 것만 공개된다 | 경계가 class가 아니라 **module**이다 |
| 상속: 부모의 코드를 물려받는다 | 없다. trait의 default method로 동작을 공유한다 | **field는 물려받지 못한다** |
| 다형성: 여러 타입을 한 가지로 다룬다 | generic + trait bound, 또는 trait object | 부모 타입 자리에 자식을 넣는 방식이 아니다 |

## 캡슐화: private field가 지키는 것

`AveragedCollection`에는 지켜야 할 약속이 있습니다. **`average`는 언제나 `list`의 평균이다.** 이런 약속을 invariant라고 합니다.

| field가 | 값을 바꿀 수 있는 코드 | invariant |
|---|---|---|
| private | 이 module 안의 method뿐 | method들만 맞으면 지켜진다 |
| `pub` | 프로그램 전체 | 어느 한 곳이 `list`만 바꾸면 깨진다. 컴파일러는 아무 말도 하지 않는다 |

private field가 하나라도 있으면 module 밖에서는 struct literal로 값을 만들 수도 없습니다(`E0451`). 값이 만들어지는 길이 `new` 같은 함수 하나로 좁혀지고, 그 함수가 검사를 맡습니다.

경계는 module입니다. 같은 module 안의 코드는 private field를 자유롭게 읽고 씁니다. 그래서 한 파일에 다 들어 있는 예제에서는 privacy가 보이지 않고, `mod`로 나눈 순간부터 효과가 있습니다.

## 상속 대신 있는 것

상속을 쓰는 이유는 둘입니다. Rust는 둘을 따로 풉니다.

| 상속을 쓰는 이유 | Rust의 도구 |
|---|---|
| 코드를 다시 쓰지 않으려고 | trait의 default method. 구현하는 타입이 원하면 덮어쓴다 |
| 자식을 부모 자리에 넣으려고 | generic + trait bound, trait object (18.2) |

default method는 **자기 trait의 다른 method만** 부를 수 있습니다. `self`가 어떤 타입인지 모르므로 `self.name` 같은 field에는 닿지 못합니다(`E0609`). 필요한 값은 `fn name(&self) -> &str` 같은 method로 요구합니다.

struct 안에 다른 struct를 field로 넣는 것은 "포함"이지 "상속"이 아닙니다. `Dog`가 `animal: Animal`을 갖고 있어도 `&Dog`는 `&Animal` 자리에 들어가지 않습니다(`E0308`). `&dog.animal`이라고 적어야 합니다.

## 리뷰어의 체크포인트

- **`pub` field마다 묻는다.** 이 값이 다른 field와 맞아야 하는가, 범위가 있는가. 그렇다면 private으로 두고 method로만 바꾸게 한다.
- **`&mut`를 돌려주는 getter.** `fn items_mut(&mut self) -> &mut Vec<T>`는 field를 `pub`으로 둔 것과 같다. private의 효과가 사라진다.
- **default method가 부르는 method.** 타입이 그것을 덮어쓰면 default method의 결과도 달라진다. 어느 구현이 불리는지는 값의 타입이 정한다.
- **default method를 덮어쓴 구현.** 덮어쓴 쪽이 default가 하던 일(형식, 검사)을 빠뜨리지 않았는지 본다.
- **"부모 struct"를 field로 품은 타입.** 상속을 흉내 낸 것인지, 정말 포함 관계인지 본다. 공통 동작이 필요한 것이라면 trait이 맞다.
