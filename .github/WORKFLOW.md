# 依存の更新とデプロイ

依存の更新は自動でマージされ、`main`へのマージはすべて承認なしで<https://natsuiro.kirinohanovel.com>に反映されます。

## 流れ

1. [Renovate](../renovate.json)が更新のPRを作る。
2. PRで`test`、`preview`、CodeQLが動く。`test`は`nix develop`の中で、フォーマット、lint、型チェック、ビルドと、起動テスト（[`smoke-test.mjs`](../scripts/smoke-test.mjs)）を行う。起動テストは、ビルドしたサイトを`wrangler dev`で動かし、各ページの応答と、Reactのコンポーネントがブラウザで起動することを確認する。
3. すべて通れば、Renovateがマージする。メジャー更新も含む。
4. [`deploy`](workflows/deploy.yaml)が`main`をCloudflare Workersにデプロイする。

## 更新の時期

| 更新                                                   | 待つ期間    | マージ   |
| ------------------------------------------------------ | ----------- | -------- |
| npmパッケージ、GitHub Actions                          | 公開から7日 | 土曜     |
| `package-lock.json`の作り直し（間接依存。週1回、月曜） | 公開から3日 | 土曜     |
| `flake.lock`の更新（週1回、水曜12:00）                 | なし        | 水曜     |
| 脆弱性の修正                                           | なし        | いつでも |

例外:

- TypeScriptは6系に留める。`astro check`が7に対応していないため。
- GitHub Actionsで、同じバージョンのままコミットだけが変わったときは、手動でマージする。タグの付け替えは改ざんの可能性があるため。

チェックが落ちたPRは開いたまま残るので、手動で対応します。保留中の更新は、Renovateが作るissue「Dependency Dashboard」で確認できます。

## `flake.lock`

Renovateとは別に、[`flake-update`](workflows/flake-update.yaml)が毎週水曜12:00に更新します。

1. `nix flake update`の結果を`flake-update`ブランチにpushする。変更がなければ終わり。
2. 更新後の環境で、`test`と同じチェックをすべて動かす。
3. 通ったときだけPRを作り、CodeQLも通ればマージする。
4. `deploy`を起動する。Actionsによるマージでは、自動で始まらないため。

途中で失敗すると`main`は変わらず、翌週また最新の状態で試します。失敗はGitHubの通知で届きます。

- PRの画面に`test`や`preview`の失敗が残ることがあります。Actionsが作ったPRではこれらが始まらないためで、実際のチェックは手順2で済んでいます。
- `test`のジョブや`deploy.yaml`の名前を変えるときは、`flake-update.yaml`も直してください。
- リポジトリに60日間動きがないと、GitHubが定期実行を止めます。Actionsの画面から再開できます。

CIと開発環境のNode.js、npm、agent-browserのバージョンは、`flake.lock`で決まります。

## 公開から3日未満のパッケージ

[`.npmrc`](../.npmrc)により、npmは公開から3日未満のバージョンを新しく入れません。脆弱性の修正でも同じで、そのPRは失敗します。3日たってから、Dependency Dashboardで再試行してください。急ぐ場合は、内容を確かめたうえで`.npmrc`に`min-release-age-exclude[]=<パッケージ名>`を足します。

## チェックで見つからないもの

- 見た目の崩れや、操作の不具合
- 待つ期間のうちに報告されなかった悪意のあるコード（脆弱性の修正と`flake.lock`は待たずに入る）

## 問題のある更新が公開されたとき

1. `npx wrangler rollback`を実行し、前のバージョンに戻す。
2. 該当のPRをrevertするPRを作り、`main`にマージする。これをしないと、次のデプロイで元に戻ってしまう。

## GitHubの設定

- **ruleset「main branch protection」**: PRを必須にし、`test`とCodeQLが通るまでマージできないようにする。force pushと`main`の削除は禁止。例外はなく、管理者にも適用される。
- **Allow GitHub Actions to create and approve pull requests**: `flake-update`がPRを作るために必要。組織とリポジトリの両方で有効にする。
- **Dependabot alerts**: Renovateが脆弱性の修正を見つけるために使う。Dependabot自身はPRを作らない。
- **Secrets**: `CLOUDFLARE_API_TOKEN`と`CLOUDFLARE_ACCOUNT_ID`。デプロイに使う。
