# web の確認の地図

fudoki.dev の web を利用者の画面で確かめるときの正本。動かす前にこの索引を読み、該当するファイルの手順に従う。

## 前提

- [SKILL.md](../SKILL.md) の Launch で、固定の API の応答を使って起動する
- Doctor が通ってから操作する。5173 を自分以外が使っているときは動かさない
- 期待する値は `scripts/fixtures.json` にある。機能を足すときは、確認に要る事業をここへ足す

## 証拠と報告

- 画面の文字と screenshot の両方を残す
- API に送った検索は起動の log（`[fixture-api]` の行）で確かめる
- 固定の応答で確かめたことと、本番のデータで確かめたことを分けて書く
- 動かせなかった期待は、理由を付けて `FAIL` にする

## 各ファイルの形

H1 と1段落の説明の後に、`Requirements`・`Sub-features`・`How to get to it (user POV)`・`Driving it with the browser`・`Gotchas` の H2 をこの順に置く。`Requirements` はオーナーと合意したことだけを書く。

## 機能

- [事業の頁](./project-page.md): 年度ごとの金額と評価、内訳、親と子の行き来

まだ地図に無い機能: ホーム、町の家計簿の入口、自治体の頁の各タブ、会話。
