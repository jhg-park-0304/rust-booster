Python의 `match`에도 class pattern, sequence pattern, mapping pattern이 있어서 모양은 Rust와 닮았습니다. 다른 것은 두 가지입니다. 모양이 틀렸을 때 일어나는 일, 그리고 쪼갠 뒤의 소유권입니다.

| | Python | Rust |
|---|---|---|
| struct 쪼개기 | `case Point(x=x, y=0):` | `Point { x, y: 0 } =>` |
| 없는 field 이름 | 그 `case`가 조용히 맞지 않는다 | `E0026` |
| 개수가 다른 tuple | 그 `case`가 조용히 맞지 않는다 | `E0308`, `E0023` |
| dict 쪼개기 | `case {"type": "move", "dx": dx}:` | 해당 없음. enum과 struct를 쓴다 |
| 쪼갠 뒤 원래 객체 | 그대로다. 이름이 같은 객체를 가리킨다 | 값을 맞췄다면 조각이 옮겨졌다 |
| 조각을 통해 원본 바꾸기 | 언제나 된다 | `&mut`를 맞췄을 때만 된다 |

**틀린 field 이름은 에러가 아니라 "안 맞음"이다.**

```python
match point:
    case Point(z=0):          # Point에 z가 없다
        return "z is 0"
return "no case matched"       # 여기로 온다
```

Python은 `point.z`가 없으면 그 `case`를 건너뜁니다. 오타 하나가 "그 가지는 영원히 실행되지 않는다"가 되고, 아무 메시지도 없습니다. tuple의 길이가 pattern과 다를 때도 같습니다. Rust는 pattern을 타입과 대조하므로 `Point { x, z }`는 `E0026`이고 프로그램이 만들어지지 않습니다.

**Python의 pattern은 객체를 옮기지 않는다.**

```python
match player:
    case Player(name=name, tags=tags):
        tags.append("leader")
print(player.tags)             # ['healer', 'leader']
```

`tags`는 `player.tags`와 같은 list를 가리키는 또 하나의 이름입니다. 원본이 그대로 있고, 이름을 통해 바꾸면 원본이 바뀝니다. Rust에서는 무엇을 맞췄는지에 따라 셋으로 갈립니다.

| Rust에서 맞춘 것 | Python과 비교하면 |
|---|---|
| `match player` | 조각이 옮겨진다. 그 뒤 `player.tags`를 쓰면 `E0382`. Python에 없는 경우 |
| `match &player` | 읽기만 한다. 바꿀 수 없다 |
| `match &mut player` | Python과 같다. 이름을 통해 원본을 바꾼다 |

**Python 개발자가 조심할 점.**

- Python의 mapping pattern은 pattern에 없는 key가 더 있어도 맞습니다. Rust의 struct pattern은 모든 field를 적거나 `..`로 "나머지는 보지 않는다"를 적어야 합니다(다음 단원).
- Python에서 `title = ticket["title"]` 뒤에도 `ticket`은 멀쩡합니다. Rust의 `let Ticket { title, .. } = ticket;`은 `title`을 `ticket`에서 꺼내 갑니다. 빌리려면 `= &ticket`으로 씁니다.
- `for (name, count) in &stock`에서 `count`는 숫자가 아니라 숫자의 reference입니다. 찍거나 더하는 데는 차이가 없지만, 그 이름에 다시 대입해도 원본이 바뀌지 않는다는 점은 Python의 `for name, count in stock:`과 같습니다. 원본을 바꾸려면 `&mut stock`을 돌고 `*count += 1`이라고 씁니다.
