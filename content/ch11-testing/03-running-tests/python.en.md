The options map onto pytest's one by one. A few defaults differ.

| Task | Python (pytest) | Rust |
|---|---|---|
| Choose by name | `pytest -k add` | `cargo test add` |
| Letter case | `-k` does **not** distinguish it. `test_Add_big` is chosen too | it matters. `add` does not choose `Add_big` |
| When nothing matches | exit code 5. CI fails | `running 0 tests`, `ok`, exit code 0. CI **succeeds** |
| Mark a test to skip | `@pytest.mark.skip(reason="...")` | `#[ignore = "..."]` |
| Run only the skipped tests | the mark has to be removed | `cargo test -- --ignored` |
| Output of passing tests | captured. `-s` shows it | captured. `-- --show-output` shows it |
| Order of running | by default one at a time, in file order | by default at once on several threads, in no order |

Two differences need the most care.

**When nothing matches.** pytest ends with exit code 5 when it runs no test at all, and most CI systems count that as a failure. `cargo test Add` runs zero tests and ends in success. A typo in the filter goes unnoticed.

**Order of running.** pytest runs tests one by one in order by default. So code in which a later test reads a file an earlier test made keeps passing, good or not. In Rust the same structure passes on some days and fails on others. If you have seen tests break after turning on parallel runs with `pytest-xdist`, it is the same problem. In Rust that state is the default.
