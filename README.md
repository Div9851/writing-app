# 英作文練習 Web アプリ

Cloudflare Pages + Cloudflare Workers + D1 を使用した英作文練習アプリケーションです。
間隔反復学習（SM-2 アルゴリズム）を採用しています。

## 機能

- 📝 **英作文練習**: ランダムに並べられた単語を正しい順序で並べる
- 🔄 **間隔反復**: 学習効率を最大化する SM-2 アルゴリズム
- ⚙️ **問題管理**: 問題の追加、編集、削除、進捗リセット

## 技術スタック

- **フロントエンド**: React 19 + TypeScript + Vite
- **バックエンド**: Cloudflare Workers
- **データベース**: Cloudflare D1 (SQLite)
- **パッケージ管理**: pnpm
- **ルーティング**: React Router

## セットアップ

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. ローカル D1 データベースの初期化

```bash
# ローカルD1データベースを作成
npx wrangler d1 create writing-app-db-local --local

# スキーマを適用
npx wrangler d1 execute DB --local --file=./db/schema.sql

# 初期データを投入
npx wrangler d1 execute DB --local --file=./db/seed.sql
```

### 3. 開発サーバーの起動

2 つのターミナルで以下を実行してください：

**ターミナル 1 - バックエンド（Cloudflare Workers）:**

```bash
pnpm run dev:backend
```

→ http://localhost:8787 で起動

**ターミナル 2 - フロントエンド（React）:**

```bash
pnpm run dev:client
```

→ http://localhost:5173 で起動

## プロダクションデプロイ

### 1. D1 データベースの作成

```bash
# プロダクションデータベースを作成
npx wrangler d1 create writing-app-db

# 出力されたdatabase_idをwrangler.tomlのenv.productionセクションに設定
```

### 2. スキーマとシードの適用

```bash
# スキーマを適用
npx wrangler d1 execute DB --remote --file=./db/schema.sql

# 初期データを投入
npx wrangler d1 execute DB --remote --file=./db/seed.sql
```

### 3. デプロイ

```bash
# バックエンドをデプロイ
pnpm run deploy:backend

# フロントエンドをビルドしてデプロイ
pnpm run build:client
pnpm run deploy:client
```

## プロジェクト構造

```
writing-app/
├── backend/              # Cloudflare Workers
│   ├── src/
│   │   ├── index.ts             # メインエントリーポイント
│   │   ├── types.ts             # 型定義
│   │   └── spacedRepetition.ts  # 間隔反復ロジック
│   ├── package.json
│   └── tsconfig.json
├── client/               # React フロントエンド
│   ├── src/
│   │   ├── pages/
│   │   │   ├── PracticePage.tsx  # 学習画面
│   │   │   └── AdminPage.tsx     # 管理画面
│   │   ├── api/
│   │   │   └── client.ts         # API通信
│   │   ├── types.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── db/                   # データベース
│   ├── schema.sql        # テーブル定義
│   └── seed.sql          # 初期データ
├── wrangler.toml         # Cloudflare設定
├── pnpm-workspace.yaml   # pnpmワークスペース設定
└── package.json          # ルート設定

```

## API エンドポイント

- `GET /api/question/next` - 次に復習する問題を取得
- `POST /api/answer` - 解答を送信して採点
- `GET /api/questions` - 全問題一覧を取得
- `POST /api/questions` - 新しい問題を追加
- `PUT /api/questions/:id` - 問題を更新
- `DELETE /api/questions/:id` - 問題を削除
- `POST /api/progress/reset/:id` - 問題の進捗をリセット

## 間隔反復アルゴリズム (SM-2)

- **正解時**: 容易度因子を上げて、次回復習までの間隔を延長
- **不正解時**: 容易度因子を下げて、間隔をリセット（1 日後に再復習）
- 連続正解回数に応じて復習間隔を調整（1 日 →6 日 →EF 倍）

## ライセンス

MIT
