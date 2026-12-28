# trpl

Chapter 17 of the Rust Book writes its code against `trpl`, a small crate that re-exports parts of [tokio](https://tokio.rs) and [futures](https://docs.rs/futures). The problems of that chapter use the same crate, so that their code reads like the book's.

This folder holds `trpl` 0.3.0 from [rust-lang/book](https://github.com/rust-lang/book/tree/main/packages/trpl), under its own licence (MIT or Apache-2.0, both files are here), with one part taken out: `get`, `Response` and `Html`, which fetch and read a web page. Problems are built and run without a network.

`Cargo.lock` fixes the version of every crate underneath, so the recorded answers in `content/facts.json` hold on every machine. Changing anything here makes the facts of the chapters that use it stale, and `pnpm verify` measures them again.

The app builds this crate once, into its data folder, and compiles each problem against that build. The first build downloads tokio, futures and tokio-stream from crates.io through cargo. After that nothing is downloaded.
