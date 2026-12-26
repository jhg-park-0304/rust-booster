## 한 줄 모델

**실패를 값으로 `main`까지 올려 보내면, 어떻게 알리고 어떤 exit code로 끝낼지를 한 곳에서 정할 수 있다. 올라온 값을 버리면 실패는 사라진다.**

## `run`이 `Result`를 돌려준다

나머지 일을 `run`으로 옮기고, `expect`를 `?`로 바꿉니다.

```rust
fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    println!("With text:\n{contents}");

    Ok(())
}
```

| 부분 | 읽는 법 |
|---|---|
| `Result<(), ...>` | 성공했을 때 돌려줄 값은 없다. 성공했다는 사실만 알린다 |
| `Box<dyn Error>` | `Error` trait을 구현한 어떤 타입이든 담는다. 어떤 종류의 에러가 날지 미리 정하지 않는다 |
| `?` | `Err`이면 그 에러를 들고 여기서 함수를 끝낸다. panic하지 않는다 |
| `Ok(())` | 끝까지 왔으면 성공. 이 줄이 없으면 함수가 `()`를 돌려주게 되어 컴파일되지 않는다 |

## `main`이 그 값을 받는다

```rust
if let Err(e) = run(config) {
    println!("Application error: {e}");
    process::exit(1);
}
```

`Config::build`에는 `unwrap_or_else`를 썼고 여기서는 `if let`을 씁니다. `build`는 성공하면 꺼내 쓸 `Config`가 있습니다. `run`은 성공해도 꺼낼 값이 `()`뿐이라서, 실패한 경우만 보면 됩니다.

## 받지 않으면

`run`이 돌려준 `Result`를 아무도 보지 않으면 프로그램은 실패하고도 조용히 끝납니다.

| `main`에 적은 것 | 컴파일 | 파일이 없을 때 |
|---|---|---|
| `run(config);` | 된다. `unused Result that must be used` **경고** | 메시지 없음, exit code **0** |
| `let _ = run(config);` | 된다. 경고도 없다 | 메시지 없음, exit code **0** |
| `if let Err(e) = run(config) { ... exit(1) }` | 된다 | 메시지 출력, exit code 1 |

`expect`를 쓰던 때에는 적어도 panic으로 실패가 보였습니다. `?`로 바꾸고 `main`에서 받지 않으면 전보다 나빠집니다. exit code 0은 이 프로그램을 부른 shell script와 CI에게 "성공했다"고 말합니다.

## `src/lib.rs`로 나누기

프로그램의 일을 하는 코드는 library crate로 옮기고, `main.rs`는 그것을 부르기만 합니다.

```text
minigrep
├── Cargo.toml
└── src
    ├── lib.rs      pub fn search(...)
    └── main.rs     use minigrep::search;
```

- `src/lib.rs`와 `src/main.rs`는 **서로 다른 crate**입니다. binary crate는 library crate를 package 이름으로 부릅니다. `use minigrep::search;`
- 다른 crate에서 쓰는 것이므로 `pub`이 필요합니다. 7장의 규칙 그대로입니다.
- 나누는 이유는 테스트입니다. 11장에서 본 대로 binary crate의 함수는 `tests/`에서 부를 수 없고, `main`은 직접 테스트하기 어렵습니다. `lib.rs`의 함수는 인자를 주고 반환값을 확인하면 됩니다.

Book이 `main`에 남기는 책임은 네 가지입니다.

| `main`의 일 | 이 프로그램에서 |
|---|---|
| 인자 값으로 명령줄 parsing 코드를 부른다 | `Config::build(&args)` |
| 그 밖의 설정을 준비한다 | 환경 변수 읽기 (12.5) |
| `run`을 부른다 | `run(config)` |
| `run`이 에러를 돌려주면 처리한다 | 메시지 출력, `process::exit(1)` |

`main`이 이만큼 작으면 읽어서 맞는지 확인할 수 있습니다. 테스트가 필요한 로직은 모두 테스트할 수 있는 곳에 있게 됩니다.

## 리뷰어의 체크포인트

- **`Result`를 돌려주는 함수의 호출이 문장 끝에서 버려지고 있지 않은가.** `run(config);`와 `let _ = ...`를 찾는다. 경고가 꺼져 있거나 `let _`로 지워졌을 수 있다.
- **실패한 뒤 exit code가 0이 아닌가.** 메시지를 출력하는 것과 실패로 끝나는 것은 별개다. `process::exit(1)`이 있는지 본다.
- **library 코드가 스스로 프로그램을 끝내지 않는가.** `lib.rs` 안의 `process::exit`와 `panic!`은 부르는 쪽의 선택을 빼앗고, 테스트를 어렵게 한다.
- **`main`에 로직이 남아 있지 않은가.** 조건문과 반복문이 `main`에 있으면 그 부분은 테스트되지 않는다.
- **`{e}`와 `{e:?}`.** 사용자에게 보여 줄 때는 `Display`인 `{e}`를 쓴다. `{e:?}`는 `Os { code: 2, kind: NotFound, ... }` 같은 내부 모양을 보여 준다.
