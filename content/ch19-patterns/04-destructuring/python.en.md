Python's `match` has class patterns, sequence patterns and mapping patterns, so the shapes resemble Rust's. Two things differ: what happens when a shape is wrong, and ownership after the value is taken apart.

| | Python | Rust |
|---|---|---|
| Taking a struct apart | `case Point(x=x, y=0):` | `Point { x, y: 0 } =>` |
| A field name that does not exist | that `case` silently fails to match | `E0026` |
| A tuple of another length | that `case` silently fails to match | `E0308`, `E0023` |
| Taking a dict apart | `case {"type": "move", "dx": dx}:` | not applicable. Use enums and structs |
| The original object afterwards | untouched. The names point at the same objects | when a value was matched, pieces were moved out |
| Changing the original through a piece | always possible | only when a `&mut` was matched |

**A wrong field name is not an error but "no match".**

```python
match point:
    case Point(z=0):          # Point has no z
        return "z is 0"
return "no case matched"       # execution arrives here
```

When `point.z` does not exist, Python skips that `case`. One typo turns into "that branch never runs", with no message at all. The same goes for a tuple whose length differs from the pattern. Rust checks the pattern against the type, so `Point { x, z }` is `E0026` and no program is built.

**A Python pattern does not move objects.**

```python
match player:
    case Player(name=name, tags=tags):
        tags.append("leader")
print(player.tags)             # ['healer', 'leader']
```

`tags` is one more name for the same list that `player.tags` points at. The original stays, and changing through the name changes the original. In Rust it splits three ways, depending on what was matched.

| Matched in Rust | Compared with Python |
|---|---|
| `match player` | pieces are moved out. Using `player.tags` afterwards is `E0382`. A case Python does not have |
| `match &player` | read only. Nothing can be changed |
| `match &mut player` | the same as Python. The original is changed through the name |

**What a Python developer should watch for.**

- A Python mapping pattern matches even when there are more keys than the pattern names. A Rust struct pattern has to name every field, or write `..` for "do not look at the rest" (next lesson).
- In Python `ticket` is perfectly fine after `title = ticket["title"]`. Rust's `let Ticket { title, .. } = ticket;` takes `title` out of `ticket`. To borrow, write `= &ticket`.
- In `for (name, count) in &stock`, `count` is not a number but a reference to one. For printing and adding that makes no difference, and, like Python's `for name, count in stock:`, assigning to that name does not change the original. To change the original, loop over `&mut stock` and write `*count += 1`.
