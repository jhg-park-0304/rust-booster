Python에서 exception은 아무것도 적지 않아도 위로 올라갑니다. Rust에서는 올려 보내는 것도, 받는 것도 코드에 적습니다.

| 하는 일 | Python | Rust |
|---|---|---|
| 실패를 위로 넘기기 | 아무것도 적지 않는다 | `?` |
| 맨 위에서 받기 | `try: run(config)` `except Exception as e:` | `if let Err(e) = run(config)` |
| 받지 않았을 때 | traceback, exit code 1 | **아무 일도 없다.** exit code 0 |
| 어떤 에러든 받는 타입 | `Exception` | `Box<dyn Error>` |
| 로직과 실행 진입점 나누기 | module과 `if __name__ == "__main__":` | `src/lib.rs`와 `src/main.rs` |

**받지 않았을 때가 반대입니다.** Python에서 처리하지 않은 exception은 프로그램을 멈춥니다. 조용히 넘어가려면 `except: pass`를 일부러 적어야 합니다. Rust의 `Result`는 값일 뿐이라서, 아무도 보지 않으면 그냥 버려집니다. `run(config);`는 Python의 `try: run(config)` `except Exception: pass`와 같은 일을 합니다. 컴파일러가 `unused Result` 경고로 알려 주지만, 경고는 빌드를 멈추지 않습니다.

**`main()`의 반환값.** Python에서 흔히 쓰는 `sys.exit(main())`은 `main`이 돌려준 숫자를 exit code로 씁니다. Rust의 `main`은 `process::exit(1)`을 직접 부르거나, `fn main() -> Result<(), Box<dyn Error>>`로 선언해 `Err`을 돌려줍니다. 뒤쪽은 에러를 `Debug` 형식으로 stderr에 쓰고 exit code 1로 끝냅니다.

**`lib.rs`와 `main.rs`.** `if __name__ == "__main__":` 아래에 실행 코드를 두고 나머지를 import할 수 있게 하는 것과 목적이 같습니다. 테스트가 로직을 import해서 부를 수 있어야 합니다. 다른 점은 Rust에서는 둘이 서로 다른 crate라는 것입니다. `main.rs`는 `lib.rs`의 `pub`인 것만 쓸 수 있습니다.
