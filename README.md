# 「なついろにっき。」のティザーサイト

[![deploy](https://github.com/Kirinoha-Novel/natsuiro-nikki-website/actions/workflows/deploy.yaml/badge.svg?branch=main)](https://github.com/Kirinoha-Novel/natsuiro-nikki-website/actions/workflows/deploy.yaml)
[![test](https://github.com/Kirinoha-Novel/natsuiro-nikki-website/actions/workflows/test.yaml/badge.svg?branch=main)](https://github.com/Kirinoha-Novel/natsuiro-nikki-website/actions/workflows/test.yaml)
[![Astro](https://img.shields.io/badge/Astro-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare%20Workers-F38020?logo=cloudflareworkers&logoColor=white)](https://workers.cloudflare.com/)
[![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/)
[![Nix](https://img.shields.io/badge/Nix-5277C3?logo=nixos&logoColor=white)](https://nixos.org/)
[![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white)](https://eslint.org/)
[![Prettier](https://img.shields.io/badge/Prettier-F7B93E?logo=prettier&logoColor=black)](https://prettier.io/)

このレポジトリは、「なついろにっき。」ティザーサイトとして機能します。

## セットアップ

### 前提条件

以下がインストールされていることを確認してください。

- Node.js 22.23.4 以上（Astro 7 の要件。`nix develop` を使うと揃います）
- npm
- git
- [gitleaks](https://github.com/gitleaks/gitleaks)（コミット時のチェックで使用。`nix develop`を使うと揃います）

Visual Studio Codeを使用している場合は、以下の拡張機能をインストールしてください。

- astro-build.astro-vscode
- esbenp.prettier-vscode
- dbaeumer.vscode-eslint

### 手順

以下の手順に従って、開発環境を構築してください。

1. レポジトリをcloneして、レポジトリのディレクトリに移動

```sh
git clone https://github.com/Kirinoha-Novel/natsuiro-nikki-website.git
cd natsuiro-nikki-website
```

2. 以下のコマンドをレポジトリのルートで実行

```sh
npm ci
```

## 開発サーバーの起動

```sh
npm run dev
```

## ビルドとビルドのプレビュー

```sh
# build command
npm run build
# preview command
npm run preview
```

## フォーマット・リント・型チェック

```sh
# format
npm run fmt
# lint
npm run lint
# lint (自動修正)
npm run lint:fix
# type check (astro check)
npm run test
```

ビルドしたサイトが正しく動くかは、以下で確認できます。ブラウザの操作に`agent-browser`を使うため、`nix develop`の中で実行してください。

```sh
npm run build
npm run test:smoke
```

## コミット時のチェック（pre-commit）

[lefthook](https://lefthook.dev/)により、コミット時に以下が自動で実行されます。一つでも失敗すると、コミットは中断されます。フックは`npm ci`の実行時に登録されます。設定は[`lefthook.yml`](./lefthook.yml)にあります。

| 名前        | 内容                                                                               |
| ----------- | ---------------------------------------------------------------------------------- |
| `build`     | ビルドが通るかの確認                                                               |
| `fmt`       | コミット対象のファイルをPrettierで整形（整形した結果は自動でコミットに含まれます） |
| `gitleaks`  | コミット対象にAPIキーなどの秘密情報が含まれていないかの確認                        |
| `lint`      | ESLint                                                                             |
| `typecheck` | 型チェック（`astro check`）                                                        |

`npm ci`の直後など、画像のキャッシュがないときの`build`は、数分かかることがあります。2回目以降は数秒で終わります。

コミットせずに実行する場合は、対象のファイルを`git add`してから以下を実行してください。

```sh
npx lefthook run pre-commit
```

以前のhuskyの設定が残っている環境では、一度だけ以下を実行して切り替えてください。

```sh
git config --local --unset core.hooksPath
rm -rf .husky
npm ci
```

## デプロイ

Cloudflare Workersにデプロイしています。GitHub Actionsにより、以下が自動で実行されます。

- `main`ブランチへのpush: 本番環境へのデプロイ
- `main`ブランチへのPull Request: プレビュー環境へのデプロイ（プレビューURLがPull Requestにコメントされます）

依存パッケージと`flake.lock`は自動で更新されます。詳細は[`.github/WORKFLOW.md`](./.github/WORKFLOW.md)を参照してください。

## `News`の更新

`src/news.ts`を編集してください。

一つのNewsは以下のような形で記述します。

```ts
  {
    url: 'News内容に関連したURLをここに記述してください。（リンク先がない場合は省略できます）',
    date: '日付を 2026年8月30日 のような形式で記述してください。',
    title: 'Newsのタイトルをここに記述してください。',
  },
```

`date`の形式が異なる場合は、ビルドエラーになります。

Newsは、`infoArray`配列の最上部が最新のNewsとして表示されます。

そのため、追加するNewsを配列の最上部に追加してください。

## References

- prettier setting

https://docs.astro.build/ja/editor-setup/

- eslint setting

https://ota-meshi.github.io/eslint-plugin-astro/user-guide/

https://r4ai.dev/posts/migrate-eslint-to-v9/

- pre-commit setting

https://lefthook.dev/

- dash expression

https://www.rebirth-j.com/blog/web/post-3140

- sitemap integration

https://qiita.com/takeshi_du/items/3e073974fdd393c70528
