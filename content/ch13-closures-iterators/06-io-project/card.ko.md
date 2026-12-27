## 한 줄 모델

**collection을 빌려서 index로 읽고 `clone`하던 코드는, iterator를 넘겨받아 `next()`가 주는 값을 그대로 옮기는 코드로 바꿀 수 있다.**

12장의 `Config::build`와 이 장의 `Config::build`입니다.

```rust
// 12장. 빌린다
fn build(args: &[String]) -> Result<Config, &'static str> {
    if args.len() < 3 {
        return Err("not enough arguments");
    }
    let query = args[1].clone();
    let file_path = args[2].clone();
```

```rust
// 13장. 넘겨받는다
fn build(
    mut args: impl Iterator<Item = String>,
) -> Result<Config, &'static str> {
    args.next();

    let query = match args.next() {
        Some(arg) => arg,
        None => return Err("Didn't get a query string"),
    };
```

## clone이 사라진 이유

12장의 `build`는 `args`를 빌렸습니다. 빌린 slice에서 `String`을 꺼내 갈 수는 없습니다(`E0508`). `Config`가 자기 `String`을 가지려면 복사하는 수밖에 없었습니다.

13장의 `build`는 iterator의 **ownership을 받습니다.** `env::args()`의 iterator는 `String`을 값으로 내주므로, `next()`가 준 `String`을 `Config`의 field로 옮기면 됩니다. `main`에서 `collect()`로 만들던 `Vec<String>`도 없어집니다.

## signature 읽기

```rust
mut args: impl Iterator<Item = String>
```

| 조각 | 뜻 |
|---|---|
| `impl Iterator<...>` | iterator이기만 하면 어떤 타입이든 받는다. `env::args()`의 `Args`도, 테스트에서 넘기는 `vec![...].into_iter()`도 된다 |
| `Item = String` | 그 iterator가 내주는 항목이 `String`이어야 한다. `&String`을 내주는 `v.iter()`는 받지 않는다 |
| `mut` | `next()`를 부르려면 필요하다. 함수 안쪽의 사정이고, 부르는 쪽에는 차이가 없다 |

## 위치는 next()를 부른 횟수다

iterator에는 index가 없습니다. `args[1]`이라고 쓸 수 없고, 몇 번째 인자인지는 **몇 번째 `next()` 호출인가**로 정해집니다.

```rust
args.next();                  // 프로그램 이름. 버린다
let query = args.next()...    // 첫째 인자
let file_path = args.next()...// 둘째 인자
```

첫 줄을 빠뜨리면 모든 값이 한 칸씩 밀립니다. 전부 `String`이므로 컴파일러는 알려 주지 않습니다.

## search도 chain으로

```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents
        .lines()
        .filter(|line| line.contains(query))
        .collect()
}
```

12장의 `let mut results = Vec::new()`, `for`, `if`, `push`가 `filter`와 `collect`로 바뀌었습니다. 바깥에 두고 바꿔 가던 `results`가 없어졌습니다. closure는 `query`를 capture합니다.

## 13.4: loop와 iterator의 속도

Book은 두 `search`를 큰 텍스트에서 측정했고, 결과는 거의 같았습니다.

```text
test bench_search_for  ... bench:  19,620,300 ns/iter (+/- 915,700)
test bench_search_iter ... bench:  19,234,900 ns/iter (+/- 657,200)
```

Book의 표현으로 iterator는 "직접 낮은 수준의 코드를 쓴 것과 거의 같은 코드"로 컴파일됩니다. Rust는 이것을 **zero-cost abstraction**이라고 부릅니다. 높은 수준으로 썼다고 실행 시간에 값을 더 치르지 않는다는 뜻입니다. 측정에 쓴 것은 Sherlock Holmes 전문에서 `the`를 찾는 일이었습니다.

## 리뷰어의 체크포인트

- **`&[T]`나 `&Vec<T>`를 받아 안에서 `clone()`하는 함수.** 부른 쪽이 그 collection을 더 쓰지 않는다면, 값이나 iterator를 넘겨받아 옮기면 된다.
- **`next()`로 위치를 읽는 코드.** 호출을 위에서부터 세어 본다. 건너뛰어야 할 항목을 건너뛰는가.
- **loop를 chain으로 바꾼 변경.** adapter의 이름을 정확히 읽는다. `filter`와 `take_while`, `skip`과 `take`는 바꿔 써도 컴파일되고 다르게 동작한다. loop 앞에 있던 준비 코드가 따라왔는지도 본다.
- **"loop가 더 빠르다"는 이유로 chain을 loop로 되돌린 변경.** 측정한 숫자를 요구한다.
