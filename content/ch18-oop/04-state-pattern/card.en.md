## One-line model

**In the state pattern a value holds "its current state" as a trait object, and that state object decides what to do and what the next state is.**

```rust
pub struct Post {
    state: Option<Box<dyn State>>,
    content: String,
}

trait State {
    fn request_review(self: Box<Self>) -> Box<dyn State>;
    fn approve(self: Box<Self>) -> Box<dyn State>;
    fn content<'a>(&self, _post: &'a Post) -> &'a str { "" }
}
```

The Book's example is a blog post. It starts as a draft (`Draft`), goes through a review request (`PendingReview`), and is published (`Published`) once approved. Only a published post shows its content.

## What differs per state

| Current state | `request_review` | `approve` | `content` |
|---|---|---|---|
| `Draft` | becomes `PendingReview` | stays | `""` |
| `PendingReview` | stays | becomes `Published` | `""` |
| `Published` | stays | stays | the post's content |

One row of this table is one `impl State for ...`. The methods of `Post` do not ask what the state is and hand the work to the current state. Not one `match` appears.

## Three unfamiliar shapes and their reasons

**`self: Box<Self>`.** A method that changes the state **takes the old state over, does away with it**, and returns the new state. It takes the value, not `&self`, and since that value is in a `Box`, it is written `Box<Self>`. A state that stays returns the `self` it was given.

**`Option` and `take()`.** The methods of `Post` take `&mut self`. Taking a value out of a field of a borrowed struct would leave the field empty, so Rust forbids it (`E0507`). With the value in an `Option`, `take()` takes it out and leaves `None` in its place.

```rust
pub fn request_review(&mut self) {
    if let Some(state) = self.state.take() {            // None for a moment
        self.state = Some(state.request_review());      // Some again
    }
}
```

**`content<'a>(&self, post: &'a Post) -> &'a str`.** A state object has no text. The text is in the `Post`, so the method takes the `Post` as an argument and lends from it. That the returned `&str` comes from `post` and not from `self` has to be written with a lifetime.

## What is gained and what is paid

| Gained | Paid |
|---|---|
| the rules of each state gather in that state's one `impl` | the overall flow is scattered over several `impl`s. It shows only when you draw the table yourself |
| adding a state does not change `Post` | the states know each other. Slotting a state in between means changing the `impl` of the state before it |
| users of `Post` do not even know there are states | "stays as it is" is repeated in every state. It cannot be factored into a default method |
| | a call in the wrong order (`approve` on a draft) is silently ignored |

The last row matters. In this design a wrong call is not an error but "nothing happens". Whether that fits the requirements has to be judged separately (the later part of 18.3 covers turning it into a compile error).

## Reviewer's checkpoints

- **Every path after a `take()`.** If there is a `return`, a `?` or a call that can panic between the `take()` and the line that puts the state back, the state is left as `None`. An `unwrap()` after that panics.
- **Draw the transition table.** Open the `impl` of each state and write down, method by method, "where does it go?" Missing transitions and unintended ones show only in the table.
- **Calls that are silently ignored.** Is "stays as it is" the right behavior, or a failure the caller needs to know about?
- **Data held by a state.** When a state struct has fields (an approval count, say), see what becomes of the value when the post goes to another state and comes back.
- **Is `dyn` needed?** When the states are a fixed few and never leave this crate, an enum and `match` are shorter, and the compiler finds the missing cases.
