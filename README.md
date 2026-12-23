# fudoki apps

[風土記](https://fudoki.dev/)の記録を使う web アプリを置くリポジトリ。記録とそれを配る API は [fudoki-hensansitu/fudoki](https://github.com/fudoki-hensansitu/fudoki) にある。

コードは fudoki から写してあり、deploy を切り替えるまで、変更は fudoki の `apps/web`・`apps/samples` で行う。API の使い方は[ドキュメント](https://docs.fudoki.dev/)を参照。

## 開発

前提: [mise](https://mise.jdx.dev/)

```bash
mise install
bun install
```

## License

[MIT](LICENSE)
