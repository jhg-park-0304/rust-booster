Python의 method 호출은 언제나 dynamic dispatch입니다. Rust에서는 static이 기본이고 dynamic은 `dyn`이라고 적은 곳에서만 일어납니다.

| | Python | Rust |
|---|---|---|
| `x.draw()`가 부를 함수 | 언제나 실행 중에 찾는다 | 기본은 컴파일할 때 정해진다. `dyn`일 때만 실행 중에 찾는다 |
| 찾는 방법 | 객체의 `__dict__`, class, 부모 class를 이름으로 차례로 뒤진다 | vtable의 정해진 칸에서 주소를 읽는다 |
| 찾지 못하면 | `AttributeError` | 일어나지 않는다. 컴파일할 때 확인이 끝났다 |
| 비용을 고르는 방법 | 없다 | generic(static)과 `dyn`(dynamic) 가운데 고른다 |
| 함수가 돌려주는 타입 | 무엇이든, 호출마다 달라도 된다 | 하나로 정해져야 한다. 달라져야 하면 `Box<dyn Trait>`이나 enum |

**Python에는 선택지가 없다.**

```python
def show(item):
    print(item.draw())

show(Button("OK"))
show(SelectBox(["yes", "no"]))
```

`show`는 하나이고, `item.draw()`는 실행될 때마다 `item`의 class에서 `draw`를 이름으로 찾습니다. Rust의 `fn show(item: &dyn Draw)`가 이것과 가장 가깝습니다. `fn show<T: Draw>(item: &T)`는 다릅니다. 컴파일러가 `show::<Button>`과 `show::<SelectBox>`를 따로 만들고, 각 함수 안의 `draw` 호출은 어느 함수인지 이미 정해져 있습니다. Python 개발자에게 낯선 것은 이쪽입니다.

**함수가 돌려주는 타입.**

```python
def parse(word):
    if word == "-":
        return Divider()
    return Button(word)
```

Python에서는 평범한 코드입니다. Rust에서 `fn parse(word: &str) -> impl Draw`로 쓰면 `E0308`입니다. `impl Draw`는 "`Draw`를 구현한 **어떤 한 타입**"이고, 그 타입은 컴파일할 때 하나로 정해져야 합니다. 호출한 쪽이 반환값을 stack에 놓으려면 크기를 알아야 하기 때문입니다. 실행 중에 달라지는 타입을 돌려주려면 `Box<dyn Draw>`로 크기를 pointer 하나(정확히는 둘)로 고정합니다.

**"모든 method를 가진 객체"가 없다.** Python 객체는 어떤 method든 가질 수 있고 호출은 이름으로 찾습니다. Rust의 trait object는 vtable에 넣을 수 있는 method만 가질 수 있습니다. `Self`를 돌려주는 method나 generic method가 있는 trait은 `dyn`으로 쓸 수 없습니다(`E0038`). Python의 `copy.copy(x)`처럼 "같은 타입의 새 값을 돌려준다"를 trait object로 하려면 `fn boxed_clone(&self) -> Box<dyn Shape>`처럼 돌려주는 타입도 지워야 합니다.

**Python 개발자가 조심할 점.** "`dyn`은 Python처럼 느리다"고 생각할 필요가 없습니다. Python의 dispatch는 이름으로 dictionary를 뒤지는 것이고, Rust의 dynamic dispatch는 표에서 주소 하나를 읽는 것입니다. 비용의 크기가 다릅니다. 반대로 "generic이 언제나 낫다"도 아닙니다. generic은 타입마다 code를 한 벌씩 만들고, 서로 다른 타입을 한 collection에 섞지 못합니다.
