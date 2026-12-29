The state pattern is common in Python too. The structure is the same, and in Rust ownership adds three shapes to it.

| | Python | Rust |
|---|---|---|
| the interface of a state | convention or `abc.ABC` | `trait State` |
| the field holding the current state | `self.state = Draft()` | `state: Option<Box<dyn State>>` |
| changing the state | `self.state = self.state.request_review()` | taken out with `take()` and put back |
| the old state object | cleaned up some time after nothing points at it | taken over as `self: Box<Self>`, and cleaned up or reused on the spot |
| a forgotten method | `AttributeError` at the call (`TypeError` when the object is made, with `ABC`) | `E0046`, no compile |
| a state reading the text | just reads `post.content` | borrows `post` and writes a lifetime |

**The same pattern in Python.**

```python
class Draft:
    def request_review(self):
        return PendingReview()

    def approve(self):
        return self

    def content(self, post):
        return ""

class Post:
    def __init__(self):
        self.state = Draft()
        self.text = ""

    def request_review(self):
        self.state = self.state.request_review()

    def content(self):
        return self.state.content(self)
```

The one line `self.state = self.state.request_review()` cannot be written as it is in Rust (`E0507`). In Python `self.state` is only a name pointing at an object, so while the method runs it is no problem for both `self.state` and the method's `self` to point at the old state object. In Rust `request_review(self: Box<Self>)` **takes the state over by move.** After the move `self.state` is empty for a moment, and a struct borrowed through `&mut self` must not have an empty field. `Option` and `take()` are the device that shows that "empty for a moment" as a value, `None`.

**A bug appears that Python does not have.** In Python's one line, if an exception is raised the assignment does not happen, and `self.state` stays the old state. In Rust the `take()` and the line that puts the state back are apart, so leaving the function in between leaves the state as `None`. The Run problem of this lesson is about that.

**A shortcut common in Python is not there.** A lot of Python code keeps the state as a string field and branches with `if self.state == "draft":`. With a typo (`"drafts"`) it still runs, and just matches no branch. Doing the same in Rust means using an enum (the later part of 18.3), and then a variant that does not exist does not compile and a missing branch shows as `E0004`.

**What a Python developer should watch for.** That the state pattern was convenient in Python is no reason to reach for `Box<dyn State>` first in Rust. Rust has enums, and when the states are a fixed few, that side is often simpler. A state pattern built on trait objects earns its keep when things have to stay open, as in "another crate must be able to add a state".
