`os.environ`과 거의 그대로 대응합니다. 다른 점은 "없다"와 "비어 있다"를 다루는 습관입니다.

| 하는 일 | Python | Rust |
|---|---|---|
| 읽기, 없으면 실패 | `os.environ["IGNORE_CASE"]`. 없으면 `KeyError` | `env::var("IGNORE_CASE").unwrap()`. 없으면 panic |
| 읽기, 없어도 됨 | `os.environ.get("IGNORE_CASE")`. 없으면 `None` | `env::var("IGNORE_CASE")`. 없으면 `Err(NotPresent)` |
| 설정되어 있는가 | `"IGNORE_CASE" in os.environ` | `env::var("IGNORE_CASE").is_ok()` |
| 소문자로 | `line.lower()` | `line.to_lowercase()` |

**`is_ok()`는 `in`에 해당합니다.** Python에서 흔히 쓰는 것은 `if os.environ.get("IGNORE_CASE"):`입니다. 이 식은 변수가 없을 때와 **빈 문자열일 때** 둘 다 거짓입니다. Rust의 `is_ok()`는 빈 문자열에도 참입니다.

| 실행 | `if os.environ.get("IGNORE_CASE"):` | `env::var("IGNORE_CASE").is_ok()` |
|---|---|---|
| 변수 없음 | 거짓 | 거짓 |
| `IGNORE_CASE=` | **거짓** | **참** |
| `IGNORE_CASE=0` | 참 | 참 |
| `IGNORE_CASE=1` | 참 | 참 |

두 언어 모두 `=0`은 켜진 것으로 봅니다. `"0"`은 비어 있지 않은 문자열이기 때문입니다. `0`과 `false`로 끌 수 있게 하려면 어느 언어에서든 값을 읽어 직접 비교해야 합니다.

**소문자로 바꾸는 값.** `line.lower()`도 `line.to_lowercase()`도 새 문자열을 만듭니다. Rust에서는 그 결과가 `String`이고 `contains`가 받는 것은 `&str`이라서 `&query`라고 적어야 한다는 점이 다릅니다. Python에는 이 구별이 없습니다.
