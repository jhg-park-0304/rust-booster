Python에서 같은 일을 하면 이렇습니다.

| | Python | Rust |
|---|---|---|
| 인자 | `sys.argv`. list | `env::args()`. iterator |
| 위치로 읽기 | `sys.argv[1]` | `args.next()`를 순서대로 부른다 |
| 없을 때 | `IndexError` | `None` |
| iterator로 읽기 | `next(it, None)` | `args.next()` |
| 줄 고르기 | `[line for line in text.splitlines() if query in line]` | `text.lines().filter(\|line\| line.contains(query)).collect()` |

**`clone`이라는 고민이 Python에는 없습니다.** `query = sys.argv[1]`은 list 안의 그 문자열 객체를 가리키는 이름을 하나 더 만들 뿐입니다. 누가 주인인지를 정하지 않으므로 "빌린 것에서는 꺼내 갈 수 없다"는 문제가 생기지 않습니다. Rust에서 `&[String]`을 받던 함수가 `clone`을 해야 했던 것, 그리고 iterator를 넘겨받으면서 그것이 사라진 것은 ownership이 있는 언어에서만 나오는 이야기입니다.

**`next(it, None)`과 `match args.next()`.** Python의 `next(it)`은 항목이 없으면 `StopIteration`을 던집니다. 둘째 인자로 기본값을 주면 그 값을 돌려줍니다. Rust의 `next()`는 언제나 `Option`을 주므로 `match`로 두 경우를 다 다루게 됩니다.

**추상화의 비용.** Python에서는 같은 일을 하는 코드라도 쓰는 방법에 따라 속도가 달라집니다. `filter(lambda line: query in line, lines)`는 항목마다 함수 호출을 하므로 같은 조건의 list comprehension보다 눈에 띄게 느립니다. 그래서 Python에서는 "읽기 좋은 쪽"과 "빠른 쪽"을 저울질할 때가 있습니다.

Rust에서는 그 저울질이 대부분 필요 없습니다. Book이 측정한 대로 chain은 손으로 쓴 loop와 거의 같은 코드로 컴파일됩니다. iterator로 쓴다고 느려지지 않으므로, 고를 때는 읽기 좋은 쪽을 고르면 됩니다.
