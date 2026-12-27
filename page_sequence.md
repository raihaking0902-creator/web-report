# ページ遷移図

3種類のWebアプリケーションで操作を統一する．各画面のリンクおよびフォームによって遷移する．IDは対象データの識別番号を表す．入力エラー時は同じフォームを再表示し，不正なIDの場合はエラー画面を表示する．

## サッカー選手管理システム
```mermaid
stateDiagram-v2
    state "選手一覧" as List
    state "選手詳細" as Detail
    state "新規登録画面" as Create
    state "編集画面" as Edit
    state "削除確認画面" as Confirm
    [*] --> List: GET /players
    List --> Detail: 選手名を選択
    List --> Create: 新規登録
    Create --> List: POST /players 成功
    Create --> List: 戻る
    Detail --> List: 一覧に戻る
    Detail --> Edit: 編集
    Edit --> List: POST /players/update/id 成功
    Edit --> Detail: 戻る
    Detail --> Confirm: 削除
    Confirm --> List: POST /players/delete/id 成功
    Confirm --> Detail: 戻る
```

## ゲームソフト管理システム
```mermaid
stateDiagram-v2
    state "ゲーム一覧" as List
    state "ゲーム詳細" as Detail
    state "新規登録画面" as Create
    state "編集画面" as Edit
    state "削除確認画面" as Confirm
    [*] --> List: GET /games
    List --> Detail: タイトルを選択
    List --> Create: 新規登録
    Create --> List: POST /games 成功
    Create --> List: 戻る
    Detail --> List: 一覧に戻る
    Detail --> Edit: 編集
    Edit --> List: POST /games/update/id 成功
    Edit --> Detail: 戻る
    Detail --> Confirm: 削除
    Confirm --> List: POST /games/delete/id 成功
    Confirm --> Detail: 戻る
```

## 大学課題管理システム
```mermaid
stateDiagram-v2
    state "課題一覧" as List
    state "課題詳細" as Detail
    state "新規登録画面" as Create
    state "編集画面" as Edit
    state "削除確認画面" as Confirm
    [*] --> List: GET /assignments
    List --> Detail: 課題名を選択
    List --> Create: 新規登録
    Create --> List: POST /assignments 成功
    Create --> List: 戻る
    Detail --> List: 一覧に戻る
    Detail --> Edit: 編集
    Edit --> List: POST /assignments/update/id 成功
    Edit --> Detail: 戻る
    Detail --> Confirm: 削除
    Confirm --> List: POST /assignments/delete/id 成功
    Confirm --> Detail: 戻る
```

