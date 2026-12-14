# AURUM AR-06

金色の6軸垂直多関節ロボットをブラウザで操作できる3Dシミュレーターです。

[シミュレーターを開く](https://xenoah.github.io/websim_industry-robot/) · [v1.0.0 の配布ページ](https://github.com/Xenoah/websim_industry-robot/releases/tag/v1.0.0)

## 使い方

WebGL 2 を有効にした Chrome または Edge で開きます。オフラインでは `index.html` またはリリースの `AURUM-AR06.html` を単体で開けます。

| 操作 | 方法 |
| --- | --- |
| 自動搬送 | 再生ボタンまたは Space で開始・一時停止。A と B の間を 18.4 秒で往復します。 |
| 視点 | ドラッグで回転、ホイールでズーム、右ドラッグで平行移動。F で視点を戻します。 |
| 姿勢 | 「各軸」で J1～J6 を指定。「直交座標」で手先の位置と姿勢を指定します。H で初期姿勢に戻します。 |
| ハンド | 「開く」「閉じる」で二爪ハンドを操作します。 |
| 教示 | 「ティーチング」で位置とハンドの状態を順に記録し、移動時間を指定します。2点以上で再生できます。 |

手動でつかむときは「直交座標」で X = 790 mm、Y = −340 mm、Z = 137 mm、Rx = Ry = Rz = 0° に合わせて閉じてください。搬送先 B の Y は +340 mm です。

教示データはブラウザ内に保存されます。別の端末やオフライン版に移す場合は JSON で保存し、移動先で読み込んでください。

## 開発

`index.html` はライブラリを含むビルド済みファイルです。GitHub Pages では `gh-pages` ブランチのルートを公開します。配信時のビルドは不要です。

Node.js 22 以降でソースから再生成できます。

```sh
npm install
npm test
npm run build
```

- `src/kin.js` で順運動学、逆運動学、搬送軌道を計算します。
- `src/model.js`、`src/scene.js`、`src/finish.js` がモデルの形状と描画を担当します。
- `src/ui.*` に操作画面と教示機能があります。

AR-06 は架空の機種です。実機の干渉、可搬質量、安全性の検証や実機制御には使用できません。

Three.js の MIT ライセンスを [THREE-LICENSE.txt](THREE-LICENSE.txt) と配布用 HTML に収録しています。

