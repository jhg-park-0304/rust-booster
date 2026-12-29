Python has `enum.Enum` and `match` too, and a class per state is possible as well. The shapes can be written the same, but two checks that the compiler does in Rust do not happen in Python, not even at run time.

| | Python | Rust |
|---|---|---|
| the list of states | `class State(enum.Enum)` | `enum State` |
| a state that is not handled | matches no `case` and falls through | `E0004`, no compile |
| a method the state does not have | `AttributeError` at the call | `E0599`, no compile |
| the old object after a transition | still alive and still usable | moved. Using it is `E0382` |
| a transition that can fail | raises an exception or returns `None` | `Result<NextState, Self>` |
| building a state from a string | `State("draft")`. `ValueError` for an unknown value | written by hand with `match`, returning a `Result` |

**A state that is not handled passes silently.**

```python
def can_edit(state):
    match state:
        case State.DRAFT | State.PENDING:
            return True
        case State.PUBLISHED:
            return False

can_edit(State.ARCHIVED)    # None
```

If `ARCHIVED` was added later, this function returns `None` without an error, and `if can_edit(...)` reads that as `False`. It may be the right answer, but nobody decided it. Rust's `match` stops the compile at the same place. To get this check in Python you put `case _: typing.assert_never(state)` at the end and run mypy or pyright. Python itself, running the code, does not check.

Writing `_ => true` in Rust puts you in the same position as Python. The first problem of this lesson is about that.

**The old state object does not go away.**

```python
draft = DraftPost()
draft.add_text("salad")
pending = draft.request_review()
draft.add_text(" and soup")      # runs
```

Python's `request_review` only returns a new object, and `draft` still points at the draft object. A post that went into review and a draft that keeps being edited exist side by side. "Once the state changes, the old one cannot be used" can only be kept by agreement in Python.

Rust's `fn request_review(self)` **takes `draft` over by move.** A line that uses `draft` after that is `E0382`. The move from chapter 4 is used here as the tool that keeps "a transition happens once and cannot be undone". That is why expressing states as types fits Rust unusually well.

**What a Python developer should watch for.**

- A class per state in Python gets you only as far as "calling a missing method blows up at run time". The same structure in Rust gets a compile error, so a design that felt excessive in Python earns its keep in Rust.
- Conversely, in a program where the state arrives as a string from a database or a request, keeping one enum as you would in Python is the natural form. Values split into types cannot be mixed in one list (a Python list holds anything, a Rust `Vec` holds one type).
- A shape like `Result<Post, PendingReviewPost>`, which **hands the original value back on the failing side**, is an idiom Python does not have. The value was taken over and consumed, so unless it is handed back on failure, the caller has no way to see that post again.
