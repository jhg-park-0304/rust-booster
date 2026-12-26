## 한 줄 모델

**`HashMap<K, V>`는 key로 value를 찾는 표다.** 찾은 결과는 `Option`이고, 넣은 값은 map이 소유하고, 순서는 없습니다.

## 만들고, 넣고, 찾기

```rust
use std::collections::HashMap;

let mut scores = HashMap::new();
scores.insert(String::from("blue"), 10);    // key와 value가 map으로 move된다
let blue = scores.get("blue");              // Option<&i32>
let red = scores.get("red").copied().unwrap_or(0);
```

`Vec`, `String`과 달리 자동으로 들어와 있는 이름이 아니라서 `use`가 필요합니다.

## 찾는 방법

| 코드 | 타입 | key가 없으면 |
|---|---|---|
| `map.get(&k)` | `Option<&V>` | `None` |
| `map.get_mut(&k)` | `Option<&mut V>` | `None`. key를 만들지 않는다 |
| `map.contains_key(&k)` | `bool` | `false` |
| `map[&k]` | `V` | **panic** |

`map[&k]`는 읽기 전용입니다. `map[&k] = v`나 `map[&k] += 1`은 컴파일되지 않습니다.

## 같은 key를 다시 넣으면

| 코드 | 이미 있을 때 | 없을 때 |
|---|---|---|
| `map.insert(k, v)` | **덮어쓴다.** 이전 값을 `Some(old)`로 돌려준다 | 넣는다. `None`을 돌려준다 |
| `map.entry(k).or_insert(v)` | 그대로 둔다 | 넣는다 |

`entry(k).or_insert(v)`는 그 자리의 `&mut V`를 돌려줍니다. 그래서 "없으면 0에서 시작해서 1을 더한다"를 한 줄로 씁니다.

```rust
*counts.entry(word).or_insert(0) += 1;
```

## 순서는 없다

```rust
for (key, value) in &map { ... }
```

순회하는 순서는 넣은 순서도 key의 크기 순서도 아니고, **실행할 때마다 달라질 수 있습니다.** 순서가 필요하면 key를 `Vec`에 모아 `sort`하거나, key 순서대로 순회하는 `BTreeMap`을 씁니다.

## key가 될 수 있는 타입

key는 같은지 비교할 수 있고(`Eq`) hash를 계산할 수 있어야(`Hash`) 합니다.

| 된다 | 안 된다 |
|---|---|
| 정수, `bool`, `char`, `String`, `&str`, 이것들의 tuple | `f64`, `f32` |
| `#[derive(PartialEq, Eq, Hash)]`를 붙인 struct와 enum | derive가 없는 struct와 enum |

## 읽는 데 필요한 syntax

| 코드 | 읽는 법 |
|---|---|
| `HashMap<String, u32>` | `String`으로 `u32`를 찾는 map |
| `map.len()`, `map.is_empty()` | key의 수, 비어 있는지 |
| `map.remove(&k)` | 빼낸다. `Option<V>` |
| `x.copied()` | `Option<&i32>`를 `Option<i32>`로 바꾼다 |
| `for (k, v) in &map` | key와 value를 reference로 하나씩 받는다 |

## 리뷰어의 체크포인트

- **`map[&k]`와 `.get(&k).unwrap()`.** key가 있다는 것을 무엇이 보장하는가.
- **순회한 결과가 가는 곳.** 출력, 파일, 테스트의 비교 대상이면 순서에 기대고 있습니다. 동점을 가리는 코드도 같습니다.
- **`insert`.** 덮어쓰는 것이 의도인가. 같은 key가 두 번 올 수 있는 입력이면 돌려준 값을 확인하는지 봅니다.
- **읽는 자리의 `entry(k).or_insert(v)`.** 없는 key가 map에 생깁니다.
- **`contains_key` 뒤의 `get`이나 `insert`.** 같은 key를 두 번 찾습니다. `entry`나 `if let Some(v) = map.get(&k)`로 한 번에 됩니다.
- **`.unwrap_or(0)`.** 6장에서 본 대로, 없는 key와 값이 0인 key를 뒤에서 구분해야 하는지 봅니다.
