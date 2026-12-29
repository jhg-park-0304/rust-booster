Python에는 macro가 없습니다. 비슷한 일을 하는 것들은 모두 **실행 중에** 일어납니다. Rust의 macro는 컴파일할 때 펼쳐지고 끝납니다.

| 하고 싶은 일 | Python | Rust |
|---|---|---|
| 인자 개수가 다른 호출 | `*args`, `**kwargs`, 기본값 | macro의 arm과 되풀이 |
| dict literal | `{"http": 80}` 문법이 있다 | `HashMap::from([...])`, 또는 macro |
| 식의 글자를 얻기 | f-string의 `f"{width=}"` | `stringify!`, `dbg!` |
| 실패한 식을 보여 주는 assert | pytest가 `assert`를 다시 쓴다 | `assert!`가 macro다 |
| class에 method 붙이기 | decorator, metaclass | derive macro (다음 과) |

**`println!`이 함수가 아닌 이유.** Rust 함수는 인자의 개수와 타입이 정해져 있습니다. `print(a, b, c)`처럼 몇 개든 받으려면 macro여야 합니다. 대신 얻는 것이 있습니다. `println!("{} {}", a)`처럼 개수가 틀리면 **컴파일되지 않습니다.** Python의 `"{} {}".format(a)`는 실행해야 `IndexError`가 납니다.

**인자가 언제 계산되는가.** Python의 함수는 어떤 경우에도 인자를 먼저 계산합니다.

```python
log.debug(expensive())      # debug가 꺼져 있어도 expensive()는 실행된다
```

macro는 코드를 받으므로 계산을 미루거나 건너뛸 수 있습니다. `debug_assert!(expensive())`는 release build에서 `expensive()`를 부르지 않습니다. 같은 성질 때문에 두 번 계산되는 버그도 생깁니다.

**가장 가까운 비유는 pytest다.** pytest는 테스트 파일을 읽을 때 `assert a == b`를 다른 코드로 바꿔서, 실패하면 양쪽 값을 보여 줍니다. 코드를 받아 코드를 내놓는다는 점에서 macro입니다. 다만 Python에서는 특별한 장치가 필요하고, Rust에서는 언어의 기능입니다.

**Python 개발자가 조심할 점.**

- `!`가 붙은 것은 함수가 아닙니다. 인자를 먼저 계산한다고 가정하지 말고 문서를 보세요.
- `exec`나 문자열 조립으로 코드를 만드는 것과 다릅니다. macro의 결과는 보통 코드와 똑같이 타입 검사를 받습니다.
- "비슷한 코드가 세 번 나오니 macro로 묶자"보다 먼저 generic 함수와 trait을 생각하세요. Python에서 함수로 묶던 것은 대부분 Rust에서도 함수로 됩니다.
