## 한 줄 모델

**`RefCell<T>`는 borrow 규칙을 없애지 않는다. 검사하는 때를 컴파일에서 실행으로 옮긴다. 어기면 컴파일 에러 대신 panic이다.**

```rust
use std::cell::RefCell;

let log = RefCell::new(Vec::new());   // log는 mut가 아니다
log.borrow_mut().push("a");           // 그래도 안의 Vec을 바꿀 수 있다
```

## interior mutability

4장의 규칙은 "`&T`로는 바꿀 수 없다"였습니다. 그런데 **밖에서 보기에는 바뀌지 않는 값이, 안에서는 무언가를 기록해야 하는** 경우가 있습니다.

```rust
struct Counter {
    hits: u32,
}

impl Counter {
    fn record(&self) {
        self.hits += 1;    // E0594: `self` is a `&` reference, so it cannot be written to
    }
}
```

`record`를 `&mut self`로 바꿀 수 있으면 그것이 답입니다. 바꿀 수 없을 때가 있습니다. trait이 `&self`로 정해 두었거나, 값이 `Rc`로 공유되어 `&`밖에 얻을 수 없을 때입니다. 그때 field를 `RefCell`로 감쌉니다.

```rust
struct Counter {
    hits: RefCell<u32>,
}

impl Counter {
    fn record(&self) {
        *self.hits.borrow_mut() += 1;
    }
}
```

`&self`를 통해 안의 값을 바꾸는 이 방식을 **interior mutability**라고 부릅니다.

## borrow와 borrow_mut

| method | 돌려주는 것 | `&`에 해당 | 실패하는 때 |
|---|---|---|---|
| `borrow()` | `Ref<T>` | `&T` | `RefMut`가 살아 있을 때 |
| `borrow_mut()` | `RefMut<T>` | `&mut T` | `Ref`나 `RefMut`가 하나라도 살아 있을 때 |

규칙은 4장과 같습니다. **읽는 쪽 여럿, 또는 쓰는 쪽 하나.** `RefCell`은 지금 몇 개가 빌려 갔는지를 실행 중에 세고, 규칙을 어기는 호출이 오면 panic합니다.

```text
RefCell already borrowed             borrow_mut()이 실패했을 때
RefCell already mutably borrowed     borrow()가 실패했을 때
```

`Ref`와 `RefMut`는 guard입니다(15.3). **그 값이 사라질 때 빌린 것이 끝납니다.**

```rust
log.borrow_mut().push("a");       // 이 문장이 끝나면 RefMut가 사라진다
log.borrow_mut().push("b");       // 괜찮다

let w = log.borrow_mut();         // w가 살아 있는 동안 빌린 상태다
log.borrow_mut().push("c");       // panic
```

panic하지 않고 확인하려면 `try_borrow()`와 `try_borrow_mut()`를 씁니다. `Result`를 돌려줍니다.

## Rc<RefCell<T>>

`Rc<T>`는 owner를 여럿 두지만 읽기만 됩니다. `RefCell<T>`는 `&`로도 바꿀 수 있게 합니다. 둘을 겹치면 **여러 owner가 같은 값을 바꿀 수 있습니다.**

```rust
let stock = Rc::new(RefCell::new(5));
let other = Rc::clone(&stock);

*other.borrow_mut() -= 1;
println!("{}", stock.borrow());    // 4
```

순서는 `Rc<RefCell<T>>`입니다. 바깥의 `Rc`가 공유를, 안의 `RefCell`이 변경을 맡습니다.

## 네 타입 비교

| | owner | borrow 검사 | 바꿀 수 있는가 |
|---|---|---|---|
| `Box<T>` | 하나 | 컴파일할 때 | `mut`이면 |
| `Rc<T>` | 여럿 | 컴파일할 때 | 안 된다 |
| `RefCell<T>` | 하나 | 실행 중 | `mut`이 아니어도 |
| `Rc<RefCell<T>>` | 여럿 | 실행 중 | 어느 owner든 |

## 리뷰어의 체크포인트

- **`RefCell`은 컴파일러가 해 주던 검사를 사람에게 넘긴다.** `RefCell`이 있는 코드에서 "컴파일된다"는 borrow가 안전하다는 뜻이 아니다. `borrow_mut()`마다 "지금 다른 guard가 살아 있을 수 있는가"를 직접 따져야 한다.
- **guard를 변수에 담아 둔 채로 다른 함수를 부르는 코드.** `let x = cell.borrow_mut();` 뒤에 그 `cell`을 다시 빌릴 수 있는 호출이 있으면 panic 후보다. callback, 다른 method, 같은 값을 가리키는 다른 `Rc`를 모두 본다.
- **panic은 특정 입력에서만 난다.** 같은 계좌로 이체하기, 자기 자신을 자식으로 넣기처럼 "두 인자가 같은 값을 가리키는" 경우를 테스트가 다루는지 본다.
- **`&mut self`로 풀리는데 `RefCell`을 쓴 코드.** 컴파일할 때 잡히던 버그가 실행 중 panic으로 바뀐다. 정당한 이유는 "trait이 `&self`를 요구한다"거나 "값이 `Rc`로 공유된다"는 것이다.
- **`Rc<RefCell<T>>`가 곳곳에 있는 코드.** Python처럼 모든 것을 공유하고 바꾸려는 설계일 수 있다. owner 하나가 값을 갖고 `&mut`로 넘기는 구조로 바꿀 수 있는지 본다.
- **`Copy`인 작은 값**(counter, flag)에는 `Cell<T>`가 더 단순하다. `get`과 `set`만 있고, guard가 없어서 panic할 일이 없다.
