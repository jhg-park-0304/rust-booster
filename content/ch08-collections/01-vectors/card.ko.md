## 한 줄 모델

**`Vec<T>`는 heap에 있는 한 덩어리의 buffer를 소유한다.** 요소를 빌리면 그 buffer 안을 가리키게 되고, 그 reference가 살아 있는 동안에는 `Vec`을 수정할 수 없습니다.

## 만들기와 넣기

```rust
let mut v: Vec<i32> = Vec::new();   // 빈 Vec
let mut v = vec![1, 2, 3];          // 값으로 시작한다
v.push(4);                          // 끝에 넣는다
let last = v.pop();                 // 끝에서 꺼낸다. Option<i32>
```

`Vec` 하나에는 **한 타입만** 들어갑니다. 여러 종류를 담아야 하면 그 종류들을 variant로 가진 enum을 요소로 씁니다.

## 읽는 두 가지 방법

| 코드 | 타입 | 범위를 벗어나면 |
|---|---|---|
| `v[i]`, `&v[i]` | `T`, `&T` | **panic** |
| `v.get(i)` | `Option<&T>` | `None` |

`v[i]`는 "이 index는 반드시 있다"는 가정입니다. 6장의 `unwrap()`과 같은 종류의 선언입니다.

`let x = v[i];`는 `T`가 `Copy`일 때만 됩니다. `String`처럼 `Copy`가 아닌 요소는 index로 **꺼낼 수 없습니다.** `Vec` 한가운데에 빈 자리를 남길 수 없기 때문입니다.

| 원하는 것 | 코드 |
|---|---|
| 보기만 한다 | `&v[i]`, `v.get(i)` |
| 복사본을 갖는다 | `v[i].clone()` |
| `Vec`에서 빼낸다 | `v.remove(i)`, `v.pop()` |

## 빌린 채로는 수정할 수 없다

```rust
let first = &v[0];
v.push(4);              // 에러. first가 아직 쓰인다
println!("{first}");
```

4장에서 본 코드입니다. 이유는 buffer에 있습니다. 자리가 모자라면 `push`는 더 큰 buffer를 새로 할당하고 요소를 전부 옮깁니다. `first`는 옛 buffer를 가리킨 채 남게 됩니다.

규칙은 `push`에만 해당하지 않습니다. `sort`, `remove`, `clear`처럼 **`&mut self`를 받는 method 전부**가 같습니다. 컴파일러는 buffer가 실제로 옮겨지는지를 보지 않고 method의 시그니처를 봅니다.

## 순회하는 세 가지 방법

| 코드 | 요소의 타입 | loop 뒤에 `v`를 쓸 수 있나 |
|---|---|---|
| `for x in &v` | `&T` | 쓸 수 있다 |
| `for x in &mut v` | `&mut T`. `*x = ...`로 바꾼다 | 쓸 수 있다 |
| `for x in v` | `T` | 쓸 수 없다. `v`가 move된다 |

loop가 도는 동안 `v`는 빌려져 있습니다. 그래서 loop 안에서 같은 `v`에 `push`나 `remove`를 할 수 없습니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `Vec<String>` | `String`을 여러 개 담는 `Vec` |
| `vec![1, 2, 3]` | 값 세 개로 `Vec`을 만든다 |
| `v.len()`, `v.is_empty()` | 요소의 수, 비어 있는지 |
| `v.push(x)`, `v.pop()` | 끝에 넣는다, 끝에서 꺼낸다 |
| `v.remove(i)` | `i`번째를 빼내고 뒤의 요소를 한 칸씩 당긴다 |
| `v.first()`, `v.last()` | 처음과 마지막. `Option<&T>` |
| `*x = 5` | reference `x`가 가리키는 자리에 5를 넣는다 |

## 리뷰어의 체크포인트

- **`v[i]`.** 무엇이 `i < v.len()`을 보장하는가. `v[0]`, `v[v.len() - 1]`, `v[i + 1]`은 빈 `Vec`과 마지막 요소에서 확인합니다.
- **`for i in 0..v.len()`.** index가 정말 필요한가. `for x in &v`로 쓸 수 있으면 범위를 벗어날 일이 없습니다.
- **loop 안의 `v.remove(i)`.** 뒤의 요소가 당겨지면서 index가 밀립니다. 한 번에 요소 수만큼 일합니다.
- **borrow 에러를 피하려고 넣은 `.clone()`.** 필요한 복사인지, 순서를 바꾸면 없앨 수 있는지 봅니다.
- **매개변수 `&Vec<T>`.** 4장에서 본 대로 `&[T]`가 더 많은 인자를 받습니다.
