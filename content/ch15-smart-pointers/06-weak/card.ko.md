## 한 줄 모델

**`Rc` 둘이 서로를 가리키면 count가 0이 될 수 없고, 값은 영영 정리되지 않는다. 한쪽을 `Weak`로 바꾸면 cycle이 끊긴다. `Weak`는 가리키기만 하고 소유하지 않는다.**

## cycle이 만들어지는 과정

`Rc<T>`는 count가 0이 될 때 값을 정리합니다. 그런데 `a`가 `b`를 소유하고 `b`가 `a`를 소유하면 이렇게 됩니다.

```text
변수 a ──> [ Node a ] ──> [ Node b ] <── 변수 b
               ^              │
               └──────────────┘

main이 끝난 뒤:

           [ Node a ] ──> [ Node b ]        둘 다 count 1
               ^              │              아무도 닿을 수 없다
               └──────────────┘
```

변수가 사라져도 서로가 서로의 count를 1로 붙들고 있습니다. `Drop`은 불리지 않고, 메모리는 프로그램이 끝날 때까지 남습니다. 이것이 **memory leak**입니다.

cycle을 만들려면 `Rc`를 만든 뒤에 그 안을 바꿀 수 있어야 하므로, 실제로는 `Rc`와 `RefCell`이 함께 있을 때 생깁니다.

**Rust는 이것을 막지 않습니다.** leak은 "memory safe"의 범위 안입니다. 해제된 메모리를 읽거나 두 번 해제하는 것과 달리, 정리하지 않고 남겨 두는 것은 잘못된 메모리에 닿지 않기 때문입니다. 컴파일러도, 실행 중의 검사도, 출력도 아무 말을 하지 않습니다.

## Weak

```rust
use std::rc::{Rc, Weak};

let strong = Rc::new(String::from("data"));
let weak: Weak<String> = Rc::downgrade(&strong);
```

| | `Rc<T>` | `Weak<T>` |
|---|---|---|
| 만드는 법 | `Rc::new`, `Rc::clone` | `Rc::downgrade(&rc)`, `Weak::new()` |
| 올리는 count | strong | weak |
| 값을 살려 두는가 | 그렇다 | **아니다** |
| 값에 닿는 법 | 바로. `rc.field` | `weak.upgrade()`가 `Option<Rc<T>>`를 돌려준다 |

값이 정리되는 조건은 **strong count가 0**입니다. weak count는 관계가 없습니다. 그래서 `Weak`가 가리키는 값은 이미 사라졌을 수 있고, 쓰기 전에 `upgrade()`로 확인해야 합니다.

```rust
match weak.upgrade() {
    Some(rc) => println!("{rc}"),      // 살아 있다. rc를 쥔 동안은 사라지지 않는다
    None => println!("gone"),          // 이미 정리되었다
}
```

"가리키는 값이 없을 수도 있다"가 `Option`으로 타입에 드러납니다. 확인을 빠뜨린 코드는 컴파일되지 않습니다.

## 어느 쪽을 Weak로 하는가

**소유하는 방향은 `Rc`, 거슬러 올라가는 방향은 `Weak`입니다.**

```rust
struct Node {
    children: RefCell<Vec<Rc<Node>>>,    // 부모가 자식을 소유한다
    parent: RefCell<Weak<Node>>,         // 자식은 부모를 가리키기만 한다
}
```

| 관계 | 소유 (`Rc`) | 가리키기만 (`Weak`) |
|---|---|---|
| tree | 부모 → 자식 | 자식 → 부모 |
| 양방향 list | 앞 → 뒤 | 뒤 → 앞 |
| observer | 등록한 쪽 → 관찰자 | 관찰 대상 → 관찰자 |
| cache | 쓰는 쪽 → 값 | cache → 값 |

묻는 질문은 "이것이 사라질 때 저것도 사라져야 하는가"입니다. 부모가 사라지면 자식도 사라져야 하지만, 자식이 사라진다고 부모가 사라져서는 안 됩니다.

## 리뷰어의 체크포인트

- **`Rc`를 담는 타입이 자기 자신의 타입을 (직접이든 돌아서든) 가리키는가.** `struct Node { parent: Option<Rc<Node>>, children: Vec<Rc<Node>> }`처럼 양쪽이 모두 `Rc`이면 cycle을 만들 수 있는 구조다.
- **leak은 테스트 출력에 나타나지 않는다.** 프로그램은 같은 값을 출력하고 정상 종료한다. `Drop`이 불렸는지, 오래 도는 프로그램의 메모리가 늘어나는지를 따로 봐야 한다.
- **`Drop`에 맡긴 일이 있는 타입이 cycle에 들어가면** 그 일이 일어나지 않는다. 파일 flush, 연결 닫기, lock 풀기가 조용히 빠진다.
- **`upgrade()`의 `None`을 어떻게 다루는가.** `.upgrade().unwrap()`은 "부모가 반드시 살아 있다"는 가정이다. 그 가정이 구조로 보장되는지, 아니면 panic 후보인지 본다.
- **`Rc`, `RefCell`, `Weak`가 겹겹이 필요해지는 설계**는 다른 표현을 검토할 신호다. node를 `Vec<Node>`에 두고 서로를 index(`usize`)로 가리키면 owner는 `Vec` 하나이고 cycle도 leak도 없다.
