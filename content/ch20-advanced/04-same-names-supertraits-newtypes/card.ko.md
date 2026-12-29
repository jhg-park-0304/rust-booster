## 한 줄 모델

**같은 이름이 여럿이면 타입 자신의 것이 먼저이고, trait끼리는 순서가 없어서 직접 골라야 한다.**

```rust
person.fly();                        // Human 자신의 fly
Pilot::fly(&person);                 // trait을 고른다
<Human as Pilot>::fly(&person);      // 타입과 trait을 모두 고른다
```

## 어디까지 적어야 하는가

| 상황 | 짧은 모양으로 되나 |
|---|---|
| 타입 자신의 method가 있다 | 된다. 자기 것이 불린다 |
| trait 하나만 그 이름을 가졌다 | 된다 |
| trait 둘이 같은 이름을 가졌다 | `E0034`. `Trait::method(&x)`로 고른다 |
| `self`가 없는 함수를 trait 이름으로 부른다 | `E0790`. `<Type as Trait>::function()`으로 적는다 |

`<Type as Trait>::name(...)`을 **fully qualified syntax**라고 부릅니다. 언제나 되는 가장 긴 모양이고, 앞의 짧은 모양들은 rustc가 빈칸을 채울 수 있을 때 쓰는 줄임말입니다.

generic 함수 안에서는 조건에 적은 trait의 것만 보입니다. `T: Animal`이면 `T::baby_name()`은 `Animal`의 것이고, 실제 타입이 같은 이름의 함수를 따로 갖고 있어도 그쪽은 불리지 않습니다.

## supertrait: "이것도 구현한 타입만"

```rust
trait OutlinePrint: fmt::Display {
    fn outline_print(&self) {
        let text = self.to_string();      // Display가 있으니 쓸 수 있다
        ...
    }
}
```

`:` 뒤는 물려받는 것이 아니라 **요구하는 것**입니다. `Display`가 없는 타입에 `impl OutlinePrint`를 쓰면 그 줄에서 `E0277`이고, 부르지 않아도 에러입니다.

요구한 만큼 쓸 수 있습니다. 기본 구현에서도, `T: OutlinePrint`인 함수에서도, `&dyn OutlinePrint`를 통해서도 `Display`의 기능을 씁니다.

표준 라이브러리의 예: `trait Error: Debug + Display`, `trait Copy: Clone`, `trait Eq: PartialEq`, `trait FnMut: FnOnce`.

## newtype: 남의 타입에 남의 trait 붙이기

trait과 타입이 **둘 다** 남의 것이면 구현할 수 없습니다(orphan rule, `E0117`).

| trait | 타입 | |
|---|---|---|
| 내 것 | 남의 것 | 된다. `impl Report for i32` |
| 남의 것 | 내 것 | 된다. `impl Display for Point` |
| 남의 것 | 남의 것 | 안 된다. `impl Display for Vec<String>` |

field 하나짜리 tuple struct로 감싸면 타입이 내 것이 됩니다.

```rust
struct Tags(Vec<String>);
impl fmt::Display for Tags { ... self.0.join(", ") ... }
```

실행 비용은 없습니다. 대가는 안쪽 타입의 method가 보이지 않는 것입니다. 필요한 것만 직접 넘겨주거나, 정말 전부 열어야 하면 `Deref`를 구현합니다.

감싸고 싶지 않다면 반대로 **trait을 내 것으로** 만들 수도 있습니다. `trait Joined { fn joined(&self) -> String; }`를 `Vec<String>`에 구현하면 `tags.joined()`가 됩니다. method 하나를 덧붙일 때는 이쪽이 간단합니다. `{tags}`처럼 남의 trait이 꼭 필요하면 newtype입니다.

## 리뷰어의 체크포인트

- `impl Type`에 추가한 method가 이미 쓰이던 trait method와 이름이 같은가. 부르던 쪽이 조용히 새것을 부르게 된다.
- 같은 이름이 다른 일을 하는가. 이름을 바꾸는 것이 `<A as B>::` 표시보다 낫다.
- supertrait이 꼭 필요한가. 기본 구현에서 쓰지 않는 trait을 요구하면 구현할 수 있는 타입만 줄어든다.
- newtype에 `Deref`를 붙여 모든 method를 열었는가. 지키려던 조건이 있었다면 그것을 우회할 길도 함께 열렸는지 본다.
