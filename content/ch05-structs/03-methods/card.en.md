## The one-line model

**The first parameter of a method tells you what the method does to the value.** `&self` reads it, `&mut self` changes it, and `self` takes it.

## The `impl` block

```rust
struct Rectangle {
    width: u32,
    height: u32,
}

impl Rectangle {
    fn new(width: u32, height: u32) -> Self {      // associated function
        Self { width, height }
    }

    fn area(&self) -> u32 {                        // reads
        self.width * self.height
    }

    fn scale(&mut self, factor: u32) {             // changes
        self.width *= factor;
        self.height *= factor;
    }

    fn into_square(self) -> Rectangle {            // takes
        Rectangle::new(self.width, self.width)
    }
}
```

- Functions inside `impl Rectangle { ... }` belong to `Rectangle`.
- `Self` is the type the `impl` is for. Here it is the same as `Rectangle`.
- `new` is not a keyword. It is the conventional name for a function that builds an instance and returns it.

## The four first parameters

| First parameter | Call | Condition on the caller | After the call |
|---|---|---|---|
| `&self` | `rect.area()` | none | still usable |
| `&mut self` | `rect.scale(2)` | must be `let mut` | still usable. The value may have changed |
| `self` | `rect.into_square()` | none | **no longer usable** |
| no `self` | `Rectangle::new(3, 4)` | no instance needed | |

`mut self` means the same as `self`. The only difference is that the value taken can be changed inside the function.

## The calling line does not show the borrow

```rust
rect.area();        // Rectangle::area(&rect)
rect.scale(2);      // Rectangle::scale(&mut rect, 2)
rect.into_square(); // Rectangle::into_square(rect)
```

When a method is called with `.`, the compiler reads the signature and adds `&` or `&mut` itself. That is convenient, and it also means the three lines look alike. **Whether `a.f()` reads `a`, changes it or destroys it is known only from the signature of `f`.**

## Methods that return a reference

```rust
fn first(&self) -> &String {
    &self.messages[0]
}
```

The returned reference points at a value inside `self`. While that reference is in use, `self` stays borrowed, so no `&mut self` method can be called in the meantime.

## Syntax you need to read

| Code | How to read it |
|---|---|
| `impl Rectangle { ... }` | defines the methods and associated functions of `Rectangle` |
| `Self` | the type the `impl` is for |
| `self.width` | a field of the instance the method was called on |
| `Rectangle::new(3, 4)` | a call to an associated function, one that has no `self` |
| `a.f().g()` | calls `g` on the result of `a.f()` |

## Reviewer's checkpoints

- **Does a method that only reads take `&mut self`?** It forces `let mut` on the caller and cannot be used alongside other borrows.
- **Is a method that takes `self` intended to?** For methods that finish a value or turn it into something else, such as `close`, `into_...` or `build`, it is right. If it only reads the value, a `&` was left out.
- **Is there a method that must not be called right after `new`?** If so, that rule does not show in any signature.
- **Is the result of a `-> &...` method stored in a variable?** While that variable is in use, `self` is borrowed.
- **Does code outside the methods change a field directly?** It bypasses the rules the methods are trying to keep. Hiding fields is covered in chapter 7.
