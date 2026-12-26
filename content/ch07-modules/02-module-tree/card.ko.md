## 한 줄 모델

**crate는 root 파일 하나에서 시작하는 module tree다. 파일은 `mod` 선언이 가리킬 때만 그 tree에 들어온다.**

## 용어

| 용어 | 뜻 |
|---|---|
| crate | rustc가 한 번에 컴파일하는 단위. root 파일 하나에서 시작한다 |
| crate root | 그 시작 파일. 실행 파일은 `src/main.rs`, library는 `src/lib.rs` |
| module | 이름을 묶는 단위. crate root가 가장 위의 module이고, 경로에서는 `crate`라고 쓴다 |

## rustc는 파일을 어떻게 찾는가

rustc에 넘기는 것은 crate root 하나입니다. rustc는 `mod x;`를 만날 때마다 파일을 하나 더 엽니다. 디렉터리를 훑어서 파일을 모으지 않습니다.

```text
src/
├── main.rs          mod config;  mod server;
├── config.rs
├── server.rs        mod http;
└── server/
    └── http.rs
```

`mod x;`가 어느 파일에 적혀 있느냐에 따라 찾는 곳이 정해집니다.

| `mod x;`가 적힌 파일 | rustc가 찾는 곳 |
|---|---|
| `src/main.rs`, `src/lib.rs` | `src/x.rs` 또는 `src/x/mod.rs` |
| `src/a.rs` | `src/a/x.rs` 또는 `src/a/x/mod.rs` |
| `src/a/mod.rs` | `src/a/x.rs` 또는 `src/a/x/mod.rs` |

- 두 자리 중 **하나에만** 파일이 있어야 합니다. 둘 다 있어도, 둘 다 없어도 컴파일 에러입니다.
- 어떤 `mod`도 가리키지 않는 `.rs` 파일은 컴파일되지 않습니다. 안에 에러가 있어도 아무도 알려 주지 않습니다.

## module을 만드는 세 가지 모양

```rust
mod text {            // 1. 그 자리에서. 파일이 없다
    pub fn describe() -> String { String::from("text") }
}

mod shapes;           // 2. src/shapes.rs
                      // 3. 또는 src/shapes/mod.rs
```

셋의 의미는 같습니다. `shapes.rs` 방식과 `shapes/mod.rs` 방식은 한 레포 안에 섞여 있을 수 있습니다.

## `mod`와 `use`는 다른 일을 한다

| | 하는 일 | 적는 곳 |
|---|---|---|
| `mod x;` | 파일을 읽어 tree에 `x`라는 module을 **만든다** | crate 전체에서 한 번. 부모 module의 파일에 |
| `use a::b::c;` | 이미 tree에 있는 것에 짧은 이름을 **붙인다** | 쓰는 파일마다 |

`use`는 파일을 읽지 않습니다. `mod`가 없으면 `use`가 가리킬 것도 없습니다.

## 경로 읽기

`benchmark::scheduler::Scheduler`에서 마지막 조각만 item이고 앞의 조각은 모두 module입니다. module 하나마다 `mod` 선언이 하나 있습니다.

`crate::`로 시작하는 경로는 지금 파일이 어디에 있든 crate root에서 출발합니다.

## 낯선 레포에서 이름을 찾는 순서

1. 경로가 어디서 출발하는지 봅니다. `crate::`이면 crate root입니다.
2. 경로의 첫 module 이름으로 `mod 이름;` 줄을 찾습니다.
3. 그 줄이 **적힌 파일**을 기준으로 위 표에 따라 파일을 엽니다.
4. 다음 조각으로 2와 3을 반복하고, 마지막 조각은 연 파일 안에서 찾습니다.

편집기의 go-to-definition이 하는 일이 이것입니다. 이 순서를 머릿속으로 할 수 있으면 도구가 없는 곳에서도 읽을 수 있습니다. GitHub의 diff 화면이 그런 곳입니다.

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `mod x;` | `x`라는 자식 module을 만들고 내용을 파일에서 읽는다 |
| `mod x { ... }` | `x`라는 자식 module을 만들고 내용은 중괄호 안이다 |
| `pub mod x;` | 위와 같고, 다른 module에서도 `x`를 쓸 수 있다 (7.3) |
| `a::b::f()` | module `a` 안의 module `b` 안의 `f`를 부른다 |
| `crate::a::f()` | crate root에서 출발해 `a` 안의 `f`를 부른다 |
| `use a::b::f;` | `a::b::f`를 이 파일에서 `f`라고 부르게 한다 (7.4) |

## 리뷰어의 체크포인트

- **새 `.rs` 파일에 `mod` 선언이 같이 왔는가.** 선언이 없으면 그 파일은 빌드에 들어가지 않습니다.
- **`mod` 줄만 지워지고 파일은 남았는가.** 남은 파일은 컴파일도 테스트도 되지 않는 죽은 코드입니다.
- **`mod x;`가 crate root나 `mod.rs`가 아닌 파일에 있는가.** 자식 module을 만들려는 것인지, `use`를 쓰려다 잘못 적은 것인지 봅니다.
- **파일을 옮긴 PR에서 옛 파일이 지워졌는가.** `x.rs`와 `x/mod.rs`가 같이 있으면 컴파일되지 않습니다.
- **이름으로 파일을 짐작했는가.** 같은 이름의 파일이 여러 곳에 있을 수 있습니다. 근거는 `mod` 선언입니다.
