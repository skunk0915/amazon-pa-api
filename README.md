# Amazon Book Cover Finder

本のタイトルを入力すると、Amazon Product Advertising API (PA-API)を使用して表紙画像URLを取得するツールです。

## 必要な準備

### 1. Amazon PA-APIの認証情報を取得

Amazon PA-APIを使用するには、以下が必要です：

1. **Amazonアソシエイトアカウント**
   - https://affiliate.amazon.co.jp/ でアカウントを作成

2. **PA-API認証情報**
   - アソシエイトセントラルで「ツール」→「Product Advertising API」から申請
   - アクセスキーID、シークレットアクセスキー、アソシエイトタグを取得

### 2. 環境変数の設定

`.env.example`をコピーして`.env`ファイルを作成し、取得した認証情報を設定します：

```bash
cp .env.example .env
```

`.env`ファイルを編集：

```env
AWS_ACCESS_KEY_ID=あなたのアクセスキー
AWS_SECRET_ACCESS_KEY=あなたのシークレットキー
ASSOCIATE_TAG=あなたのアソシエイトタグ
AWS_REGION=us-west-2
PA_API_HOST=webservices.amazon.co.jp
MARKETPLACE=www.amazon.co.jp
```

## インストール

```bash
npm install
```

## 使用方法

```bash
node index.js "本のタイトル"
```

### 実行例

```bash
node index.js "ハリー・ポッターと賢者の石"
```

### 出力例

```
検索中: "ハリー・ポッターと賢者の石"
---
タイトル: ハリー・ポッターと賢者の石
ASIN: 4915512371
表紙画像URL: https://m.media-amazon.com/images/I/51XXX.jpg
```

## プログラムの機能

- 本のタイトルで検索
- 検索結果から最初の1件を取得
- 書籍のタイトル、ASIN、表紙画像URLを表示

## トラブルシューティング

### エラー: 認証エラー

- `.env`ファイルの認証情報が正しいか確認してください
- アクセスキーとシークレットキーに余分なスペースが含まれていないか確認してください

### エラー: 該当する本が見つかりません

- 本のタイトルのスペルを確認してください
- 部分一致でも検索できるため、短いキーワードで試してください

## ライセンス

MIT
