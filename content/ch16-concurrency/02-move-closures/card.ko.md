## 한 줄 모델

**`thread::spawn`에 넘긴 closure는 빌린 것을 들고 갈 수 없다. 새 thread가 언제 끝날지 컴파일러가 모르기 때문이다. `move`로 값을 넘겨주거나, `thread::scope`로 "이 block이 끝나기 전에 thread도 끝난다"를 보장한다.**

## 왜 빌릴 수 없는가

```rust
let names = vec![String::from("kim"), String::from("lee")];

let handle = thread::spawn(|| {
    println!("{}", names.len());      // E0373: closure may outlive the current function
});
```

closure는 기본으로 `names`를 `&`로 빌립니다(13장). 그런데 새 thread는 `names`를 가진 함수가 끝난 뒤에도 돌고 있을 수 있습니다. 그러면 사라진 값을 가리키게 됩니다.

`spawn`의 signature가 이것을 막습니다.

```rust
pub fn spawn<F, T>(f: F) -> JoinHandle<T>
where
    F: FnOnce() -> T + Send + 'static,
```

closure에 붙은 `'static`은 "빌린 것이 하나도 없거나, 프로그램이 끝날 때까지 살아 있는 것만 빌렸다"는 뜻입니다. 컴파일러는 바로 아래에서 `join`을 부르는지는 보지 않습니다. signature만 봅니다.

## move

`move ||`는 closure가 쓰는 변수를 **모두 closure 안으로 가져갑니다.** 무엇을 가져갔는지에 따라 원래 변수의 처지가 달라집니다.

| 가져간 것 | 원래 변수 |
|---|---|
| `Vec`, `String` 같은 값 | move되었다. 그 뒤에 쓰면 `E0382` |
| `i32`, `bool` 같은 `Copy` 값 | 복사되었다. 양쪽이 서로 다른 값을 갖는다 |
| `&T` | reference가 복사되었다. 빌린 것은 여전히 빌린 것이라 `'static`을 채우지 못한다 |

## 양쪽에서 다 쓰려면

| 방법 | 맞는 경우 |
|---|---|
| 필요한 값만 미리 꺼내 둔다. `let n = names.len();` | 한쪽이 작은 값만 필요할 때 |
| 복사본을 넘긴다. `let copy = names.clone();` | 복사 비용이 작을 때 |
| `thread::scope`로 빌려준다 | thread가 이 함수 안에서 끝나도 될 때 |
| `Arc`로 소유권을 나눈다(16.3) | thread가 이 함수보다 오래 살아야 할 때 |

## thread::scope

```rust
let names = vec![String::from("kim"), String::from("lee")];

thread::scope(|s| {
    s.spawn(|| println!("{}", names.len()));        // 빌려도 된다
    s.spawn(|| println!("{:?}", names.first()));
});                                                 // 여기서 두 thread를 모두 기다린다

println!("{}", names.len());                        // names는 그대로다
```

`thread::scope`는 block이 끝날 때 그 안에서 만든 thread를 **모두 join합니다.** 그래서 컴파일러가 "thread는 `names`보다 오래 살지 않는다"를 알 수 있고, 빌리는 것을 허락합니다. `move`도 `clone`도 필요 없습니다.

borrow 규칙은 그대로 적용됩니다. 여러 thread가 같은 값을 읽는 것은 되고, 두 thread가 같은 값을 `&mut`로 잡는 것은 `E0499`입니다. **data race를 컴파일러가 4장의 규칙으로 막습니다.**

## 리뷰어의 체크포인트

- **`E0373`을 `move` 한 단어로 없앤 diff.** 무엇이 thread로 넘어갔는지 본다. main이 그 값을 다시 필요로 하지 않는지, 큰 값이 필요 없이 넘어가지 않았는지.
- **`move` closure 안에서 바꾼 `Copy` 값.** thread가 바꾼 것은 복사본이다. 바깥의 변수는 그대로다. "thread가 counter를 올렸는데 반영되지 않는다"는 버그가 이 모양이다.
- **thread마다 `clone()`한 큰 데이터.** thread 8개가 같은 `Vec`을 여덟 번 복사한다. 읽기만 한다면 `thread::scope`로 빌리거나 `Arc`로 나눈다.
- **loop 안의 `move`.** 같은 값을 두 번 move할 수는 없다. 반복마다 무엇을 새로 만들어 넘기는지 본다.
- **`thread::scope`로 풀리는데 `Arc`와 `clone`을 쓴 코드.** thread가 함수 안에서 끝나는 구조라면 scope가 더 단순하고, 복사도 count도 없다.
- **scope가 돌아오는 때.** scope는 안의 thread가 모두 끝날 때까지 돌아오지 않는다. 끝나지 않는 thread를 scope 안에서 만들면 그 함수도 끝나지 않는다.
